'use client';
// 강사 수업 만들기·고치기 폼 (CLS-02)
import { useActionState, useState } from 'react';
import { VISIBILITIES, suggestSlug, type Course } from '@/lib/course/model';
import { saveMyCourse } from './actions';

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

export function MyCourseForm({ course }: { course?: Course }) {
  const [state, action, pending] = useActionState(saveMyCourse, {});
  const [slug, setSlug] = useState(course?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(!!course);
  const e = state.errors ?? {};
  return (
    <form action={action} className="grid gap-5">
      {course && <input type="hidden" name="id" value={course.id} />}
      <Field label="수업 이름" name="title" error={e.title} hint="예: 새싹 2기 AX 플래너, AI 프로덕트 매니저 1회차">
        <input
          id="title" name="title" required maxLength={80} defaultValue={course?.title} className={inputClass}
          onChange={(ev) => { if (!slugTouched) setSlug(suggestSlug(ev.target.value)); }}
        />
      </Field>
      <Field label="주소" name="slug" error={e.slug} hint={`/courses/${slug || '주소'} — 영문 소문자, 숫자, 하이픈. 학생에게 링크를 보낸 뒤에는 바꾸지 않는 게 좋아요.`}>
        <input
          id="slug" name="slug" required maxLength={60} value={slug} pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="sesac-ax-planner-2" className={inputClass}
          onChange={(ev) => { setSlugTouched(true); setSlug(ev.target.value.toLowerCase()); }}
        />
      </Field>
      <Field label="기관" name="org" error={e.org} hint="비워도 돼요. 예: 업스테이지, 멀티캠퍼스">
        <input id="org" name="org" maxLength={60} defaultValue={course?.org ?? ''} className={inputClass} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="시작일" name="starts_on" error={e.starts_on}>
          <input id="starts_on" name="starts_on" type="date" defaultValue={course?.starts_on ?? ''} className={inputClass} />
        </Field>
        <Field label="종료일" name="ends_on" error={e.ends_on}>
          <input id="ends_on" name="ends_on" type="date" defaultValue={course?.ends_on ?? ''} className={inputClass} />
        </Field>
      </div>
      <Field label="공개 범위" name="visibility" error={e.visibility} hint="국비와 기업 수업은 「링크 있는 사람만」을 권해요. 링크를 받은 수강생만 열 수 있어요.">
        <select id="visibility" name="visibility" defaultValue={course?.visibility ?? 'draft'} className={inputClass}>
          {Object.entries(VISIBILITIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </Field>
      <div className="flex items-center gap-4">
        <button disabled={pending} className={primary}>{pending ? '저장 중…' : course ? '수업 저장' : '수업 만들기'}</button>
        {state.message && <p role="status" className={`text-sm ${state.saved ? 'text-tendril' : 'text-mocha-deep'}`}>{state.message}</p>}
      </div>
    </form>
  );
}
