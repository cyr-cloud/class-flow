"use client";

// 사건 파일(GAME-292) 힐링 퍼즐과 고르기 판. 2026-12-24 사용자 「중간중간 힐링할수있는 퍼즐이나 그냥 스도쿠 … 퍼즐맞추기 이런거도 넣어줘」.
// 다른 사건도 자료만 바꿔 쓴다. 사건의 정답은 두지 않는다(카드 나누기는 onCheck 만 답을 안다).
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useDraft } from "./caseDraft";
import css from "./CasePuzzles.module.css";

/** 퍼즐 틀. 막히면 넘어갈 수 있다(점수에는 안 들어간다). 처음부터 버튼을 보여 주고 1분 뒤에 열린다(2026-12-30 사용자 「이런데서 막혀서 다음 문제 못풀면 어떻게해?」). 나갔다 와도 시간은 이어진다 */
export function PuzzleFrame({ title, help, skipAfter = 60, onSkip, onBack, children }: { title: string; help: ReactNode; /** 초 */ skipAfter?: number; onSkip?: () => void; /** 이 퍼즐을 연 방으로 돌아가기 */ onBack?: () => void; children: ReactNode }) {
  const [spent, setSpent] = useDraft("spent", 0), left = Math.max(0, skipAfter - spent), late = left === 0;
  useEffect(() => { if (late) return; const t = setInterval(() => setSpent((n) => n + 1), 1000); return () => clearInterval(t); }, [late, setSpent]);
  return <section className={css.frame} aria-label={title}>{onBack && <button type="button" className={css.back} onClick={onBack}>← 방으로 돌아가기</button>}<h2>{title}</h2><p className={css.help}>{help}</p>{children}{onSkip && <div className={css.skip}><p>{late ? "막혔다면 건너뛰어도 괜찮아요. 점수는 깎이지 않아요." : "어려우면 잠시 뒤에 건너뛸 수 있어요. 점수는 깎이지 않아요."}</p><button type="button" disabled={!late} onClick={onSkip}>{late ? "이 퍼즐 건너뛰기" : `건너뛰기 (${left}초 뒤)`}</button></div>}</section>;
}

/** 그림 스도쿠. boxW x boxH 가 한 묶음. 0은 빈칸 */
export function PictureSudoku({ puzzle, icons, names, boxW, boxH, mark = [], onDone }: { puzzle: number[][]; icons: string[]; names: string[]; boxW: number; boxH: number; /** 다 풀면 읽을 칸 */ mark?: [number, number][]; onDone: (grid: number[][]) => void }) {
  const n = puzzle.length, [grid, setGrid] = useDraft("grid", puzzle), [memo, setMemo] = useDraft<Record<string, number[]>>("memo", {}, puzzle), [at, setAt] = useState<[number, number]>([0, 0]), [pen, setPen] = useState(false), [msg, setMsg] = useState("");
  // 한 수씩 되돌리기와 다시 하기(그림 그리기의 이전, 다음과 같다). 놓은 그림과 메모를 함께 되돌린다
  type Step = { grid: number[][]; memo: Record<string, number[]> };
  const [past, setPast] = useState<Step[]>([]), [next, setNext] = useState<Step[]>([]);
  const step = (g: number[][], m: Record<string, number[]>) => { setPast([...past, { grid, memo }]); setNext([]); setGrid(g); setMemo(m); };
  const move = (from: Step[], to: Step[], setFrom: (x: Step[]) => void, setTo: (x: Step[]) => void) => { const s = from[from.length - 1]; if (!s) return; setFrom(from.slice(0, -1)); setTo([...to, { grid, memo }]); setGrid(s.grid); setMemo(s.memo); setMsg(""); };
  const undo = () => move(past, next, setPast, setNext), redo = () => move(next, past, setNext, setPast);
  const board = useRef<HTMLDivElement>(null), full = grid.every((r) => r.every(Boolean));
  // 열자마자 숫자 키로 넣을 수 있게 첫 칸에 초점을 둔다
  useEffect(() => { board.current?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true }); }, []);
  const put = (v: number) => {
    const [r, c] = at; if (puzzle[r][c]) { setMsg("처음부터 놓인 그림이에요. 빈칸을 먼저 골라 주세요."); return; }
    setMsg("");
    const k = `${r},${c}`, m = memo[k] ?? [], set = (y: number) => grid.map((row, i) => row.map((x, j) => (i === r && j === c ? y : x)));
    if (pen && v) { step(set(0), { ...memo, [k]: m.includes(v) ? m.filter((x) => x !== v) : [...m, v] }); return; }
    if (v) { step(set(grid[r][c] === v ? 0 : v), memo); return; }
    // 지우기: 그림과 메모를 함께 지운다. 지울 것이 없으면 되돌릴 수도 남기지 않는다
    if (!grid[r][c] && !m.length) return;
    const rest = { ...memo }; delete rest[k]; step(set(0), rest);
  };
  // 놓자마자 겹친 칸을 알려 준다(2026-12-24 사용자 「똑같은 줄이나 같은 칸에 두개 들어가면 X쳐지면서 틀렸다는걸 알려주는게 좋지않을까」)
  const clash = (r: number, c: number) => {
    const where = new Set<string>(), v = grid[r][c];
    if (v) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      if ((i === r && j === c) || grid[i][j] !== v) continue;
      if (i === r) where.add("같은 가로줄");
      if (j === c) where.add("같은 세로줄");
      if (Math.floor(i / boxH) === Math.floor(r / boxH) && Math.floor(j / boxW) === Math.floor(c / boxW)) where.add("같은 빨간 테두리 안");
    }
    return [...where];
  };
  const bad = grid.flatMap((row, r) => row.flatMap((_, c) => (clash(r, c).length ? [`${r},${c}`] : []))), here = clash(at[0], at[1]);
  const why = here.length ? `❌ ${here.join(", ")}에 ${icons[grid[at[0]][at[1]] - 1]}가 또 있어요. 다른 그림을 놓아 보세요.` : bad.length ? "❌ 표시된 칸은 같은 그림이 겹쳤어요." : "";
  const key = (e: React.KeyboardEvent) => {
    const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
    if (d) { e.preventDefault(); const r = (at[0] + d[0] + n) % n, c = (at[1] + d[1] + n) % n; setAt([r, c]); board.current?.querySelector<HTMLButtonElement>(`[data-c="${r},${c}"]`)?.focus(); }
    else if (/^[1-9]$/.test(e.key) && +e.key <= n) put(+e.key); else if (e.key === "Backspace" || e.key === "Delete") put(0);
  };
  return <div className={css.sudoku}>
    <div ref={board} className={css.grid} style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }} onKeyDown={key} role="group" aria-label="스도쿠 판">
      {grid.map((row, r) => row.map((v, c) => { const k = `${r},${c}`, m = memo[k] ?? []; return <button key={k} type="button" data-c={k} data-fix={!!puzzle[r][c]} data-on={at[0] === r && at[1] === c} data-bad={bad.includes(k)} data-x={bad.includes(k) && !puzzle[r][c]} data-mark={mark.some(([a, b]) => a === r && b === c)}
        aria-label={`${r + 1}줄 ${c + 1}칸 ${v ? names[v - 1] : m.length ? `메모 ${m.map((x) => names[x - 1]).join(", ")}` : "빈칸"}${bad.includes(k) ? ", 겹침" : ""}`} onClick={() => { setAt([r, c]); setMsg(""); }}>{v ? icons[v - 1] : m.length ? <small>{icons.map((x, i) => <i key={x}>{m.includes(i + 1) ? x : ""}</i>)}</small> : ""}</button>; }))}
      {/* 묶음마다 빨간 테두리(2026-12-24 사용자 「여섯칸 묶음을 더 선명하게 빨간색 테두리로」) */}
      {Array.from({ length: n }, (_, i) => { const w = 100 / (n / boxW), h = 100 / (n / boxH); return <span key={`b${i}`} aria-hidden="true" className={css.box} style={{ width: `${w}%`, height: `${h}%`, left: `${(i % (n / boxW)) * w}%`, top: `${Math.floor(i / (n / boxW)) * h}%` }} />; })}
    </div>
    <div className={css.pick}>
      <div className={css.keys}>{icons.map((x, i) => <button key={x} type="button" aria-label={`${names[i]} 놓기`} onClick={() => put(i + 1)}>{x}<small>{i + 1}</small></button>)}</div>
      <div className={css.row}><button type="button" aria-pressed={pen} onClick={() => setPen(!pen)}>✏️ 메모 {pen ? "켜짐" : "꺼짐"}</button><button type="button" onClick={() => { setPen(false); put(0); }}>지우기</button></div>
      <div className={css.row}><button type="button" disabled={!past.length} onClick={undo}>↩ 이전</button><button type="button" disabled={!next.length} onClick={redo}>다음 ↪</button></div>
      {/* 휴대폰에서도 바로 보이게 안내 글 자리에 이유를 띄운다 */}
      <p role="status" className={css.tip} data-bad={!!(msg || why)}>{msg || why || (pen ? "메모 켜짐: 고른 빈칸에 들어갈 수 있는 그림을 작게 여러 개 적어요. 다시 누르면 지워져요." : "빈칸을 고르고 그림을 누르면 놓여요. 헷갈리면 메모를 켜고 후보를 작게 적어 두세요.")}</p>
      <button type="button" className={css.go} disabled={!full || !!bad.length} onClick={() => onDone(grid)}>다 채웠어요</button>
    </div>
  </div>;
}

/** 틀린 곳이 화면 밖에 있으면 보이게 옮긴다 */
export const showWrong = () => setTimeout(() => document.querySelector("main [data-wrong]")?.scrollIntoView({ block: "center", behavior: "smooth" }), 60);
/** 다 맞춘 모습을 잠깐 보여 준 뒤 한 번만 알린다(화면이 다시 그려져도 놓치지 않게) */
export function useDone(ok: boolean, onDone: () => void) {
  const call = useRef(onDone);
  useEffect(() => { call.current = onDone; });
  useEffect(() => { if (!ok) return; const t = setTimeout(() => call.current(), 900); return () => clearTimeout(t); }, [ok]);
}
/** 찢어진 그림 맞추기. 두 조각을 차례로 누르면 자리가 바뀌고, 돌리기로 방향을 맞춘다 */
export function PicturePieces({ img, cols, rows, seed = 7, onDone }: { img: string; cols: number; rows: number; seed?: number; onDone: () => void }) {
  const n = cols * rows, start = useMemo(() => {
    let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, order = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    return order.map((id) => ({ id, turn: 1 + Math.floor(rnd() * 3) }));
  }, [n, seed]);
  const [p, setP] = useDraft("pieces", start), [on, setOn] = useState<number | null>(null), ok = p.every((x, i) => x.id === i && x.turn % 4 === 0);
  useDone(ok, onDone);
  const turn = (i: number) => setP(p.map((x, k) => (k === i ? { ...x, turn: x.turn + 1 } : x)));
  const tap = (i: number) => { if (ok) return; if (on === null) setOn(i); else { if (on !== i) setP(p.map((x, k) => (k === on ? p[i] : k === i ? p[on] : x))); setOn(null); } };
  return <div className={css.pieces}>
    <div className={css.sheet} data-ok={ok} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, aspectRatio: `${cols} / ${rows}` }}>
      {p.map((x, i) => <button key={x.id} type="button" data-on={on === i} aria-label={`${i + 1}번 자리 조각${on === i ? ", 고름" : ""}`} onClick={() => tap(i)} onDoubleClick={() => { setOn(null); turn(i); }}>
        <span style={{ backgroundImage: `url("${img}")`, backgroundSize: `${cols * 100}% ${rows * 100}%`, backgroundPosition: `${((x.id % cols) / (cols - 1)) * 100}% ${(Math.floor(x.id / cols) / (rows - 1)) * 100}%`, transform: `rotate(${x.turn * 90}deg)` }} /></button>)}
    </div>
    <div className={css.row}><button type="button" className={css.go} disabled={on === null} onClick={() => { if (on !== null) turn(on); }}>↻ 고른 조각 돌리기</button><p role="status" className={css.msg}>{ok ? "다 맞췄어요!" : on === null ? "옮길 조각을 누르세요." : "바꿀 자리를 누르거나, 조각을 돌리세요."}</p></div>
  </div>;
}

/** 이름표 짝 맞추기. 두 장씩 뒤집어 같은 것을 찾는다. 찾은 짝은 나갔다 와도 남는다 */
export function CardPairs({ cards, seed = 7, onDone }: { cards: [string, string][]; seed?: number; onDone: () => void }) {
  const deck = useMemo(() => {
    let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, d = cards.flatMap((_, i) => [i, i]);
    for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
    return d;
  }, [cards, seed]);
  const [found, setFound] = useDraft<number[]>("pairs", [], cards), [up, setUp] = useState<number[]>([]), ok = found.length === cards.length, miss = up.length === 2 && deck[up[0]] !== deck[up[1]];
  useDone(ok, onDone);
  useEffect(() => { if (!miss) return; const t = setTimeout(() => setUp([]), 1100); return () => clearTimeout(t); }, [miss]);
  // 다른 두 장이 펴져 있을 때 누르면 기다리지 않고 바로 다음 장을 편다
  const flip = (i: number) => {
    if (ok || found.includes(deck[i])) return;
    const now = up.length === 2 ? [] : up;
    if (now.includes(i)) return;
    const next = [...now, i]; setUp(next);
    if (next.length === 2 && deck[next[0]] === deck[next[1]]) { setFound([...found, deck[i]]); setUp([]); }
  };
  return <div className={css.pairs}>
    <div role="group" aria-label="이름표 판">{deck.map((c, i) => { const got = found.includes(c), open = got || up.includes(i); return <button key={i} type="button" data-open={open} data-got={got} aria-label={open ? `${i + 1}번 ${cards[c][1]}${got ? ", 짝을 찾음" : ""}` : `${i + 1}번 뒤집힌 이름표`} onClick={() => flip(i)}>{open ? <><b>{cards[c][0]}</b><small>{cards[c][1]}</small></> : <i>💌</i>}</button>; })}</div>
    <p role="status" className={css.msg}>{ok ? "모두 찾았어요!" : miss ? "다른 이름표예요. 자리를 기억해 두세요." : `찾은 짝 ${found.length} / ${cards.length}`}</p>
  </div>;
}

const DIR: Record<string, [number, number]> = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
interface Push { me: [number, number]; box: string[]; steps: number }
/** 상자 밀기. # 벽 · . 놓을 곳 · $ 상자 · @ 나 */
export function PushBoxes({ map, onDone }: { map: string[]; onDone: (steps: number) => void }) {
  const first = useMemo<Push>(() => { const box: string[] = []; let me: [number, number] = [1, 1]; map.forEach((l, y) => [...l].forEach((c, x) => { if (c === "$" || c === "*") box.push(`${x},${y}`); if (c === "@") me = [x, y]; })); return { me, box, steps: 0 }; }, [map]);
  const [log, setLog] = useDraft<Push[]>("push", [first], map), now = log[log.length - 1], cell = (x: number, y: number) => map[y]?.[x] ?? "#", goal = (x: number, y: number) => ".*".includes(cell(x, y)), ok = now.box.every((b) => { const [x, y] = b.split(",").map(Number); return goal(x, y); });
  const go = useRef<(d: [number, number]) => void>(() => {});
  useEffect(() => { go.current = ([dx, dy]) => {
    if (ok) return;
    const x = now.me[0] + dx, y = now.me[1] + dy, k = `${x},${y}`; if (cell(x, y) === "#") return;
    let box = now.box;
    if (box.includes(k)) { const X = x + dx, Y = y + dy; if (cell(X, Y) === "#" || box.includes(`${X},${Y}`)) return; box = box.map((b) => (b === k ? `${X},${Y}` : b)); }
    setLog((l) => [...l, { me: [x, y], box, steps: now.steps + 1 }]);
  }; });
  useEffect(() => { const down = (e: KeyboardEvent) => { const d = DIR[e.code]; if (d) { e.preventDefault(); go.current(d); } else if (e.code === "KeyZ") setLog((l) => (l.length > 1 ? l.slice(0, -1) : l)); }; window.addEventListener("keydown", down); return () => window.removeEventListener("keydown", down); }, []);
  useDone(ok, () => onDone(now.steps));
  return <div className={css.push}>
    <div className={css.yard} data-ok={ok} style={{ gridTemplateColumns: `repeat(${map[0].length}, minmax(0, 1fr))`, aspectRatio: `${map[0].length} / ${map.length}` }} role="img" aria-label={`창고 바닥. ${now.steps}걸음, 자리에 놓은 상자 ${now.box.filter((b) => { const [x, y] = b.split(",").map(Number); return goal(x, y); }).length}개`}>
      {map.flatMap((l, y) => [...l].map((c, x) => { const k = `${x},${y}`, b = now.box.includes(k), me = now.me[0] === x && now.me[1] === y; return <span key={k} data-wall={c === "#"} data-goal={goal(x, y)} data-in={b && goal(x, y)}>{b ? "📦" : me ? "🧍" : ""}</span>; }))}
    </div>
    <div className={css.pad}>
      <div className={css.cross}>{([["↑", 0, -1], ["←", -1, 0], ["↓", 0, 1], ["→", 1, 0]] as const).map(([t, x, y]) => <button key={t} type="button" aria-label={{ "↑": "위로", "←": "왼쪽으로", "↓": "아래로", "→": "오른쪽으로" }[t]} onClick={() => go.current([x, y])}>{t}</button>)}</div>
      <div className={css.row}><button type="button" onClick={() => setLog((l) => (l.length > 1 ? l.slice(0, -1) : l))}>↩ 한 걸음 되돌리기 (Z)</button><button type="button" onClick={() => setLog([first])}>처음부터</button></div>
      <p role="status" className={css.msg}>{ok ? "길이 열렸어요!" : `${now.steps}걸음`}</p>
    </div>
  </div>;
}

export interface SortCard { id: string; text: string; rows?: [string, string, string][] }
/** 카드를 칸으로 나눈다. 몇 장이 맞았는지만 알려 준다 */
export function SortBoard({ help, info, heads, cards, bins, onCheck }: { help?: string; info?: string[]; heads?: [string, string]; cards: SortCard[]; bins: { id: string; name: string; desc: string }[]; /** 틀리면 이유. wrong 은 틀린 카드, fix 는 두 번 틀린 카드의 맞는 곳 */ onCheck: (where: Record<string, string>) => Promise<{ text: string; wrong?: string[]; fix?: Record<string, string>; /** 카드마다 준비한 도움말. 있으면 칸의 뜻 대신 보여 준다 */ notes?: Record<string, string> }> }) {
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [w, setW] = useDraft<Record<string, string>>("sort", {}, cards.map((c) => c.id)), [msg, setMsg] = useState(""), [wrong, setWrong] = useState<string[]>([]), [fix, setFix] = useState<Record<string, string>>({});
  // 틀린 카드에는 고른 칸의 뜻을 다시 보여 주고, 두 번 틀리면 맞는 칸과 뜻을 알려 준다
  const why = (id: string) => { const right = bins.find((b) => b.id === fix[id]), mine = bins.find((b) => b.id === w[id]); return right ? `❌ 맞는 곳은 「${right.name}」이에요. ${notes[id] ?? right.desc}` : notes[id] ? `❌ ${notes[id]}` : mine ? `❌ 「${mine.name}」의 뜻은 「${mine.desc}」예요. 이 카드에도 맞는 말인지 다시 보세요.` : ""; };
  return <div>
    {help && <p className={css.lead}>{help}</p>}
    {info && <ul className={css.info}>{info.map((x) => <li key={x}>{x}</li>)}</ul>}
    <div className={css.bins} style={{ ["--n" as string]: bins.length }}>{bins.map((b) => <div key={b.id}><b>{b.name}</b><small>{b.desc}</small></div>)}</div>
    <ul className={css.cards}>{cards.map((c) => <li key={c.id} data-wrong={wrong.includes(c.id) || undefined}><span className={c.rows ? css.pairText : "whitespace-pre-line"}>{c.rows ? <table className={css.pair}><thead><tr><th scope="col"><span className="sr-only">항목</span></th><th scope="col">{heads?.[0]}</th><th scope="col">{heads?.[1]}</th></tr></thead><tbody>{c.rows.map(([k, a, b]) => <tr key={k}><th scope="row">{k}</th><td>{a}</td><td>{b}</td></tr>)}</tbody></table> : c.text}{wrong.includes(c.id) && <small>{why(c.id)}</small>}</span><div role="group" aria-label={c.text}>{bins.map((b) => <button key={b.id} type="button" aria-pressed={w[c.id] === b.id} onClick={() => { setW({ ...w, [c.id]: b.id }); setMsg(""); setWrong(wrong.filter((x) => x !== c.id)); }}>{b.name}</button>)}</div></li>)}</ul>
    <div className={css.row}><button type="button" className={css.go} disabled={cards.some((c) => !w[c.id])} onClick={async () => { const r = await onCheck(w); setMsg(r.text); setWrong(r.wrong ?? []); setFix(r.fix ?? {}); setNotes(r.notes ?? {}); if (r.wrong?.length) showWrong(); }}>{bins[0]?.name === "첫 번째" ? "이 순서로 할게요" : "이렇게 나눌게요"}</button><p role="status" className={css.msg}>{msg}</p></div>
  </div>;
}
