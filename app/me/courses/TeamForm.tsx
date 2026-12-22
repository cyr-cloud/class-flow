'use client';
// CLS-102 수업 팀원 추가 폼(메일 + 역할). 주강사 · 관리자 화면에만 나온다.
import { useActionState } from 'react';
import { MEMBER_ROLES, ROLE_LABEL } from '@/lib/course/team';
import { addTeamMember, type TeamFormState } from './teamActions';

const input = 'mt-1.5 w-full rounded-xl border border-line-strong bg-paper px-3.5 py-2.5 text-sm text-ink outline-none focus:border-mocha';

export function AddMemberForm({ slug }: { slug: string }) {
  const [state, action, pending] = useActionState<TeamFormState, FormData>(addTeamMember, {});
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-[1fr_10rem_auto] sm:items-end">
      <input type="hidden" name="slug" value={slug} />
      <div>
        <label htmlFor="team-email" className="block text-sm font-medium text-ink">가입한 메일</label>
        <input id="team-email" name="email" type="email" required maxLength={254} autoComplete="off" placeholder="name@example.com" className={input} />
      </div>
      <div>
        <label htmlFor="team-role" className="block text-sm font-medium text-ink">역할</label>
        <select id="team-role" name="role" defaultValue="manager" className={input}>
          {MEMBER_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
        </select>
      </div>
      <button disabled={pending} className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white hover:bg-mocha-deep disabled:opacity-50 sm:mb-0.5">{pending ? '추가 중…' : '+ 팀원 추가'}</button>
      {state.message && <p role="status" className={`text-sm sm:col-span-3 ${state.saved ? 'text-tendril' : 'text-mocha-deep'}`}>{state.message}</p>}
    </form>
  );
}
