"use client";

// 사건 파일(GAME-292, 2026-12-24). 마을에 선 의뢰인 · 용의자 · 문에서 E를 누르면 그 자리의 장면이 전체 화면으로 열린다.
// 이 파일은 화면만 안다. 이야기 · 정답 · 다음 장면은 서버(/api/space/case)가 하나씩 보낸다. 새 사건을 넣어도 이 파일은 고치지 않는다.
/* eslint-disable @next/next/no-img-element */
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { footprintsChanged } from "@/lib/footprints/changed";
import type { ActOut, AskTalk, CaseFileView } from "@/lib/space/caseEngine";
import { caseZone, howToOpen } from "@/lib/space/caseZone";
import type { CaseRoomMap, CaseThing, Pt } from "@/lib/space/caseRoom";
import type { Beat, Evidence, Faces, TalkAct, TalkReply } from "@/lib/space/caseTalk";
import CaseBoard, { type CaseClaim } from "./CaseBoard";
import { CardPairs, PicturePieces, PictureSudoku, PushBoxes, PuzzleFrame, SortBoard, type SortCard, showWrong } from "./CasePuzzles";
import { CodeLock, CodeWheel, CrossWords, FindDiff, FourGroups, FruitPop, PipeTurn, RobotSteps, type WheelItem, type WordGroup, LightsOut, OneStroke, PictureQuiz, SoundEcho, type CrossWord, type PicItem } from "./CaseGames";
import CaseDesk, { type DeskScene } from "./CaseDesk";
import CaseRoom, { type CaseReply, type CaseTool } from "./CaseRoom";
import CaseTalk from "./CaseTalk";
import { caseSound, SoundButton } from "./caseSound";
import { CaseDraft, clearDrafts, draftKey, useDraft } from "./caseDraft";
import { loadSqlJs, runSql, type SqlOut } from "./sqlJs";

export type CaseCard = CaseFileView & { /** 계정마다 고정된 표시(적다 만 답을 따로 두려고) */ who?: string; /** 관리자인가(완료하기 버튼) */ boss?: boolean; zones: string[]; locked: string[] };
export interface CaseLook { stand: string; walk: string; front: string; back: string }
const BTN = "rounded-xl bg-[#855e4c] px-5 py-2.5 text-base font-bold text-white disabled:bg-[#cfc4b9] disabled:text-[#5e554d]", GHOST = "rounded-xl border-2 border-[#a47864] px-4 py-2 font-bold text-[#6b4636]", SHEET = "mx-auto break-keep rounded-3xl bg-[#fffdf8] p-6 text-ink max-sm:p-4", BAD = "mt-2 min-h-6 font-bold text-[#a2382c]";
const FULL = { position: "fixed", inset: 0, zIndex: 99999 } as const;
const ZONE: Record<string, string> = { village: "마을", office: "오피스", medieval: "중세 왕국", fantasy: "판타지 모험대", creator: "크리에이터 스튜디오", golmok: "골목 마을" };
const ZONE_ICON: Record<string, string> = { village: "🏡", office: "🏢", medieval: "🏰", fantasy: "🗺️", creator: "🎬", golmok: "🏮" };

type Common = { id: string; bg: string; faces?: Record<string, Faces> };
type Scene = Common & (
  | { kind: "story"; who: string; role: string; beats: Beat[] }
  | { kind: "talk"; who: string; role: string; stage: number; coach?: boolean; title: string; lines: { id: string; text: string }[]; lamps: { left: number; max: number }; intro: Beat[]; crowd?: string[] }
  | { kind: "sudoku"; title: string; help: string; puzzle: number[][]; icons: string[]; names: string[]; boxW: number; boxH: number; mark: [number, number][] }
  | { kind: "push"; title: string; help: string; map: string[] }
  | { kind: "pieces"; title: string; help: string; img: string; cols: number; rows: number; seed: number }
  | { kind: "pairs"; title: string; help: string; cards: [string, string][]; seed: number }
  | { kind: "fruit"; title: string; help: string; icons: string[]; names: string[]; w: number; h: number; goal: [number, number][]; seed: number }
  | { kind: "stroke"; title: string; help: string; dots: [number, number][]; lines: [number, number][] }
  | { kind: "lights"; title: string; help: string; n: number; lit: number[]; on: string; off: string }
  | { kind: "echo"; title: string; help: string; pads: [string, string, number][]; rounds: number[]; seed: number }
  | { kind: "cross"; title: string; help: string; w: number; h: number; words: CrossWord[] }
  | { kind: "rebus"; title: string; help: string; items: PicItem[] }
  | { kind: "pipe"; title: string; help: string; w: number; h: number; seed: number; source: string; ends: string[] }
  | { kind: "robot"; title: string; help: string; map: string[]; bot: string; item: string; main: number; pack: number }
  | { kind: "lock"; title: string; help: string; len: number; max: number; seed: number }
  | { kind: "diff"; title: string; help: string; names: [string, string]; cols: number; cells: [string, string][] }
  | { kind: "links"; title: string; help: string; words: string[]; got: WordGroup[] }
  | { kind: "cipher"; title: string; help: string; items: WheelItem[] }
  | { kind: "room"; map: CaseRoomMap; seen: string[]; light: boolean; brush: boolean; before?: string; fine?: Record<string, string>; /** 이 방의 증거를 다 찾았다 */ full: boolean }
  | { kind: "count"; title: string; help: string; heads: string[]; rows: { id: string; name: string; seen: number[] }[] }
  | { kind: "tape"; title: string; help: string; from: number; to: number; frames: { i: number; at: number; img: string; got: boolean }[] }
  | { kind: "sql"; title: string; db: string; tables: [string, string][]; items: [string, string][]; cols?: Record<string, string>; help?: string; ask: { talk?: AskTalk; id: string; type: "nums" | "pairs"; label: string; ex?: string; title: string; hints: string[]; max: number } }
  | DeskScene
  | { kind: "sort"; title: string; help?: string; info?: string[]; heads?: [string, string]; cards: SortCard[]; bins: { id: string; name: string; desc: string }[] }
  | { kind: "fix"; title: string; help: string; lang: string; all: number; lines: { code: string; note: string; why?: string }[]; open: { line: number; list: [string, string][] }[]; result: string; hint: string; full: boolean }
  | { kind: "number"; title: string; text: string; question: string; unit: string }
  | { kind: "board"; /** 한꺼번에 채점 */ all?: boolean; claims: CaseClaim[] }
  | { kind: "form"; title: string; help: string; rows: { name: string; list: string[]; pics?: string[] }[] }
  | { kind: "report"; recap: string[]; tail: string });
type Of<K extends Scene["kind"]> = Extract<Scene, { kind: K }>;
interface Got { view?: CaseCard; scene?: Scene; idle?: { idle: string; who: string }; out?: ActOut; won?: number; bonus?: number; cases?: CaseCard[]; later?: CaseLater[]; }
type Act = (act: Record<string, unknown>) => Promise<Got | null>;

async function call(body: Record<string, unknown>): Promise<Got> {
  const r = await fetch("/api/space/case", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null), j = r ? await r.json().catch(() => null) : null;
  if (!r?.ok) throw new Error(j?.message ?? "연결이 잠시 끊겼어요. 다시 해 주세요.");
  return j as Got;
}
/** 앞 사건을 풀어야 보이는 사건. 제목은 모르고 직무와 명함이 있는지만 안다 */
export interface CaseLater { job: string; card: boolean; /** 열리는 존 */ zone?: string }
export const loadCases = async (): Promise<{ cases: CaseCard[]; later: CaseLater[] }> => { const r = await call({ do: "list" }); return { cases: r.cases ?? [], later: r.later ?? [] }; };

function Pop({ title, wide, tall, onClose, children }: { title: string; wide?: boolean; /** 내용이 짧아도 높이를 지킨다(탭을 바꿀 때 창이 움직이지 않게) */ tall?: boolean; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  // 마을의 다른 팝업과 같은 모양: 위에 붙어 있는 머리띠 + 둥근 ✕ + 바깥을 누르면 닫힘(2026-12-28 사용자 「덮기가 스크롤하면 위로 올라감 x로 바꿔줘」 「다른 팝업이랑 통일성이 있어야징」)
  return <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} onPointerDown={(e) => e.stopPropagation()} aria-label={title} className={`m-auto max-h-[88dvh] ${tall ? "h-[88dvh] [scrollbar-gutter:stable]" : ""} ${wide ? "w-[min(980px,calc(100vw-24px))]" : "w-[min(680px,calc(100vw-24px))]"} overflow-auto break-keep rounded-3xl border-0 bg-[#fffdf8] p-0 text-ink shadow-xl backdrop:bg-ink/50`}>
    <div className="sticky top-0 z-10 flex items-start justify-between gap-3 bg-mocha-tint px-6 pb-4 pt-6 max-sm:px-4 max-sm:pt-4"><div><p className="text-xs font-bold text-mocha-deep">사건 파일</p><h2 className="mt-1 text-2xl font-bold">{title}</h2></div><button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl hover:bg-paper/70">✕</button></div>
    <div className="p-6 pt-3 max-sm:p-4 max-sm:pt-2">{children}</div></dialog>;
}
const Bag = ({ list }: { list: Evidence[] }) => <ul className="mt-3 grid gap-3 sm:grid-cols-2">{list.map((x) => <li key={x.id} className="flex gap-3 rounded-2xl border border-line bg-white p-3">{x.img ? <img src={x.img} alt="" className="h-20 w-24 shrink-0 rounded-lg object-cover" /> : <span className="grid h-20 w-24 shrink-0 place-items-center rounded-lg bg-[#f3ebe6] text-4xl">{x.icon}</span>}<p className="text-[15px]"><b>{x.name}</b><br />{x.desc}</p></li>)}</ul>;
const Counts = ({ v }: { v: CaseFileView }) => <>증거 {v.got.ev.join("/")}, 추리 {v.got.think.join("/")}, 게임 {v.got.game.join("/")}, 학습 {v.got.learn.join("/")}</>;

function CountSheet({ s, act, onBack }: { s: Of<"count">; act: Act; onBack: () => void }) {
  const [v, setV] = useDraft<string[]>("vals", s.rows.map(() => ""), s.rows), [ok, setOk] = useState(false), [msg, setMsg] = useState(""), [pick, setPick] = useDraft<number[]>("says", []), [says, setSays] = useState<string[]>([]);
  const check = async () => { const r = await act({ do: ok ? "says" : "vals", vals: v.map(Number), says: pick }); if (!r?.out) return; setMsg(r.out.ok ? "" : r.out.text ?? ""); if (r.out.ok && !ok) { setOk(true); setSays(r.out.says ?? []); } };
  return <section className={`${SHEET} w-[min(980px,100%)]`}><div className="flex items-start justify-between gap-3"><h2 className="text-2xl font-extrabold">{s.title}</h2><button type="button" className={GHOST} onClick={onBack}>돌아가기</button></div><p className="mt-2">{s.help} <b className="text-[#855e4c]">적은 수는 저장되니, 하나씩 세고 와서 이어 적어도 돼요.</b></p>
    <div className="mt-3 overflow-x-auto"><table className="w-full text-left text-[15px] max-sm:text-[13px]"><thead className="bg-[#f0e9e0]"><tr>{s.heads.map((h) => <th key={h} className="px-3 py-2 max-sm:px-1.5">{h}</th>)}</tr></thead><tbody>{s.rows.map((r, i) => <tr key={r.id} className="border-t border-line"><td className="px-3 py-2 font-bold max-sm:px-1.5">{r.name}</td>{r.seen.map((n, k) => <td key={k} className="px-3 max-sm:px-1.5">{n}</td>)}<td className="px-3 py-1.5 max-sm:px-1"><input value={v[i]} readOnly={ok} onChange={(e) => { setV(v.map((x, k) => (k === i ? e.target.value.replace(/\D/g, "").slice(0, 4) : x))); setMsg(""); }} inputMode="numeric" aria-label={`${r.name} 센 수`} className="w-24 rounded-lg border-2 border-line-strong bg-white px-3 py-1.5 text-lg font-bold max-sm:w-16 max-sm:px-1.5" /></td></tr>)}</tbody></table></div>
    {ok && <><h3 className="mt-4 text-lg font-extrabold">표를 보고 맞는 말을 모두 고르세요</h3><div className="mt-2 grid gap-2">{says.map((t, i) => <button key={t} type="button" aria-pressed={pick.includes(i)} onClick={() => { setPick(pick.includes(i) ? pick.filter((x) => x !== i) : [...pick, i]); setMsg(""); }} className={`rounded-xl border-2 px-4 py-2.5 text-left ${pick.includes(i) ? "border-[#855e4c] bg-[#f3ebe6] font-bold" : "border-line bg-white"}`}>{t}</button>)}</div></>}
    <button type="button" onClick={check} disabled={ok ? !pick.length : v.some((x) => !x)} className={`${BTN} mt-3`}>{ok ? "이렇게 읽었어요" : "다 셌어요"}</button><p role="status" className={BAD}>{msg}</p></section>;
}
const hm = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
function Tape({ s, act, onBack }: { s: Of<"tape">; act: Act; onBack: () => void }) {
  const [t, setT] = useDraft("tape", s.from), [no, setNo] = useState(""), hit = s.frames.find((f) => Math.abs(f.at - t) <= 1);
  return <section className={`${SHEET} w-[min(680px,100%)]`}><div className="flex items-start justify-between gap-3"><h2 className="text-2xl font-extrabold">{s.title}</h2><button type="button" className={GHOST} onClick={onBack}>돌아가기</button></div><p className="mt-2">{s.help}</p>
    <div className="relative mt-3 aspect-[3/2] overflow-hidden rounded-2xl bg-[#0d1a1a]">{hit ? <img src={hit.img} alt="카메라 장면" className="h-full w-full object-cover" /> : <p className="grid h-full place-items-center text-[#8fc7b5]">지지직… 아무도 없어요</p>}<b className="absolute left-3 top-3 rounded bg-black/70 px-3 py-1 font-mono text-white">{hm(t)}</b></div>
    <div className="mt-3 flex items-center gap-2"><button type="button" aria-label="1분 앞으로" className={GHOST} onClick={() => { setT(Math.max(s.from, t - 1)); setNo(""); }}>◀</button><input type="range" min={s.from} max={s.to} value={t} onChange={(e) => { setT(+e.target.value); setNo(""); }} aria-label="시각" className="min-w-0 flex-1 accent-[#855e4c]" /><button type="button" aria-label="1분 뒤로" className={GHOST} onClick={() => { setT(Math.min(s.to, t + 1)); setNo(""); }}>▶</button></div>
    <button type="button" disabled={!hit || hit.got} onClick={() => void act({ do: "keep", frame: hit!.i }).then((r) => setNo(r?.out?.ok === false ? r.out.text ?? "" : ""))} className={`${BTN} mt-3`}>{hit?.got ? "이미 남겼어요" : "이 장면을 증거로 남기기"}</button><p role="status" className={BAD}>{no}</p></section>;
}
function SqlDesk({ s, act, onBack }: { s: Of<"sql">; act: Act; onBack: () => void }) {
  const db = useRef<import("sql.js").Database | null>(null), first = `SELECT * FROM ${s.tables[1]?.[0] ?? s.tables[0][0]}`, [q, setQ] = useDraft("sql", first), [out, setOut] = useState<SqlOut | null>(null), [msg, setMsg] = useState(""), [ans, setAns] = useDraft(`ans-${s.ask.id}`, ""), [two, setTwo] = useDraft(`two-${s.ask.id}`, [["", ""], ["", ""]]);
  // 말로 물어보기가 먼저, SQL 은 원하는 사람만(2026-12-24: 1~2주에 SQL 이 없어서 요청 다듬기로 바꿨다)
  const talk = s.ask.talk, [pick, setPick] = useDraft<number[]>(`talk-${s.ask.id}`, talk?.slots.map(() => -1) ?? []), [raw, setRaw] = useDraft("raw", !talk), [say, setSay] = useState("");
  const name = (c: string) => (raw ? c : s.cols?.[c] ?? c), cell = (v: unknown) => (v === null ? "없음" : raw ? String(v) : s.items.find(([k]) => k === v)?.[1] ?? String(v));
  const ask = () => { if (!talk) return; const no = talk.no?.find(([a, o]) => pick[a] === o); if (no) { setSay(no[2]); setOut(null); return; } setSay(""); go(talk.sql.replace(/\{(\d)\}/g, (_, n) => talk.slots[+n].options[pick[+n]][1])); };
  const go = (x: string) => { if (!db.current) return; setQ(x); setOut(runSql(db.current, x)); }, nums = s.ask.type === "nums", empty = nums ? !ans.trim() : two.some((x) => !x[0] || !x[1]);
  useEffect(() => { let on = true; loadSqlJs().then((S) => { if (!on) return; const d = new S.Database(); d.run(s.db); db.current = d; setOut(runSql(d, first)); }).catch(() => setMsg("기록을 열지 못했어요. 다시 들어와 주세요.")); return () => { on = false; db.current?.close(); db.current = null; }; }, [s.db, first]);
  const send = async () => { const r = await act({ do: "answer", answer: nums ? ans : two.map((x) => x.join()) }); if (r?.out) { setMsg(r.out.ok ? "" : r.out.text ?? ""); if (r.out.ok) setAns(""); } };
  return <section className={`${SHEET} w-[min(1000px,100%)]`}><div className="flex items-start justify-between gap-3"><h2 className="text-2xl font-extrabold">{s.title}</h2><button type="button" onClick={onBack} className={GHOST}>나가기</button></div>
    <p className="mt-2 text-lg font-bold text-[#855e4c]">{s.ask.title}</p>
    {s.help && <p className="mt-1 text-[15px]">{s.help}</p>}
    <div className="mt-3 flex flex-wrap items-center gap-2"><b className="text-sm">기록 펼쳐 보기</b>{s.tables.map(([t, n]) => <button key={t} type="button" onClick={() => { setSay(""); go(`SELECT * FROM ${t}`); }} className="rounded-lg bg-[#f3ebe6] px-3 py-1.5 text-sm font-bold">{raw && <code>{t} </code>}{n}</button>)}</div>
    {talk && <div className="mt-3 rounded-2xl border-2 border-[#c5d3e4] bg-[#f4f8fc] p-4"><b className="text-lg">💬 말로 물어보기</b><div className="mt-2 grid gap-2.5">{talk.slots.map((x, a) => <div key={x.before} role="group" aria-label={x.before} className="flex flex-wrap items-center gap-2"><span className="w-32 shrink-0 font-bold max-sm:w-full">{x.before}</span>{x.options.map(([t], o) => <button key={t} type="button" aria-pressed={pick[a] === o} onClick={() => { setPick(talk.slots.map((_, k) => (k === a ? o : pick[k] ?? -1))); setSay(""); }} className={`rounded-xl border-2 px-3 py-1.5 text-[15px] font-bold ${pick[a] === o ? "border-[#2f4a6b] bg-[#2f4a6b] text-white" : "border-[#c5d3e4] bg-white text-[#2f4a6b]"}`}>{t}</button>)}</div>)}</div>
      <p className="mt-3 rounded-xl bg-white px-4 py-2.5 text-base leading-7">「{talk.slots.map((x, a) => `${x.before} ${x.options[pick[a]]?.[0] ?? "＿＿"}`).join(", ")}{talk.tail}」</p>
      <div className="mt-2 flex flex-wrap items-center gap-2"><button type="button" onClick={ask} disabled={talk.slots.some((_, a) => (pick[a] ?? -1) < 0)} className={BTN}>이렇게 물어보기</button><button type="button" disabled={s.ask.hints.length >= s.ask.max} onClick={() => act({ do: "hint" })} className={GHOST}>힌트 {s.ask.hints.length}/{s.ask.max}</button><button type="button" aria-expanded={raw} onClick={() => setRaw(!raw)} className="ml-auto text-sm font-bold underline">{raw ? "SQL 접기" : "SQL로 직접 써 보기 (선택)"}</button></div>{say && <p role="status" className="mt-2 rounded-xl bg-[#fff4cf] px-4 py-2 font-bold">🤖 {say}</p>}</div>}
    {raw && <><textarea value={q} onChange={(e) => setQ(e.target.value)} rows={4} spellCheck={false} aria-label="SQL" className="mt-2 w-full rounded-xl border-2 border-line-strong bg-white p-3 font-mono text-[15px]" />
    <div className="mt-1 flex flex-wrap items-center gap-2"><button type="button" onClick={() => { setSay(""); go(q); }} className={BTN}>실행</button>{!talk && <button type="button" disabled={s.ask.hints.length >= s.ask.max} onClick={() => act({ do: "hint" })} className={GHOST}>힌트 {s.ask.hints.length}/{s.ask.max}</button>}</div></>}
    {s.ask.hints.length > 0 && <ol className="mt-2 list-decimal space-y-1 rounded-xl bg-[#fff4cf] py-2 pl-8 pr-4 text-[15px]">{s.ask.hints.map((h) => <li key={h}>{h}</li>)}</ol>}
    {out?.err ? <p role="status" className="mt-2 font-bold text-[#a2382c]">{out.err}</p> : out && !out.rows.length ? <p role="status" className="mt-2 rounded-xl bg-[#fff4cf] px-4 py-2 font-bold">🤖 그 말에 맞는 줄이 하나도 없어요. 묻는 방법을 다시 다듬어 볼까요?</p> : out && <div tabIndex={0} aria-label="결과 표" className="mt-2 max-h-[34dvh] overflow-auto rounded-xl border border-line bg-white"><table className="w-full text-left text-[15px]"><thead className="sticky top-0 bg-[#f0e9e0]"><tr>{out.cols.map((c, i) => <th key={i} className="px-3 py-1.5">{name(c)}</th>)}</tr></thead><tbody>{out.rows.map((r, i) => <tr key={i} className="border-t border-line">{r.map((c, j) => <td key={j} className="px-3 py-1">{c === null && raw ? <i className="text-[#8a4a3a]">NULL</i> : cell(c)}</td>)}</tr>)}</tbody></table></div>}
    <div className="mt-3 flex flex-wrap items-end gap-3 rounded-2xl bg-[#f3ebe6] p-4">{nums ? <label className="min-w-0 flex-1 font-bold">{s.ask.label}<input value={ans} onChange={(e) => { setAns(e.target.value); setMsg(""); }} placeholder={s.ask.ex ?? "쉼표로 나눠 모두 적기"} className="mt-1 block w-full rounded-lg border-2 border-line-strong bg-white px-3 py-2 font-normal" /></label>
      : two.map((x, i) => <div key={i} className="flex gap-2"><select aria-label={`${i + 1}번째 상품`} value={x[0]} onChange={(e) => { setTwo(two.map((y, k) => (k === i ? [e.target.value, y[1]] : y))); setMsg(""); }} className="rounded-lg border-2 border-line-strong bg-white px-3 py-2"><option value="">고르기</option>{s.items.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select><input aria-label={`${i + 1}번째 개수`} inputMode="numeric" value={x[1]} onChange={(e) => { setTwo(two.map((y, k) => (k === i ? [y[0], e.target.value.replace(/\D/g, "")] : y))); setMsg(""); }} placeholder="개수" className="w-20 rounded-lg border-2 border-line-strong bg-white px-3 py-2" /></div>)}
      <button type="button" onClick={send} disabled={empty} className={BTN}>답 내기</button></div>
    <p role="status" className={BAD}>{msg}</p></section>;
}
function NumberSheet({ s, act }: { s: Of<"number">; act: Act }) {
  const [v, setV] = useDraft("number", ""), [msg, setMsg] = useState("");
  return <section className={`${SHEET} w-[min(760px,100%)]`}><h2 className="text-2xl font-extrabold">{s.title}</h2><p className="mt-3 rounded-2xl bg-[#f3ebe6] p-4 text-base leading-7">{s.text}</p><p className="mt-3 text-lg font-bold">{s.question}</p><form className="mt-3 flex items-center gap-2" onSubmit={async (e) => { e.preventDefault(); const r = await act({ do: "answer", answer: v }); if (r?.out && !r.out.ok) setMsg(r.out.text ?? ""); }}><input value={v} onChange={(e) => { setV(e.target.value.replace(/[^\d.]/g, "")); setMsg(""); }} inputMode="decimal" aria-label={s.question} className="w-28 rounded-xl border-2 border-line-strong bg-white px-3 py-2 text-xl" /><b>{s.unit}</b><button disabled={!v} className={BTN}>답 내기</button></form><p role="status" className={BAD}>{msg}</p></section>;
}
/** 틀린 코드 고치기. 줄을 누르면 잘못된 줄인지 보고, 맞으면 그 자리에서 바꿀 줄을 고른다 */
function FixSheet({ s, act }: { s: Of<"fix">; act: Act }) {
  const [msg, setMsg] = useState(""), left = s.all - s.lines.filter((x) => x.why).length, go = async (a: Record<string, unknown>) => { const r = await act(a); setMsg(r?.out?.ok === false ? r.out.text ?? "" : ""); };
  return <section className={`${SHEET} w-[min(900px,100%)]`}><h2 className="text-2xl font-extrabold">{s.title}</h2><p className="mt-1">{s.help}</p>
    <div className="mt-3 flex flex-wrap items-center gap-2"><span className="rounded-lg bg-ink px-3 py-1 text-sm font-bold text-white">{s.lang}</span><b>{s.full ? "모두 고쳤어요!" : `고칠 줄 ${left}개 남음`}</b>{!s.full && <button type="button" disabled={!!s.hint} onClick={() => void go({ do: "hint" })} className={`${GHOST} ml-auto`}>힌트 보기</button>}</div>
    {s.hint && <p className="mt-2 rounded-xl bg-[#fff4cf] px-4 py-2">💡 {s.hint}</p>}
    <ol className="mt-3 overflow-hidden rounded-2xl border-2 border-line-strong bg-white">{s.lines.map((x, i) => { const o = s.open.find((y) => y.line === i); return <li key={i} className={`border-b border-line last:border-b-0 ${x.why ? "bg-[#eef4e8]" : o ? "bg-[#fdf1ee]" : ""}`}>
      <button type="button" disabled={!!x.why || !!o || s.full} onClick={() => void go({ do: "find", line: i })} aria-label={`${i + 1}번 줄 ${x.code}`} className="grid w-full grid-cols-[28px_1fr] gap-x-2 px-3 py-2 text-left enabled:hover:bg-[#f3ebe6]"><span className="pt-0.5 font-mono text-sm text-mute">{i + 1}</span><span className="min-w-0"><code className="block whitespace-pre-wrap break-words font-mono text-[15px] font-bold">{x.why ? "✅ " : o ? "🛠️ " : ""}{x.code}</code><span className="block text-sm text-ink-soft">{x.note}</span></span></button>
      {x.why && <p className="px-3 pb-2 pl-[46px] text-sm font-bold text-[#4f6b3a]">{x.why}</p>}
      {o && <div className="grid gap-1.5 px-3 pb-3 pl-[46px] max-sm:pl-3" role="group" aria-label={`${i + 1}번 줄을 바꿀 말`}><b className="text-[#a2382c]">이 줄을 무엇으로 바꿀까요?</b>{o.list.map(([c, n], k) => <button key={c} type="button" onClick={() => void go({ do: "fix", line: i, pick: k })} className="rounded-xl border-2 border-line bg-white px-3 py-2 text-left hover:border-[#855e4c]"><code className="block whitespace-pre-wrap break-words font-mono text-[15px] font-bold">{c}</code><span className="block text-sm text-ink-soft">{n}</span></button>)}</div>}</li>; })}</ol>
    <p role="status" className={BAD}>{msg}</p>
    <p className={`mt-2 rounded-2xl px-4 py-3 ${s.full ? "bg-[#eef4e8]" : "bg-[#f3ebe6]"}`}><b>{s.full ? "고친 뒤 결과" : "지금 결과"}</b><br />{s.result}</p>
    {s.full && <button type="button" onClick={() => void go({ do: "end" })} className={`${BTN} mt-3`}>이대로 저장하기</button>}</section>;
}
function FormSheet({ s, act }: { s: Of<"form">; act: Act }) {
  const [p, setP] = useDraft<number[]>("form", s.rows.map(() => -1), s.rows), [msg, setMsg] = useState(""), [wrong, setWrong] = useState<string[]>([]);
  return <section className={`${SHEET} w-[min(900px,100%)]`}><h2 className="text-2xl font-extrabold">{s.title}</h2><p className="mt-1">{s.help}</p>{s.rows.map((r, i) => <fieldset key={r.name} data-wrong={wrong.includes(String(i)) || undefined} className={`mt-4 ${wrong.includes(String(i)) ? "rounded-2xl bg-[#fdf1ee] p-3 ring-2 ring-[#c2554a]" : ""}`}><legend className="text-lg font-extrabold text-[#855e4c]">{r.name}{wrong.includes(String(i)) && <span className="ml-2 text-base text-[#a2382c]">❌ 이 칸을 다시 골라 보세요</span>}</legend><div className={`mt-1 grid gap-1.5 ${r.pics ? "sm:grid-cols-3" : ""}`}>{r.list.map((t, j) => <button key={t} type="button" aria-pressed={p[i] === j} onClick={() => { setP(p.map((x, k) => (k === i ? j : x))); setMsg(""); setWrong(wrong.filter((x) => x !== String(i))); }} className={`rounded-xl border-2 px-4 py-2 text-left ${p[i] === j ? "border-[#855e4c] bg-[#f3ebe6] font-bold" : "border-line bg-white"} ${r.pics ? "flex items-center gap-3" : ""}`}>{r.pics?.[j] && <img src={r.pics[j]} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" />}{t}</button>)}</div></fieldset>)}<button type="button" disabled={p.includes(-1)} onClick={async () => { const r = await act({ do: "pick", pick: p }); if (r?.out && !r.out.ok) { setMsg(r.out.text ?? ""); setWrong(r.out.wrong ?? []); if (r.out.wrong?.length) showWrong(); } }} className={`${BTN} mt-4`}>{s.rows.some((r) => r.pics) ? "이 모습이었어요" : "제안하기"}</button><p role="status" className={BAD}>{msg}</p></section>;
}

/** 한 자리에서 시작해 이어지는 장면들. spot 은 "사건:자리" */
export default function CaseFiles({ spot, look, onView, onClose }: { spot: string; look: CaseLook; onView: (v: CaseCard) => void; onClose: (say?: string) => void }) {
  const [caseId, spotId] = spot.split(":"), [scene, setScene] = useState<Scene | null>(null), [view, setView] = useState<CaseCard | null>(null), [idle, setIdle] = useState<{ idle: string; who: string } | null>(null), [err, setErr] = useState(""), [toast, setToast] = useState(""), [bag, setBag] = useState(false), [turn, setTurn] = useState(0), [prize, setPrize] = useState<Prize>({ won: 0, bonus: 0 });
  const [from, setFrom] = useState<Pt | undefined>(undefined), busy = useRef(false), [last, setLast] = useState(false);
  const seen = useCallback((v?: CaseCard) => { if (v) { setView(v); onView(v); } }, [onView]);
  useEffect(() => { let on = true; call({ do: "enter", case: caseId, spot: spotId }).then((r) => { if (!on) return; seen(r.view); if (r.scene) setScene(r.scene); else if (r.idle) setIdle(r.idle); else onClose(); }).catch((e: Error) => { if (on) setErr(e.message); }); return () => { on = false; }; // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [caseId, spotId]);
  // 열려 있는 동안 마을은 자판을 듣지 않는다(SpaceRoom 의 typing)
  useEffect(() => { document.body.dataset.casefile = "1"; return () => { delete document.body.dataset.casefile; }; }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 3800); return () => clearTimeout(t); }, [toast]);
  const go = useCallback((r: Got) => { if (r.scene) { setScene(r.scene); setTurn((n) => n + 1); } else if (r.out?.end) onClose(r.out.say ?? (r.view?.todo[0] ? `🗂️ 다음: ${r.view.todo[0].text}` : undefined)); }, [onClose]);
  const was = !!view?.solved;
  /** 한 일을 서버에 보낸다. hold: 말풍선이 끝난 뒤에 다음 장면으로 간다 */
  const send = useCallback(async (id: string, act: Record<string, unknown>, hold = false): Promise<Got | null> => {
    if (busy.current) return null;
    busy.current = true;
    try {
      const r = await call({ do: "act", case: caseId, scene: id, act });
      const names = (r.out?.got ?? []).map((x) => r.view?.evidence.find((e) => e.id === x)?.name).filter(Boolean);
      const talk = act.do === "show" || act.do === "press";
      if (r.view?.solved && !was && r.out?.end) caseSound.solve(); else if (names.length) caseSound.evidence(); else if (r.out?.ok === false && !talk) caseSound.wrong(); else if (r.out?.ok && !talk) caseSound.right();
      seen(r.view); if (names.length) setToast(`📒 증거를 얻었어요: ${names.join(", ")}`); else if (r.out?.say) setToast(r.out.say);
      if (r.won || r.bonus) { footprintsChanged(); setPrize({ won: r.won ?? 0, bonus: r.bonus ?? 0 }); }
      if (r.out?.end || (r.scene && r.scene.id !== id)) clearDrafts(`${draftKey(r.view?.who ?? "", caseId, id)}:`); // 끝낸 장면의 메모는 지운다
      if (!hold) go(r);
      return r;
    } catch (e) { setToast((e as Error).message); return null; } finally { busy.current = false; }
  }, [caseId, go, seen, was]);
  // 사건 화면이 떠 있는 동안 뒤 페이지는 스크롤하지 않는다
  useEffect(() => { const s = document.documentElement.style, was = s.overflow; s.overflow = "hidden"; return () => { s.overflow = was; }; }, []);
  // 방에서 연 퍼즐은 마을이 아니라 그 방으로 돌아간다(2026-12-30 사용자 「이전으로 돌아가기 버튼도 있음좋겠어 퍼즐맞출때」). 하던 것은 useDraft 로 남는다
  const [home, setHome] = useState<string | null>(null);
  /** 증거가 남았는데 문 앞에서 나가려 할 때: 막지 않고 고르게 한다(GAME-351, 2026-12-31 학생 「덫에 걸렸어요 못나가요」) */
  const [stay, setStay] = useState<string | null>(null);
  const open = async (id: string) => { if (scene?.kind === "room") setHome(scene.id); try { const r = await call({ do: "scene", case: caseId, scene: id }); seen(r.view); go(r); } catch (e) { setToast((e as Error).message); } };

  // 방을 다 살펴보고 나가면 다음에 갈 곳을 알려 준다
  const quit = () => { if (scene?.kind === "room" && scene.full) void send(scene.id, { do: "leave" }); else onClose(); };
  const bar = view && <div className="flex flex-wrap items-center gap-x-4 gap-y-1 bg-[#241a2e] px-4 py-2.5 text-white"><b className="text-lg">🗂️ {view.title}</b><span role="status" className="text-[15px] text-[#ffe9a8] max-sm:order-last max-sm:w-full"><Counts v={view} /></span><span className="ml-auto flex gap-2"><SoundButton className="rounded-xl border-2 border-white/70 px-3 py-1.5 font-bold" /><button type="button" onClick={() => setBag(true)} className="rounded-xl bg-white px-4 py-2 font-bold text-ink">📒 증거</button><button type="button" onClick={quit} className="rounded-xl border-2 border-white/70 px-3 py-1.5 font-bold">나가기</button></span></div>;
  const tail = <>{toast && <p role="status" style={{ zIndex: 100001 }} className="fixed bottom-14 left-1/2 w-max max-w-[92vw] -translate-x-1/2 rounded-2xl bg-white px-5 py-3 text-[15px] font-bold text-ink shadow-2xl ring-2 ring-[#a47864]">{toast}</p>}{bag && view && <Pop title="📒 모은 증거" wide onClose={() => setBag(false)}><Bag list={view.evidence} /></Pop>}
    {stay && <Pop title="🚪 지금 나갈까요?" onClose={() => setStay(null)}><p className="text-lg">{stay}</p><p className="mt-2 text-[15px] text-[#855e4c]">지금 나가도 찾은 증거는 그대로 남아요. 다시 들어와서 이어서 찾을 수 있어요.</p>
      <div className="mt-4 flex flex-wrap gap-2"><button type="button" autoFocus onClick={() => setStay(null)} className={BTN}>🔎 더 찾아보기</button><button type="button" onClick={() => { setStay(null); onClose(); }} className={GHOST}>그래도 나가기</button></div></Pop>}</>;
  // 위 막대와 배경은 그대로 두고 창 안에서만 스크롤한다(2026-12-30 사용자 「게임팝업화면안에서 스크롤이 생기는게 맞지않나」)
  const wrap = (bg: string, body: ReactNode) => <main style={{ ...FULL, backgroundImage: `linear-gradient(#0007,#0007), url(${bg})`, backgroundSize: "cover", backgroundPosition: "center" }} className="flex flex-col overflow-hidden">{bar}<div className="flex min-h-0 flex-1 flex-col p-4 sm:py-6 max-sm:p-2 [&>*]:max-h-full [&>*]:overflow-y-auto [&>*]:overscroll-contain">{body}</div>{tail}</main>;
  const note = (who: string, text: string) => <main style={FULL} className="grid place-items-center bg-black/55 p-4" onClick={() => onClose()}><section className={`${SHEET} w-[min(520px,100%)]`} onClick={(e) => e.stopPropagation()}><b className="text-lg text-[#855e4c]">{who}</b><p className="mt-2 text-lg">{text}</p><button type="button" autoFocus onClick={() => onClose()} className={`${BTN} mt-4`}>알겠어요</button></section></main>;

  const body = (): ReactNode => {
    if (err) return note("사건 파일", err);
    if (idle) return note(idle.who, idle.idle);
    if (!scene || !view) return <main style={FULL} className="grid place-items-center bg-[#120f26] text-lg font-bold text-white">사건 파일을 펼치는 중…</main>;
    const moved = (r: Got | null) => !r || !!r.scene || !!r.out?.end;
    const s = scene, act: Act = (a) => send(s.id, a), end = () => void act({ do: "end" }), skip = () => void act({ do: "skip" }), key = `${s.id}${turn}`, back = home && s.kind !== "room" ? () => void open(home) : undefined;
    switch (s.kind) {
      case "story": return <main style={FULL} key={key}><CaseTalk view={{ id: s.who, who: s.who, role: s.role, bg: s.bg, faces: s.faces ?? {}, asks: [] }} evidence={[]} intro={s.beats} panel={<span />} onAct={() => ({ beats: [] })} onIdle={() => act({ do: "end" }).then(moved)} onLeave={() => onClose()} />{tail}</main>;
      case "talk": return <main style={FULL} key={key}><CaseTalk view={{ id: s.id, who: s.who, role: s.role, bg: s.bg, faces: s.faces ?? {}, crowd: s.crowd, asks: [], lines: { title: s.title, list: s.lines }, lamps: s.lamps }} evidence={view.evidence} coach={s.coach} intro={s.intro} onLeave={() => onClose()}
        onAct={async (a: TalkAct): Promise<TalkReply> => { const r = await send(s.id, a as unknown as Record<string, unknown>, true); setLast(!!r?.out?.ok); if (r?.out?.text) setScene({ ...s, intro: [], lamps: { ...s.lamps, left: Number(r.out.text) } }); return { beats: r?.out?.beats ?? [] }; }} onIdle={() => { if (last) return act({ do: "next" }).then((r) => { if (r) setLast(false); return moved(r); }); }} />{tail}</main>;
      case "sudoku": return wrap(s.bg, <PuzzleFrame key={key} title={s.title} help={s.help} onSkip={skip} onBack={back}><PictureSudoku puzzle={s.puzzle} icons={s.icons} names={s.names} boxW={s.boxW} boxH={s.boxH} mark={s.mark} onDone={end} /></PuzzleFrame>);
      case "push": return wrap(s.bg, <PuzzleFrame key={key} title={s.title} help={s.help} onSkip={skip} onBack={back}><PushBoxes map={s.map} onDone={end} /></PuzzleFrame>);
      case "pairs": return wrap(s.bg, <PuzzleFrame key={key} title={s.title} help={s.help} onSkip={skip} onBack={back}><CardPairs cards={s.cards} seed={s.seed} onDone={end} /></PuzzleFrame>);
      case "pieces": return wrap(s.bg, <PuzzleFrame key={key} title={s.title} help={s.help} onSkip={skip} onBack={back}><PicturePieces img={s.img} cols={s.cols} rows={s.rows} seed={s.seed} onDone={end} /></PuzzleFrame>);
      case "fruit": return wrap(s.bg, <PuzzleFrame key={key} title={s.title} help={s.help} onSkip={skip} onBack={back}><FruitPop icons={s.icons} names={s.names} w={s.w} h={s.h} goal={s.goal} seed={s.seed} onDone={end} /></PuzzleFrame>);
      case "stroke": return wrap(s.bg, <PuzzleFrame key={key} title={s.title} help={s.help} onSkip={skip} onBack={back}><OneStroke dots={s.dots} lines={s.lines} onDone={end} /></PuzzleFrame>);
      case "lights": return wrap(s.bg, <PuzzleFrame key={key} title={s.title} help={s.help} onSkip={skip} onBack={back}><LightsOut n={s.n} lit={s.lit} on={s.on} off={s.off} onDone={end} /></PuzzleFrame>);
      case "echo": return wrap(s.bg, <PuzzleFrame key={key} title={s.title} help={s.help} onSkip={skip} onBack={back}><SoundEcho pads={s.pads} rounds={s.rounds} seed={s.seed} onDone={end} /></PuzzleFrame>);
      case "cross": return wrap(s.bg, <PuzzleFrame key={key} title={s.title} help={s.help} onSkip={skip} onBack={back}><CrossWords w={s.w} h={s.h} words={s.words} ask={async (a) => (await send(s.id, a, true))?.out ?? null} onDone={end} /></PuzzleFrame>);
      case "rebus": return wrap(s.bg, <PuzzleFrame key={key} title={s.title} help={s.help} onSkip={skip} onBack={back}><PictureQuiz items={s.items} ask={async (a) => (await send(s.id, a, true))?.out ?? null} onDone={end} /></PuzzleFrame>);
      case "pipe": return wrap(s.bg, <PuzzleFrame key={key} title={s.title} help={s.help} onSkip={skip} onBack={back}><PipeTurn w={s.w} h={s.h} seed={s.seed} source={s.source} ends={s.ends} onDone={end} /></PuzzleFrame>);
      case "robot": return wrap(s.bg, <PuzzleFrame key={key} title={s.title} help={s.help} onSkip={skip} onBack={back}><RobotSteps map={s.map} bot={s.bot} item={s.item} main={s.main} pack={s.pack} onDone={end} /></PuzzleFrame>);
      case "lock": return wrap(s.bg, <PuzzleFrame key={key} title={s.title} help={s.help} onSkip={skip} onBack={back}><CodeLock len={s.len} max={s.max} seed={s.seed} onDone={end} /></PuzzleFrame>);
      case "diff": return wrap(s.bg, <PuzzleFrame key={key} title={s.title} help={s.help} onSkip={skip} onBack={back}><FindDiff names={s.names} cols={s.cols} cells={s.cells} onDone={end} /></PuzzleFrame>);
      case "links": return wrap(s.bg, <PuzzleFrame key={key} title={s.title} help={s.help} onSkip={skip} onBack={back}><FourGroups words={s.words} start={s.got} ask={async (a) => (await send(s.id, a, true))?.out ?? null} onDone={end} /></PuzzleFrame>);
      case "cipher": return wrap(s.bg, <PuzzleFrame key={key} title={s.title} help={s.help} onSkip={skip} onBack={back}><CodeWheel items={s.items} ask={async (a) => (await send(s.id, a, true))?.out ?? null} onDone={end} /></PuzzleFrame>);
      case "room": return <main style={FULL} className="flex flex-col bg-[#120f26] text-white">{bar}<div className="relative min-h-0 flex-1"><CaseRoom key={key} room={s.map} before={s.before} fine={s.fine} look={look} from={from} seen={new Set(s.seen)} busy={bag || !!stay} tools={["look", "loupe", ...(s.brush ? ["brush" as const] : []), ...(s.light ? ["light" as const] : []), ...(s.before ? ["compare" as const] : [])]} onExit={() => { void act({ do: "leave" }).then((r) => { if (r?.out && !r.out.ok) setStay(r.out.text || "아직 못 찾은 증거가 있어요."); }); }}
        onUse={async (t: CaseThing, tool: CaseTool): Promise<CaseReply> => {
          const st = s.map.stations.find((x) => x.things.some((y) => y.id === t.id)); if (st) setFrom(st.at);
          const r = await send(s.id, { do: "look", thing: t.id, tool }, true), l = r?.out?.look;
          if (!l) return { text: "잠깐 놓쳤어요. 다시 살펴봐요." };
          setScene((x) => (x?.kind === "room" ? { ...x, seen: [...new Set([...x.seen, t.id])], light: x.light || !!r?.out?.light, brush: x.brush || !!r?.out?.brush, full: x.full || !!r?.out?.full } : x));
          const m = l.more;
          return { text: l.text, good: l.good, img: l.img, note: l.note, noteAt: l.noteAt, more: m && <>
            {m.rows && <ul className="mt-3 space-y-2">{m.rows.map(([n, k]) => <li key={n} className="flex items-center gap-3 rounded-xl bg-white/90 px-3 py-2 text-ink"><b className="w-32 shrink-0 text-sm">{n}</b><span className="flex flex-wrap gap-1" role="img" aria-label={`${k}덩이`}>{Array.from({ length: k }, (_, i) => <i key={i} className="h-5 w-5 rounded border border-[#8a6a4e] bg-[#e2bd8a]" />)}</span></li>)}</ul>}
            {m.list && <ul className="mt-3 space-y-1.5">{m.list.map((x, i) => <li key={i} className="rounded-lg bg-white/90 px-3 py-1.5 text-ink">{x}</li>)}</ul>}
            {m.open?.map((o) => <button key={o.scene} type="button" onClick={() => open(o.scene)} className={`${BTN} mt-3 block`}>{o.name}</button>)}</> };
        }} /></div>{s.full ? <div role="status" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 break-keep bg-[#ffe9a8] px-4 py-3 text-base font-bold text-ink"><span>✅ 이곳의 증거를 다 찾았어요!{view.todo[0] && ` 다음: ${view.todo[0].text}`}</span><button type="button" onClick={quit} className="min-h-11 rounded-xl bg-[#855e4c] px-5 py-2 text-white">🚪 나가서 계속하기</button></div> : <p className="px-4 py-2 text-center text-sm text-white/80">방향키, 바닥 누르기로 걷기, Shift 달리기, E 살펴보기, 자리마다 도구를 바꿔 보세요</p>}{tail}</main>;
      case "count": return wrap(s.bg, <CountSheet key={key} s={s} act={act} onBack={() => open("room")} />);
      case "tape": return wrap(s.bg, <Tape key={s.id} s={s} act={act} onBack={() => (back ? back() : onClose())} />);
      case "sql": return wrap(s.bg, <SqlDesk key={s.ask.id} s={s} act={act} onBack={() => (back ? back() : onClose())} />);
      case "desk": return wrap(s.bg, <CaseDesk key={s.ask.id} s={s} act={act} onBack={() => (s.back ? open(s.back) : onClose())} />);
      case "sort": return wrap(s.bg, <section className={`${SHEET} w-[min(920px,100%)]`}><h2 className="mb-3 text-2xl font-extrabold">{s.title}</h2><SortBoard key={key} help={s.help} info={s.info} heads={s.heads} cards={s.cards} bins={s.bins} onCheck={async (where) => { const r = await act({ do: "sort", where }); return r?.out?.ok ? { text: "" } : { text: r?.out?.text ?? "", wrong: r?.out?.wrong, fix: r?.out?.fix, notes: r?.out?.notes }; }} /></section>);
      case "number": return wrap(s.bg, <NumberSheet key={key} s={s} act={act} />);
      case "fix": return wrap(s.bg, <FixSheet key={s.id} s={s} act={act} />);
      case "form": return wrap(s.bg, <FormSheet key={key} s={s} act={act} />);
      case "board": return wrap(s.bg, <div className="mx-auto w-full max-w-6xl p-3"><CaseBoard claims={s.claims} evidence={view.evidence} onJudge={s.all ? async (all) => { const r = await send(s.id, { do: "judge", all }, true); if (!r?.out?.ok) return r?.out?.text ?? ""; setScene({ ...s, claims: s.claims.map((c) => ({ ...c, solved: { option: c.options[all[c.id].option], evidence: all[c.id].evidence } })) }); return ""; } : undefined} onCheck={async (claim, option, evidence) => { const r = await send(s.id, { do: "claim", claim, option, evidence }, true); if (r?.out?.ok) setScene({ ...s, claims: s.claims.map((c) => (c.id === claim ? { ...c, solved: { option: c.options[option], evidence } } : c)) }); return { ok: !!r?.out?.ok, text: r?.out?.text ?? "", wrong: r?.out?.wrong }; }}>{s.claims.every((c) => c.solved) && <button type="button" onClick={() => void act({ do: "done" })} className="w-full rounded-2xl bg-[#c2336b] px-6 py-4 text-xl font-extrabold text-white">추리를 들고 이야기하러 가기</button>}</CaseBoard></div>);
      case "report": return wrap(s.bg, <Report v={view} prize={prize} recap={s.recap} tail={s.tail} onDone={() => onClose(`🗂️ 「${view.title}」 해결! 사건 수첩에서 다시 볼 수 있어요.`)} />);
    }
  };
  return createPortal(<CaseDraft.Provider value={scene && view?.who ? draftKey(view.who, caseId, scene.id) : ""}>{body()}</CaseDraft.Provider>, document.body);
}
interface Prize { won: number; bonus: number }
function Report({ v, prize, recap, tail, onDone }: { v: CaseCard; prize: Prize; recap: string[]; tail: string; onDone: () => void }) {
  const n = v.score?.stars ?? 1;
  return <section className={`${SHEET} w-[min(760px,100%)]`}><p className="font-bold text-[#855e4c]">사건 해결</p><h2 className="text-3xl font-extrabold">{v.title}</h2><p className="mt-2 text-2xl font-extrabold">{MEDAL[n]}로 해결했어요</p><p className="mt-1">틀린 답 {v.score?.miss ?? 0}번, 힌트 {v.score?.hint ?? 0}번{v.score?.skip ? `, 넘어간 퍼즐 ${v.score.skip}개` : ""}</p>
    <h3 className="mt-5 text-xl font-extrabold">받은 것</h3>{prize.won > 0 ? <ul className="mt-2 grid gap-2 sm:grid-cols-3"><li className="rounded-2xl bg-[#fff4cf] p-3 text-center"><span className="block text-3xl">👣</span><b>발자국 {prize.won + prize.bonus}개</b>{prize.bonus > 0 && <span className="block text-sm">해결 {prize.won} + 금메달 {prize.bonus}</span>}</li>{v.badge && <li className="rounded-2xl bg-[#ece2f3] p-3 text-center"><span className="block text-3xl">{v.badge.icon}</span><b>칭호 「{v.badge.label}」</b><span className="block text-sm">「내 모습」에서 달 수 있어요</span></li>}{v.card && <li className="rounded-2xl bg-[#241a2e] p-3 text-center text-white"><img src={v.card} alt="" className="mx-auto h-9 w-14 rounded object-cover" /><b>검은 명함 한 장</b><span className="block text-sm text-white/85">사건 수첩에 모여요</span></li>}</ul> : <p className="mt-2 rounded-2xl bg-[#fff4cf] p-3">{prize.bonus > 0 ? <>🥇 금메달 보너스로 <b>발자국 {prize.bonus}개</b>를 받았어요!</> : "이미 해결했던 사건이라 보상은 다시 받지 않아요."}</p>}
    {n < 3 && <p className="mt-2 text-[15px]">다시 풀어서 금메달을 따면 발자국 {v.bonus}개를 한 번 더 받을 수 있어요.</p>}<h3 className="mt-5 text-xl font-extrabold">돌아보기</h3><ol className="mt-2 list-decimal space-y-2 pl-6 text-base">{recap.map((x) => <li key={x}>{x}</li>)}</ol><p className="mt-5 rounded-2xl bg-[#241a2e] p-4 text-white">{tail}</p><button type="button" onClick={onDone} className={`${BTN} mt-4`}>사건 마치기</button></section>;
}

/** 얼마나 잘 풀었나는 메달로, 난이도는 점으로 나눠 보인다(2026-12-24 사용자 「난이도도 별이고, 안틀린것도 별이야?」) */
const MEDAL: Record<number, string> = { 1: "🥉 동메달", 2: "🥈 은메달", 3: "🥇 금메달" }, LEVEL: Record<number, string> = { 1: "쉬움", 2: "보통", 3: "어려움", 4: "아주 어려움", 5: "최고 난이도" };
/** 사건 수첩: 난이도 · 직무 · 갈 존 · 모은 수 · 지금 할 일 · 증거. 해결한 사건은 여기서 다시 푼다 */
/** 이름 뒤에 맞는 조사: 오피스로 · 마을로 · 중세 왕국으로 */
const withRo = (n: string) => { const c = n.charCodeAt(n.length - 1) - 0xac00, end = c >= 0 && c < 11172 ? c % 28 : 0; return `${n}${end && end !== 8 ? "으로" : "로"}`; };
export function CaseNotebook({ cases, later, where, onView, onMap, onGo, onClose }: { cases: CaseCard[]; later: CaseLater[]; /** 지금 있는 존 */ where: string; onView: (v: CaseCard) => void; onMap: () => void; /** 그 자리로 간다. 다른 존이면 옮긴 뒤에 걷는다 */ onGo: (id: string, zone: string) => void; onClose: () => void }) {
  const way = (c: CaseCard, spot?: string) => { const p = c.spots.find((x) => x.id === spot); if (!p) return null; const here = p.zone === where; return <span className="flex shrink-0 gap-2">{here && <button type="button" onClick={onMap} className="rounded-lg border-2 border-[#a47864] bg-white px-3 py-1 text-sm font-bold text-[#6b4636]">🗺️ 지도</button>}<button type="button" onClick={() => onGo(`${c.id}:${p.id}`, p.zone)} className="rounded-lg bg-[#855e4c] px-3 py-1 text-sm font-bold text-white">{here ? "👣 찾아가기" : `🚪 ${withRo(ZONE[p.zone] ?? p.zone)} 가기`}</button></span>; };
  const [bag, setBag] = useState<string | null>(null), [sure, setSure] = useState<string | null>(null), [msg, setMsg] = useState("");
  // 명함 칸은 명함이 나오는 사건 수만큼. 사건을 더하면 칸도 는다(2026-12-24 사용자 「나중에 추가할수도 있게」)
  const slots = cases.filter((c) => c.card), got = slots.filter((c) => c.everSolved), hidden = later.filter((x) => x.card).length;
  // 미완료 · 완료로 나누고, 그 아래에서 직무로 거른다(2026-12-24 사용자 「완료 미완료 탭 나눠주면 좋겠고 하위 탭으로 직무별로도」). 다시 푸는 사건은 미완료에 둔다
  const [done, setDone] = useState(() => cases.length > 0 && cases.every((c) => c.solved)), [job, setJob] = useState("");
  const part = cases.filter((c) => c.solved === done), jobs = [...new Set(cases.map((c) => c.job))], now = (c: CaseCard) => c.taken && !c.solved, show = part.filter((c) => !job || c.job === job).sort((a, b) => Number(now(b)) - Number(now(a))); // 진행 중인 의뢰가 맨 위(2026-12-29 사용자 「진행중인 의뢰가 표시되도록 해줘, 더 위에올라오게」)
  const again = async (id: string) => { if (sure !== id) return setSure(id); setSure(null); try { const r = await call({ do: "again", case: id }); if (r.view?.who) clearDrafts(draftKey(r.view.who, id)); if (r.view) onView(r.view); } catch (e) { setMsg((e as Error).message); } };
  const finish = async (id: string) => { if (sure !== `f${id}`) return setSure(`f${id}`); setSure(null); try { const r = await call({ do: "finish", case: id }); if (r.view) onView(r.view); } catch (e) { setMsg((e as Error).message); } };
  return createPortal(<Pop title="🗂️ 사건 수첩" wide tall onClose={onClose}><p className="mt-1">의뢰인을 찾아가 말을 걸면 사건이 시작돼요. 사건을 풀면 그 직무의 다음 사건이 나타나요. 「어려움」은 도전 사건이라 나중에 풀어도 다음 사건이 열려요.</p>
    <div role="group" aria-label="완료 여부" className="mt-4 grid grid-cols-2 gap-1 rounded-2xl bg-[#f0e9e0] p-1">{[false, true].map((x) => <button key={String(x)} type="button" aria-pressed={done === x} onClick={() => { setDone(x); setBag(null); setSure(null); }} className={`rounded-xl px-3 py-2.5 text-lg font-extrabold ${done === x ? (x ? "bg-[#3f7a4f] text-white" : "bg-[#855e4c] text-white") : "text-[#554d47]"}`}>{x ? "✅ 완료" : "🔎 미완료"} {cases.filter((c) => c.solved === x).length}</button>)}</div>
    <div role="group" aria-label="직무" className="mt-2 flex flex-wrap gap-2">{["", ...jobs].map((j) => <button key={j} type="button" aria-pressed={job === j} onClick={() => setJob(j)} className={`rounded-full border-2 px-4 py-1.5 text-[15px] font-bold ${job === j ? "border-[#2f4a6b] bg-[#2f4a6b] text-white" : "border-[#c5d3e4] bg-white text-[#2f4a6b]"}`}>{j || "전체"} {part.filter((c) => !j || c.job === j).length}</button>)}</div>
    {!show.length && <p className="mt-4 rounded-2xl border-2 border-dashed border-line-strong p-6 text-center">{done ? "아직 해결한 사건이 없어요. 「미완료」에서 하나 골라 보세요." : job ? `「${job}」에는 남은 사건이 없어요.` : "남은 사건이 없어요. 모두 해결했어요! 🎉"}</p>}
    <ul className="mt-4 grid gap-4">{show.map((c) => <li key={c.id} className={`relative rounded-2xl border-2 p-4 ${c.solved ? "border-[#3f7a4f] bg-[#eef6ec]" : now(c) ? "border-[3px] border-[#c4622d] bg-[#fff8ef]" : "border-line bg-white"}`}>
    {c.solved && <p className="mb-2 flex flex-wrap items-center gap-2 rounded-xl bg-[#3f7a4f] px-4 py-2 text-lg font-extrabold text-white">✅ 해결 완료{c.score && <span className="ml-auto rounded-full bg-white px-3 py-0.5 text-base text-[#2f5b3b]">{c.boss && !c.best ? "관리자 완료" : MEDAL[c.score.stars]}</span>}</p>}
    {now(c) && <p className="mb-2 rounded-xl bg-[#c4622d] px-4 py-2 text-lg font-extrabold text-white">🔥 진행 중인 의뢰</p>}
    <div className="flex flex-wrap items-center gap-2"><b className="text-xl">{c.locked.length ? "🔒 " : ""}{c.title}</b>{!c.solved && c.everSolved && <span className="rounded-full bg-[#dcebd8] px-3 py-0.5 text-sm font-bold text-[#2f5b3b]">🔁 다시 푸는 중</span>}<span className="rounded-full bg-[#dfe8f4] px-3 py-0.5 text-sm font-bold text-[#2f4a6b]">{c.job}</span><span className="rounded-full bg-[#efe2cf] px-3 py-0.5 text-sm font-bold text-[#6b4636]">{ZONE_ICON[caseZone(c.zones)]} {ZONE[caseZone(c.zones)]} 사건</span><span className="text-sm font-bold">난이도 <span aria-hidden="true" className="tracking-wider text-[#a2382c]">{"●".repeat(c.stars)}{"○".repeat(Math.max(0, 5 - c.stars))}</span> {LEVEL[c.stars]}</span>{c.stars >= 5 && <span className="rounded-full bg-[#241a2e] px-3 py-0.5 text-sm font-bold text-[#ffd98a]">🔥 힌트 없음, 추리는 한꺼번에 확인</span>}</div>
    <p className="mt-1 text-[15px]">{c.intro}</p><p className="mt-1 text-sm">📍 가는 곳: {c.zones.map((z) => ZONE[z] ?? z).join(" → ")}</p><p className="mt-1 text-sm font-bold text-[#855e4c]"><Counts v={c} /></p><p className="mt-1 text-sm">🎁 발자국 {c.reward ?? 0}개{c.badge ? `, 칭호 「${c.badge.label}」` : ""}{c.card ? ", 검은 명함" : ""}, 🥇 금메달이면 발자국 {c.bonus}개 더{c.everSolved ? ((c.best ?? 0) >= 3 ? " (모두 받았어요)" : " (금메달 보너스가 남았어요)") : ""}</p>
    {c.locked.length > 0 && <p className="mt-2 rounded-xl bg-[#f0e9e0] px-3 py-2 text-[15px]">🔒 {howToOpen(c.locked) ?? "아직 열리지 않은 사건이에요."} 열리면 의뢰인이 나타나요.</p>}
    {!c.locked.length && !c.taken && <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#fff4cf] px-3 py-2 text-[15px]"><p>❗ {ZONE[c.spots[0]?.zone] ?? "마을"}에서 <b>{c.spots[0]?.name}</b>에게 말을 걸어 보세요.</p>{way(c, c.spots[0]?.id)}</div>}
    {c.todo.length > 0 && <ul className="mt-2 space-y-1 rounded-xl bg-[#fff4cf] px-3 py-2 text-[15px]">{c.todo.map((t) => <li key={t.text} className="flex flex-wrap items-center justify-between gap-2 py-0.5"><span>▸ {t.text}</span>{way(c, t.spot)}</li>)}</ul>}
    {c.score && !(c.boss && !c.best) && <p className="mt-1 text-sm">틀린 답 {c.score.miss}번, 힌트 {c.score.hint}번</p>}
    <div className="mt-3 flex flex-wrap gap-2">{c.evidence.length > 0 && <button type="button" onClick={() => setBag(bag === c.id ? null : c.id)} aria-expanded={bag === c.id} className={GHOST}>📒 증거 {bag === c.id ? "접기" : "보기"}</button>}{c.solved && <button type="button" onClick={() => again(c.id)} className={GHOST}>{sure === c.id ? "정말 처음부터 다시?" : "다시 풀기"}</button>}{c.boss && !c.solved && !c.locked.length && <button type="button" onClick={() => finish(c.id)} title="관리자에게만 보여요. 풀지 않고 완료로 표시해요" className={GHOST}>{sure === `f${c.id}` ? "정말 완료로 표시할까요?" : "✅ 완료하기 (관리자)"}</button>}</div>
    {bag === c.id && <Bag list={c.evidence} />}</li>)}</ul>{!done && jobs.filter((j) => !job || j === job).map((j) => [j, later.filter((x) => x.job === j).length] as const).filter(([, n]) => n > 0).map(([j, n]) => <p key={j} className="mt-4 rounded-2xl border-2 border-dashed border-line-strong px-4 py-3 text-center text-[15px]">🔒 「{j}」 사건이 {n}개 더 있어요. 지금 사건을 풀면 하나씩 나타나요.<span className="mt-2 flex flex-wrap justify-center gap-2">{Object.keys(ZONE).map((z) => [z, later.filter((x) => x.job === j && x.zone === z).length] as const).filter(([, k]) => k > 0).map(([z, k]) => <span key={z} className="rounded-full bg-[#efe2cf] px-3 py-0.5 text-sm font-bold text-[#6b4636]">{ZONE_ICON[z]} {ZONE[z]} {k}개</span>)}</span></p>)}{slots.length + hidden > 0 && <section aria-label="모은 검은 명함" className="mt-4 rounded-2xl bg-[#241a2e] px-4 py-3 text-white"><p className="font-bold">🃏 검은 명함 {got.length}/{slots.length + hidden}</p><p className="mt-1 text-sm text-white/85">사건마다 발견되는 「만능 AI 상회」의 명함이에요. 새 사건이 올 때마다 자리가 늘어나요. 모을수록 이 회사의 정체에 가까워져요.</p><ul className="mt-2 flex flex-wrap gap-2">{slots.map((c) => <li key={c.id} title={c.title}>{c.everSolved ? <img src={c.card} alt={`${c.title}에서 얻은 명함`} className="h-10 w-16 rounded object-cover ring-2 ring-[#ffd76a]" /> : <span role="img" aria-label="빈 명함 자리" className="grid h-10 w-16 place-items-center rounded border-2 border-dashed border-white/40 text-white/60">?</span>}</li>)}{Array.from({ length: hidden }, (_, i) => <li key={`later${i}`}><span role="img" aria-label="빈 명함 자리" className="grid h-10 w-16 place-items-center rounded border-2 border-dashed border-white/40 text-white/60">?</span></li>)}</ul></section>}<p role="status" className={BAD}>{msg}</p></Pop>, document.body);
}
