"use client";

// 골목 서점 · 정비소 · 식당 문제(GAME-276, 2026-12-23 사용자 「다음 가게 만들기」 → 「이대로 좋아」 · 「한 번 더 기회」).
// 서점 · 정비소는 고른 줄의 비트 합(첫 줄 1, 둘째 줄 2, 셋째 줄 4 …)을 보낸다. 처음 틀리면 서버가 힌트만 주고 한 번 더 고른다.

import { useState } from "react";
import { go, label, type Item } from "./golmokShopKit";

interface Props { item: Item; busy: boolean; answer: (n: number) => void }
const HINT = { more: "고른 줄은 다 맞아요. 아직 남은 줄이 있어요.", less: "남겨 둬야 할 줄도 골랐어요.", both: "빠뜨린 줄도 있고, 남겨 둬야 할 줄도 골랐어요." };
const cell = "break-keep border-b border-line px-2 py-1.5";
const head = "break-keep border-b border-line px-2 py-1 text-xs text-mute";
const press = (f: () => void) => (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); f(); } };

/** 서점 · 정비소: 줄을 눌러 여러 개 고른다 */
export function Tidy({ item, busy, answer }: Props) {
  const d = item.data, done = item.pick !== undefined, mark = item.mark ?? [];
  const [on, setOn] = useState(item.pick ?? item.first ?? 0);
  const flip = (i: number) => setOn((v) => v ^ (1 << i)), has = (i: number) => (on >> i & 1) === 1, n = d.rows.filter((_, i) => has(i)).length;
  const wrong = done ? d.rows.flatMap((r, i) => (has(i) !== mark.includes(i + 1) ? [i] : [])) : [];
  return <>
    <p className="mt-3 rounded-xl bg-gardenia px-3 py-2 text-sm text-ink-soft">{d.rule}</p>
    <div className="mt-2 overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead><tr><th className={head}><span className="sr-only">고르기</span></th>{d.cols.map((c, i) => <th key={i} scope="col" className={`${head} ${i ? "text-right" : "text-left"}`}>{c}</th>)}</tr></thead>
        <tbody>{d.rows.map((r, i) => (
          <tr key={i} aria-selected={has(i)} tabIndex={done ? undefined : 0} onClick={done ? undefined : () => flip(i)} onKeyDown={done ? undefined : press(() => flip(i))}
            className={`${done && mark.includes(i + 1) ? "bg-tendril/20 font-bold" : has(i) ? "bg-mocha-tint font-bold" : ""} ${done ? "" : "cursor-pointer hover:bg-cream"}`}>
            <td className={`${cell} w-8 text-center`} aria-hidden="true">{has(i) ? "☑" : "☐"}</td>
            {r.map((c, k) => <td key={k} className={`${cell} ${k ? "text-right" : "text-left"}`}>{c === "" && d.word === "채우기" ? <span className="text-mocha-deep">(빈칸)</span> : typeof c === "number" ? `${c.toLocaleString()}${d.money === k ? "원" : ""}` : c}</td>)}
          </tr>))}</tbody>
      </table>
    </div>
    {!done && item.hint && <p role="status" className="mt-3 rounded-2xl bg-mocha-tint px-4 py-3 text-sm"><b>🔁 한 번 더 골라 보세요.</b> {HINT[item.hint]} 이번에 맞히면 발자국 절반이에요.</p>}
    {!done && <button type="button" className={go} disabled={busy || !on || on === item.first} onClick={() => answer(on)}>{!on ? "줄을 눌러 모두 고르세요" : on === item.first ? "줄을 바꿔 골라 보세요" : `${n}줄 ${d.word}`}</button>}
    {wrong.length > 0 && <ul className="mt-3 space-y-1 text-sm text-ink-soft">{wrong.map((i) => <li key={i}><b className="text-ink">{i + 1}번째 줄 · {mark.includes(i + 1) ? "골라야 해요" : "남겨야 해요"}</b> {item.notes?.[i]}</li>)}</ul>}
  </>;
}

/** 식당: 주문표의 메뉴 번호를 재료표에서 찾아 이어 붙이고, 필요한 양을 정한다 */
export function Join({ item, busy, answer }: Props) {
  const d = item.data, done = item.pick !== undefined, orders = d.orders ?? [], recipe = d.recipe ?? [], max = d.max ?? 99;
  const find = (no: number) => recipe.find((r) => r[0] === no)?.[2] ?? null;
  const [got, setGot] = useState<Record<number, number | null>>(() => (done ? Object.fromEntries(orders.map((o, i) => [i, find(o[0])])) : {}));
  const [at, setAt] = useState(0);
  const [say, setSay] = useState("");
  const [n, setN] = useState(item.pick ?? 0);
  const all = orders.every((_, i) => got[i] !== undefined), order = orders[at];
  const choose = (i: number) => { setAt(i); setSay(""); };
  const put = (no: number | null) => {
    if (done || !order) return;
    if (no === null ? find(order[0]) !== null : no !== order[0]) { setSay(no === null ? `${order[0]}번은 재료표에 있어요. 다시 찾아봐요.` : `주문은 ${order[0]}번인데 ${no}번을 골랐어요. 번호가 같은 줄을 찾아요.`); return; }
    const next = { ...got, [at]: find(order[0]) };
    setGot(next); setSay("");
    const left = orders.findIndex((_, i) => next[i] === undefined);
    if (left !== -1) setAt(left);
  };
  const add = (k: number) => setN((v) => Math.min(max, Math.max(0, v + k)));
  const btn = "grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line-strong bg-paper text-base sm:h-11 sm:w-11 disabled:opacity-40";
  return <>
    <p className="mt-3 rounded-xl bg-gardenia px-3 py-2 text-sm text-ink-soft">{d.rule}</p>
    <div className="grid gap-x-5 sm:grid-cols-2">
      <div><p className={label}>주문표</p>
        <table className="mt-1 w-full border-collapse text-sm">
          <thead><tr><th scope="col" className={`${head} text-left`}>메뉴 번호</th><th scope="col" className={`${head} text-right`}>그릇</th><th scope="col" className={`${head} text-right`}>한 그릇 {d.ing}</th></tr></thead>
          <tbody>{orders.map((o, i) => { const now = !done && !all && at === i; return (
            <tr key={i} aria-selected={now} tabIndex={done ? undefined : 0} onClick={done ? undefined : () => choose(i)} onKeyDown={done ? undefined : press(() => choose(i))} className={`${now ? "bg-mocha-tint font-bold" : ""} ${done ? "" : "cursor-pointer hover:bg-cream"}`}>
              <td className={`${cell} text-left`}>{o[0]}번</td><td className={`${cell} text-right`}>{o[1]}</td><td className={`${cell} text-right font-bold text-mocha-deep`}>{got[i] === undefined ? "?" : got[i] ?? "없음"}</td>
            </tr>); })}</tbody>
        </table></div>
      <div><p className={label}>재료표</p>
    {!done && <div className="mt-1 flex min-h-8 flex-wrap items-center gap-2 text-sm" aria-live="polite">
      <span className={say ? "font-bold text-[#c2410c]" : "text-ink-soft"}>{say || (all ? (d.goal ? "짝을 다 찾았어요. 이제 질문을 다시 읽고 답을 정해요." : "짝을 다 찾았어요. 그릇 수를 곱해서 더해요.") : `주문 ${order?.[0]}번의 짝을 재료표에서 눌러 이어 붙여요.`)}</span>
      {!all && <button type="button" onClick={() => put(null)} className="rounded-full border border-line-strong bg-paper px-3 py-1 text-xs font-bold text-ink-soft hover:bg-cream">재료표에 없어요</button>}
    </div>}
        <table className="mt-1 w-full border-collapse text-sm">
          <thead><tr><th scope="col" className={`${head} text-left`}>번호</th><th scope="col" className={`${head} text-left`}>메뉴</th><th scope="col" className={`${head} text-right`}>{d.ing}</th></tr></thead>
          <tbody>{recipe.map((r) => (
            <tr key={r[0]} tabIndex={done || all ? undefined : 0} onClick={done || all ? undefined : () => put(r[0])} onKeyDown={done || all ? undefined : press(() => put(r[0]))} className={done || all ? "" : "cursor-pointer hover:bg-cream"}>
              <td className={`${cell} text-left`}>{r[0]}번</td><td className={`${cell} text-left`}>{r[1]}</td><td className={`${cell} text-right`}>{r[2]}</td>
            </tr>))}</tbody>
        </table></div>
    </div>
    <p className={label}>{done ? (d.goal ? `내 답 · ${d.goal}` : "내가 준비한 양") : d.goal ?? (item.topic === "더 살 것" ? `더 살 ${d.ing}` : `필요한 ${d.ing}`)}</p>
    <div className="mt-2 flex items-center justify-center gap-2 rounded-2xl bg-cream py-3 sm:gap-4">
      {[-5, -1].map((k) => <button key={k} type="button" className={btn} disabled={done || n <= 0} aria-label={`${-k}${d.unit} 줄이기`} onClick={() => add(k)}>−{-k}</button>)}
      <strong className="min-w-20 text-center text-3xl" aria-live="polite">{n}{d.unit}</strong>
      {[1, 5].map((k) => <button key={k} type="button" className={btn} disabled={done || n >= max} aria-label={`${k}${d.unit} 늘리기`} onClick={() => add(k)}>+{k}</button>)}
    </div>
    {!done && <button type="button" className={go} disabled={busy || n === 0} onClick={() => answer(n)}>{n === 0 ? (d.goal ? "답을 정하세요" : "양을 정하세요") : d.goal ? "이 답으로 정하기" : "이만큼 준비하기"}</button>}
  </>;
}
