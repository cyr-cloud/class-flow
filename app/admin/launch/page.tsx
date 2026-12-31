import Link from 'next/link';
import PageContainer from '@/components/PageContainer';
import { requireAdminPage } from '@/lib/auth/admin';
import { LAUNCH_STAGE, launchPath, launchReason } from '@/lib/launch/model';
import { adminLaunches } from '@/lib/launch/store';
import { LaunchSwitch } from './ui';

export const dynamic = 'force-dynamic';
const time = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const Why = ({ list }: { list: { reason: string; detail: string }[] }) => list.length > 0 && <ul className="mt-2 rounded-lg bg-mocha-tint px-3 py-2 text-xs text-mocha-deep">{list.map((w, i) => <li key={i} className="break-words">🚩 {launchReason(w.reason)}{w.detail && `: ${w.detail}`}</li>)}</ul>;

// 서비스 발사대(GAL-18): 바로 공개되므로 새 서비스의 주소와 화면을 여기서 확인하고, 문제가 있으면 숨긴다
export default async function AdminLaunchPage() {
  const { access } = await requireAdminPage('/admin/launch');
  if (access !== 'admin') return null;
  const data = await adminLaunches();
  return (
    <PageContainer className="py-16 [word-break:keep-all]">
      <Link href="/admin" className="text-sm text-mute hover:text-mocha">← 관리자</Link>
      <h1 className="mt-4 text-2xl font-bold text-ink">서비스 발사대</h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">올리면 바로 공개돼요. 새로 올라온 것의 주소를 열어 보고, 위험하거나 남의 서비스면 숨겨 주세요. 서로 다른 세 명이 신고하면 저절로 숨겨져요. 후기를 숨기면 그 후기로 받은 연료도 거둬요.</p>
      {!data ? <p className="mt-6 rounded-2xl bg-cream px-4 py-6 text-center text-sm">불러오지 못했어요. 새로고침해 주세요.</p> : <>
        <h2 className="mt-8 font-semibold text-ink">서비스 {data.launches.length}개</h2>
        <ul className="mt-3 grid gap-3 md:grid-cols-2">{data.launches.map((l) => <li key={l.id} className="min-w-0 rounded-2xl border border-line bg-paper p-4 text-sm">
          <p className="flex flex-wrap items-center gap-2"><Link href={launchPath(l.id)} className="break-words text-base font-bold text-ink hover:text-mocha">{l.title}</Link>{l.status === 'hidden' && <span className="rounded-full bg-mocha px-2 py-0.5 text-xs text-white">숨김</span>}<span className="text-xs text-ink-soft">{LAUNCH_STAGE[l.stage].label}</span></p>
          <p className="mt-1 break-words text-ink-soft">{l.tagline}</p><p className="mt-1 break-all text-xs"><a href={l.url} target="_blank" rel="noopener noreferrer nofollow" className="text-mocha underline">{l.url}</a></p>
          <p className="mt-1 text-xs text-mute">{l.maker}, {time.format(new Date(l.at))}, 써 본 사람 {l.people}명</p><Why list={l.why} /><LaunchSwitch target="launch" id={l.id} status={l.status} reports={l.reports} /></li>)}</ul>
        {data.reviews.length > 0 && <><h2 className="mt-10 font-semibold text-ink">신고되거나 숨긴 후기 {data.reviews.length}개</h2>
          <ul className="mt-3 grid gap-3 md:grid-cols-2">{data.reviews.map((r) => <li key={r.id} className="rounded-2xl border border-line bg-paper p-4 text-sm"><p className="text-xs text-mute">{r.by}, <Link href={launchPath(r.launch)} className="underline">서비스 보기</Link>{r.status === 'hidden' && ', 숨김'}</p><p className="mt-1 whitespace-pre-line break-words text-ink">{r.stuck}</p>{r.good && <p className="mt-1 break-words text-ink-soft">{r.good}</p>}<Why list={r.why} /><LaunchSwitch target="review" id={r.id} status={r.status} reports={r.reports} /></li>)}</ul></>}
      </>}
    </PageContainer>
  );
}
