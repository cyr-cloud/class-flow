'use client';
// 내 결과물을 유코의 아지트에 보일지 정한다 (GAL-10). 거두면 바로 빠진다.
import { useState, useTransition } from 'react';
import { setMyShowcase } from '@/app/courses/actions';
import { SHOWCASE_LABEL, type ShowcaseState } from '@/lib/azit/model';

export default function ShowcaseToggle({ postId, initial }: { postId: string; initial: ShowcaseState }) {
  const [state, setState] = useState(initial);
  const [message, setMessage] = useState('');
  const [pending, start] = useTransition();
  const change = (agree: boolean) => start(async () => {
    const r = await setMyShowcase({ postId, agree }).catch(() => null);
    if (r?.ok) { setState(r.state); setMessage(''); } else setMessage(r?.message ?? '바꾸지 못했어요. 다시 눌러 주세요.');
  });
  return (
    <section aria-label="유코의 아지트 공개" className="mt-6 rounded-2xl border border-line bg-cream px-5 py-4 text-sm">
      <p className="font-semibold text-ink">유코의 아지트 공개 상태: {SHOWCASE_LABEL[state]}</p>
      <p className="mt-1 leading-relaxed text-ink-soft">
        {state === 'off' ? '지금은 클래스플로우에서만 보여요. 공개를 신청하면 선생님이 확인한 뒤, 누구나 보는 유코의 아지트에 그림, 글, 닉네임이 나와요.'
          : state === 'declined' ? '클래스플로우에서는 그대로 보여요. 내용을 고치면 다시 확인해요.'
            : state === 'shown' ? '누구나 유코의 아지트에서 볼 수 있어요. 공개를 취소하면 1분 안에 사라지고, 클래스플로우에는 남아요.' : '확인이 끝나면 유코의 아지트에 나와요. 그 전에 취소할 수도 있어요.'}
      </p>
      <button type="button" disabled={pending} onClick={() => change(state === 'off')}
        className="mt-3 rounded-full border border-line-strong bg-paper px-4 py-2 text-ink hover:border-mocha hover:text-mocha disabled:opacity-40">
        {state === 'off' ? '유코의 아지트에도 공개 신청' : state === 'waiting' ? '공개 신청 취소' : state === 'shown' ? '아지트 공개 취소' : '신청 지우기'}
      </button>
      {message && <p role="alert" className="mt-2 text-mocha-deep">{message}</p>}
    </section>
  );
}
