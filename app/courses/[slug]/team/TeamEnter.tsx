'use client';
// 팀 만들기와 참여 코드로 들어가기 (CLS-21)
import { useActionState, useState } from 'react';
import { enterTeam } from './actions';

const input = 'mt-1.5 w-full rounded-xl border border-line-strong bg-paper px-3.5 py-2.5 text-[15px] text-ink outline-none focus:border-mocha';

export default function TeamEnter({ slug, accessKey, project }: { slug: string; accessKey: string | null; project: string }) {
  const [state, action, pending] = useActionState(enterTeam, {});
  const [mode, setMode] = useState<'new' | 'join'>('new');
  const tab = (on: boolean) => `rounded-full border px-4 py-2 text-sm font-medium ${on ? 'border-ink bg-ink text-white' : 'border-line-strong text-ink'}`;
  const id = (name: string) => `${name}-${project}`;
  return (
    <form action={action} className="mt-4 rounded-2xl border border-line-strong px-5 py-5">
      <input type="hidden" name="slug" value={slug} /><input type="hidden" name="key" value={accessKey ?? ''} />
      <input type="hidden" name="project" value={project} /><input type="hidden" name="mode" value={mode} />
      <div role="group" aria-label="팀에 들어가는 방법" className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={mode === 'new'} onClick={() => setMode('new')} className={tab(mode === 'new')}>새 팀 만들기</button>
        <button type="button" aria-pressed={mode === 'join'} onClick={() => setMode('join')} className={tab(mode === 'join')}>참여 코드로 들어가기</button>
      </div>
      <p className="mt-3 break-keep text-sm text-ink-soft">{mode === 'new' ? '팀에서 한 명만 만들어요. 만들면 팀원에게 알려 줄 참여 코드가 나와요.' : '팀을 만든 사람에게 받은 여섯 글자를 적어요.'}</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {mode === 'new'
          ? <label htmlFor={id('name')} className="text-sm font-medium text-ink">팀 이름<input id={id('name')} name="name" required maxLength={40} placeholder="예: 1팀 달빛상회" className={input} /></label>
          : <label htmlFor={id('code')} className="text-sm font-medium text-ink">참여 코드<input id={id('code')} name="code" required maxLength={10} autoComplete="off" placeholder="예: AB2CD3" className={`${input} uppercase tracking-widest`} /></label>}
        <label htmlFor={id('member')} className="text-sm font-medium text-ink">내 이름<input id={id('member')} name="member" required maxLength={30} placeholder="수업에서 쓰는 이름" className={input} /></label>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button disabled={pending} className="rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-white hover:bg-mocha-deep disabled:opacity-50">{pending ? '저장 중…' : mode === 'new' ? '팀 만들기' : '들어가기'}</button>
        {state.message && <p role="alert" className="text-sm text-mocha-deep">{state.message}</p>}
      </div>
    </form>
  );
}
