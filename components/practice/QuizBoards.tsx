"use client";

// 고르기·빈칸이 아닌 문제 화면(PRAC-42, 2026-12-24 사용자 「지루하지않게 다양한 형식으로」): 순서 놓기 · ㄱㄴㄷ 짝맞추기 · 나눠 담기 · OX · 틀린 줄 찾기.
// 정답은 여기 오지 않는다. 고른 번호만 BankQuiz가 서버로 보낸다. 끌기가 어려운 사람도 버튼만으로 풀 수 있다.

import { useLayoutEffect, useRef, useState, type PointerEvent } from "react";

const HANGUL = "ㄱㄴㄷㄹㅁㅂㅅ";
const move = (list: number[], from: number, to: number) => { const b = [...list]; b.splice(to, 0, b.splice(from, 1)[0]); return b; };

/** 순서 놓기: 카드를 끌거나 ▲▼로 옮긴다. value[자리] = 카드 번호.
 *  번호는 제자리에 있고 카드만 움직인다. 끄는 카드는 손가락을 따라오고, 밀려난 카드는 미끄러지며, 놓은 뒤에도 방금 옮긴 카드에 「1번 → 3번」이 남는다
 *  (PRAC-45, 2026-12-24 사용자 「내가 지금 뭘 움직였는지 정확히 모르겠음」) */
export function OrderBoard({ cards, value, onChange, done, busy }: { cards: string[]; value: number[]; onChange: (v: number[]) => void; done: boolean; busy: boolean }) {
  const list = useRef<HTMLOListElement>(null);
  const [drag, setDrag] = useState<number | null>(null); // 끌고 있는 카드 번호
  const [moved, setMoved] = useState<{ card: number; from: number } | null>(null); // 방금 옮긴 카드와 원래 자리
  const hold = useRef({ card: -1, grab: 0, y: 0 }); // 카드를 잡은 높이 · 손가락 높이(목록 위쪽 기준)
  const tops = useRef(new Map<number, number>());
  const off = done || busy;
  const box = (card: number) => list.current?.querySelector<HTMLElement>(`[data-card="${card}"]`) ?? null;
  const follow = () => {
    const h = hold.current, el = box(h.card), row = el?.parentElement;
    if (el && row) el.style.transform = `translateY(${Math.round(h.y - h.grab - row.offsetTop)}px)`;
  };
  // 자리가 바뀐 카드는 예전 자리에서 미끄러져 온다. 끄는 카드는 손가락 자리에 그대로 둔다
  useLayoutEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (const card of value) {
      const el = box(card), top = el?.parentElement?.offsetTop;
      if (!el || top === undefined) continue;
      const was = tops.current.get(card);
      tops.current.set(card, top);
      if (hold.current.card === card) follow();
      else if (was !== undefined && was !== top && !calm) el.animate([{ transform: `translateY(${was - top}px)` }, { transform: "none" }], { duration: 200, easing: "ease-out" });
    }
  }, [value]);
  const at = (e: PointerEvent<HTMLElement>) => e.clientY - (list.current?.getBoundingClientRect().top ?? 0);
  const start = (e: PointerEvent<HTMLElement>, card: number) => {
    const row = box(card)?.parentElement;
    if (off || e.button !== 0 || !row) return;
    // 손가락은 손잡이(⠿)로만 끈다. 카드 전체를 잡으면 휴대폰에서 화면을 넘길 수 없다
    if (e.pointerType === "touch" && !(e.target as HTMLElement).closest("[data-grip]")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    hold.current = { card, grab: at(e) - row.offsetTop, y: at(e) };
    setDrag(card);
    setMoved({ card, from: value.indexOf(card) });
  };
  const over = (e: PointerEvent<HTMLElement>) => {
    if (drag === null || !list.current) return;
    const y = at(e), rows = [...list.current.children] as HTMLElement[], from = value.indexOf(drag);
    hold.current.y = y;
    follow();
    // 이웃 카드의 가운데를 넘었을 때만 자리를 바꾼다(높이가 다른 카드끼리 떨리지 않게)
    const mid = (k: number) => rows[k].offsetTop + rows[k].offsetHeight / 2;
    let to = from;
    while (to > 0 && y < mid(to - 1)) to--;
    while (to >= from && to < rows.length - 1 && y > mid(to + 1)) to++;
    if (to !== from) onChange(move(value, from, to));
  };
  const end = () => {
    const el = box(hold.current.card);
    hold.current = { card: -1, grab: 0, y: 0 };
    if (el) {
      const from = el.style.transform;
      el.style.transform = "";
      if (from && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) el.animate([{ transform: from }, { transform: "none" }], { duration: 160, easing: "ease-out" });
    }
    setDrag(null);
  };
  const step = (card: number, i: number, to: number) => {
    setMoved((m) => (m?.card === card ? m : { card, from: i })); // 같은 카드를 여러 번 누르면 처음 자리부터 센다
    onChange(move(value, i, to));
  };
  const now = moved ? value.indexOf(moved.card) : -1;
  const say = !done && moved && now !== moved.from ? `${moved.from + 1}번 → ${now + 1}번` : "";
  return (
    <>
      <p className="mt-4 min-h-5 text-sm text-ink-soft" aria-live="polite">
        {done ? "" : say && moved ? <>방금 <b className="text-ink">「{cards[moved.card]}」</b> 카드를 <b className="text-mocha-deep">{say}</b>으로 옮겼어요.</> : "아직 옮긴 카드가 없어요."}
      </p>
      <ol ref={list} className="relative mt-2 space-y-2.5" aria-label="순서 놓기">
        {value.map((card, i) => {
          const held = drag === card, last = !!say && moved?.card === card;
          return (
            <li key={card} className="flex items-stretch gap-3">
              <b aria-hidden className={`grid w-9 shrink-0 place-items-center rounded-xl text-base tabular-nums ${done ? "bg-tendril/20" : "bg-gardenia text-mocha-deep"}`}>{i + 1}</b>
              {/* 점선: 지금 놓으면 들어갈 자리 */}
              <div className={`flex min-w-0 flex-1 rounded-xl ${held ? "bg-gardenia outline-2 outline-dashed -outline-offset-2 outline-mocha" : ""}`}>
              <div data-card={card} className={`flex min-w-0 flex-1 items-center gap-2 rounded-xl border-2 px-2 py-1.5 text-base ${done ? "border-tendril bg-tendril/10" : held ? "relative z-10 border-mocha bg-mocha-tint shadow-xl" : last ? "border-mocha bg-mocha-tint" : "border-line bg-paper"}`}>
                <span title={off ? undefined : "끌어서 옮기기"} onPointerDown={(e) => start(e, card)} onPointerMove={over} onPointerUp={end} onPointerCancel={end}
                  className={`flex min-w-0 flex-1 select-none items-center gap-2 px-1 py-1 ${off ? "" : held ? "cursor-grabbing" : "cursor-grab"}`}>
                  {!done && <span aria-hidden data-grip className="-my-1 shrink-0 touch-none px-2 py-2 text-lg text-mute">⠿</span>}
                  <span className={`min-w-0 break-words ${held || last ? "font-bold" : ""}`}><span className="sr-only">{i + 1}번. </span>{cards[card]}</span>
                </span>
                {last && <span className="hidden shrink-0 rounded-full bg-mocha px-2.5 py-1 text-xs font-bold tabular-nums text-white sm:block">{say}</span>}
                {!done && (
                  <span className="flex shrink-0 gap-1">
                    <button type="button" disabled={off || i === 0} aria-label={`「${cards[card]}」 위로`} onClick={() => step(card, i, i - 1)} className="size-9 rounded-lg border border-line bg-paper text-xs hover:border-mocha disabled:opacity-30">▲</button>
                    <button type="button" disabled={off || i === value.length - 1} aria-label={`「${cards[card]}」 아래로`} onClick={() => step(card, i, i + 1)} className="size-9 rounded-lg border border-line bg-paper text-xs hover:border-mocha disabled:opacity-30">▼</button>
                  </span>
                )}
              </div>
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}

/** 짝맞추기(pair) · 나눠 담기(group) · OX: 왼쪽 항목마다 오른쪽 하나를 고른다. value[왼쪽] = 오른쪽 번호(-1 = 아직) */
export function MatchBoard({ mode, left, right, value, onChange, done, busy }: { mode: "pair" | "group" | "ox"; left: string[]; right: string[]; value: number[]; onChange: (v: number[]) => void; done: boolean; busy: boolean }) {
  const pair = mode === "pair";
  return (
    <div className="mt-4">
      {pair && (
        <ul className="mb-3 space-y-1.5 rounded-xl border border-line bg-cream p-3 text-sm" aria-label="짝이 될 것">
          {right.map((r, k) => <li key={k} className="flex gap-2"><b className="shrink-0 text-mocha-deep">{HANGUL[k]}.</b><span className="min-w-0 break-words">{r}</span></li>)}
        </ul>
      )}
      <ol className="space-y-2">
        {left.map((l, i) => (
          <li key={i} className={`rounded-xl border px-3 py-2.5 text-sm ${done ? "border-tendril bg-tendril/10" : value[i] >= 0 ? "border-mocha bg-paper" : "border-line bg-paper"} ${mode === "group" ? "" : "sm:flex sm:items-center sm:gap-3"}`}>
            <p className="min-w-0 flex-1 break-words">{pair && <b className="mr-1.5 tabular-nums">{i + 1}.</b>}{l}</p>
            <div role="radiogroup" aria-label={l} className={`mt-2 flex flex-wrap gap-1.5 ${mode === "group" ? "" : "sm:mt-0 sm:shrink-0"}`}>
              {right.map((r, k) => {
                const on = value[i] === k;
                return (
                  <button key={k} type="button" role="radio" aria-checked={on} aria-label={pair ? `${HANGUL[k]} ${r}` : r} disabled={busy || done}
                    onClick={() => onChange(value.map((x, n) => (n === i ? k : x)))}
                    className={`min-h-9 rounded-lg border px-3 text-sm ${mode === "group" ? "" : "min-w-10 font-bold"} ${on ? (done ? "border-tendril bg-tendril/20 font-bold" : "border-mocha bg-mocha font-bold text-white") : "border-line bg-paper hover:border-mocha disabled:opacity-40"}`}>
                    {pair ? HANGUL[k] : r}
                  </button>
                );
              })}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** 틀린 줄 찾기: 글을 줄 단위로 보여 주고 줄을 누른다 */
export function SpotBoard({ lines, picks, right, onToggle, done, busy }: { lines: string[]; picks: number[]; right: number[] | null; onToggle: (i: number) => void; done: boolean; busy: boolean }) {
  return (
    <ol className="mt-4 overflow-hidden rounded-xl border border-line-strong bg-paper" aria-label="줄 고르기">
      {lines.map((l, i) => {
        const on = picks.includes(i), ok = right?.includes(i);
        return (
          <li key={i} className="border-b border-line last:border-b-0">
            <button type="button" aria-pressed={on} disabled={busy || done} onClick={() => onToggle(i)}
              className={`flex w-full items-start gap-3 px-3 py-2.5 text-left font-mono text-[13px] leading-6 ${ok ? "bg-tendril/15 font-bold" : on ? "bg-mocha-tint font-semibold" : "hover:bg-cream"}`}>
              <span aria-hidden className="w-5 shrink-0 text-right tabular-nums text-mute">{i + 1}</span>
              <span className="min-w-0 whitespace-pre-wrap break-words">{l}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
