import type { Metadata } from 'next';
import { tabMetadata } from '@/lib/share/tabs';
import Link from 'next/link';
import LevelBar from '@/components/LevelBar';
import { redirect } from 'next/navigation';
import { nicknameSetupPath } from '@/lib/profile/nickname';
import { checkGame } from '@/lib/auth/game';
import { GAME_NOTICE } from '@/lib/auth/gameState';
import EggGift from '@/components/characters/EggGift';
import { readEgg, readHoldings } from '@/lib/characters/store';
import { readFootprints } from '@/lib/footprints/store';
import { readNickname } from '@/lib/profile/store';
import { createUserClient, currentUser } from '@/lib/supabase/server';
import { checkAdmin } from '@/lib/auth/admin';
import { canTeach, dayTitle, periodText } from '@/lib/course/days';
import { listMyCourses } from '@/lib/course/dayStore';
import LogoutButton from './LogoutButton';
import MyClassroom from '@/components/me/MyClassroom';
import RankingHideToggle from '@/components/ranking/RankingHideToggle';
import MeModeSections from '@/components/me/MeModeSections';
import { listMyJoins } from '@/lib/live/classJoins';
import { TEACHER_STATUS_TEXT, teacherStatus } from '@/lib/auth/teacherRequest';
import { ROLE_LABEL, listTeamCourses } from '@/lib/course/team';
import PageContainer from '@/components/PageContainer';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = tabMetadata('room', '마이페이지 — ClassFlow');

// 마이페이지. 학생이 참여한 수업·내 결과물은 「내 강의실」(CLS-43)에서 보인다.
const SHORT_VISIBILITY = { draft: '준비 중', unlisted: '링크 공개', public: '공개' } as const;
const PROVIDER_LABEL: Record<string, string> = { email: '이메일', google: '구글', 'custom:naver': '네이버' };

export default async function MePage() {
  const user = await currentUser();
  if (!user) redirect('/login?next=/me');
  const nickname = await readNickname(await createUserClient({ readOnly: true }), user.id);
  // 닉네임 없이 이미 로그인해 있던 사람도 한 번은 정하게 한다(조회 실패 undefined는 넘어간다).
  if (nickname === null) redirect(nicknameSetupPath('/me'));
  const { access, open, state } = await checkGame();
  const isAdmin = access === 'admin';
  // 강사 「내 과정」 (CLS-01) — 강사·관리자만
  const { roles } = await checkAdmin();
  const teacher = canTeach(roles);
  // 모드(CLS-67): 학생이 기본, 강사는 신청 → 관리자 승인
  const mode = await teacherStatus(await createUserClient({ readOnly: true }), user.id, roles).catch(() => 'none' as const);
  const myCourses = teacher ? await listMyCourses(await createUserClient({ readOnly: true })) : [];
  // CLS-102 보조강사 · 운영매니저로 함께하는 수업(옛 /ops 「수업 참여 현황」을 대신한다)
  const teamCourses = await listTeamCourses(await createUserClient({ readOnly: true })).catch(() => []);
  // 가입 첫 알 (GAME-29). 열어 둔 사람에게만(GAME-46)
  const holdings = open ? await readHoldings() : null;
  const steps = open ? await readFootprints() : null;
  // 레벨 랭킹 숨기기(GAME-144). 칸이 아직 없으면(DB 반영 전) 스위치를 보이지 않는다
  const rankingHidden = open ? await readRankingHidden(user.id) : null;
  const egg = holdings && !holdings.signupOpened ? await readEgg() : null;
  const meta = user.user_metadata ?? {};
  const email = user.email || (typeof meta.email === 'string' ? meta.email : '');
  const providers = ((user.app_metadata?.providers as string[] | undefined) ?? [])
    .map((p) => PROVIDER_LABEL[p] ?? p);
  const rows: { label: string; value: string; action?: { href: string; text: string } }[] = [
    { label: '닉네임', value: nickname ?? '불러오지 못했어요', action: { href: '/me/nickname', text: '바꾸기' } },
    { label: '모드', value: TEACHER_STATUS_TEXT[mode], ...(mode === 'teacher' ? {} : { action: { href: '/me/courses', text: mode === 'pending' ? '신청 보기' : '강사 신청' } }) },
    { label: '이메일', value: email || '이메일 없음' },
    ...(providers.length ? [{ label: '로그인 방법', value: providers.join(' · ') }] : []),
  ];
  return (
    <PageContainer className="py-16">
      <p className="eyebrow">MY PAGE</p>
      <h1 className="mt-3 text-2xl font-bold text-ink">{nickname ? `${nickname}님` : '로그인되어 있어요'}</h1>

      {egg && (
        <section aria-labelledby="start" className="mt-6 rounded-2xl border border-line-strong bg-paper px-5 py-5">
          <h2 id="start" className="text-[17px] font-bold text-ink">환영해요! 여기서부터 시작해요</h2>
          <ol className="mt-3 grid gap-2 sm:grid-cols-3">
            {['아래 알을 눌러 내 캐릭터 만나기', '내 캐릭터에서 이야기와 옷장 보기', '마을에서 함께 공부하기'].map((text, i) => (
              <li key={text} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm sm:flex-col sm:items-start sm:gap-2 ${i === 0 ? 'bg-mocha-tint font-bold text-ink' : 'bg-gardenia text-ink-soft'}`}>
                <span aria-hidden="true" className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${i === 0 ? 'bg-mocha text-white' : 'border border-line-strong bg-paper text-mute'}`}>{i + 1}</span>
                {text}
              </li>
            ))}
          </ol>
        </section>
      )}
      {egg && <EggGift files={egg} kind="signup" title="첫 캐릭터 알이 도착했어요" note="시작 캐릭터 6명 중 1명 · 확률은 모두 1/6" href="/me/characters?view=start" />}

      {(state === 'paused' || state === 'banned') && (
        <section aria-label="캐릭터와 마을" className="mt-6 flex items-center gap-4 rounded-2xl border border-line-strong bg-gardenia px-5 py-4">
          <span aria-hidden="true" className="text-2xl">{GAME_NOTICE[state].icon}</span>
          <p className="text-sm leading-relaxed text-ink-soft"><b className="block text-[15px] text-ink">캐릭터 · 마을 — {GAME_NOTICE[state].title}</b>{GAME_NOTICE[state].text}</p>
        </section>
      )}
      {/* 넓은 화면에서는 레벨 · 내 캐릭터를 한 줄로(CLS-62). 마을(같이 공부하기)은 2026-12-14부터 아래 학생 구역 바로 가기에 있다 */}
      {open && (
      <div className="mt-6 grid gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section aria-label="레벨과 발자국" className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl border border-line-strong bg-paper px-5 py-4">
          {/* 지금은 강아지 퀴즈(GAME-49)로 쌓인다. 차시·결과물은 GAME-38에서 잇는다 */}
          <span aria-hidden="true" className="text-2xl">🐾</span>
          <div className="grid min-w-0 flex-1 basis-56 gap-1.5">
            <LevelBar earned={steps?.earned ?? 0} className="text-xl text-ink" />
            <p className="text-ink"><span className="text-sm text-mute">발자국</span> <b className="text-xl tabular-nums">{steps?.balance ?? 0}</b></p>
          </div>
          <p className="basis-full text-sm text-ink-soft">마을에 출석하고 강아지의 퀴즈를 맞히거나 작전본부 의뢰를 끝내면 발자국과 경험치가 함께 쌓여요. 발자국은 쓰는 것, 경험치는 레벨을 올리는 것이라 발자국을 써도 레벨은 내려가지 않아요. 발자국으로 의상과 캐릭터를 사는 것은 준비 중이에요.</p>
          <Link href="/me/footprints" className="rounded-full border border-line-strong px-3.5 py-1.5 text-sm font-medium text-ink hover:border-mocha hover:text-mocha">발자국 내역</Link>
        </section>
        <MenuLink href="/me/characters" title="내 캐릭터" text="모은 캐릭터 · 옷장 · 대표 정하기" />
      </div>
      )}
      {open && (
        <section id="ranking" aria-label="레벨 랭킹" className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-line-strong bg-paper px-5 py-4">
          <span aria-hidden="true" className="text-2xl">🏆</span>
          <Link href="/ranking" className="text-[17px] font-bold text-ink hover:text-mocha">레벨 랭킹 →</Link>
          <span className="text-sm text-ink-soft">경험치로 줄 세운 전체 순위와 내 등수</span>
          {rankingHidden !== null && <div className="basis-full"><RankingHideToggle initial={rankingHidden} /></div>}
        </section>
      )}

      {/* 학생·강사 구역(2026-12-14). 위 레벨·발자국·캐릭터·마을과 아래 계정 정보는 두 모드 공통 */}
      <MeModeSections teacher={teacher} game={open}
        student={
          /* 학생 「내 강의실」(CLS-43) — 이 브라우저에서 참여한 수업 · 내 답 · 내 결과물 */
          <MyClassroom account={await listMyJoins(await createUserClient({ readOnly: true })).catch(() => null)} />
        }
        teacherBody={teacher ? (
        <section aria-labelledby="my-courses-title" id="my-courses" className="mt-6 overflow-hidden rounded-2xl border border-line-strong bg-paper">
          <div className="flex items-center justify-between gap-3 border-b border-line bg-gardenia px-5 py-3">
            <h2 id="my-courses-title" className="text-sm font-bold text-ink">내 수업</h2>
            <Link href="/me/courses/new" className="rounded-full bg-ink px-3.5 py-1.5 text-xs font-medium text-white hover:bg-mocha-deep">+ 수업 만들기</Link>
          </div>
          {myCourses.length === 0 ? (
            <p className="px-5 py-5 text-sm leading-relaxed text-ink-soft">아직 만든 수업이 없어요. 수업을 만들고 차시(하루 수업)마다 교안 · 실습 · 갤러리를 모아 둘 수 있어요.</p>
          ) : (
            <ul className="divide-y divide-line">
              {myCourses.map((c) => (
                <li key={c.id}>
                  <Link href={`/me/courses/${c.slug}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-4 hover:bg-gardenia">
                    <span className="min-w-0 flex-1 text-[15px] font-bold text-ink">{c.title}</span>
                    <span className="text-xs text-mute">{SHORT_VISIBILITY[c.visibility]}</span>
                    <span className="basis-full text-sm text-ink-soft">
                      {[c.org, periodText(c.starts_on, c.ends_on), `차시 ${c.day_count}개`, c.next_day ? `다음 수업 ${dayTitle(c.next_day)}` : ''].filter(Boolean).join(' · ')}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {/* 교안 없이 PDF 하나로 바로 여는 실시간 수업 — 승인된 강사만(CLS-68, 첫 화면에서 옮김) */}
          <p className="border-t border-line px-5 py-3 text-sm text-ink-soft">
            수업 준비 없이 PDF 하나로 바로 시작하려면{' '}
            <Link href={`/teacher/${quickCode()}`} className="font-medium text-mocha underline-offset-2 hover:underline">바로 수업 열기 →</Link>
          </p>
        </section>
        ) : null} />


      {teamCourses.length > 0 && (
        <section aria-labelledby="team-courses-title" className="mt-6 overflow-hidden rounded-2xl border border-line-strong bg-paper">
          <h2 id="team-courses-title" className="border-b border-line bg-gardenia px-5 py-3 text-sm font-bold text-ink">함께하는 수업 <span className="font-normal text-mute">— 보조강사 · 운영매니저로 참여 중</span></h2>
          <ul className="divide-y divide-line">
            {teamCourses.map(({ course: c, role }) => (
              <li key={c.id}>
                <Link href={`/me/courses/${c.slug}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-4 hover:bg-gardenia">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${role === 'assistant' ? 'bg-ink text-white' : 'border border-line-strong bg-gardenia text-ink'}`}>{ROLE_LABEL[role]}</span>
                  <span className="min-w-0 flex-1 text-[15px] font-bold text-ink">{c.title}</span>
                  <span className="basis-full text-sm text-ink-soft">{[c.org, periodText(c.starts_on, c.ends_on)].filter(Boolean).join(' · ')} · 차시 · 수업 정보 · 학생 정보 · 참여 현황 보기</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="account" className="mt-10 overflow-hidden rounded-2xl border border-line-strong bg-paper">
        <h2 id="account" className="border-b border-line bg-gardenia px-5 py-3 text-sm font-bold text-ink">계정 정보</h2>
        <dl className="divide-y divide-line">
          {rows.map((r) => (
            <div key={r.label} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-4">
              <dt className="w-24 shrink-0 text-sm text-mute">{r.label}</dt>
              <dd className="min-w-0 flex-1 break-all text-[15px] font-semibold text-ink">{r.value}</dd>
              {r.action && <dd><Link href={r.action.href} className="rounded-full border border-line-strong px-3.5 py-1.5 text-sm font-medium text-ink hover:border-mocha hover:text-mocha">{r.action.text}</Link></dd>}
            </div>
          ))}
        </dl>
      </section>

      <div className="mt-7 flex flex-wrap items-center gap-3">
        {isAdmin && (
          <Link href="/admin" className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white hover:bg-mocha-deep">관리자 화면</Link>
        )}
        <LogoutButton />
      </div>
      <p className="mt-12 border-t border-line pt-4 text-xs text-mute">
        <Link href="/me/delete" className="hover:text-mocha hover:underline">탈퇴하기</Link>
      </p>
    </PageContainer>
  );
}

/** 교안 없이 바로 여는 실시간 수업 코드 */
function quickCode() {
  return Math.random().toString(36).slice(2, 8);
}

function MenuLink({ href, title, text, strong }: { href: string; title: string; text: string; strong?: boolean }) {
  return (
    <Link href={href} className={`rounded-2xl border px-5 py-4 transition-colors ${strong ? 'border-mocha bg-mocha text-white hover:bg-mocha-deep' : 'border-line-strong bg-paper text-ink hover:border-mocha'}`}>
      <span className="block text-[17px] font-bold">{title} →</span>
      <span className={`mt-1 block text-sm ${strong ? 'text-white/85' : 'text-ink-soft'}`}>{text}</span>
    </Link>
  );
}

/** 레벨 랭킹에서 숨겼는가. 못 읽으면(칸이 아직 없을 때 포함) null */
async function readRankingHidden(id: string): Promise<boolean | null> {
  try {
    const { data, error } = await (await createUserClient({ readOnly: true })).from('profiles').select('ranking_hidden').eq('id', id).maybeSingle();
    return error || !data ? null : data.ranking_hidden === true;
  } catch {
    return null;
  }
}
