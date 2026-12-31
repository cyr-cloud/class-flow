import type { Metadata } from 'next';
import Link from 'next/link';
import LaunchCards from '@/components/launch/LaunchCards';
import PageContainer from '@/components/PageContainer';
import { isLaunchTab, LAUNCH, LAUNCH_TABS } from '@/lib/launch/model';
import { listLaunches, myLaunch } from '@/lib/launch/store';
import { tabMetadata } from '@/lib/share/tabs';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = tabMetadata('launch', '서비스 발사대 | ClassFlow', true);
const PAGE = 24;

// 서비스 발사대(GAL-18): 로그인하지 않아도 누구나 본다. 올리기와 후기는 회원만
export default async function LaunchPage({ searchParams }: { searchParams: Promise<{ tab?: string; page?: string; deleted?: string }> }) {
  const q = await searchParams, page = Math.min(Math.max(Number.parseInt(q.page ?? '1', 10) || 1, 1), 200);
  const [me, first] = await Promise.all([myLaunch(), listLaunches(isLaunchTab(q.tab) ? q.tab : 'need', PAGE, (page - 1) * PAGE)]);
  // 부탁하는 서비스가 하나도 없으면 처음 온 사람에게 새로 올라온 것을 보여 준다
  const empty = !isLaunchTab(q.tab) && first?.total === 0, tab = isLaunchTab(q.tab) ? q.tab : empty ? 'new' : 'need';
  const list = empty ? await listLaunches('new', PAGE, 0) : first;
  const pages = Math.ceil((list?.total ?? 0) / PAGE);
  return (
    <PageContainer className="py-14 [word-break:keep-all]">
      <p className="eyebrow">LAUNCH PAD</p>
      <h1 className="mt-2 text-3xl font-bold text-ink">서비스 발사대</h1>
      <p className="mt-2 max-w-2xl leading-relaxed text-ink-soft">수강생이 직접 만든 서비스예요. 3분만 써 보고 어디서 멈칫했는지 알려 주세요. 후기를 하나 쓰면 연료를 받고, 그 연료로 내 서비스의 후기를 부탁할 수 있어요.</p>
      {q.deleted && <p role="status" className="mt-4 rounded-xl bg-mocha-tint px-4 py-3 text-sm font-semibold text-mocha-deep">서비스를 지웠어요.</p>}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Link href="/launch/new" className="rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white hover:bg-mocha-deep">🚀 내 서비스 올리기</Link>
        {me && <p className="rounded-xl border border-line bg-paper px-4 py-2.5 text-sm text-ink">⛽ 내 연료 <b>{me.fuel}개</b><span className="ml-2 text-ink-soft">오늘 후기로 {Math.min(me.today, LAUNCH.DAILY)}/{LAUNCH.DAILY}개 받음</span></p>}
      </div>

      {!!me?.mine.length && <section aria-labelledby="my-launch" className="mt-10"><h2 id="my-launch" className="text-xl font-bold text-ink">내 서비스</h2><LaunchCards items={me.mine} /></section>}

      <nav aria-label="서비스 목록 종류" className="mt-10 flex flex-wrap gap-2">
        {LAUNCH_TABS.map((t) => <Link key={t.id} href={`/launch?tab=${t.id}`} aria-current={t.id === tab ? 'page' : undefined} scroll={false}
          className={`rounded-full border px-4 py-2 text-sm font-semibold ${t.id === tab ? 'border-ink bg-ink text-white' : 'border-line-strong bg-paper text-ink-soft hover:border-mocha hover:text-mocha'}`}>{t.label}</Link>)}
      </nav>
      {!list ? <p className="mt-6 rounded-2xl bg-cream px-5 py-10 text-center text-sm text-ink-soft">서비스를 불러오지 못했어요. 잠시 뒤 새로고침해 주세요.</p>
        : !list.items.length ? <p className="mt-6 rounded-2xl border border-dashed border-line-strong px-5 py-10 text-center text-sm text-ink-soft">{LAUNCH_TABS.find((t) => t.id === tab)!.empty}</p>
        : <LaunchCards items={list.items} />}
      {pages > 1 && <nav aria-label="쪽 이동" className="mt-8 flex items-center justify-center gap-4 text-sm">
        {page > 1 && <Link href={`/launch?tab=${tab}&page=${page - 1}`} className="rounded-xl border border-line-strong px-4 py-2 hover:border-mocha">← 이전</Link>}
        <span className="text-ink-soft">{page} / {pages}</span>
        {page < pages && <Link href={`/launch?tab=${tab}&page=${page + 1}`} className="rounded-xl border border-line-strong px-4 py-2 hover:border-mocha">다음 →</Link>}
      </nav>}

      <section aria-labelledby="how-launch" className="mt-16 rounded-2xl border border-line bg-cream p-6">
        <h2 id="how-launch" className="text-lg font-bold text-ink">이렇게 써요</h2>
        <ol className="mt-3 grid gap-4 text-sm leading-relaxed text-ink-soft sm:grid-cols-2 lg:grid-cols-4">
          <li><b className="block text-ink">1. 써 보기</b>카드에 적힌 해 볼 일 하나를 3분쯤 해 봐요.</li>
          <li><b className="block text-ink">2. 멈칫한 곳 알려 주기</b>후기를 쓰면 연료 1개를 받아요. 하루 {LAUNCH.DAILY}개까지예요. 만든 사람이 「도움 됐어요」를 누르면 1개를 더 받아요.</li>
          <li><b className="block text-ink">3. 내 서비스 부탁하기</b>처음 올리면 후기 {LAUNCH.START}개를 바로 부탁해 드려요. 그 뒤로는 연료 1개로 후기 하나를 부탁해요.</li>
          <li><b className="block text-ink">4. 고치고 발사하기</b>후기를 보고 고친 것을 적어요. 다섯 명의 후기와 고친 기록 하나가 모이면 발사돼요.</li>
        </ol>
      </section>
    </PageContainer>
  );
}
