"use client";

// 단원 이론 쪽 화면(PRAC-19). 열면 「읽음」으로 표시하고, 맨 아래 「첫 문제 풀기」로 단원 첫 문제에 이어 준다.

import Link from "next/link";
import { useEffect } from "react";
import GuideMarkdown from "@/components/lecture/GuideMarkdown";
import { markTheoryRead } from "@/lib/practice/theoryRead";

type Near = { href: string; title: string } | null;

export default function TheoryReader({ userId, readKey, title, unit, body, first, prev }: { userId: string; readKey: string; title: string; unit: string; body: string; first: Near; prev: Near }) {
  useEffect(() => { markTheoryRead(userId, readKey); }, [userId, readKey]);
  return (
    <main className="min-w-0 py-2">
      <p className="eyebrow text-mocha-deep">이론 정리 · {unit}</p>
      <h1 className="mt-1 text-xl font-bold sm:text-2xl">{title}</h1>
      <p className="mt-1 text-xs text-mute">문제를 풀기 전에 읽어 두면 좋은 한 쪽 정리예요. 채점이나 발자국은 없어요.</p>
      <article className="mt-5 rounded-2xl border border-line bg-paper p-5 sm:p-7">
        <GuideMarkdown source={body} />
      </article>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        {first && <Link href={first.href} className="rounded-full bg-ink px-5 py-2 text-sm font-bold text-white hover:bg-mocha-deep">첫 문제 풀기 →</Link>}
        {first && <span className="min-w-0 truncate text-sm text-mute">{first.title}</span>}
      </div>
      <nav aria-label="앞뒤" className="mt-6 flex justify-between gap-3 text-sm">
        {prev ? <Link href={prev.href} className="min-w-0 truncate text-mute hover:text-mocha">← {prev.title}</Link> : <span />}
        {first ? <Link href={first.href} className="min-w-0 truncate text-right text-mute hover:text-mocha">{first.title} →</Link> : <span />}
      </nav>
    </main>
  );
}
