import type { Metadata } from 'next';
import Link from 'next/link';
import { requireAdminPage } from '@/lib/auth/admin';
import { FEEDBACK_BUCKET, FEEDBACK_KIND, FEEDBACK_STATUS, type Feedback, type FeedbackStatus } from '@/lib/feedback';
import { createUserClient } from '@/lib/supabase/server';
import { setFeedback } from './actions';
import PageContainer from '@/components/PageContainer';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '우편함 — ClassFlow', robots: { index: false } };

const TIME = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const STATUSES = Object.keys(FEEDBACK_STATUS) as FeedbackStatus[];

export default async function FeedbackPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const { access } = await requireAdminPage('/admin/feedback');
  if (access !== 'admin') return null;
  const want = (await searchParams).show ?? 'new', show: FeedbackStatus = Object.hasOwn(FEEDBACK_STATUS, want) ? (want as FeedbackStatus) : 'new';
  const client = await createUserClient({ readOnly: true });
  const [{ data, error }, { data: counts }] = await Promise.all([client.rpc('admin_feedback', { p_status: show }), client.rpc('admin_feedback_counts')]);
  const list = (data ?? []) as Feedback[];
  const paths = list.flatMap((f) => f.images);
  const signed = paths.length ? (await client.storage.from(FEEDBACK_BUCKET).createSignedUrls(paths, 3600)).data ?? [] : [];
  const url = new Map(signed.flatMap((s) => (s.path && s.signedUrl ? [[s.path, s.signedUrl] as const] : [])));
  return (
    <PageContainer className="py-16">
      <Link href="/admin" className="text-sm text-mute hover:text-mocha">← 관리자</Link>
      <h1 className="mt-3 text-2xl font-bold text-ink">우편함</h1>
      <p className="mt-2 text-sm text-ink-soft">마을 우편함으로 온 버그 신고와 의견이에요. 최근 200통까지 보여요.</p>
      <nav aria-label="편지 상태" className="mt-6 flex flex-wrap gap-2">
        {STATUSES.map((s) => <Link key={s} href={`/admin/feedback?show=${s}`} aria-current={show === s ? 'page' : undefined} className={`rounded-full px-4 py-2 text-sm font-medium ${show === s ? 'bg-ink text-white' : 'border border-line-strong text-ink hover:border-mocha'}`}>{FEEDBACK_STATUS[s]} {counts?.[s] ?? 0}</Link>)}
      </nav>
      {error && <p role="alert" className="mt-6 text-sm text-mocha-deep">편지를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>}
      {!error && list.length === 0 && <p className="mt-6 rounded-2xl bg-gardenia px-5 py-8 text-center text-sm text-ink-soft">편지가 없어요.</p>}
      <ul className="mt-5 grid gap-3">
        {list.map((f) => (
          <li key={f.id} className="rounded-2xl border border-line-strong bg-paper px-5 py-4">
            <p className="flex flex-wrap items-baseline gap-x-3 text-sm"><b className="text-ink">{FEEDBACK_KIND[f.kind] ?? f.kind}</b><span className="font-semibold text-ink-soft">{f.nickname ?? '닉네임 없음'}</span><span className="text-xs text-mute">{TIME.format(new Date(f.created_at))}</span></p>
            <p className="mt-2 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-ink">{f.body}</p>
            {f.images.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {f.images.map((p, i) => {
                  const src = url.get(p);
                  return src ? (
                    <a key={p} href={src} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-line-strong">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt={`붙인 사진 ${i + 1}`} className="h-36 w-auto max-w-full object-contain" />
                    </a>
                  ) : <span key={p} className="text-xs text-mute">사진을 열지 못했어요</span>;
                })}
              </div>
            )}
            {f.device && <p className="mt-2 break-all text-xs text-mute">{f.device}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              {STATUSES.filter((s) => s !== f.status).map((s) => (
                <form key={s} action={setFeedback}>
                  <input type="hidden" name="id" value={f.id} /><input type="hidden" name="status" value={s} />
                  <button type="submit" className="rounded-full border border-line-strong px-3.5 py-1.5 text-sm font-medium text-ink hover:border-mocha">{FEEDBACK_STATUS[s]}{s === 'new' ? '로 되돌리기' : s === 'done' ? '내기' : '으로'}</button>
                </form>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </PageContainer>
  );
}
