"use client";

// 골목 사건 파일(방탈출, GAME-270). 2026-12-23 사용자 「화면 만들기」 → 질문지 「사건 창 하나로 끝까지 풀기」 · 「1단계는 혼자」 · 「브라우저 SQLite(sql.js)」.
// 2026-12-23 사용자 「마을 위쪽에 두지말고 … npc가 처음에 미션을 주게」 「이미 있는 존에서 단서를 찾게」: 장소 그림 대신 실제 존에 선 사건 인물 · 숨은 단서 앞에서
// E를 누르면 그 자리의 단계만 이 창으로 뜬다(spot). 자리(존 · 좌표 · 인물)는 DB의 places[].overlay.at 에 있다.
// 이 파일은 화면 엔진만 있다. 장소 · 단서 · 정답 · 함정 반응 · 힌트는 DB(escape_cases · escape_steps)에 있고,
// 서버는 지금 열린 단계의 문제 글과 푼 단계의 결과만 보낸다. 채점도 DB 함수가 한다.

import { useEffect, useMemo, useRef, useState } from "react";
import { footprintsChanged } from "@/lib/footprints/changed";

type Kind = "look" | "lock" | "say" | "show";
interface Give { id: string; name: string; desc: string }
interface Token { emblem: "crown" | "briefcase" | "leaf" | "camera"; num: number }
interface Frame { id: string; img: string; time: string }
interface Prompt {
  title: string; text: string; who?: string;
  // 2026-12-23 사용자 「선택지에서 고르는 문제 … 과일 세개 옮겨서 맞추는 퍼즐 … 종류 다양하게」: choice(고르기) · place(자리에 놓기) · jigsaw(조각 맞추기) · dir(방향 자물쇠) 추가
  input?: { type: "digits" | "letters" | "order" | "nameNum" | "choice" | "place" | "jigsaw" | "dir"; len?: number; labels?: string[];
    options?: string[]; items?: { id: string; icon: string; label: string }[]; slots?: string[]; pieces?: { id: string; lines: string[] }[]; cols?: number };
  extra?: { clock?: string; frames?: Frame[]; pages?: string[]; mirror?: string; notes?: string[]; formula?: string[] };
}
interface Step { id: string; place: string; kind: Kind; prompt: Prompt; solved: boolean; hint: number; hints: number; reveal?: { text: string; gives?: Give[]; token?: Token } }
export interface CaseAt { zone: string; x: number; y: number; npc?: number; glow?: boolean; hide?: string }
interface Place { id: string; name: string; img: string | null; desc: string; overlay?: { clock?: { x: number; y: number; d: number; at: string }; at?: CaseAt } | null }
interface FinalQ { culprit: string[]; motive: string[]; method: string[] }
export interface CaseView {
  case: { id: string; title: string; intro: string; reward: number };
  places: Place[]; steps: Step[]; db: string[];
  final: { q: FinalQ; solved: boolean; canTry: boolean; ending?: string } | null;
  hintsUsed: number; tries: number; solvedAt: string | null;
}

const EMBLEM: Record<Token["emblem"], { icon: string; name: string }> = {
  crown: { icon: "👑", name: "왕국" }, briefcase: { icon: "💼", name: "사무실" }, leaf: { icon: "🍃", name: "숲" }, camera: { icon: "🎬", name: "스튜디오" },
};

/** 사건의 지금 상태(열린 자리 · 단계). 마을이 사건 인물과 숨은 단서를 세울 때 쓴다 */
export async function loadCase(caseId = "case01"): Promise<CaseView> { return (await call({ do: "open", case: caseId })).result as unknown as CaseView; }
/** 지금 이 존에 세울 자리: 인물은 늘, 숨은 단서는 아직 안 푼 단계가 있을 때만 */
export function caseSpots(view: CaseView | null, zone: string) {
  if (!view) return [];
  return view.places.flatMap((p) => {
    const at = p.overlay?.at;
    if (!at || at.zone !== zone) return [];
    const left = view.steps.filter((s) => s.place === p.id && !s.solved).length + (p.id === "daon" && view.final && !view.final.solved ? 1 : 0);
    return at.npc || left > 0 ? [{ id: p.id, name: p.name.split(" · ").pop() ?? p.name, at, left }] : [];
  });
}
const ZONE_NAME: Record<string, string> = { golmok: "골목 마을", village: "마을", office: "오피스", medieval: "중세 왕국", fantasy: "판타지 숲", creator: "크리에이터 스튜디오" };

async function call(body: Record<string, unknown>) {
  const r = await fetch("/api/space/escape", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const j = r ? await r.json().catch(() => null) : null;
  if (!r || !r.ok) throw new Error(j?.message ?? "연결이 잠시 끊겼어요. 다시 해 주세요.");
  return j as { result: Record<string, unknown>; footprints?: number };
}

/** 열쇠 조각: 그림은 public, 숫자는 코드로 원판 위에 얹는다(원판 중심 가로 33% · 세로 58%) */
function KeyPiece({ t, size = 64 }: { t: Token; size?: number }) {
  return (
    <span className="relative inline-block shrink-0" style={{ width: size, height: size }} title={`${EMBLEM[t.emblem].name} 조각 ${t.num}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/space/escape/case01/key-${t.emblem}.webp`} alt={`${EMBLEM[t.emblem].name} 열쇠 조각`} className="h-full w-full" />
      <b className="absolute -translate-x-1/2 -translate-y-1/2 font-serif" style={{ left: "33%", top: "58%", fontSize: size * 0.22, color: "#46290c" }}>{t.num}</b>
    </span>
  );
}

/** 멈춘 벽시계: 바늘을 코드로 그려 시각을 정확히 맞춘다 */
function Clock({ at, bare = false, className = "h-24 w-24" }: { at: string; bare?: boolean; className?: string }) {
  const [h, m] = at.split(":").map(Number);
  const ma = (m / 60) * 360, ha = ((h % 12) / 12) * 360 + m / 2;
  const hand = (deg: number, len: number, w: number) => <line x1="50" y1="50" x2={50 + len * Math.sin((deg * Math.PI) / 180)} y2={50 - len * Math.cos((deg * Math.PI) / 180)} stroke="#3b2a1a" strokeWidth={w} strokeLinecap="round" />;
  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-label="멈춘 벽시계">
      <circle cx="50" cy="50" r={bare ? 50 : 46} fill="#f5ead6" stroke={bare ? "none" : "#7a5230"} strokeWidth="5" />
      {Array.from({ length: 12 }, (_, i) => <line key={i} x1="50" y1="9" x2="50" y2="15" stroke="#7a5230" strokeWidth="2.5" transform={`rotate(${i * 30} 50 50)`} />)}
      {hand(ha, 24, 5)}{hand(ma, 34, 3)}<circle cx="50" cy="50" r="3.5" fill="#3b2a1a" />
    </svg>
  );
}

type SqlJs = import("sql.js").SqlJsStatic;
let sqlJs: Promise<SqlJs> | null = null;
/** sql.js(SQLite 웹어셈블리)는 번들에 넣지 않고 public/sqljs 에서 사건 DB를 열 때만 받는다 */
function loadSqlJs(): Promise<SqlJs> {
  sqlJs ??= new Promise<SqlJs>((resolve, reject) => {
    const w = window as unknown as { initSqlJs?: (c: { locateFile: () => string }) => Promise<SqlJs> };
    const go = () => w.initSqlJs!({ locateFile: () => "/sqljs/sql-wasm.wasm" }).then(resolve, reject);
    if (w.initSqlJs) return go();
    const el = document.createElement("script");
    el.src = "/sqljs/sql-wasm.js"; el.async = true; el.onload = go; el.onerror = () => { sqlJs = null; reject(new Error("load")); };
    document.head.appendChild(el);
  });
  return sqlJs;
}

/** 사건 데이터베이스: 브라우저 안 SQLite. 열린 데이터 묶음만 넣는다. 쿼리는 몇 번이든 쓸 수 있다 */
function CaseDb({ sqls }: { sqls: string[] }) {
  const db = useRef<import("sql.js").Database | null>(null);
  const [tables, setTables] = useState<{ name: string; cols: string[] }[]>([]);
  const [q, setQ] = useState("SELECT * FROM incident_reports WHERE place LIKE '%골동품%'");
  const [out, setOut] = useState<{ cols: string[]; rows: unknown[][] } | null>(null);
  const [err, setErr] = useState("");
  const key = sqls.join("\n").length;
  useEffect(() => {
    let live = true;
    (async () => {
      const SQL = await loadSqlJs();
      if (!live) return;
      db.current?.close();
      const d = new SQL.Database();
      for (const s of sqls) d.run(s);
      db.current = d;
      const names = d.exec("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")[0]?.values.map((v) => String(v[0])) ?? [];
      setTables(names.map((n) => ({ name: n, cols: (d.exec(`PRAGMA table_info(${n})`)[0]?.values ?? []).map((c) => String(c[1])) })));
    })().catch(() => setErr("사건 데이터베이스를 열지 못했어요."));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => () => db.current?.close(), []);
  const run = () => {
    setErr(""); setOut(null);
    const d = db.current; if (!d) return;
    if (!/^\s*(select|with|pragma)\b/i.test(q)) { setErr("여기서는 조회(SELECT)만 할 수 있어요."); return; }
    try {
      const r = d.exec(q)[0];
      setOut(r ? { cols: r.columns, rows: r.values.slice(0, 200) } : { cols: [], rows: [] });
    } catch (e) { setErr(`쿼리를 다시 볼까요? (${(e as Error).message})`); }
  };
  const PIECES = ["SELECT * FROM ", "WHERE ", "AND ", "ORDER BY ", " DESC", " LIMIT 1", "JOIN ", " ON ", "SUM(", "COUNT(*)", "LIKE '%%'"];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {tables.map((t) => (
          <button key={t.name} type="button" onClick={() => setQ(`SELECT * FROM ${t.name}`)} className="rounded-xl border border-line bg-cream px-3 py-2 text-left text-xs hover:border-mocha">
            <b className="block text-ink">{t.name}</b><span className="text-mute">{t.cols.join(" · ")}</span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-1">
        {PIECES.map((p) => <button key={p} type="button" onClick={() => setQ((v) => v.trimEnd() + " " + p.trim() + " ")} className="rounded-md bg-mocha-tint px-2 py-1 font-mono text-xs text-mocha-deep">{p.trim()}</button>)}
      </div>
      <textarea value={q} onChange={(e) => setQ(e.target.value)} rows={3} spellCheck={false} className="w-full rounded-xl border border-line bg-paper p-3 font-mono text-sm" aria-label="SQL 쿼리" />
      <div className="flex gap-2">
        <button type="button" onClick={run} className="rounded-xl bg-mocha px-4 py-2 text-sm font-bold text-paper">실행</button>
        <button type="button" onClick={() => setQ("")} className="rounded-xl border border-line px-3 py-2 text-sm">지우기</button>
      </div>
      {err && <p className="text-sm text-rosetan">{err}</p>}
      {out && (out.rows.length === 0 ? <p className="text-sm text-mute">결과가 없어요.</p> : (
        <div className="max-h-64 overflow-auto rounded-xl border border-line">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-gardenia"><tr>{out.cols.map((c) => <th key={c} className="px-2 py-1">{c}</th>)}</tr></thead>
            <tbody>{out.rows.map((r, i) => <tr key={i} className="border-t border-line">{r.map((v, j) => <td key={j} className="px-2 py-1">{String(v)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      ))}
    </div>
  );
}

const POTION: Record<string, { c: string; n: string }> = { red: { c: "#e5484d", n: "빨강" }, blue: { c: "#3b82f6", n: "파랑" }, green: { c: "#3fa66a", n: "초록" } };
const ARROW: Record<string, string> = { U: "↑", D: "↓", L: "←", R: "→" };
const BTN = "rounded-xl bg-mocha px-4 py-2 text-sm font-bold text-paper disabled:opacity-40";

/** 자리에 놓기: 물건을 누르고 놓을 자리를 누른다(끌어도 된다). 답은 왼쪽 자리부터 물건 id를 이은 글자 */
function PlacePuzzle({ items, slots, onTry }: { items: { id: string; icon: string; label: string }[]; slots: string[]; onTry: (a: string) => void }) {
  const [at, setAt] = useState<(string | null)[]>(() => slots.map(() => null));
  const [pick, setPick] = useState<string | null>(null);
  const put = (i: number, id: string | null) => setAt((old) => { const n = old.map((x) => (x === id ? null : x)); n[i] = id; return n; });
  const of = (id: string) => items.find((x) => x.id === id)!;
  return (
    <div className="space-y-3">
      <div className="flex min-h-[72px] flex-wrap gap-2 rounded-xl bg-cream p-2" aria-label="아직 놓지 않은 것">
        {items.filter((x) => !at.includes(x.id)).map((x) => (
          <button key={x.id} type="button" draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", x.id)} aria-pressed={pick === x.id} onClick={() => setPick(pick === x.id ? null : x.id)}
            className={`rounded-xl border-2 bg-paper px-3 py-1.5 text-center ${pick === x.id ? "border-mocha" : "border-line"}`}><span className="block text-3xl">{x.icon}</span><span className="text-xs">{x.label}</span></button>
        ))}
      </div>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${slots.length}, minmax(0, 1fr))` }}>
        {slots.map((name, i) => (
          <button key={name} type="button" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const id = e.dataTransfer.getData("text/plain"); if (items.some((x) => x.id === id)) { put(i, id); setPick(null); } }}
            onClick={() => { if (pick) { put(i, pick); setPick(null); } else if (at[i]) put(i, null); }}
            className={`flex min-h-[92px] flex-col items-center justify-center rounded-xl border-2 border-dashed ${at[i] ? "border-mocha bg-mocha-tint" : "border-line-strong bg-paper"}`} aria-label={`${name} 자리`}>
            {at[i] ? <><span className="text-4xl">{of(at[i]!).icon}</span><span className="text-xs">{of(at[i]!).label}</span></> : <span className="text-xs text-mute">비어 있음</span>}
            <span className="mt-1 text-xs font-bold text-mocha-deep">{name}</span>
          </button>
        ))}
      </div>
      <button type="button" disabled={at.some((x) => !x)} onClick={() => onTry(at.join(""))} className={BTN}>이렇게 놓기</button>
    </div>
  );
}

/** 조각 맞추기: 조각 둘을 차례로 누르면 자리가 바뀐다. 답은 왼쪽 위부터 조각 id를 이은 글자 */
function Jigsaw({ pieces, cols, onTry }: { pieces: { id: string; lines: string[] }[]; cols: number; onTry: (a: string) => void }) {
  const [order, setOrder] = useState(() => pieces.map((x) => x.id));
  const [sel, setSel] = useState<number | null>(null);
  const tap = (i: number) => { if (sel === null) { setSel(i); return; } setOrder((o) => { const n = [...o]; [n[sel], n[i]] = [n[i], n[sel]]; return n; }); setSel(null); };
  return (
    <div className="space-y-3">
      <div className="inline-grid gap-0.5 rounded-lg bg-line-strong p-0.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {order.map((id, i) => { const pc = pieces.find((x) => x.id === id)!; return (
          <button key={id} type="button" aria-pressed={sel === i} onClick={() => tap(i)} className={`w-32 bg-[#fbf3df] px-2 py-3 text-left font-serif text-sm leading-6 sm:w-40 ${sel === i ? "outline outline-2 outline-mocha" : ""}`}>
            {pc.lines.map((l, k) => <span key={k} className={`block whitespace-pre ${i % cols ? "" : "text-right"}`}>{l}</span>)}
          </button>
        ); })}
      </div>
      <div><button type="button" onClick={() => onTry(order.join(""))} className={BTN}>맞춰 보기</button></div>
    </div>
  );
}

function StepCard({ s, items, onTry, onHint, hintText, reply }: {
  s: Step; items: Give[]; onTry: (answer: string | null) => void; onHint: () => void; hintText?: string; reply?: string;
}) {
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const inp = s.prompt.input;
  const ex = s.prompt.extra;
  const answer = inp?.type === "nameNum" ? `${a}${b}` : a;
  return (
    <section className={`rounded-2xl border p-4 ${s.solved ? "border-tendril/50 bg-tendril/5" : "border-line bg-paper"}`}>
      <h4 className="flex items-center gap-2 font-bold">{s.solved ? "✅" : s.kind === "lock" ? "🔒" : s.kind === "show" ? "🧾" : s.kind === "say" ? "💬" : "🔍"} {s.prompt.title}</h4>
      <p className="mt-1 text-sm text-ink-soft">{s.prompt.text}</p>
      {ex?.clock && <div className="mt-2"><Clock at={ex.clock} /></div>}
      {ex?.pages && <ol className="mt-2 grid gap-1 text-sm">{ex.pages.map((p, i) => <li key={i} className="rounded-lg bg-gardenia px-3 py-1"><b className="mr-2 text-mute">{i + 1}쪽</b><span className="tracking-[0.3em]">{p}</span></li>)}</ol>}
      {ex?.mirror && <p className="mt-2 inline-block rounded-lg bg-gardenia px-4 py-2 text-2xl font-bold" style={{ transform: "scaleX(-1)" }} aria-label="거울 글씨">{ex.mirror}</p>}
      {ex?.notes && <ul className="mt-2 grid gap-1.5 sm:grid-cols-3">{ex.notes.map((n, i) => <li key={i} className="rounded-lg bg-[#fff3c4] px-3 py-2 text-sm shadow-sm">📝 {n}</li>)}</ul>}
      {ex?.formula && <p className="mt-2 flex flex-wrap items-center gap-1.5 rounded-xl bg-gardenia px-4 py-3 text-2xl font-bold" aria-label={ex.formula.map((t) => POTION[t]?.n ?? t).join(" ")}>
        {ex.formula.map((t, i) => POTION[t] ? <span key={i} className="inline-flex flex-col items-center"><span className="block h-9 w-7 rounded-b-full rounded-t-md border-2 border-ink/40" style={{ background: POTION[t].c }} /><span className="text-xs font-normal">{POTION[t].n}</span></span> : <span key={i}>{t}</span>)}
      </p>}
      {ex?.frames && (
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {ex.frames.map((f) => (
            <figure key={f.id} role={!s.solved && inp?.type === "order" ? "button" : undefined} tabIndex={!s.solved && inp?.type === "order" ? 0 : undefined}
              onClick={() => { if (!s.solved && inp?.type === "order") setA((v) => (v.includes(f.id) ? v.replace(f.id, "") : (v + f.id).slice(0, inp.len ?? 20))); }}
              className={`relative overflow-hidden rounded-lg bg-ink ${!s.solved && inp?.type === "order" ? "cursor-pointer" : ""} ${a.includes(f.id) && inp?.type === "order" ? "ring-4 ring-mocha" : ""}`}>
              {!s.solved && inp?.type === "order" && a.includes(f.id) && <span className="absolute bottom-1.5 left-1.5 z-10 grid h-8 w-8 place-items-center rounded-full bg-mocha text-base font-extrabold text-paper">{a.indexOf(f.id) + 1}</span>}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.img} alt={`CCTV 장면 ${f.id}`} className="w-full opacity-90 [filter:contrast(1.05)_saturate(0.8)]" loading="lazy" />
              <span className="absolute left-1.5 top-1 rounded bg-ink/70 px-1.5 text-xs font-bold text-paper">{f.id}</span>
              <span className="absolute right-1.5 top-1 rounded bg-ink/70 px-1.5 font-mono text-xs text-[#ff6b6b]">● {f.time}</span>
            </figure>
          ))}
        </div>
      )}
      {s.solved ? (
        <div className="mt-3 rounded-xl bg-cream p-3 text-sm">
          <p>{s.reveal?.text}</p>
          {s.reveal?.gives?.map((g) => <p key={g.id} className="mt-1 text-mocha-deep">📒 수첩에 넣음: <b>{g.name}</b></p>)}
          {s.reveal?.token && <div className="mt-2 flex items-center gap-2"><KeyPiece t={s.reveal.token} size={56} /><span className="text-mocha-deep">{EMBLEM[s.reveal.token.emblem].icon} 열쇠 조각을 얻었어요</span></div>}
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          {s.kind === "look" && <button type="button" onClick={() => onTry(null)} className="rounded-xl bg-mocha px-4 py-2 text-sm font-bold text-paper">살펴보기</button>}
          {s.kind === "show" && (items.length ? (
            <div className="flex flex-wrap gap-2">{items.map((g) => <button key={g.id} type="button" onClick={() => onTry(g.id)} className="rounded-xl border border-line bg-cream px-3 py-2 text-sm hover:border-mocha" title={g.desc}>{g.name} 보여 주기</button>)}</div>
          ) : <p className="text-sm text-mute">수첩에 보여 줄 물건이 아직 없어요.</p>)}
          {inp?.type === "choice" && <div className="grid gap-2 sm:grid-cols-2">{inp.options?.map((o, i) => <button key={o} type="button" onClick={() => onTry(String(i + 1))} className="rounded-xl border border-line bg-cream px-3 py-2.5 text-left text-sm hover:border-mocha"><b className="mr-2 text-mocha-deep">{i + 1}</b>{o}</button>)}</div>}
          {inp?.type === "place" && inp.items && inp.slots && <PlacePuzzle items={inp.items} slots={inp.slots} onTry={onTry} />}
          {inp?.type === "jigsaw" && inp.pieces && <Jigsaw pieces={inp.pieces} cols={inp.cols ?? 2} onTry={onTry} />}
          {inp?.type === "dir" && (
            <div className="space-y-2">
              <p className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-gardenia px-3 font-mono text-2xl" aria-label="누른 화살표">{a ? [...a].map((c, i) => <span key={i}>{ARROW[c]}</span>) : <span className="text-sm text-mute">화살표를 {inp.len}번 누르세요</span>}</p>
              <div className="grid w-40 grid-cols-3 gap-1.5">
                {(["", "U", "", "L", "", "R", "", "D", ""] as const).map((c, i) => c ? <button key={i} type="button" disabled={a.length >= (inp.len ?? 4)} onClick={() => setA((v) => v + c)} className="h-12 rounded-xl bg-cream text-2xl font-bold ring-1 ring-line hover:bg-mocha-tint disabled:opacity-40" aria-label={ARROW[c]}>{ARROW[c]}</button> : <span key={i} />)}
              </div>
              <div className="flex gap-2"><button type="button" disabled={a.length !== (inp.len ?? 4)} onClick={() => { onTry(a); setA(""); }} className={BTN}>열어 보기</button><button type="button" onClick={() => setA("")} className="rounded-xl border border-line px-3 py-2 text-sm">지우기</button></div>
            </div>
          )}
          {(s.kind === "lock" || s.kind === "say") && inp && !["choice", "place", "jigsaw", "dir"].includes(inp.type) && (
            <form onSubmit={(e) => { e.preventDefault(); if (answer.trim()) onTry(answer); }} className="flex flex-wrap items-center gap-2">
              {inp.type === "nameNum" ? (<>
                <input value={a} onChange={(e) => setA(e.target.value)} maxLength={8} placeholder={inp.labels?.[0] ?? "이름"} className="w-28 rounded-xl border border-line px-3 py-2" />
                <input value={b} onChange={(e) => setB(e.target.value.replace(/\D/g, ""))} maxLength={3} inputMode="numeric" placeholder={inp.labels?.[1] ?? "번호"} className="w-24 rounded-xl border border-line px-3 py-2" />
              </>) : (
                <input value={a} onChange={(e) => setA(inp.type === "digits" ? e.target.value.replace(/\D/g, "") : inp.type === "order" ? e.target.value.toUpperCase().replace(/[^A-Z]/g, "") : e.target.value)}
                  maxLength={inp.len ?? 20} inputMode={inp.type === "digits" ? "numeric" : "text"}
                  placeholder={inp.type === "digits" ? `숫자 ${inp.len}칸` : inp.type === "order" ? `장면을 순서대로 누르세요` : `글자 ${inp.len}칸`}
                  className="w-48 rounded-xl border border-line px-3 py-2 font-mono tracking-widest" />
              )}
              <button type="submit" className="rounded-xl bg-mocha px-4 py-2 text-sm font-bold text-paper">{s.kind === "lock" ? "열어 보기" : "말하기"}</button>
            </form>
          )}
          {reply && <p className="rounded-xl bg-rosetan/10 px-3 py-2 text-sm text-ink">{reply}</p>}
          {s.hints > 0 && (
            <div className="text-sm">
              <button type="button" onClick={onHint} className="text-mocha-deep underline underline-offset-2">🕯️ 다온에게 묻기 {s.hint > 0 ? `(${s.hint}/${s.hints})` : ""}</button>
              {hintText && <p className="mt-1 rounded-xl bg-gardenia px-3 py-2">다온: 「{hintText}」</p>}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export default function EscapeCase({ caseId = "case01", spot = null, onView, onClose }: { caseId?: string; spot?: string | null; onView?: (v: CaseView) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [view, setViewRaw] = useState<CaseView | null>(null);
  const seen = useRef(onView);
  useEffect(() => { seen.current = onView; });
  const setView = (v: CaseView) => { setViewRaw(v); seen.current?.(v); };
  const [error, setError] = useState("");
  const [place, setPlace] = useState<string | null>(null);
  const [tab, setTab] = useState<"place" | "note" | "db" | "final">("place");
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [hints, setHints] = useState<Record<string, string>>({});
  const [toast, setToast] = useState("");
  const [pick, setPick] = useState<{ culprit?: number; motive?: number; method?: number }>({});
  const [nudge, setNudge] = useState<string[]>([]);

  useEffect(() => {
    ref.current?.showModal();
    let live = true;
    call({ do: "open", case: caseId }).then((r) => { if (live) { const v = r.result as unknown as CaseView; setViewRaw(v); seen.current?.(v); } }).catch((e: Error) => live && setError(e.message));
    return () => { live = false; };
  }, [caseId]);

  const items = useMemo(() => (view?.steps ?? []).flatMap((s) => (s.solved ? s.reveal?.gives ?? [] : [])), [view]);
  const tokens = useMemo(() => (view?.steps ?? []).flatMap((s) => (s.solved && s.reveal?.token ? [s.reveal.token] : [])), [view]);
  const left = (p: string) => (view?.steps ?? []).filter((s) => s.place === p && !s.solved).length;
  const here = spot ?? place ?? view?.places.find((p) => left(p.id) > 0)?.id ?? view?.places[0]?.id ?? null;

  const tryStep = async (s: Step, answer: string | null) => {
    try {
      const r = (await call({ do: "try", case: caseId, step: s.id, answer })).result as { ok: boolean; reply?: string; view?: CaseView };
      if (r.ok && r.view) {
        const before = new Set(view?.places.map((p) => p.id));
        setView(r.view);
        setReplies((x) => { const n = { ...x }; delete n[s.id]; return n; });
        const opened = r.view.places.filter((p) => !before.has(p.id)).map((p) => (p.overlay?.at ? `${p.name}${p.overlay.at.glow ? " ✨" : ""}` : p.name));
        if (opened.length) setToast(`새로 갈 수 있는 곳: ${opened.join(" · ")}`);
      } else setReplies((x) => ({ ...x, [s.id]: r.reply ?? "아니에요." }));
    } catch (e) { setReplies((x) => ({ ...x, [s.id]: (e as Error).message })); }
  };
  const askHint = async (s: Step) => {
    try {
      const r = (await call({ do: "hint", case: caseId, step: s.id })).result as { hint: string; level: number };
      setHints((x) => ({ ...x, [s.id]: r.hint }));
      setViewRaw((v) => v && { ...v, steps: v.steps.map((t) => (t.id === s.id ? { ...t, hint: r.level } : t)) });
    } catch (e) { setHints((x) => ({ ...x, [s.id]: (e as Error).message })); }
  };
  const submit = async () => {
    try {
      const r = await call({ do: "submit", case: caseId, ...pick });
      const res = r.result as { ok: boolean; nudge?: string[]; won?: number; view?: CaseView };
      if (res.ok && res.view) { setView(res.view); setNudge([]); if (res.won) { footprintsChanged(); setToast(`사건 해결! 발자국 ${res.won}`); } }
      else { setNudge(res.nudge ?? []); setViewRaw((v) => v && v.final ? { ...v, final: { ...v.final, canTry: false } } : v); }
    } catch (e) { setNudge([(e as Error).message]); }
  };

  const cur = view?.places.find((p) => p.id === here);
  return (
    <dialog ref={ref} onClose={(e) => { if (e.target === ref.current) onClose(); }} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}
      onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} aria-labelledby="escape-title"
      className="m-auto h-[92dvh] w-[min(1100px,calc(100vw-16px))] overflow-hidden rounded-3xl border-0 bg-paper p-0 text-ink shadow-xl backdrop:bg-ink/60">
      {!view ? (
        <div className="p-8"><p className="text-sm text-ink-soft">{error || "사건 파일을 펼치는 중…"}</p><button type="button" onClick={() => ref.current?.close()} className="mt-4 rounded-xl border border-line px-4 py-2 text-sm">닫기</button></div>
      ) : (
        <div className="flex h-full flex-col">
          <header className="flex flex-wrap items-center gap-3 border-b border-line bg-cream px-5 py-3">
            <h2 id="escape-title" className="text-lg font-extrabold">🔍 골목 사건 파일 · {view.case.title}</h2>
            <div className="flex items-center gap-1" aria-label="모은 열쇠 조각">
              {(["crown", "briefcase", "leaf", "camera"] as const).map((em) => { const t = tokens.find((x) => x.emblem === em); return t ? <span key={em} className="flex items-center rounded-full bg-paper pr-2.5 ring-1 ring-line" title={`${EMBLEM[em].name} 조각`}><KeyPiece t={t} size={40} /><b className="font-serif text-lg text-mocha-deep">{t.num}</b></span> : <span key={em} className="grid h-10 w-10 place-items-center rounded-full border border-dashed border-line-strong text-sm opacity-50">{EMBLEM[em].icon}</span>; })}
            </div>
            <span className="text-xs text-mute">힌트 {view.hintsUsed}번 · 단서 {view.steps.filter((s) => s.solved).length}개</span>
            <nav className="ml-auto flex gap-1 text-sm">
              {([["place", spot ? "📍 이곳" : "🗺️ 장소"], ["note", "📒 수첩"], ["db", "🗄️ 사건 DB"], ...(view.final && (!spot || spot === "daon") ? [["final", "⚖️ 다온에게 말하기"]] : [])] as [typeof tab, string][]).map(([k, l]) => (
                <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={`rounded-xl px-3 py-1.5 ${tab === k ? "bg-mocha text-paper" : "hover:bg-gardenia"}`}>{l}</button>
              ))}
              <button type="button" onClick={() => ref.current?.close()} className="rounded-xl px-3 py-1.5 hover:bg-gardenia" aria-label="닫기">✕</button>
            </nav>
          </header>
          {toast && <button type="button" onClick={() => setToast("")} className="bg-tendril/15 px-5 py-2 text-left text-sm font-bold text-ink">✨ {toast}</button>}
          <div className="min-h-0 flex-1 overflow-auto">
            {tab === "place" && (
              <div className={`grid gap-4 p-5 ${spot ? "" : "md:grid-cols-[200px_1fr]"}`}>
                <ul className={spot ? "hidden" : "flex gap-2 overflow-x-auto md:flex-col"}>
                  {view.places.map((p) => (
                    <li key={p.id}><button type="button" onClick={() => setPlace(p.id)} className={`w-full whitespace-nowrap rounded-xl px-3 py-2 text-left text-sm ${p.id === here ? "bg-mocha text-paper" : "bg-cream hover:bg-gardenia"}`}>
                      {p.name}{left(p.id) > 0 && <span className="ml-1 rounded-full bg-rosetan px-1.5 text-xs text-paper">{left(p.id)}</span>}
                    </button></li>
                  ))}
                </ul>
                {cur && (
                  <div className="space-y-3">
                    {cur.img && (
                      <div className="relative mx-auto w-full max-w-[min(100%,calc(46dvh*16/9))]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={cur.img} alt={cur.name} className="w-full rounded-2xl" />
                        {/* 그림 속 벽시계 바늘 대신 코드로 정확한 시각을 그린다 */}
                        {cur.overlay?.clock && <div className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${cur.overlay.clock.x}%`, top: `${cur.overlay.clock.y}%`, width: `${cur.overlay.clock.d}%`, aspectRatio: "1" }}><Clock at={cur.overlay.clock.at} bare className="h-full w-full" /></div>}
                      </div>
                    )}
                    {spot && <h3 className="text-base font-extrabold">📍 {cur.name}</h3>}
                    {cur.desc && <p className="text-sm text-ink-soft">{cur.desc}</p>}
                    {spot && !view.steps.some((s) => s.place === cur.id) && <p className="rounded-xl bg-cream px-3 py-2 text-sm text-ink-soft">아직 여기서 할 일이 없어요. 수첩에서 갈 수 있는 곳을 확인해 보세요.</p>}
                    {spot === "daon" && view.final && !view.final.solved && <button type="button" onClick={() => setTab("final")} className="rounded-xl bg-mocha px-4 py-2 text-sm font-bold text-paper">⚖️ 다온에게 범인 · 동기 · 방법 말하기</button>}
                    {view.steps.filter((s) => s.place === cur.id).map((s) => (
                      <StepCard key={s.id} s={s} items={items} onTry={(ans) => tryStep(s, ans)} onHint={() => askHint(s)} hintText={hints[s.id]} reply={replies[s.id]} />
                    ))}
                  </div>
                )}
              </div>
            )}
            {tab === "note" && (
              <div className="space-y-4 p-5">
                <p className="text-sm text-ink-soft">{view.case.intro}</p>
                <h3 className="font-bold">지금 갈 수 있는 곳</h3>
                <ul className="flex flex-wrap gap-2 text-sm">
                  {view.places.filter((p) => p.overlay?.at && (view.steps.some((s) => s.place === p.id && !s.solved) || (p.id === "daon" && view.final && !view.final.solved))).map((p) => (
                    <li key={p.id} className="rounded-xl bg-mocha-tint px-3 py-1.5 text-mocha-deep">{p.overlay!.at!.glow ? "✨" : "💬"} <b>{ZONE_NAME[p.overlay!.at!.zone] ?? ""}</b> · {p.name.split(" · ").pop()}</li>
                  ))}
                  {!view.places.some((p) => p.overlay?.at && (view.steps.some((s) => s.place === p.id && !s.solved) || (p.id === "daon" && view.final && !view.final.solved))) && <li className="text-mute">{view.final?.solved ? "사건을 해결했어요." : "지금은 없어요."}</li>}
                </ul>
                <h3 className="font-bold">물건 · 증거</h3>
                {items.length ? <ul className="grid gap-2 sm:grid-cols-2">{items.map((g) => <li key={g.id} className="rounded-xl bg-cream px-3 py-2 text-sm"><b>{g.name}</b><br /><span className="text-mute">{g.desc}</span></li>)}</ul> : <p className="text-sm text-mute">아직 없어요.</p>}
                <h3 className="font-bold">알아낸 것</h3>
                <ol className="space-y-2 text-sm">{view.steps.filter((s) => s.solved).map((s) => <li key={s.id} className="rounded-xl border border-line px-3 py-2"><b>{s.prompt.title}</b> — {s.reveal?.text}</li>)}</ol>
              </div>
            )}
            {tab === "db" && <div className="p-5">{view.db.length ? <CaseDb sqls={view.db} /> : <p className="text-sm text-mute">다온에게 먼저 이야기를 들어 보세요.</p>}</div>}
            {tab === "final" && view.final && (
              <div className="space-y-4 p-5">
                {view.final.solved ? (
                  <div className="rounded-2xl bg-tendril/10 p-5"><h3 className="text-lg font-extrabold">🏮 사건 해결</h3><p className="mt-2 text-sm leading-7">{view.final.ending}</p></div>
                ) : (<>
                  <p className="text-sm text-ink-soft">범인 · 동기 · 방법을 하나씩 골라 내세요. 셋 다 맞아야 해결이에요. 틀리면 내일 다시 낼 수 있어요.</p>
                  {(["culprit", "motive", "method"] as const).map((k) => (
                    <fieldset key={k} className="rounded-2xl border border-line p-3">
                      <legend className="px-1 font-bold">{k === "culprit" ? "범인" : k === "motive" ? "동기" : "방법"}</legend>
                      <div className="flex flex-wrap gap-2">{view.final!.q[k].map((o, i) => (
                        <button key={o} type="button" aria-pressed={pick[k] === i + 1} onClick={() => setPick((p) => ({ ...p, [k]: i + 1 }))} className={`rounded-xl px-3 py-2 text-sm ${pick[k] === i + 1 ? "bg-mocha text-paper" : "bg-cream hover:bg-gardenia"}`}>{o}</button>
                      ))}</div>
                    </fieldset>
                  ))}
                  <button type="button" disabled={!view.final.canTry || !pick.culprit || !pick.motive || !pick.method} onClick={submit} className="rounded-xl bg-mocha px-5 py-2.5 font-bold text-paper disabled:opacity-40">{view.final.canTry ? "다온에게 말하기" : "오늘은 이미 말했어요"}</button>
                  {nudge.map((n) => <p key={n} className="rounded-xl bg-rosetan/10 px-3 py-2 text-sm">{n}</p>)}
                </>)}
              </div>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
