import type { Metadata } from 'next';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { notFound } from 'next/navigation';
import { BLOCK_KINDS, DAY_KINDS, dayPath, periodText, seoulToday, splitDays } from '@/lib/course/days';
import { ROLE_LABEL, getViewableCourse, listTeam, type CourseRole } from '@/lib/course/team';
import CourseParticipation from '@/components/ops/CourseParticipation';
import { listManagedProjects } from '@/lib/course/teamPages';
import { TEAM_STAGES } from '@/lib/course/teamTemplates';
import ProjectsPanel from '../ProjectsPanel';
import WeekRanking from '@/components/course/WeekRanking';
import CourseChatArchive from '@/components/course/CourseChatArchive';
import { AddMemberForm } from '../TeamForm';
import { removeTeamMember } from '../teamActions';
import { moveBlockAction, removeBlock } from '../dayActions';
import { AddBlockForm, AddDayForm, BlockForm, NoteForm, RosterForm } from '../dayUi';
import { CourseTitleEdit, PencilPanel } from '../PencilEdit';
import { getNote, getRoster, listBlocks, listDays } from '@/lib/course/dayStore';
import { VISIBILITIES, courseShareUrl } from '@/lib/course/model';
import { createUserClient } from '@/lib/supabase/server';
import { requireTeacherPage } from '../guard';
import NotTeacher from '../NotTeacher';
import { MyCourseForm } from '../ui';
import PageContainer from '@/components/PageContainer';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '수업 관리 — ClassFlow', robots: { index: false } };

// 강사 수업(과정) 페이지 (CLS-02·03·05·08·10). 노션 「학생 공유자료」를 강사가 고치는 곳.
// CLS-102: 보조강사 · 운영매니저(팀원)도 이 페이지를 본다 — 고치는 폼은 주강사 · 관리자(canManage)에게만 나온다. 실제 쓰기는 DB RLS가 막는다.
export default async function MyCoursePage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ block?: string | string[]; new?: string; tab?: string; chatDay?: string; week?: string }> }) {
  const { slug } = await params;
  const { block: openBlock, new: justMade, tab: tabParam, chatDay, week } = await searchParams;
  const teacher = await requireTeacherPage(`/me/courses/${slug}`);
  const client = await createUserClient({ readOnly: true });
  const viewable = await getViewableCourse(client, slug);
  if (!viewable) {
    if (!teacher) return <NotTeacher />;
    notFound();
  }
  const { course, role, canManage } = viewable;
  const [days, blocks, info, roster, team] = await Promise.all([listDays(client, course.id), listBlocks(client, course.id), getNote(client, course.id, null), getRoster(client, course.id), listTeam(client, course.id)]);
  const tab: Tab = openBlock ? 'blocks' : TABS.some((t) => t.id === tabParam) ? (tabParam as Tab) : 'days';
  const projects = tab === 'projects' || tab === 'week' ? await listManagedProjects(client, course.id) : null;
  const assistants = team.filter((m) => m.role === 'assistant').length;
  const managers = team.filter((m) => m.role === 'manager').length;
  const today = seoulToday(clock());
  const { focus, upcoming, past } = splitDays(days, today);
  const suggest = nextSuggestedDay(days.map((d) => d.day), course.starts_on ?? null, today);
  const site = process.env.NEXT_PUBLIC_SITE_URL || 'http://127.0.0.1:3311';
  const shareUrl = courseShareUrl(site, course);
  const period = periodText(course.starts_on, course.ends_on);
  const firstStep = canManage && Boolean(justMade) && days.length === 0;

  return (
    <PageContainer className="py-16">
      <Link href={canManage ? '/me/courses' : '/me'} className="text-sm text-mute hover:text-mocha">← {canManage ? '내 수업' : '마이페이지'}</Link>
      <p className="eyebrow mt-3">{course.org || 'COURSE'}</p>
      {canManage ? (
        <CourseTitleEdit title={course.title}>
          <MyCourseForm key={course.updated_at} course={course} />
        </CourseTitleEdit>
      ) : (
        <h1 className="mt-2 text-2xl font-bold text-ink">{course.title}</h1>
      )}
      {/* CLS-102 이 수업에서 내 역할 · 팀 구성 */}
      <p className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <RoleBadge role={role} />
        <span className="text-ink-soft">{roleNote(role)}</span>
        <Link href={`/me/courses/${course.slug}?tab=team`} className="text-xs text-mute underline-offset-2 hover:text-mocha hover:underline">
          팀 {1 + assistants + managers}명, 보조강사 {assistants}, 운영매니저 {managers}
        </Link>
      </p>
      <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm text-ink-soft">
        {period && <span>{period}</span>}
        <span>{VISIBILITIES[course.visibility]}</span>
        <span>차시 {days.length}개</span>
      </p>

      <section aria-labelledby="student-link" className="mt-6 rounded-2xl border border-line-strong bg-paper px-5 py-4">
        <h2 id="student-link" className="text-sm font-bold text-ink">학생에게 보낼 링크</h2>
        {shareUrl ? (
          <p className="mt-2 break-all text-sm"><a href={shareUrl} className="text-mocha underline-offset-2 hover:underline">{shareUrl}</a></p>
        ) : (
          <p className="mt-2 text-sm text-ink-soft">지금은 「준비 중」이라 {canManage ? '나만' : '팀만'} 볼 수 있어요.{canManage && ' 자료를 채운 뒤 제목 옆 연필에서 공개 범위를 바꾸면 링크가 생겨요.'}</p>
        )}
        <Link href={`/courses/${course.slug}`} className="mt-3 inline-block rounded-full border border-line-strong px-3.5 py-1.5 text-sm font-medium text-ink hover:border-mocha hover:text-mocha">
          학생 화면으로 보기
        </Link>
      </section>

      {/* 수업을 막 만들었으면 다음 할 일(첫 차시 만들기)을 맨 앞에 보여 준다 (CLS-41) */}
      {firstStep && (
        <section aria-labelledby="first-day" className="mt-6 rounded-2xl border-2 border-mocha bg-mocha-tint px-5 py-5">
          <p className="text-xs font-bold text-mocha">수업을 만들었어요. 다음 단계</p>
          <h2 id="first-day" className="mt-1 text-lg font-bold text-ink">첫 차시 만들기</h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-soft">차시는 하루 수업이에요. 날짜를 고르면 그날의 교안, 실습, 갤러리를 넣는 차시 페이지로 바로 넘어가요.</p>
          <div className="mt-4"><AddDayForm slug={course.slug} suggest={suggest} /></div>
        </section>
      )}

      {/* 탭: 차시 · 수업 홈 칸 · 수업 정보 · 학생 정보 (CLS-101) */}
      <nav aria-label="수업 관리 탭" className="mt-8 flex flex-wrap gap-1 border-b border-line-strong">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={t.id === 'days' ? `/me/courses/${course.slug}` : `/me/courses/${course.slug}?tab=${t.id}`}
            aria-current={tab === t.id ? 'page' : undefined}
            className={`-mb-px rounded-t-xl border px-4 py-2 text-sm ${tab === t.id ? 'border-line-strong border-b-paper bg-paper font-bold text-ink' : 'border-transparent text-ink-soft hover:text-mocha'}`}
          >
            {t.label}
            {t.private && <span className="ml-1.5 text-[11px] font-normal text-mute">학생 X</span>}
          </Link>
        ))}
      </nav>

      {tab === 'days' && (
      <section aria-labelledby="days" className="mt-4 overflow-hidden rounded-2xl border border-line-strong bg-paper">
        <h2 id="days" className="border-b border-line bg-gardenia px-5 py-3 text-sm font-bold text-ink">차시 <span className="font-normal text-mute">— 하루 수업 하나가 차시 하나</span></h2>
        {days.length === 0 ? (
          <p className="px-5 py-5 text-sm leading-relaxed text-ink-soft">
            아직 차시가 없어요. {firstStep ? '위' : '아래'}에서 날짜를 고르면 교안, 실습가이드, 실습갤러리가 들어갈 차시 페이지가 생겨요.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {[focus, ...upcoming, ...past].filter((d) => d !== null).map((d) => (
              <li key={d.id}>
                <Link href={canManage ? `/me/courses/${course.slug}/d/${d.day}` : dayPath(course.slug, course.visibility === 'unlisted' ? course.access_key : null, d.day)} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3 hover:bg-gardenia">
                <span className="font-semibold tabular-nums text-ink">{d.title}</span>
                <span className="rounded-full bg-gardenia px-2 py-0.5 text-xs text-ink-soft">{DAY_KINDS[d.kind]}</span>
                {d === focus && <span className="rounded-full bg-mocha px-2 py-0.5 text-xs font-bold text-white">{d.day === today ? '오늘 수업' : d.day > today ? '다음 수업' : '최근 수업'}</span>}
                {d.live_code && <span className="rounded-full bg-ink px-2 py-0.5 text-xs font-bold text-white">🔴 실시간</span>}
                {!d.visible && <span className="text-xs text-mute">숨김</span>}
                {d.summary && <span className="min-w-0 basis-full text-sm text-ink-soft">{d.summary}</span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {canManage && !firstStep && (
          <div className="border-t border-line px-5 py-4">
            <AddDayForm slug={course.slug} suggest={suggest} />
          </div>
        )}
      </section>
      )}

      {tab === 'blocks' && (
      <section aria-labelledby="blocks" className="mt-4 overflow-hidden rounded-2xl border border-line-strong bg-paper">
        <h2 id="blocks" className="border-b border-line bg-gardenia px-5 py-3 text-sm font-bold text-ink">수업 홈 칸 <span className="font-normal text-mute">— 공지와 링크 묶음, 커리큘럼, 추가 학습자료</span></h2>
        {blocks.length === 0 ? (
          <p className="px-5 py-5 text-sm leading-relaxed text-ink-soft">
            노션 「학생 공유자료」 맨 위의 공지와 링크 칸이에요. 「📌 수업 공지」부터 만들어 강의장, 수업 시간, 출결 안내를 적어 보세요.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {blocks.map((b, i) => (
              <li key={b.id} id={`block-${b.id}`}>
                <details open={openBlock === b.id} className="group">
                  <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3 hover:bg-gardenia">
                    <span className="text-xs text-mute">{BLOCK_KINDS[b.kind]}</span>
                    <span className="min-w-0 flex-1 font-semibold text-ink">{b.title}</span>
                    {!b.visible && <span className="text-xs text-mute">숨김</span>}
                    {b.links.length > 0 && <span className="text-xs text-mute">링크 {b.links.length}</span>}
                    <span aria-hidden className="text-mute transition-transform group-open:rotate-90">›</span>
                  </summary>
                  <div className="border-t border-line bg-cream px-5 py-4">
                    {!canManage ? <MarkdownView body={b.body_md + (b.links.length ? '\n\n' + b.links.map((l) => `- [${l.label}](${l.url})`).join('\n') : '')} empty="내용이 없어요." /> : <>
                    <BlockForm key={b.updated_at} slug={course.slug} block={b} />
                    <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-3 text-xs">
                      {(['up', 'down'] as const).map((dir) => (
                        <form key={dir} action={moveBlockAction}>
                          <input type="hidden" name="slug" value={course.slug} />
                          <input type="hidden" name="id" value={b.id} />
                          <input type="hidden" name="dir" value={dir} />
                          <button disabled={dir === 'up' ? i === 0 : i === blocks.length - 1} className="rounded-full border border-line-strong px-3 py-1 text-ink-soft hover:border-mocha hover:text-mocha disabled:opacity-40">
                            {dir === 'up' ? '↑ 위로' : '↓ 아래로'}
                          </button>
                        </form>
                      ))}
                      <form action={removeBlock} className="ml-auto">
                        <input type="hidden" name="slug" value={course.slug} />
                        <input type="hidden" name="id" value={b.id} />
                        <button className="text-mute hover:text-mocha-deep">이 칸 지우기</button>
                      </form>
                    </div>
                    </>}
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
        {canManage && (
          <div className="border-t border-line px-5 py-4">
            <AddBlockForm slug={course.slug} />
          </div>
        )}
      </section>
      )}

      {/* 팀 프로젝트 기간과 팀 페이지 (CLS-21) */}
      {tab === 'projects' && (
        <section className="mt-4 overflow-hidden rounded-2xl border border-line-strong bg-paper">
          <div className="border-b border-line px-5 py-3">
            <h2 className="text-sm font-bold text-ink">팀 프로젝트</h2>
            <p className="mt-0.5 text-xs text-mute">기간을 열면 학생이 그 기간의 팀을 만들고 팀 페이지를 같이 써요. 기간마다 팀을 새로 정할 수 있어요. 팀 글은 그 팀과 강사, 이 수업 운영자만 봐요.</p>
          </div>
          {projects ? <ProjectsPanel slug={course.slug} projects={projects} canManage={canManage} docCount={TEAM_STAGES.reduce((n, s) => n + s.docs.length, 0)} /> : <p role="alert" className="px-5 py-5 text-sm text-ink-soft">팀 프로젝트를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>}
        </section>
      )}

      {tab === 'info' && (
        <section className="mt-4 overflow-hidden rounded-2xl border border-line-strong bg-paper">
          {!canManage ? <ReadPanel heading="수업 정보" body={info} /> : <PencilPanel
            heading="수업 정보"
            hint="강의장, 매니저, 소통 채널, 제출 규칙처럼 운영에 필요한 것. 학생에게는 안 보이고, 이 수업 팀이 같이 봐요."
            startOpen={!info.trim()}
            view={<MarkdownView body={info} empty="아직 적은 내용이 없어요. 연필을 눌러 적어 보세요." />}
          >
            <NoteForm slug={course.slug} dayId={null} body={info} rows={14} placeholder={'예)\n- 매니저: 이름, 연락 방법\n- 소통: 디스코드 채널\n- 제출: 이름_Day번호.zip, 당일 마감'} />
          </PencilPanel>}
        </section>
      )}

      {tab === 'students' && (
        <section className="mt-4 overflow-hidden rounded-2xl border border-line-strong bg-paper">
          {!canManage ? <ReadPanel heading="학생 정보" body={roster} /> : <PencilPanel
            heading="학생 정보"
            hint="조, 이름, 배경, 관심사. 학생에게는 안 보이고, 이 수업 팀(보조강사와 운영매니저)과 관리자가 봐요. 마크다운 표로 적으면 표로 보여요."
            startOpen={!roster.trim()}
            view={<MarkdownView body={roster} empty="아직 학생 정보가 없어요. 연필을 눌러 표로 적어 보세요." />}
          >
            <RosterForm slug={course.slug} body={roster} />
          </PencilPanel>}
        </section>
      )}

      {/* 주차별 개인, 팀 참여 랭킹 (CLS-147) */}
      {tab === 'week' && (
        <section className="mt-4 overflow-hidden rounded-2xl border border-line-strong bg-paper">
          <div className="border-b border-line px-5 py-3">
            <h2 className="text-sm font-bold text-ink">주간 참여 랭킹</h2>
            <p className="mt-0.5 text-xs text-mute">그 주 실시간 수업의 참여 점수(퀴즈, 설문, 실습 체크, 결과물)를 모두 더해요. 같은 날 수업을 다시 열었으면 두 번 모두 더해요.</p>
          </div>
          <WeekRanking client={client} course={course} days={days} roster={roster} projects={projects ?? []} chosen={typeof week === 'string' ? week : null} />
        </section>
      )}

      {tab === 'participation' && (
        <section className="mt-4 overflow-hidden rounded-2xl border border-line-strong bg-paper">
          <div className="border-b border-line px-5 py-3">
            <h2 className="text-sm font-bold text-ink">수업 참여 현황</h2>
            <p className="mt-0.5 text-xs text-mute">날짜별 퀴즈 응답, 실습 제출, 복습 풀이와, 실시간 수업마다 참여 인원, 학생별 참여, 실습 결과물, 채팅. 보기 전용이에요.</p>
          </div>
          <CourseParticipation client={client} courseId={course.id} />
        </section>
      )}

      {tab === 'chat' && (
        <section className="mt-4 overflow-hidden rounded-2xl border border-line-strong bg-paper">
          <div className="border-b border-line px-5 py-3">
            <h2 className="text-sm font-bold text-ink">수업 채팅 기록</h2>
            <p className="mt-0.5 text-xs text-mute">실시간 수업 채팅을 날짜별로 시간순으로 봐요. 수업 중이면 학생 화면에 들어가지 않아도 위 칸에서 바로 보여요. 주강사와 운영자만 봐요.</p>
          </div>
          <CourseChatArchive client={client} slug={course.slug} courseId={course.id} canManage={canManage} chosen={typeof chatDay === 'string' ? chatDay : null} today={today} />
        </section>
      )}

      {tab === 'team' && (
        <section className="mt-4 overflow-hidden rounded-2xl border border-line-strong bg-paper">
          <div className="border-b border-line px-5 py-3">
            <h2 className="text-sm font-bold text-ink">운영자와 수업 팀</h2>
            <p className="mt-0.5 text-xs text-mute">보조강사와 운영매니저는 이 페이지(차시, 수업 홈 칸, 수업 정보, 학생 정보, 참여 현황, 수업 채팅 기록)를 볼 수만 있어요. 고치기는 주강사만 해요.</p>
          </div>
          <ul className="divide-y divide-line">
            {team.map((m) => (
              <li key={m.userId} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3">
                <RoleBadge role={m.role} />
                <span className="font-semibold text-ink">{m.nickname ?? '이름 없음'}</span>
                {m.email && <span className="text-sm text-mute">{m.email}</span>}
                {canManage && m.role !== 'owner' && (
                  <form action={removeTeamMember} className="ml-auto">
                    <input type="hidden" name="slug" value={course.slug} />
                    <input type="hidden" name="user_id" value={m.userId} />
                    <button className="text-xs text-mute hover:text-mocha-deep">팀에서 빼기</button>
                  </form>
                )}
              </li>
            ))}
          </ul>
          {canManage && (
            <div className="border-t border-line px-5 py-4">
              <AddMemberForm slug={course.slug} />
              <p className="mt-2 text-xs text-mute">ClassFlow에 가입한 메일만 넣을 수 있어요. 같은 사람을 다른 역할로 다시 넣으면 역할이 바뀌어요.</p>
            </div>
          )}
        </section>
      )}
    </PageContainer>
  );
}

type Tab = 'days' | 'blocks' | 'projects' | 'info' | 'students' | 'week' | 'participation' | 'chat' | 'team';
const TABS: { id: Tab; label: string; private?: boolean }[] = [
  { id: 'days', label: '차시' },
  { id: 'blocks', label: '수업 홈 칸' },
  { id: 'projects', label: '팀 프로젝트' },
  { id: 'info', label: '수업 정보', private: true },
  { id: 'students', label: '학생 정보', private: true },
  { id: 'week', label: '주간 랭킹', private: true },
  { id: 'participation', label: '참여 현황', private: true },
  { id: 'chat', label: '수업 채팅 기록', private: true },
  { id: 'team', label: '운영자', private: true },
];

const ROLE_STYLE: Record<CourseRole, string> = {
  owner: 'bg-mocha text-white',
  assistant: 'bg-ink text-white',
  manager: 'bg-gardenia text-ink border border-line-strong',
  admin: 'bg-cream text-ink-soft border border-line-strong',
};

function RoleBadge({ role }: { role: CourseRole }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${ROLE_STYLE[role]}`}>{ROLE_LABEL[role]}</span>;
}

function roleNote(role: CourseRole): string {
  if (role === 'owner') return '이 수업의 주강사예요. 모든 칸을 고칠 수 있어요.';
  if (role === 'admin') return '관리자로 보고 있어요.';
  return `이 수업에 ${ROLE_LABEL[role]}로 함께하고 있어요. 볼 수만 있어요.`;
}

/** 팀원용 보기 전용 칸 */
function ReadPanel({ heading, body }: { heading: string; body: string }) {
  return (
    <div>
      <h2 className="border-b border-line px-5 py-3 text-sm font-bold text-ink">{heading}</h2>
      <div className="px-5 py-4"><MarkdownView body={body} empty="아직 적은 내용이 없어요." /></div>
    </div>
  );
}

/** 강사만 보는 글(수업 정보 · 학생 정보). 마크다운 표는 표로 */
function MarkdownView({ body, empty }: { body: string; empty: string }) {
  if (!body.trim()) return <p className="text-sm text-mute">{empty}</p>;
  return (
    <div className="guide-markdown overflow-x-auto text-[15px] leading-relaxed text-ink">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{body}</ReactMarkdown>
    </div>
  );
}

function clock() {
  return Date.now();
}

/** 「차시 추가」 날짜 기본값: 마지막 차시 다음 날 → 없으면 수업 시작일 → 없으면 오늘 */
function nextSuggestedDay(days: string[], startsOn: string | null, today: string): string {
  const last = [...days].sort().at(-1);
  if (!last) return startsOn ?? today;
  const d = new Date(`${last}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
