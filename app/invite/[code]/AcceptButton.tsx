'use client';
import Link from 'next/link';
import { useState, useTransition } from 'react';
import { acceptInvite, type InviteResult } from './actions';

export default function AcceptButton({ code, amount }: { code: string; amount: number }) {
  const [result, setResult] = useState<InviteResult | null>(null);
  const [pending, start] = useTransition();
  if (result?.ok) return (
    <div role="status" className="mt-8 rounded-2xl border border-line bg-cream px-5 py-6 text-center">
      <p className="text-lg font-bold text-ink">발자국 {result.amount?.toLocaleString()}개를 받았어요!</p>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">이제 파이썬 첫 문제부터 풀어 볼까요? 빈칸만 채우면 돼요.</p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <Link href="/practice" className="rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white hover:bg-mocha-deep">배움 오솔길에서 시작하기</Link>
        <Link href="/me" className="rounded-xl border border-line-strong px-5 py-3 text-sm text-ink hover:border-mocha">내 캐릭터 만나기</Link>
      </div>
    </div>
  );
  return (
    <div className="mt-8">
      <button type="button" disabled={pending} onClick={() => start(async () => setResult(await acceptInvite(code).catch(() => ({ ok: false, message: '받지 못했어요. 잠시 뒤 다시 눌러 주세요.' }))))}
        className="w-full rounded-xl bg-ink px-5 py-4 font-semibold text-white hover:bg-mocha-deep disabled:opacity-50">{pending ? '받는 중' : `발자국 ${amount.toLocaleString()}개 받기`}</button>
      {result && <p role="alert" className="mt-3 text-center text-sm text-mocha-deep">{result.message}</p>}
    </div>
  );
}
