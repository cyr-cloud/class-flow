'use client';
// 차시 추가·편집, 차시 실습 붙이기, 강사 메모, 수업 홈 칸 폼 (CLS-03·05·08·10·12·18)
import { useActionState } from 'react';
import { BLOCK_BODY_MAX, BLOCK_KINDS, BLOCK_LINKS_MAX, DAY_KINDS, EDITABLE_BLOCK_KINDS, linksToText, NOTE_MAX, ROSTER_MAX, type ClassDay, type CourseBlock } from '@/lib/course/days';
import { TeacherDeckUpload } from './TeacherDeckUpload';
import { addBlock, addDay, addLessonToDay, saveBlock, saveCourseRoster, saveDay, saveDayNote, type DayFormState } from './dayActions';

const inputClass =
  'mt-1.5 w-full rounded-xl border border-line-strong bg-paper px-3.5 py-2.5 text-sm text-ink outline-none focus:border-mocha disabled:opacity-60';
const primary = 'rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-mocha-deep disabled:opacity-50';

function Field({ label, name, error, hint, children }: { label: string; name: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium text-ink">{label}</label>
      {children}
      {error ? <p className="mt-1 text-xs text-mocha-deep">{error}</p> : hint ? <p className="mt-1 text-xs text-mute">{hint}</p> : null}
    </div>
  );
}

function Status({ state }: { state: DayFormState }) {
  return state.message ? <p role="status" className={`text-sm ${state.saved ? 'text-tendril' : 'text-mocha-deep'}`}>{state.message}</p> : null;
}

/** 수업 페이지: 날짜만 고르면 차시 페이지가 생긴다 */
export function AddDayForm({ slug, suggest }: { slug: string; suggest: string }) {
  const [state, action, pending] = useActionState(addDay, {});
  const e = state.errors ?? {};
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-[10rem_8rem_1fr_auto] sm:items-end">
      <input type="hidden" name="slug" value={slug} />
      <Field label="날짜" name="new-day" error={e.day}>
        <input id="new-day" name="day" type="date" required defaultValue={suggest} className={inputClass} />
      </Field>
      <Field label="종류" name="new-kind" error={e.kind}>
        <select id="new-kind" name="kind" defaultValue="class" className={inputClass}>
          {Object.entries(DAY_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </Field>
      <Field label="주제 (비워도 돼요)" name="new-summary" error={e.summary}>
        <input id="new-summary" name="summary" maxLength={200} placeholder="예: 생성형 AI 이해 · 프롬프트 기초" className={inputClass} />
      </Field>
      <button disabled={pending} className={`${primary} sm:mb-0.5`}>{pending ? '만드는 중…' : '+ 차시 추가'}</button>
      <div className="sm:col-span-4"><Status state={state} /></div>
    </form>
  );
}

/** 차시 편집: 노션 날짜 페이지 맨 위(교안 PDF)와 추가 자료 */
export function DayForm({ slug, day }: { slug: string; day: ClassDay }) {
  const [state, action, pending] = useActionState(saveDay, {});
  const e = state.errors ?? {};
  return (
    <form action={action} className="grid gap-5">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="id" value={day.id} />
      <input type="hidden" name="before" value={day.day} />
      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="날짜" name="day" error={e.day}>
          <input id="day" name="day" type="date" required defaultValue={day.day} className={inputClass} />
        </Field>
        <Field label="시간" name="time_text" error={e.time_text} hint="예: 09:00~18:00">
          <input id="time_text" name="time_text" maxLength={40} defaultValue={day.time_text} className={inputClass} />
        </Field>
        <Field label="종류" name="kind" error={e.kind}>
          <select id="kind" name="kind" defaultValue={day.kind} className={inputClass}>
            {Object.entries(DAY_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Field>
      </div>
      <Field label="제목" name="title" error={e.title} hint="비우면 노션처럼 「26.11.03.Tue」 모양으로 정해져요.">
        <input id="title" name="title" maxLength={60} defaultValue={day.title} className={inputClass} />
      </Field>
      <Field label="주제" name="summary" error={e.summary}>
        <input id="summary" name="summary" maxLength={200} defaultValue={day.summary} className={inputClass} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="교안 주소 (PDF · 구글 드라이브 · 슬라이드)" name="deck_url" error={e.deck_url} hint="학생 차시 페이지 맨 위에 나와요. 파일 올리기는 다음 작업(CLS-11).">
          <input id="deck_url" name="deck_url" type="url" maxLength={2000} placeholder="https://" defaultValue={day.deck_url ?? ''} className={inputClass} />
        </Field>
        <Field label="교안 이름" name="deck_name" error={e.deck_name} hint="예: 3주차 Day1 교안.pdf">
          <input id="deck_name" name="deck_name" maxLength={120} defaultValue={day.deck_name ?? ''} className={inputClass} />
        </Field>
      </div>
      <Field label="웹교안 주소" name="html_url" error={e.html_url} hint="움직이는 교안은 /lectures/교안이름/ 으로 넣으면 실시간 수업 슬라이드 자리에 바로 떠요. 다른 사이트 교안은 https:// 주소.">
        <input id="html_url" name="html_url" type="text" maxLength={2000} placeholder="/lectures/교안이름/ 또는 https://" defaultValue={day.html_url ?? ''} className={inputClass} />
      </Field>
      <TeacherDeckUpload slug={slug} day={day.day} />
      <Field label="추가 자료" name="extras" error={e.extras} hint="한 줄에 하나씩 「이름 | https://주소」. 20줄까지.">
        <textarea id="extras" name="extras" rows={4} defaultValue={linksToText(day.extras)} placeholder={'실습 데이터 | https://drive.google.com/...\n참고 영상 | https://youtu.be/...'} className={inputClass} />
      </Field>
      <label className="flex items-center gap-2 text-sm text-ink">
        <input type="checkbox" name="visible" defaultChecked={day.visible} className="h-4 w-4 accent-mocha" />
        학생에게 보이기 <span className="text-xs text-mute">(끄면 나만 봐요)</span>
      </label>
      <div className="flex items-center gap-4">
        <button disabled={pending} className={primary}>{pending ? '저장 중…' : '차시 저장'}</button>
        <Status state={state} />
      </div>
    </form>
  );
}

/** 차시에 실습 새로 붙이기 — 노션 「📝 실습가이드 M41~」 한 줄 */
export function DayLessonForm({ slug, dayId, day }: { slug: string; dayId: string; day: string }) {
  const [state, action, pending] = useActionState(addLessonToDay, {});
  const e = state.errors ?? {};
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-[7rem_1fr_auto] sm:items-end">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="day_id" value={dayId} />
      <input type="hidden" name="day" value={day} />
      <Field label="번호" name="lesson-code" error={e.code}>
        <input id="lesson-code" name="code" maxLength={12} placeholder="M41" className={inputClass} />
      </Field>
      <Field label="실습 이름" name="lesson-title" error={e.title}>
        <input id="lesson-title" name="title" required maxLength={80} placeholder="예: ChatGPT로 업무 메일 다듬기" className={inputClass} />
      </Field>
      <button disabled={pending} className={`${primary} sm:mb-0.5`}>{pending ? '붙이는 중…' : '+ 실습 붙이기'}</button>
      <div className="sm:col-span-3"><Status state={state} /></div>
    </form>
  );
}

/** 강사 메모 — 학생 화면에는 나오지 않는다 */
export function NoteForm({ slug, dayId, day, body, placeholder = '수업 흐름, 시간 배분, 학생 질문 메모 — 나만 봐요.', rows = 6 }: { slug: string; dayId: string | null; day?: string; body: string; placeholder?: string; rows?: number }) {
  const [state, action, pending] = useActionState(saveDayNote, {});
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="slug" value={slug} />
      {dayId && <input type="hidden" name="day_id" value={dayId} />}
      {day && <input type="hidden" name="day" value={day} />}
      <label htmlFor="note" className="sr-only">강사 메모</label>
      <textarea id="note" name="body" rows={rows} maxLength={NOTE_MAX} defaultValue={body} placeholder={placeholder} className={inputClass} />
      <div className="flex items-center gap-4">
        <button disabled={pending} className={primary}>{pending ? '저장 중…' : '메모 저장'}</button>
        <Status state={state} />
      </div>
    </form>
  );
}

/** 학생 정보 탭 (CLS-101) — 학생 화면에는 나오지 않는다. 마크다운 표로 적으면 표로 보인다 */
export function RosterForm({ slug, body }: { slug: string; body: string }) {
  const [state, action, pending] = useActionState(saveCourseRoster, {});
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="slug" value={slug} />
      <label htmlFor="roster" className="sr-only">학생 정보</label>
      <textarea
        id="roster"
        name="body"
        rows={16}
        maxLength={ROSTER_MAX}
        defaultValue={body}
        placeholder={'| 조 | 이름 | 배경 | 만들고 싶은 앱 |\n|---|---|---|---|\n| 1조 | 홍길동 | 기획 3년 | 회의록 정리 앱 |'}
        className={`${inputClass} font-mono text-[13px]`}
      />
      <div className="flex items-center gap-4">
        <button disabled={pending} className={primary}>{pending ? '저장 중…' : '학생 정보 저장'}</button>
        <Status state={state} />
      </div>
    </form>
  );
}

/** 칸마다 쓰는 법 안내 (노션 「학생 공유자료」 콜아웃과 같은 쓰임) */
const BLOCK_HINTS: Record<(typeof EDITABLE_BLOCK_KINDS)[number], string> = {
  notice: '강의장 · 수업 시간 · 점심 · 예외 날짜 · 출결 안내 · 슬랙/LMS 링크. 학생 수업 홈 맨 위에 펼쳐져 보여요.',
  links: '팀플 링크처럼 묶음 제목을 정하고 링크를 모아요. 학생 화면에서는 접혀 있고 누르면 펼쳐져요.',
  materials: '수업 전체에서 쓰는 수업자료 모음.',
  curriculum: '전체 커리큘럼 · 주차별 흐름. 글이나 링크로.',
  extra: '복습 · 심화용 추가 학습자료.',
  project: '프로젝트 기간 · 지켜 줄 것 · 제출물 안내.',
};

/** 수업 홈 칸 추가: 종류(+제목)만 고르면 만들고, 만든 칸이 펼쳐진다 */
export function AddBlockForm({ slug }: { slug: string }) {
  const [state, action, pending] = useActionState(addBlock, {});
  const e = state.errors ?? {};
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-[11rem_1fr_auto] sm:items-end">
      <input type="hidden" name="slug" value={slug} />
      <Field label="칸 종류" name="new-block-kind" error={e.kind}>
        <select id="new-block-kind" name="kind" defaultValue="notice" className={inputClass}>
          {EDITABLE_BLOCK_KINDS.map((k) => <option key={k} value={k}>{BLOCK_KINDS[k]}</option>)}
        </select>
      </Field>
      <Field label="제목 (비우면 종류 이름)" name="new-block-title" error={e.title}>
        <input id="new-block-title" name="title" maxLength={60} placeholder="예: 팀 프로젝트 링크" className={inputClass} />
      </Field>
      <button disabled={pending} className={`${primary} sm:mb-0.5`}>{pending ? '만드는 중…' : '+ 칸 추가'}</button>
      <div className="sm:col-span-3"><Status state={state} /></div>
    </form>
  );
}

/** 수업 홈 칸 고치기: 제목 · 내용(마크다운) · 링크 · 보이기 */
export function BlockForm({ slug, block }: { slug: string; block: CourseBlock }) {
  const [state, action, pending] = useActionState(saveBlock, {});
  const e = state.errors ?? {};
  const id = block.id;
  const hint = (BLOCK_HINTS as Record<string, string>)[block.kind] ?? '';
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="kind" value={block.kind} />
      {hint && <p className="text-xs text-mute">{hint}</p>}
      <Field label="제목" name={`title-${id}`} error={e.title}>
        <input id={`title-${id}`} name="title" maxLength={60} defaultValue={block.title} className={inputClass} />
      </Field>
      <Field label="내용 (마크다운)" name={`body-${id}`} error={e.body_md} hint="**굵게**, - 목록, [이름](https://주소) 를 쓸 수 있어요.">
        <textarea id={`body-${id}`} name="body_md" rows={6} maxLength={BLOCK_BODY_MAX} defaultValue={block.body_md} className={inputClass} />
      </Field>
      <Field label="링크" name={`links-${id}`} error={e.links} hint={`한 줄에 하나씩 「이름 | https://주소」. ${BLOCK_LINKS_MAX}줄까지.`}>
        <textarea id={`links-${id}`} name="links" rows={4} defaultValue={linksToText(block.links)} placeholder={'ERD 도구 | https://dbdiagram.io\n색 고르기 | https://coolors.co'} className={inputClass} />
      </Field>
      <label className="flex items-center gap-2 text-sm text-ink">
        <input type="checkbox" name="visible" defaultChecked={block.visible} className="h-4 w-4 accent-mocha" />
        학생에게 보이기 <span className="text-xs text-mute">(끄면 나만 봐요)</span>
      </label>
      <div className="flex items-center gap-4">
        <button disabled={pending} className={primary}>{pending ? '저장 중…' : '칸 저장'}</button>
        <Status state={state} />
      </div>
    </form>
  );
}
