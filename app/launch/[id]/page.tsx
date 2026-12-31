import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { HelpedButton, LaunchReport, OwnerPanel, ReviewForm, VisitButton } from '@/components/launch/LaunchActs';
import PageContainer from '@/components/PageContainer';
import { galleryImageUrl } from '@/lib/gallery/model';
import { LAUNCH_ORDER, LAUNCH_RESULT, LAUNCH_SIGNUP, LAUNCH_STAGE, launchPath, parseLaunchId } from '@/lib/launch/model';
import { getLaunch, myLaunch } from '@/lib/launch/store';
import { DEFAULT_SHARE_IMAGE, pickShareImage, shareMetadata } from '@/lib/share/meta';
import { currentUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
const read = cache(async (raw: string) => { const id = parseLaunchId(raw); return id ? getLaunch(id) : null; });
const img = (path: string) => galleryImageUrl(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '', path);
const day = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric' });
type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const l = await read((await params).id);
  if (!l) return { title: '서비스 발사대 | ClassFlow', robots: { index: false } };
  return shareMetadata({ title: `${l.title} | 서비스 발사대`, shareTitle: l.title, description: l.tagline, path: launchPath(l.id), image: pickShareImage(img(l.images[0]), DEFAULT_SHARE_IMAGE.url), imageAlt: `${l.title} 화면`, index: l.status === 'visible' });
}

export default async function LaunchDetailPage({ params, searchParams }: Props) {
  const [{ id }, q] = await Promise.all([params, searchParams]);
  const l = await read(id);
  if (!l) notFound();
  const user = await currentUser(), me = l.mine ? await myLaunch() : null;
  const login = user ? null : '/login?next=' + encodeURIComponent(launchPath(l.id)), at = LAUNCH_ORDER.indexOf(l.stage);
  return (
    <PageContainer className="py-12 [word-break:keep-all]">
      <Link href="/launch" className="text-sm text-mute hover:text-mocha">← 서비스 발사대</Link>
      {q.new && l.mine && <p role="status" className="mt-4 rounded-xl bg-mocha-tint px-4 py-3 text-sm font-semibold text-mocha-deep">🚀 발사대에 올라갔어요! 이 주소를 친구에게 보내면 로그인하지 않아도 볼 수 있어요.</p>}
      {l.status === 'hidden' && <p role="status" className="mt-4 rounded-xl bg-cream px-4 py-3 text-sm font-semibold text-ink">지금은 숨겨져 있어서 만든 사람과 운영자에게만 보여요.</p>}
      <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {/* 휴대폰에서는 제목 다음에 바로 「써 보러 가기」가 오게 순서를 바꾼다 */}
        <div className="contents min-w-0 lg:block">
          <div className="order-1 min-w-0"><h1 className="break-words text-3xl font-bold text-ink">{l.title}</h1>
          <p className="mt-2 break-words text-lg text-ink-soft">{l.tagline}</p>
          <p className="mt-2 text-sm text-ink-soft">{l.maker} 만듦, {day.format(new Date(l.at))}에 올림{l.credit && <span className="block break-words">함께 만든 사람: {l.credit}</span>}</p></div>
          <div className="order-3 grid gap-3 lg:mt-6">{l.images.map((p, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- Storage 공개 주소
            <img key={p} src={img(p)} alt={`${l.title} 화면 ${i + 1}`} loading={i ? 'lazy' : undefined} className="max-h-[70vh] w-full rounded-2xl border border-line bg-cream object-contain" />))}</div>
          <div className="order-4 min-w-0 lg:mt-8"><h2 className="text-lg font-bold text-ink">누구의 어떤 불편을 풀어요?</h2>
          <p className="mt-2 whitespace-pre-line break-words leading-relaxed text-ink-soft">{l.problem}</p></div>
        </div>

        <aside className="order-2 grid min-w-0 content-start gap-5 lg:order-none">
          <div className="grid gap-4 rounded-2xl border border-line bg-paper p-5">
            <div><p className="text-sm font-semibold text-mocha-deep">3분 동안 이것만 해 봐 주세요</p><p className="mt-1 break-words text-lg font-bold leading-snug text-ink">{l.mission}</p></div>
            {l.questions.length > 0 && <div><p className="text-sm font-semibold text-ink">만든 사람이 궁금해하는 것</p><ul className="mt-1 list-disc break-words pl-5 text-sm leading-relaxed text-ink-soft">{l.questions.map((t) => <li key={t}>{t}</li>)}</ul></div>}
            <VisitButton id={l.id} url={l.url} />
            <p className="text-sm leading-relaxed text-ink-soft"><b className="text-ink">{LAUNCH_SIGNUP[l.signup]}.</b> 수강생이 만든 바깥 사이트({new URL(l.url).hostname})로 가요. 실제로 쓰는 비밀번호나 카드 번호는 넣지 마세요.</p>
            {l.visits !== null && <p className="text-sm text-ink-soft">「써 보러 가기」를 누른 횟수 {l.visits}번(나에게만 보여요)</p>}
          </div>
          <div className="rounded-2xl border border-line bg-cream p-5">
            <p className="font-bold text-ink"><span aria-hidden="true">{LAUNCH_STAGE[l.stage].icon}</span> {LAUNCH_STAGE[l.stage].label}</p>
            <ol aria-label="발사 단계" className="mt-3 grid grid-cols-5 gap-1.5">{LAUNCH_ORDER.map((s, i) => <li key={s} aria-current={i === at ? 'step' : undefined} title={LAUNCH_STAGE[s].label} className={`h-2 rounded-full ${i <= at ? 'bg-mocha' : 'bg-line-strong'}`}><span className="sr-only">{LAUNCH_STAGE[s].label}</span></li>)}</ol>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">써 본 사람 {l.people}명, 고친 기록 {l.fixes}개. {LAUNCH_STAGE[l.stage].next}</p>
          </div>
          {l.mine && l.status === 'visible' && <OwnerPanel id={l.id} fuel={me?.fuel ?? 0} want={l.want} reviewed={l.reviews.length > 0} />}
          {!l.mine && <LaunchReport target="launch" id={l.id} login={login} />}
        </aside>
      </div>

      {l.updates.length > 0 && <section aria-labelledby="fixes" className="mt-12"><h2 id="fixes" className="text-xl font-bold text-ink">이렇게 고쳤어요</h2>
        <ul className="mt-4 grid gap-3">{l.updates.map((u) => <li key={u.id} className="rounded-xl border border-line bg-paper px-5 py-4"><p className="whitespace-pre-line break-words text-ink">{u.body}</p><p className="mt-1 text-xs text-mute">{day.format(new Date(u.at))}</p></li>)}</ul></section>}

      <section aria-labelledby="reviews" className="mt-12 max-w-3xl">
        <h2 id="reviews" className="text-xl font-bold text-ink">써 본 후기 {l.reviews.length}개</h2>
        <div className="mt-4">
          {login ? <p className="rounded-2xl border border-dashed border-line-strong px-5 py-6 text-sm text-ink-soft">써 봤다면 <Link href={login} className="font-semibold text-mocha underline underline-offset-2">로그인하고 후기를 남겨 주세요</Link>. 후기는 회원만 쓸 수 있어요.</p>
            : l.canReview && l.status === 'visible' ? <ReviewForm key={l.fixes} id={l.id} questions={l.questions} />
            : !l.mine && l.status === 'visible' && <p className="rounded-2xl bg-cream px-5 py-4 text-sm text-ink-soft">후기를 남겼어요. 만든 사람이 고친 기록을 올리면 다시 써 볼 수 있어요.</p>}
        </div>
        <ul className="mt-6 grid gap-3">{l.reviews.map((r) => (
          <li key={r.id} className="rounded-2xl border border-line bg-paper p-5">
            <p className="flex flex-wrap items-center gap-2 text-sm"><b className="text-ink">{r.by}</b><span className="rounded-full bg-cream px-2.5 py-0.5 text-xs font-semibold text-ink-soft">{LAUNCH_RESULT[r.result]}</span>{r.round > 0 && <span className="rounded-full bg-mocha-tint px-2.5 py-0.5 text-xs font-semibold text-mocha-deep">고친 뒤에 써 봤어요</span>}<span className="ml-auto text-xs text-mute">{day.format(new Date(r.at))}</span></p>
            <p className="mt-3 whitespace-pre-line break-words leading-relaxed text-ink">{r.stuck}</p>
            {r.good && <p className="mt-2 break-words text-sm text-ink-soft"><b>계속 쓰고 싶은 점</b> {r.good}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-3">{r.helped ? <span className="text-xs font-semibold text-mocha-deep">🙏 만든 사람에게 도움이 됐어요</span> : l.mine && <HelpedButton id={l.id} review={r.id} />}{!r.mine && <LaunchReport target="review" id={r.id} login={login} />}</div>
          </li>))}</ul>
      </section>
    </PageContainer>
  );
}
