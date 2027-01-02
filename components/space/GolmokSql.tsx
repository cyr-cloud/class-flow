"use client";

// 골목 SQL 가게(GAME-280, 2026-12-24 사용자 「sql 문제는 하나도 없네」 → 「탐정·퍼즐 카페 먼저」 · 「쉬움에서 어려움까지」 · 「이대로 만들어」).
// 탐정 사무소: SQL을 직접 실행해 답(숫자)을 찾는다. 처음 틀리면 한 번 더. 퍼즐 카페: 조각을 놓아 손님이 원하는 표를 만든다.
// 쿼리는 브라우저 안 SQLite에서만 돈다(서버로 보내지 않는다). 서버에는 답 숫자만: 퍼즐은 놓은 조각 번호를 이은 수, 0 = 답 보기.

import { useEffect, useRef, useState } from "react";
import { go, label, type Cell, type Data, type Item } from "./golmokShopKit";
import { loadSqlJs, runSql, type SqlOut } from "./sqlJs";

interface Props { item: Item; busy: boolean; answer: (n: number) => void }
const sub = "rounded-full border border-line-strong bg-paper px-4 py-2 text-sm disabled:opacity-40";
const run = "rounded-full bg-ink px-5 py-2 text-sm font-bold text-paper disabled:opacity-40";
const block = "rounded-xl border-2 px-3 py-2 text-left font-mono text-sm break-words";

/** 문제의 표를 브라우저 안에 만든다. 준비되면 실행 함수를 준다 */
function useDb(sql: string) {
  const db = useRef<import("sql.js").Database | null>(null);
  const [state, setState] = useState<"wait" | "ready" | "fail">("wait");
  useEffect(() => {
    let live = true;
    loadSqlJs().then((SQL) => { if (!live) return; const d = new SQL.Database(); d.run(sql); db.current = d; setState("ready"); }).catch(() => { if (live) setState("fail"); });
    return () => { live = false; db.current?.close(); db.current = null; };
  }, [sql]);
  return { state, exec: (q: string): SqlOut | null => (db.current ? runSql(db.current, q) : null) };
}
const Wait = ({ state }: { state: string }) => state === "ready" ? null : <p className="mt-2 text-sm text-mute" role="status">{state === "wait" ? "기록을 꺼내는 중…" : "기록을 열지 못했어요. 창을 닫았다가 다시 열어 주세요."}</p>;

function Tables({ data, onPeek }: { data: Data; onPeek?: (t: string) => void }) {
  return <div className="mt-1.5 flex flex-wrap gap-2">{(data.tables ?? []).map(([t, c, ko]) => {
    const text = <><b className="block text-sm text-ink">{t}</b><span className="block text-xs">{c.replaceAll(" · ", ", ")}</span><span className="block text-xs text-mute">{ko.replaceAll(" · ", ", ")}</span></>;
    return onPeek ? <button key={t} type="button" onClick={() => onPeek(t)} aria-label={`${t} 표 보기`} className="rounded-xl border border-line-strong bg-cream px-3 py-2 text-left hover:border-mocha">{text}</button> : <div key={t} className="rounded-xl border border-line bg-cream px-3 py-2">{text}</div>;
  })}</div>;
}

function Grid({ heads, rows, want }: { heads: string[]; rows: (Cell | null)[][]; want?: Cell[][] }) {
  return <>
    <div className="mt-1.5 max-h-60 overflow-auto rounded-xl border border-line">
      <table className="w-full border-collapse text-sm">
        <thead className="sticky top-0 bg-gardenia"><tr>{heads.map((h, i) => <th key={i} scope="col" className="whitespace-nowrap px-3 py-1 text-left text-xs text-ink-soft">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j} className={`whitespace-nowrap border-t border-line px-3 py-1 ${want?.[i]?.[j] === v ? "bg-tendril/20" : ""}`}>{v === null ? <span className="text-mute">NULL</span> : typeof v === "number" ? v.toLocaleString() : v}</td>)}</tr>)}</tbody>
      </table>
    </div>
    <p className="mt-1 text-xs text-mute">{rows.length}줄</p>
  </>;
}
const Out = ({ out, want }: { out: SqlOut; want?: Cell[][] }) => out.err ? <p role="alert" className="mt-1.5 rounded-xl bg-mocha-tint px-3 py-2 text-sm">{out.err}</p>
  : out.rows.length === 0 ? <p className="mt-1.5 rounded-xl bg-cream px-3 py-2 text-sm text-mute">결과가 없어요. 조건을 다시 볼까요?</p> : <Grid heads={out.cols} rows={out.rows} want={want} />;

const KEYS = ["SELECT *", "COUNT(*)", "FROM", "WHERE", "AND", "GROUP BY", "ORDER BY", "DESC", "JOIN", "ON", "NOT IN ( )"];

/** 탐정 사무소: 직접 쿼리를 써서 답을 찾는다 */
export function Detective({ item, busy, answer }: Props) {
  const d = item.data, done = item.pick !== undefined, start = String(d.start ?? "");
  const { state, exec } = useDb(d.db ?? "");
  const [q, setQ] = useState(start);
  const [out, setOut] = useState<SqlOut | null>(null);
  const [hint, setHint] = useState(0);
  const [text, setText] = useState("");
  const area = useRef<HTMLTextAreaElement>(null);
  const add = (k: string) => {
    const el = area.current, a = el?.selectionStart ?? q.length, b = el?.selectionEnd ?? a, put = (a && !/\s$/.test(q.slice(0, a)) ? " " : "") + k + " ";
    setQ(q.slice(0, a) + put + q.slice(b));
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(a + put.length, a + put.length); });
  };
  const n = /^\d{1,4}$/.test(text.trim()) ? Number(text) : null, same = n !== null && n === item.first;
  return <>
    <p className="mt-3 rounded-xl bg-gardenia px-3 py-2 text-sm text-ink-soft"><b className="text-ink">오늘의 사건 「{d.title}」</b> {d.intro}</p>
    <p className={label}>기록 두 개 (누르면 내용이 보여요)</p>
    <Tables data={d} onPeek={(t) => setOut(exec(`SELECT * FROM ${t}`))} />
    <Wait state={state} />
    <p className={label}>쿼리 쓰기, {item.topic}</p>
    <p className="mt-1 text-sm text-ink-soft">아래 조각은 SQL 낱말만 넣어 줘요. 표 이름, 칸 이름, 비교할 값(예: <code className="font-mono">{"time >= '22:00'"}</code>)은 직접 써 주세요.</p>
    <div className="mt-1.5 flex flex-wrap gap-1">{KEYS.map((k) => <button key={k} type="button" onClick={() => add(k)} className="rounded-md bg-mocha-tint px-2 py-1 font-mono text-xs text-mocha-deep">{k}</button>)}</div>
    <textarea ref={area} value={q} onChange={(e) => setQ(e.target.value)} rows={5} spellCheck={false} autoCapitalize="off" autoCorrect="off" aria-label="SQL 쿼리" className="mt-2 w-full rounded-xl border border-line-strong bg-paper p-3 font-mono text-base sm:text-sm" />
    <div className="mt-1 flex flex-wrap gap-2">
      <button type="button" className={run} disabled={state !== "ready"} onClick={() => setOut(exec(q))}>실행</button>
      <button type="button" className={sub} onClick={() => { setQ(start); setOut(null); }}>처음으로</button>
      {!done && hint < (d.hints?.length ?? 0) && <button type="button" className={sub} onClick={() => setHint(hint + 1)}>힌트 {hint + 1}</button>}
    </div>
    {(d.hints ?? []).slice(0, hint).map((h, i) => <p key={i} className={`mt-2 whitespace-pre-wrap rounded-xl bg-mocha-tint px-3 py-2 text-sm ${i ? "font-mono" : ""}`}>💡 {h}</p>)}
    <p className={label}>결과</p>
    {out ? <Out out={out} /> : <p className="mt-1.5 rounded-xl bg-cream px-3 py-2 text-sm text-mute">실행을 누르면 여기에 표가 나와요. 몇 번이든 실행할 수 있어요.</p>}
    {!done && item.first !== undefined && <p role="status" className="mt-3 rounded-2xl bg-mocha-tint px-4 py-3 text-sm"><b>🔁 {item.first.toLocaleString()}{d.unit}은 아니에요. 한 번 더 답할 수 있어요.</b> 이번에 맞히면 발자국 절반이에요.</p>}
    {!done && <form className="mt-4 flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); if (n !== null && !same && !busy) answer(n); }}>
      <label className="flex items-center gap-2 font-bold">내 답<input value={text} onChange={(e) => setText(e.target.value)} inputMode="numeric" maxLength={4} className="w-24 rounded-xl border border-line-strong bg-paper px-3 py-2 text-center text-xl font-bold" /></label><b>{d.unit}</b>
      <button type="submit" className={run} disabled={busy || n === null || same}>{same ? "아까와 같은 답이에요" : "답하기"}</button>
    </form>}
  </>;
}

/** 퍼즐 카페: 조각을 차례로 놓는다. 표가 똑같아지면 바로 답이 된다 */
export function Puzzle({ item, busy, answer }: Props) {
  const d = item.data, done = item.pick !== undefined, tray = d.tray ?? [], want = d.want ?? [];
  const { state, exec } = useDb(d.db ?? "");
  const [at, setAt] = useState<number[]>(() => (done ? String(item.lo ?? "").split("").map((c) => Number(c) - 1) : []));
  const [out, setOut] = useState<SqlOut | null>(null);
  const [ask, setAsk] = useState(false);
  const change = (next: number[]) => { setAt(next); setOut(null); };
  const move = (i: number, by: number) => { const n = [...at]; [n[i], n[i + by]] = [n[i + by], n[i]]; change(n); };
  const shown = done ? String(item.lo ?? "").split("").map((c) => Number(c) - 1) : at;
  const check = () => {
    const r = exec(at.map((i) => tray[i]).join("\n")); setOut(r);
    if (r && !r.err && JSON.stringify(r.rows) === JSON.stringify(want)) answer(Number(at.map((i) => i + 1).join("")));
  };
  const arrow = "grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line-strong bg-paper text-ink disabled:opacity-30";
  return <>
    <p className={label}>표, {item.topic}</p>
    <Tables data={d} />
    <Wait state={state} />
    {!done && <>
      <p className={label}>조각 (누르면 아래에 놓여요{d.extra ? `, 안 쓰는 조각이 ${d.extra}개 있어요` : ""})</p>
      <div className="mt-1.5 flex min-h-14 flex-wrap gap-2 rounded-2xl bg-cream p-2.5">
        {tray.map((b, i) => at.includes(i) ? null : <button key={i} type="button" onClick={() => change([...at, i])} className={`${block} border-line-strong bg-paper hover:border-mocha`}>{b}</button>)}
        {at.length === tray.length && <span className="self-center text-sm text-mute">조각을 모두 놓았어요.</span>}
      </div>
    </>}
    <p className={label}>{done ? "맞는 순서" : "내 쿼리 (누르면 빠지고, 화살표로 순서를 바꿔요)"}</p>
    <ol className="mt-1.5 space-y-1.5">{shown.map((i, k) => (
      <li key={i} className="flex items-center gap-2"><span className="w-4 shrink-0 text-right text-xs text-mute">{k + 1}</span>
        {done ? <code className={`${block} min-w-0 flex-1 border-tendril bg-tendril/20`}>{tray[i]}</code> : <>
          <button type="button" onClick={() => change(at.filter((x) => x !== i))} aria-label={`${tray[i]} 빼기`} className={`${block} min-w-0 flex-1 border-mocha bg-mocha-tint`}>{tray[i]}</button>
          <button type="button" className={arrow} disabled={!k} aria-label="위로" onClick={() => move(k, -1)}>↑</button>
          <button type="button" className={arrow} disabled={k === at.length - 1} aria-label="아래로" onClick={() => move(k, 1)}>↓</button></>}
      </li>))}</ol>
    {!done && at.length === 0 && <p className="mt-1.5 rounded-xl bg-cream px-3 py-2 text-sm text-mute">첫 조각을 골라 보세요.</p>}
    {!done && <button type="button" className={go} disabled={busy || state !== "ready" || !at.length} onClick={check}>실행해서 비교하기</button>}
    <div className={done ? "" : "grid gap-x-3 sm:grid-cols-2"}>
      <div className="min-w-0"><p className={label}>손님이 원하는 표</p><Grid heads={d.heads ?? []} rows={want} /></div>
      {!done && <div className="min-w-0"><p className={label}>지금 나오는 표 (맞는 칸은 초록)</p>{out ? <Out out={out} want={want} /> : <p className="mt-1.5 rounded-xl bg-cream px-3 py-2 text-sm text-mute">아직 실행하지 않았어요.</p>}</div>}
    </div>
    {!done && out && !out.err && <p role="status" className="mt-2 rounded-xl bg-mocha-tint px-3 py-2 text-sm">표가 아직 달라요. 줄 수와 순서, 칸을 견주어 보세요.</p>}
    {!done && (ask ? <p className="mt-3 flex flex-wrap items-center gap-2 text-sm">답을 보면 이 문제는 발자국 없이 끝나요.<button type="button" className={sub} disabled={busy} onClick={() => answer(0)}>답 보기</button><button type="button" className={sub} onClick={() => setAsk(false)}>더 풀기</button></p>
      : <button type="button" className="mt-3 text-sm text-mocha-deep underline underline-offset-4" onClick={() => setAsk(true)}>모르겠어요</button>)}
  </>;
}
