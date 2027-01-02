"use client";

// 사건 파일의 분석 도구 화면(GAME-296). GA4 · 태그 관리자 · 결제 관리자와 같은 배치와 메뉴 이름으로, 보고서를 오가며 증거가 되는 줄을 고른다.
// 채점은 서버(caseEngine 의 desk)가 한다. 이 파일은 무엇이 답인지 모른다
import { useState } from "react";
import type { ActOut, DeskPage } from "@/lib/space/caseEngine";
import { useDraft } from "./caseDraft";
import CaseTools from "./CaseTools";
import css from "./CaseDesk.module.css";

export interface DeskScene { kind: "desk"; title: string; help: string; back?: string; app: string; skin: string; ui?: { kind: "ga4" | "gtm"; prop: string; acct: string; code?: string }; period: string; pages: DeskPage[]; step: [number, number]; ask: { id: string; title: string; text?: string; pick: number; unit?: string; hints: string[]; max: number } }
type Act = (act: Record<string, unknown>) => Promise<{ out?: ActOut } | null>;
const num = (v: string | number) => (typeof v === "number" ? v.toLocaleString("ko-KR") : v), COLORS = ["#1a66c9", "#c2571a", "#2a7d57"];

function Line({ line }: { line: NonNullable<DeskPage["line"]> }) {
  const [at, setAt] = useState<number | null>(null), n = line.labels.length, top = Math.max(1, ...line.series.flatMap(([, v]) => v)) * 1.1, x = (i: number) => 46 + (i * 640) / Math.max(1, n - 1), y = (v: number) => 170 - (v / top) * 150, k = at ?? n - 1;
  return <figure className={css.line}><figcaption>{line.series.map(([t, v], i) => <span key={t}><i style={{ background: COLORS[i] }} />{t} <b>{num(v[k])}</b></span>)}<em>{line.labels[k]}</em></figcaption>
    <svg viewBox="0 0 700 200" role="img" aria-label={line.series.map(([t, v]) => `${t}: ${line.labels.map((l, i) => `${l} ${v[i]}`).join(", ")}`).join(" / ")} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setAt(Math.max(0, Math.min(n - 1, Math.round((((e.clientX - r.left) / r.width) * 700 - 46) / (640 / Math.max(1, n - 1)))))); }} onPointerLeave={() => setAt(null)}>
      {[0, 0.5, 1].map((f) => <g key={f}><line x1="46" x2="686" y1={y((top / 1.1) * f)} y2={y((top / 1.1) * f)} stroke="#e3e6ea" /><text x="40" y={y((top / 1.1) * f) + 4} textAnchor="end">{num(Math.round((top / 1.1) * f))}</text></g>)}
      {line.labels.map((l, i) => (n < 9 || i % 2 === 0) && <text key={l} x={x(i)} y="192" textAnchor="middle">{l}</text>)}
      <line x1={x(k)} x2={x(k)} y1="20" y2="170" stroke="#aab4c0" strokeDasharray="4 4" />
      {line.series.map(([t, v], i) => <g key={t}><polyline points={v.map((a, j) => `${x(j)},${y(a)}`).join(" ")} fill="none" stroke={COLORS[i]} strokeWidth="3" strokeDasharray={i ? "8 5" : undefined} /><circle cx={x(k)} cy={y(v[k])} r="5" fill={COLORS[i]} /></g>)}
    </svg></figure>;
}

export default function CaseDesk({ s, act, onBack }: { s: DeskScene; act: Act; onBack: () => void }) {
  const [page, setPage] = useDraft(`desk-page`, s.pages[0].id), [dim, setDim] = useState(0), [open, setOpen] = useState(""), [pick, setPick] = useDraft<string[]>(`desk-${s.ask.id}`, []), [v, setV] = useDraft(`desk-n-${s.ask.id}`, ""), [msg, setMsg] = useState(""), [wrong, setWrong] = useState<string[]>([]);
  const p = s.pages.find((x) => x.id === page) ?? s.pages[0], t = p.tables[dim] ?? p.tables[0], groups = [...new Set(s.pages.map((x) => x.group))], many = s.ask.pick > 0, label = new Map(s.pages.flatMap((a) => a.tables.flatMap((b) => b.rows.map((r) => [r.id, `${a.name}, ${r.cells[0]}`] as const))));
  const max = t?.bar === undefined ? 1 : Math.max(1, ...t.rows.map((r) => Number(r.cells[t.bar!]) || 0));
  const toggle = (id: string) => { setMsg(""); setWrong(wrong.filter((x) => x !== id)); if (pick.includes(id)) setPick(pick.filter((x) => x !== id)); else if (pick.length < s.ask.pick) setPick([...pick, id]); else setMsg(`${s.ask.pick}줄까지만 고를 수 있어요. 아래에서 하나를 빼 주세요.`); };
  const send = async () => { const r = await act({ do: "answer", rows: pick, answer: v }); if (r?.out && !r.out.ok) { setMsg(r.out.text ?? ""); setWrong(r.out.wrong ?? []); } };
  return <section className={css.desk} data-skin={s.skin} data-wide={!!s.ui || undefined} aria-label={s.title}>
    <header className={css.top}><b>{s.app}</b><span>{s.period.replaceAll(" · ", ", ")}</span><button type="button" onClick={onBack}>나가기</button></header>
    <div className={css.ask}><p><small>찾을 것 {s.step[0]}/{s.step[1]}</small><b>{s.ask.title}</b></p>{s.ask.text && <p>{s.ask.text}</p>}
      {s.ask.hints.length > 0 && <ol>{s.ask.hints.map((h) => <li key={h}>{h}</li>)}</ol>}
      <div className={css.answer}>{many ? <>{pick.map((id) => <button key={id} type="button" className={css.chip} data-wrong={wrong.includes(id) || undefined} onClick={() => toggle(id)} aria-label={`${label.get(id)}${wrong.includes(id) ? ", 틀림" : ""} 빼기`}>{wrong.includes(id) && "❌ "}{label.get(id)} ✕</button>)}{pick.length < s.ask.pick && <span>표에서 증거가 되는 줄을 {s.ask.pick - pick.length}개 더 골라 주세요</span>}</> : <label><input value={v} inputMode="decimal" aria-label={s.ask.title} onChange={(e) => { setV(e.target.value.replace(/[^\d.]/g, "").slice(0, 9)); setMsg(""); }} /> {s.ask.unit}</label>}
        <button type="button" className={css.go} onClick={send} disabled={many ? pick.length !== s.ask.pick : !v}>{many ? "증거로 담기" : "답 내기"}</button>{s.ask.max > 0 && <button type="button" className={css.hint} disabled={s.ask.hints.length >= s.ask.max} onClick={() => act({ do: "hint" })}>힌트 {s.ask.hints.length}/{s.ask.max}</button>}</div>
      <p role="status" className={css.bad}>{msg}</p></div>
    {s.ui ? <CaseTools ui={s.ui.kind} prop={s.ui.prop} acct={s.ui.acct} code={s.ui.code} period={s.period} pages={s.pages} page={p} go={(id) => { setPage(id); setMsg(""); }} many={many} pick={pick} toggle={toggle} say={setMsg} /> : <div className={css.body}><nav aria-label={`${s.app} 메뉴`}>{groups.map((g) => <div key={g}><small>{g}</small>{s.pages.filter((x) => x.group === g).map((x) => <button key={x.id} type="button" aria-current={x.id === p.id ? "page" : undefined} onClick={() => { setPage(x.id); setDim(0); setOpen(""); }}><span aria-hidden>{x.icon}</span>{x.name}</button>)}</div>)}</nav>
      <div key={p.id} className={css.main}><h2>{p.name}</h2>{p.note && <p className={css.note}>{p.note}</p>}
        {p.cards && <dl className={css.cards}>{p.cards.map(([a, b, d]) => <div key={a}><dt>{a}</dt><dd>{b}</dd>{d && <small>{d}</small>}</div>)}</dl>}
        {p.line && <Line line={p.line} />}
        {p.tables.length > 1 && <label className={css.dim}>측정기준 <select value={dim} onChange={(e) => { setDim(+e.target.value); setOpen(""); }}>{p.tables.map((x, i) => <option key={x.name} value={i}>{x.name}</option>)}</select></label>}
        {t && <div className={css.table} tabIndex={0} aria-label={`${p.name} 표`}><table><thead><tr>{many && <th><span className="sr-only">고르기</span></th>}{t.heads.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{t.rows.map((r) => [
          <tr key={r.id} data-on={pick.includes(r.id)}>{many && <td><input type="checkbox" checked={pick.includes(r.id)} onChange={() => toggle(r.id)} aria-label={`${r.cells[0]} 고르기`} /></td>}{r.cells.map((c, i) => <td key={i} data-num={typeof c === "number"}>{i === 0 && r.more ? <button type="button" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? "" : r.id)}>{num(c)} <span aria-hidden>{open === r.id ? "▴" : "▾"}</span></button> : num(c)}{i === t.bar && <i className={css.bar} style={{ width: `${(Number(c) / max) * 100}%` }} />}</td>)}</tr>,
          open === r.id && r.more ? <tr key={`${r.id}-more`} className={css.more}><td colSpan={t.heads.length + (many ? 1 : 0)}><dl>{r.more.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl></td></tr> : null])}</tbody></table></div>}
        <p className={css.tail}>{s.help}</p></div></div>}{s.ui && <p className={css.about}>{s.help}</p>}</section>;
}
