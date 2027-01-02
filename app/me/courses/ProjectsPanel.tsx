'use client';
// 수업 관리 「팀 프로젝트」 탭 (CLS-21): 기간 열기와 팀별 진행 보기
import Link from 'next/link';
import { useActionState } from 'react';
import { periodLabel, teamIconSrc, teamPath, type CourseProject, type ManagedProject } from '@/lib/course/teamPages';
import { removeProject, removeProjectTeam, saveProject, type ProjectState } from './projectActions';

const input = 'mt-1.5 w-full rounded-xl border border-line-strong bg-paper px-3.5 py-2.5 text-sm text-ink outline-none focus:border-mocha';

function ProjectForm({ slug, project }: { slug: string; project?: CourseProject }) {
  const [state, action, pending] = useActionState<ProjectState, FormData>(saveProject, {});
  const id = (n: string) => `${n}-${project?.id ?? 'new'}`;
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-[1fr_10rem_10rem]">
      <input type="hidden" name="slug" value={slug} />{project && <input type="hidden" name="id" value={project.id} />}
      <label htmlFor={id('title')} className="text-sm font-medium text-ink">기간 이름<input id={id('title')} name="title" required maxLength={60} defaultValue={project?.title} placeholder="예: 중간 프로젝트" className={input} /></label>
      <label htmlFor={id('from')} className="text-sm font-medium text-ink">시작하는 날<input id={id('from')} name="starts_on" type="date" required defaultValue={project?.starts_on} className={input} /></label>
      <label htmlFor={id('to')} className="text-sm font-medium text-ink">끝나는 날<input id={id('to')} name="ends_on" type="date" required defaultValue={project?.ends_on} className={input} /></label>
      <label htmlFor={id('guide')} className="text-sm font-medium text-ink sm:col-span-3">학생 안내 (비워도 돼요)<textarea id={id('guide')} name="guide_md" rows={4} maxLength={5000} defaultValue={project?.guide_md} placeholder={'- 제출: 팀 페이지와 최종 발표자료\n- 멘토링: 날짜와 시간\n- 꼭 쓸 문서: 서비스 기획서'} className={input} /></label>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-3">
        <button disabled={pending} className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white hover:bg-mocha-deep disabled:opacity-50">{pending ? '저장 중…' : project ? '저장' : '기간 열기'}</button>
        {state.message && <p role="status" className={`text-sm ${state.saved ? 'text-tendril' : 'text-mocha-deep'}`}>{state.message}</p>}
      </div>
    </form>
  );
}

const day = (d: string) => `${Number(d.slice(5, 7))}월 ${Number(d.slice(8, 10))}일`;

export default function ProjectsPanel({ slug, projects, canManage, docCount }: { slug: string; projects: ManagedProject[]; canManage: boolean; docCount: number }) {
  const ask = (text: string) => (e: React.FormEvent) => { if (!confirm(text)) e.preventDefault(); };
  return (
    <div className="grid gap-5 px-5 py-5">
      {projects.length === 0 && <p className="text-sm text-ink-soft">아직 연 기간이 없어요. 기간을 열면 학생 과정 화면에 「팀 프로젝트」가 생기고, 학생이 팀을 만들어요.</p>}
      {projects.map((p) => (
        <section key={p.id} aria-labelledby={`mp-${p.id}`} className="rounded-2xl border border-line px-4 py-4">
          <h3 id={`mp-${p.id}`} className="font-bold text-ink">{p.title} <span className="ml-1 text-sm font-normal tabular-nums text-ink-soft">{periodLabel(p)}, 팀 {p.teams.length}개</span></h3>
          {p.teams.length === 0 ? <p className="mt-2 text-sm text-mute">아직 만든 팀이 없어요.</p> : (
            <ul className="mt-3 grid gap-2">
              {p.teams.map((t) => (
                <li key={t.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-cream px-4 py-3">
                  <img src={teamIconSrc(t)} alt="" width={160} height={160} className="h-12 w-12 shrink-0 rounded-xl object-cover" />
                  <div className="min-w-0 flex-1 basis-56">
                    <p className="font-semibold text-ink">{t.name} <span className="ml-1 text-xs font-normal text-mute">참여 코드 {t.join_code}</span></p>
                    <p className="mt-0.5 break-keep text-sm text-ink-soft">{t.members.length ? t.members.join(', ') : '팀원이 모두 나갔어요'}</p>
                  </div>
                  <p className="text-sm tabular-nums text-ink-soft">산출물 {t.docs}/{docCount}, {t.lastDaily ? `보고서 ${day(t.lastDaily)}` : '보고서 없음'}</p>
                  <Link href={teamPath(slug, null, t.id)} className="rounded-full border border-line-strong px-4 py-1.5 text-sm font-medium text-ink hover:border-mocha hover:text-mocha">팀 페이지 보기</Link>
                  {canManage && (
                    <form action={removeProjectTeam} onSubmit={ask(`「${t.name}」 팀과 팀이 쓴 글을 모두 지울까요? 되돌릴 수 없어요.`)}>
                      <input type="hidden" name="slug" value={slug} /><input type="hidden" name="project" value={p.id} /><input type="hidden" name="id" value={t.id} />
                      <button className="text-xs text-mute hover:text-mocha-deep">팀 지우기</button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          )}
          {canManage && (
            <details className="mt-4 text-sm"><summary className="cursor-pointer text-mocha">기간과 안내 고치기</summary>
              <div className="mt-3"><ProjectForm key={`${p.title}${p.starts_on}${p.ends_on}`} slug={slug} project={p} /></div>
              <form action={removeProject} onSubmit={ask(`「${p.title}」 기간을 지울까요? 팀 ${p.teams.length}개와 팀이 쓴 글이 모두 지워지고 되돌릴 수 없어요.`)} className="mt-4 border-t border-line pt-3">
                <input type="hidden" name="slug" value={slug} /><input type="hidden" name="id" value={p.id} />
                <button className="text-xs text-mute hover:text-mocha-deep">이 기간 지우기</button>
              </form>
            </details>
          )}
        </section>
      ))}
      {canManage && <section aria-labelledby="new-project" className="rounded-2xl border border-line-strong px-4 py-4"><h3 id="new-project" className="mb-3 font-bold text-ink">새 기간 열기</h3><ProjectForm key={projects.length} slug={slug} /></section>}
    </div>
  );
}
