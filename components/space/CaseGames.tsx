"use client";

// 사건 파일의 새 게임 열두 가지(GAME-299). 규칙 계산은 lib/space/caseGames.ts, 낱말의 답은 서버만 안다.
// 모두 누르기만으로 할 수 있고, 하다 만 것은 이 기기에 남는다. 오래 막히면 PuzzleFrame 의 「넘어가기」가 나온다.
import { useEffect, useMemo, useRef, useState } from "react";
import { canDraw, drawn, drop, findMove, flow, judge, matches, near, newFruit, newPipes, press, runBot, secret, shift, swap, tune, turn, type Bot, type Fruit, type Line, type Step } from "@/lib/space/caseGames";
import { useDraft } from "./caseDraft";
import { caseSound } from "./caseSound";
import { useDone } from "./CasePuzzles";
import base from "./CasePuzzles.module.css";
import css from "./CaseGames.module.css";

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** 화면을 나가면 false. 이어지는 움직임을 멈추는 데 쓴다 */
function useAlive() { const on = useRef(true); useEffect(() => { on.current = true; return () => { on.current = false; }; }, []); return on; }

/** 같은 그림 세 개 맞춰 터뜨리기 */
export function FruitPop({ icons, names, w, h, goal, seed, onDone }: { icons: string[]; names: string[]; w: number; h: number; goal: [number, number][]; seed: number; onDone: () => void }) {
  const [got, setGot] = useDraft<number[]>("fruit", icons.map(() => 0), [goal, seed]), first = useMemo(() => newFruit(seed, w, h, icons.length), [seed, w, h, icons.length]);
  const [f, setF] = useState<Fruit>(first), [at, setAt] = useState<number | null>(null), [pop, setPop] = useState<Set<number>>(new Set()), [shake, setShake] = useState<number[]>([]), [tip, setTip] = useState<number[]>([]), [busy, setBusy] = useState(false), [msg, setMsg] = useState("이웃한 두 칸을 차례로 눌러 자리를 바꾸세요. 밀어도 돼요.");
  const alive = useAlive(), from = useRef<{ i: number; x: number; y: number } | null>(null), ok = goal.every(([k, n]) => got[k] >= n);
  useDone(ok && !busy, onDone);
  const play = async (a: number, b: number) => {
    if (busy || ok) return;
    setAt(null); setTip([]); setBusy(true);
    let now: Fruit = { ...f, g: swap(f.g, a, b) }, gone = matches(now.g, w, h), chain = 0; setF(now);
    if (!gone.size) { setShake([a, b]); setMsg("그렇게 바꾸면 세 개가 되지 않아요."); await wait(260); if (alive.current) { setF(f); setShake([]); setBusy(false); } return; }
    const sum = [...got];
    while (gone.size) {
      await wait(chain ? 220 : 160); if (!alive.current) return;
      setPop(gone); caseSound.pop(chain); gone.forEach((i) => { sum[now.g[i]]++; }); setGot([...sum]); chain++;
      setMsg(chain > 1 ? `${chain}번 이어서 터졌어요!` : "톡! 잘했어요.");
      await wait(260); if (!alive.current) return;
      now = drop(now, gone, w, h, icons.length); setPop(new Set()); setF(now); gone = matches(now.g, w, h);
    }
    if (!findMove(now.g, w, h)) { setF(newFruit(now.seed, w, h, icons.length)); setMsg("바꿀 곳이 없어서 새로 섞었어요."); }
    setBusy(false);
  };
  const tap = (i: number) => { if (busy || ok) return; if (at === null) setAt(i); else if (at === i) setAt(null); else if (near(at, i, w)) void play(at, i); else setAt(i); };
  return <div className={css.side}>
    <div className={css.fruit} style={{ gridTemplateColumns: `repeat(${w}, minmax(0, 1fr))` }} role="group" aria-label="그림 판"
      onPointerDown={(e) => { const c = (e.target as HTMLElement).closest<HTMLElement>("[data-i]"); from.current = c ? { i: Number(c.dataset.i), x: e.clientX, y: e.clientY } : null; }}
      onPointerMove={(e) => { const s = from.current; if (!s) return; const dx = e.clientX - s.x, dy = e.clientY - s.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return; from.current = null; const to = Math.abs(dx) > Math.abs(dy) ? s.i + Math.sign(dx) : s.i + Math.sign(dy) * w; if (to >= 0 && to < w * h && near(s.i, to, w)) void play(s.i, to); }} onPointerUp={() => { from.current = null; }} onPointerCancel={() => { from.current = null; }}>
      {f.g.map((v, i) => <button key={i} type="button" data-i={i} data-on={at === i} data-pop={pop.has(i)} data-shake={shake.includes(i)} data-tip={tip.includes(i)} aria-label={`${Math.floor(i / w) + 1}줄 ${(i % w) + 1}칸 ${names[v]}`} aria-pressed={at === i} onClick={() => tap(i)}><span>{icons[v]}</span></button>)}
    </div>
    <div><ul className={css.goal}>{goal.map(([k, n]) => <li key={k} data-ok={got[k] >= n}><span>{icons[k]}</span><b>{Math.min(got[k], n)} / {n}</b></li>)}</ul>
      <p role="status" className={base.msg}>{ok ? "모두 모았어요!" : msg}</p>
      <div className={base.row}><button type="button" disabled={busy} onClick={() => { const m = findMove(f.g, w, h); if (m) setTip(m); }}>💡 어디를 바꿀까?</button></div></div>
  </div>;
}

/** 한붓그리기. 점을 차례로 누르거나 손을 떼지 않고 끈다 */
export function OneStroke({ dots, lines, onDone }: { dots: [number, number][]; lines: Line[]; onDone: () => void }) {
  const [path, setPath] = useDraft<number[]>("stroke", [], lines), done = drawn(path, lines), ok = path.length === lines.length + 1, last = path[path.length - 1], down = useRef(false), board = useRef<HTMLDivElement>(null);
  const stuck = !ok && path.length > 1 && !lines.some(([a, b], i) => !done.has(i) && (a === last || b === last));
  useDone(ok, onDone);
  const visit = (i: number) => { if (ok || i === last || !canDraw(path, i, lines)) return; caseSound.bell(392 * 1.06 ** Math.min(path.length, 14)); setPath([...path, i]); };
  const spot = (e: React.PointerEvent, r: number) => { const b = board.current?.getBoundingClientRect(); if (!b) return -1; const x = ((e.clientX - b.left) / b.width) * 100, y = ((e.clientY - b.top) / b.height) * 100; return dots.findIndex(([a, c]) => Math.hypot(a - x, c - y) < r); };
  return <div className={css.side}>
    <div ref={board} className={css.stroke} data-ok={ok} onPointerDown={(e) => { const i = spot(e, 8); if (i >= 0) { down.current = true; e.currentTarget.setPointerCapture(e.pointerId); visit(i); } }} onPointerMove={(e) => { if (!down.current) return; const i = spot(e, 5); if (i >= 0) visit(i); }} onPointerUp={() => { down.current = false; }} onPointerCancel={() => { down.current = false; }}>
      <svg viewBox="0 0 100 100" aria-hidden="true">{lines.map(([a, b], i) => <line key={i} x1={dots[a][0]} y1={dots[a][1]} x2={dots[b][0]} y2={dots[b][1]} data-on={done.has(i)} />)}</svg>
      {dots.map(([x, y], i) => <button key={i} type="button" style={{ left: `${x}%`, top: `${y}%` }} data-now={i === last} data-on={path.includes(i)} aria-label={`${i + 1}번 점${i === last ? ", 지금 여기" : ""}`} onClick={(e) => { if (e.detail === 0) visit(i); }} />)}
    </div>
    <div><p role="status" className={base.msg} data-stuck={stuck}>{ok ? "한 번에 그렸어요!" : stuck ? "더 갈 곳이 없어요. 몇 걸음 되돌리거나 다른 점에서 시작해 보세요." : path.length ? `그은 선 ${done.size} / ${lines.length}` : "시작할 점을 고르세요."}</p>
      <div className={base.row}><button type="button" disabled={!path.length || ok} onClick={() => setPath(path.slice(0, -1))}>↩ 한 선 되돌리기</button><button type="button" disabled={!path.length || ok} onClick={() => setPath([])}>처음부터</button></div></div>
  </div>;
}

/** 불 모두 끄기 */
export function LightsOut({ n, lit, on, off, onDone }: { n: number; lit: number[]; on: string; off: string; onDone: () => void }) {
  const [v, setV] = useDraft<number[]>("lights", lit), left = v.reduce((a, b) => a + b, 0), ok = !left;
  useDone(ok, onDone);
  return <div className={css.side}>
    <div className={css.lights} style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }} role="group" aria-label="불 판">{v.map((x, i) => <button key={i} type="button" data-on={!!x} aria-label={`${Math.floor(i / n) + 1}줄 ${(i % n) + 1}칸 ${x ? "켜짐" : "꺼짐"}`} onClick={() => { if (ok) return; const next = press(v, i, n); caseSound.bell(next.reduce((a, b) => a + b, 0) < left ? 523 : 349); setV(next); }}>{x ? on : off}</button>)}</div>
    <div><p role="status" className={base.msg}>{ok ? "모두 꺼졌어요. 조용해졌네요!" : `아직 켜진 것 ${left}개`}</p><p className={base.tip}>같은 칸을 두 번 누르면 처음으로 돌아가요. 윗줄부터 하나씩 꺼 내려가 보세요. 윗줄에 켜진 칸의 바로 아래를 누르면 그 칸이 꺼져요.</p><div className={base.row}><button type="button" disabled={ok} onClick={() => setV(lit)}>처음부터</button></div></div>
  </div>;
}

/** 소리와 빛의 차례를 외워 따라 누르기. 소리를 꺼도 빛만 보고 할 수 있다 */
export function SoundEcho({ pads, rounds, seed, onDone }: { pads: [string, string, number][]; rounds: number[]; seed: number; onDone: () => void }) {
  const [round, setRound] = useDraft<number>("echo", 0, [rounds, seed]), [hot, setHot] = useState(-1), [mode, setMode] = useState<"rest" | "show" | "mine">("rest"), [n, setN] = useState(0), [msg, setMsg] = useState("「들어 보기」를 누르고 차례를 외우세요.");
  const alive = useAlive(), ok = round >= rounds.length, song = useMemo(() => tune(seed + round * 97, pads.length, rounds[Math.min(round, rounds.length - 1)]), [seed, round, pads.length, rounds]);
  useDone(ok, onDone);
  const show = async () => {
    setMode("show"); setN(0); setMsg("잘 보고 들으세요…");
    for (const p of song) { await wait(220); if (!alive.current) return; setHot(p); caseSound.bell(pads[p][2]); await wait(430); if (!alive.current) return; setHot(-1); }
    setMode("mine"); setMsg("이제 같은 차례로 눌러 보세요.");
  };
  const tap = async (i: number) => {
    if (mode !== "mine") return;
    setHot(i); setTimeout(() => { if (alive.current) setHot((h) => (h === i ? -1 : h)); }, 220); caseSound.bell(pads[i][2]);
    if (i !== song[n]) { setMode("rest"); setMsg("차례가 달랐어요. 다시 들어 볼까요? 몇 번이든 괜찮아요."); return; }
    if (n + 1 < song.length) { setN(n + 1); return; }
    setMode("rest"); setMsg(round + 1 < rounds.length ? "맞았어요! 다음 판은 하나 더 길어요." : ""); setRound(round + 1);
  };
  return <div className={css.side}>
    <div className={css.echo} data-n={pads.length} role="group" aria-label="소리 판">{pads.map(([icon, name], i) => <button key={name} type="button" data-hot={hot === i} disabled={mode !== "mine"} aria-label={name} onClick={() => void tap(i)}><span>{icon}</span><small>{name}</small></button>)}</div>
    <div><p className={css.round}>{rounds.map((_, i) => <i key={i} data-on={i < round} />)}</p><p role="status" className={base.msg}>{ok ? "끝까지 따라 했어요!" : mode === "mine" && n ? `${n} / ${song.length}` : msg}</p>
      <button type="button" className={base.go} disabled={mode === "show" || ok} onClick={() => void show()}>🔊 {mode === "mine" ? "다시 들어 보기" : "들어 보기"}</button></div>
  </div>;
}

export interface CrossWord { x: number; y: number; down: boolean; clue: string; len: number; got: string }
export interface PicItem { pic: string; tip: string; len: number; got: string }
export interface WordGroup { name: string; words: string[] }
export interface WheelItem { code: string; tip: string; got: string }
type AskWord = (a: Record<string, unknown>) => Promise<{ ok?: boolean; word?: string; hint?: string; text?: string; group?: WordGroup } | null>;
/** 낱말을 한 번에 적어 낸다(한글은 칸마다 치면 글자가 깨진다) */
function WordForm({ label, len, placeholder, onSend, onFirst }: { label: string; len: number; placeholder: string; onSend: (v: string) => Promise<string>; onFirst: () => Promise<string> }) {
  const [v, setV] = useState(""), [msg, setMsg] = useState(""), box = useRef<HTMLInputElement>(null);
  useEffect(() => { if (window.matchMedia("(hover: hover)").matches) box.current?.focus({ preventScroll: true }); }, []);
  return <form className={css.word} onSubmit={async (e) => { e.preventDefault(); if (!v.trim()) return; const m = await onSend(v); setMsg(m); if (m) box.current?.select(); }}>
    <div><input ref={box} value={v} onChange={(e) => { setV(e.target.value); setMsg(""); }} aria-label={label} placeholder={placeholder} maxLength={len + 8} autoComplete="off" /><button className={base.go} disabled={!v.trim()}>넣기</button></div>
    <button type="button" className={css.first} onClick={async () => setMsg(`첫 글자는 「${await onFirst()}」이에요.`)}>💡 첫 글자 보기</button><p role="status" className={base.msg}>{msg}</p></form>;
}
/** 가로세로 낱말 */
export function CrossWords({ w, h, words, ask, onDone }: { w: number; h: number; words: CrossWord[]; ask: AskWord; onDone: () => void }) {
  const [got, setGot] = useState(() => words.map((x) => x.got)), [at, setAt] = useState(() => Math.max(0, words.findIndex((x) => !x.got))), ok = got.every(Boolean);
  useDone(ok, onDone);
  // 칸 번호는 왼쪽 위부터. 같은 칸에서 가로와 세로가 함께 시작하면 번호도 같다
  const { no, cells } = useMemo(() => {
    const key = (x: CrossWord) => x.y * w + x.x, start = [...new Set(words.map(key))].sort((a, b) => a - b), c = new Map<number, number[]>();
    words.forEach((x, i) => { for (let k = 0; k < x.len; k++) { const p = x.down ? (x.y + k) * w + x.x : x.y * w + x.x + k; c.set(p, [...(c.get(p) ?? []), i]); } });
    return { no: words.map((x) => start.indexOf(key(x)) + 1), cells: c };
  }, [words, w]);
  const letter = (p: number) => { for (const i of cells.get(p) ?? []) if (got[i]) { const x = words[i]; return got[i][x.down ? Math.floor(p / w) - x.y : (p % w) - x.x]; } return ""; };
  const inWord = (p: number) => (cells.get(p) ?? []).includes(at), name = (i: number) => `${words[i].down ? "세로" : "가로"} ${no[i]}`;
  const send = async (v: string) => { const r = await ask({ do: "word", i: at, answer: v }); if (!r) return "잠깐 놓쳤어요. 다시 넣어 주세요."; if (!r.ok || !r.word) return `${words[at].len}글자예요. 다시 생각해 볼까요?`; const next = got.map((x, i) => (i === at ? r.word! : x)); setGot(next); const to = next.findIndex((x, i) => !x && i > at), any = next.findIndex((x) => !x); if (any >= 0) setAt(to >= 0 ? to : any); return ""; };
  const list = (down: boolean) => <div><h3>{down ? "세로" : "가로"}</h3><ul>{words.map((x, i) => ({ x, i })).filter(({ x }) => x.down === down).sort((a, b) => no[a.i] - no[b.i]).map(({ x, i }) => <li key={i}><button type="button" aria-pressed={at === i} data-ok={!!got[i]} onClick={() => setAt(i)}><b>{no[i]}</b><span>{x.clue} <small>({x.len}글자)</small></span></button></li>)}</ul></div>;
  return <div className={css.crossBox}>
    <div className={css.crossTop}><div className={css.cross} style={{ gridTemplateColumns: `repeat(${w}, minmax(0, 1fr))`, aspectRatio: `${w} / ${h}`, width: `min(100%, ${Math.round((62 * w) / h)}dvh)` }}>{Array.from({ length: w * h }, (_, p) => { const own = cells.get(p); if (!own) return <i key={p} />; const n = words.findIndex((x) => x.y * w + x.x === p); return <button key={p} type="button" data-on={inWord(p)} data-ok={!!letter(p)} aria-label={`${own.map(name).join(", ")} ${letter(p) || "빈칸"}`} onClick={() => setAt(own.length > 1 && own.includes(at) ? own[(own.indexOf(at) + 1) % own.length] : own[0])}>{n >= 0 && <small>{no[n]}</small>}{letter(p)}</button>; })}</div>
      <div className={css.now}>{ok ? <p role="status" className={base.msg}>모든 낱말을 맞혔어요!</p> : <><p><b>{name(at)}</b> {words[at].clue}</p>{got[at] ? <p className={base.msg}>맞힌 낱말이에요: {got[at]}</p> : <WordForm key={at} label={`${name(at)} 답`} len={words[at].len} placeholder={"○".repeat(words[at].len)} onSend={send} onFirst={async () => (await ask({ do: "first", i: at }))?.hint ?? "?"} />}</>}<p className={base.tip}>맞힌 낱말 {got.filter(Boolean).length} / {words.length}</p>
      <div className={css.clues}>{list(false)}{list(true)}</div></div></div>
  </div>;
}
/** 그림만 보고 맞추기 */
export function PictureQuiz({ items, ask, onDone }: { items: PicItem[]; ask: AskWord; onDone: () => void }) {
  const [got, setGot] = useState(() => items.map((x) => x.got)), [at, setAt] = useState(() => Math.max(0, items.findIndex((x) => !x.got))), ok = got.every(Boolean), x = items[at];
  useDone(ok, onDone);
  const send = async (v: string) => { const r = await ask({ do: "word", i: at, answer: v }); if (!r) return "잠깐 놓쳤어요. 다시 넣어 주세요."; if (!r.ok || !r.word) return "아쉬워요! 그림을 소리 내어 읽어 보세요."; const next = got.map((y, i) => (i === at ? r.word! : y)); setGot(next); const to = next.findIndex((y, i) => !y && i > at), any = next.findIndex((y) => !y); if (any >= 0) setAt(to >= 0 ? to : any); return ""; };
  return <div className={css.quiz}>
    <div className={css.pic} key={`p${at}`} role="img" aria-label={`${at + 1}번 그림 문제`}>{x.pic}</div><p className={css.tip2}>{x.tip}</p>
    {got[at] ? <p role="status" className={css.answer}>정답: {got[at]}</p> : <WordForm key={`w${at}`} label={`${at + 1}번 그림의 답`} len={x.len} placeholder={"○".repeat(x.len)} onSend={send} onFirst={async () => (await ask({ do: "first", i: at }))?.hint ?? "?"} />}
    <ol className={css.picks}>{items.map((y, i) => <li key={i}><button type="button" aria-pressed={at === i} data-ok={!!got[i]} aria-label={`${i + 1}번 문제${got[i] ? `, 맞힘: ${got[i]}` : ""}`} onClick={() => setAt(i)}>{got[i] ? "✅" : i + 1}</button></li>)}</ol>
    {ok && <p role="status" className={base.msg}>모두 맞혔어요!</p>}
  </div>;
}

/** 관을 돌려 모두 잇기 */
export function PipeTurn({ w, h, seed, source, ends, onDone }: { w: number; h: number; seed: number; source: string; ends: string[]; onDone: () => void }) {
  const [p] = useState(() => newPipes(seed, w, h)), [g, setG] = useDraft<number[]>("pipe", p.start), on = flow(g, w, h, p.from), ok = on.size === w * h;
  // 끝 칸(구멍이 하나)마다 그림을 하나씩 준다
  const tips = new Map(p.goal.flatMap((m, i) => ([1, 2, 4, 8].includes(m) && i !== p.from ? [i] : [])).map((i, k) => [i, ends[k % ends.length]]));
  useDone(ok, onDone);
  return <div className={css.side}>
    <div className={css.pipe} style={{ gridTemplateColumns: `repeat(${w}, minmax(0, 1fr))` }} role="group" aria-label="관 판">{g.map((m, i) => <button key={i} type="button" data-on={on.has(i)} aria-label={`${Math.floor(i / w) + 1}줄 ${(i % w) + 1}칸 ${on.has(i) ? "이어짐" : "끊김"}`} onClick={() => { if (ok) return; const next = g.map((v, k) => (k === i ? turn(v) : v)); caseSound.bell(flow(next, w, h, p.from).size > on.size ? 587 : 330); setG(next); }}>
      <svg viewBox="0 0 40 40" aria-hidden="true">{[[1, 20, 0], [2, 40, 20], [4, 20, 40], [8, 0, 20]].map(([b, x, y]) => (m & b ? <line key={b} x1="20" y1="20" x2={x} y2={y} /> : null))}<circle cx="20" cy="20" r="5" /></svg>{i === p.from ? <span data-src="true">{source}</span> : tips.has(i) && <span>{tips.get(i)}</span>}</button>)}</div>
    <div><p role="status" className={base.msg}>{ok ? "모두 이어졌어요!" : `이어진 칸 ${on.size} / ${w * h}`}</p><p className={base.tip}>{source}에서 시작해 모든 칸에 색이 들어오면 성공이에요. 그림이 있는 칸은 길의 끝이라 구멍이 하나뿐이에요. 가장자리부터 맞추면 쉬워요.</p><div className={base.row}><button type="button" disabled={ok} onClick={() => setG(p.start)}>처음부터</button></div></div>
  </div>;
}

const STEP: Record<Step, [string, string]> = { F: ["⬆️", "앞으로"], L: ["↩️", "왼쪽으로 돌기"], R: ["↪️", "오른쪽으로 돌기"], P: ["📦", "묶음 실행"] };
/** 명령 블록을 차례로 놓아 로봇 보내기. 되풀이되는 명령은 묶음에 넣어 한 칸으로 부른다 */
export function RobotSteps({ map, bot, item, main, pack, onDone }: { map: string[]; bot: string; item: string; main: number; pack: number; onDone: () => void }) {
  const [v, setV] = useDraft<{ main: Step[]; pack: Step[] }>("robot", { main: [], pack: [] }, map), [to, setTo] = useState<"main" | "pack">("main"), first = useMemo(() => runBot(map, [], []).trail[0], [map]);
  const [b, setB] = useState<Bot>(first), [run, setRun] = useState(false), [ok, setOk] = useState(false), [msg, setMsg] = useState("명령을 차례로 놓고 「실행」을 누르세요."), alive = useAlive(), all = map.join("").split("*").length - 1;
  const [ate, setAte] = useState<Set<string>>(new Set());
  useDone(ok, onDone);
  const add = (s: Step) => { if (run || ok) return; const lim = to === "main" ? main : pack; if (v[to].length >= lim) { setMsg(`${to === "main" ? "명령" : "묶음"} 칸이 가득 찼어요.`); return; } setV({ ...v, [to]: [...v[to], s] }); };
  const go = async () => {
    setRun(true); setMsg("움직이는 중…"); const { trail, ok: win } = runBot(map, v.main, v.pack), eat = new Set<string>(); setAte(eat); setB(trail[0]);
    for (const x of trail.slice(1)) { await wait(300); if (!alive.current) return; if (map[x.y][x.x] === "*") { const k = `${x.x},${x.y}`; if (!eat.has(k)) { eat.add(k); setAte(new Set(eat)); caseSound.bell(784); } } setB(x); if (x.hit) break; }
    await wait(300); if (!alive.current) return;
    const last = trail[trail.length - 1]; setRun(false); setOk(win); if (!win) { setMsg(last.hit ? "벽에 부딪혔어요. 부딪힌 자리 앞의 명령을 살펴보세요." : `${item} ${last.got} / ${all}. 명령이 다 끝났는데 아직 남았어요.`); setB(trail[0]); setAte(new Set()); }
  };
  const row = (k: "main" | "pack", n: number, name: string) => <div className={css.prog} data-on={to === k}><button type="button" className={css.progName} aria-pressed={to === k} onClick={() => setTo(k)}>{name} <small>{v[k].length} / {n}칸</small></button><div>{Array.from({ length: n }, (_, i) => { const s = v[k][i]; return <button key={i} type="button" data-full={!!s} disabled={run || ok} aria-label={s ? `${name} ${i + 1}번 ${STEP[s][1]}, 누르면 빼기` : `${name} ${i + 1}번 빈칸`} onClick={() => (s ? setV({ ...v, [k]: v[k].filter((_, j) => j !== i) }) : setTo(k))}>{s ? STEP[s][0] : ""}</button>; })}</div></div>;
  return <div className={css.robot}>
    <div className={css.field} style={{ gridTemplateColumns: `repeat(${map[0].length}, minmax(0, 1fr))` }}>{map.flatMap((r, y) => [...r].map((c, x) => <i key={`${x},${y}`} data-wall={c === "#"}>{b.x === x && b.y === y ? <span className={css.bot} data-hit={b.hit} style={{ "--d": `${b.d * 90}deg` } as React.CSSProperties}>{bot}<b>▲</b></span> : c === "*" && !ate.has(`${x},${y}`) ? item : ""}</i>))}</div>
    <div>{row("main", main, "명령")}{pack > 0 && row("pack", pack, "📦 묶음")}
      <div className={css.steps}>{(["F", "L", "R", "P"] as Step[]).filter((s) => s !== "P" || (pack > 0 && to === "main")).map((s) => <button key={s} type="button" disabled={run || ok} onClick={() => add(s)}><span>{STEP[s][0]}</span>{STEP[s][1]}</button>)}</div>
      <p role="status" className={base.msg}>{ok ? "모두 들렀어요!" : msg}</p><div className={base.row}><button type="button" className={base.go} disabled={run || ok || !v.main.length} onClick={() => void go()}>▶ 실행</button><button type="button" disabled={run || ok} onClick={() => setV({ main: [], pack: [] })}>모두 지우기</button></div></div>
  </div>;
}

/** 숫자 야구 자물쇠 */
export function CodeLock({ len, max, seed, onDone }: { len: number; max: number; seed: number; onDone: () => void }) {
  const [key] = useState(() => secret(seed, len, max)), [log, setLog] = useDraft<number[][]>("lock", [], [seed, len, max]), [now, setNow] = useState<number[]>([]), ok = log.some((x) => judge(x, key).hit === len);
  useDone(ok, onDone);
  const tryIt = () => { const r = judge(now, key); caseSound.bell(r.hit === len ? 784 : 262 + r.hit * 90 + r.near * 40); setLog([...log, now]); setNow([]); };
  return <div className={css.side}>
    <div><div className={css.dials}>{Array.from({ length: len }, (_, i) => <b key={i} data-on={ok || now[i] !== undefined}>{ok ? key[i] : now[i] ?? "?"}</b>)}</div>
      <div className={css.keys}>{Array.from({ length: max }, (_, i) => i + 1).map((n) => <button key={n} type="button" disabled={ok || now.length >= len || now.includes(n)} onClick={() => setNow([...now, n])}>{n}</button>)}</div>
      <div className={base.row}><button type="button" className={base.go} disabled={ok || now.length < len} onClick={tryIt}>돌려 보기</button><button type="button" disabled={!now.length} onClick={() => setNow(now.slice(0, -1))}>하나 지우기</button></div></div>
    <div><p role="status" className={base.msg}>{ok ? `${log.length}번 만에 열었어요!` : log.length ? `지금까지 ${log.length}번 돌렸어요.` : `1부터 ${max}까지 서로 다른 숫자 ${len}개예요.`}</p><ol className={css.log}>{log.map((x, i) => { const r = judge(x, key); return <li key={i}><b>{x.join(" ")}</b><span>{r.hit || r.near ? <>🟢 {r.hit} 🟡 {r.near}</> : "하나도 없음"}</span></li>; }).reverse()}</ol><p className={base.tip}>🟢 숫자와 자리가 모두 맞음 · 🟡 숫자는 있지만 자리가 다름</p></div>
  </div>;
}

/** 두 화면에서 다른 곳 찾기 */
export function FindDiff({ names, cols, cells, onDone }: { names: [string, string]; cols: number; cells: [string, string][]; onDone: () => void }) {
  const [got, setGot] = useDraft<number[]>("diff", [], cells), all = cells.filter(([a, b]) => a !== b).length, ok = got.length === all, [bad, setBad] = useState(-1);
  useDone(ok, onDone);
  const tap = (i: number) => { if (ok || got.includes(i)) return; if (cells[i][0] !== cells[i][1]) { caseSound.bell(659); setGot([...got, i]); setBad(-1); } else setBad(i); };
  return <div><div className={css.diff}>{names.map((name, s) => <section key={name}><h3>{name}</h3><div style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>{cells.map((c, i) => <button key={i} type="button" data-got={got.includes(i)} data-bad={bad === i} onClick={() => tap(i)}>{c[s]}</button>)}</div></section>)}</div>
    <p role="status" className={base.msg}>{ok ? "다른 곳을 모두 찾았어요!" : bad >= 0 ? "거기는 똑같아요. 다시 비교해 보세요." : `찾은 곳 ${got.length} / ${all}`}</p></div>;
}

const TINT = ["#ffe9a8", "#dcebc9", "#d3e3f5", "#eadcf3"];
/** 열여섯 낱말을 네 개씩 묶기 */
export function FourGroups({ words, start, ask, onDone }: { words: string[]; start: WordGroup[]; ask: AskWord; onDone: () => void }) {
  const [got, setGot] = useState(start), [pick, setPick] = useState<string[]>([]), [msg, setMsg] = useState("서로 통하는 낱말 네 개를 고르세요."), ok = got.length * 4 === words.length, left = words.filter((x) => !got.some((g) => g.words.includes(x)));
  useDone(ok, onDone);
  const send = async () => { const r = await ask({ do: "group", pick }); if (!r) { setMsg("잠깐 놓쳤어요. 다시 눌러 주세요."); return; } if (r.ok && r.group) { setGot([...got, r.group]); setPick([]); setMsg("한 묶음을 찾았어요!"); } else setMsg(r.text ?? "이 네 개는 한 묶음이 아니에요."); };
  return <div className={css.links}>{got.map((g, i) => <div key={g.name} className={css.found} style={{ background: TINT[i % 4] }}><b>{g.name}</b><span>{g.words.join(" · ")}</span></div>)}
    <div className={css.words}>{left.map((x) => <button key={x} type="button" aria-pressed={pick.includes(x)} onClick={() => setPick(pick.includes(x) ? pick.filter((y) => y !== x) : pick.length < 4 ? [...pick, x] : pick)}>{x}</button>)}</div>
    <p role="status" className={base.msg}>{ok ? "네 묶음을 모두 찾았어요!" : msg}</p>{!ok && <div className={base.row}><button type="button" className={base.go} disabled={pick.length !== 4} onClick={() => void send()}>묶기 ({pick.length} / 4)</button><button type="button" disabled={!pick.length} onClick={() => setPick([])}>고른 것 풀기</button></div>}</div>;
}

/** 암호판을 돌려 낱말 읽기 */
export function CodeWheel({ items, ask, onDone }: { items: WheelItem[]; ask: AskWord; onDone: () => void }) {
  const [got, setGot] = useState(() => items.map((x) => x.got)), [by, setBy] = useState(0), [msg, setMsg] = useState(""), at = got.findIndex((x) => !x), ok = at < 0, x = items[at];
  useDone(ok, onDone);
  const roll = (n: number) => { setBy((by + n + 26) % 26); setMsg(""); caseSound.bell(440 + ((by + n + 26) % 26) * 12); };
  const send = async () => { const r = await ask({ do: "word", i: at, answer: shift(x.code, -by) }); if (r?.ok && r.word) { setGot(got.map((y, i) => (i === at ? r.word! : y))); setBy(0); setMsg("열렸어요!"); } else setMsg("아직 뜻이 있는 낱말이 아니에요. 더 돌려 보세요."); };
  return <div className={css.quiz}>
    <ol className={css.opened}>{items.map((y, i) => <li key={i} data-ok={!!got[i]}>{got[i] ? <><b>{got[i]}</b> {y.tip}</> : `${i + 1}번 자물쇠 🔒`}</li>)}</ol>
    {!ok && <><p className={css.tip2}>뜻: {x.tip}</p><p className={css.code} aria-label={`암호 ${x.code}`}>{[...x.code].map((c, i) => <span key={i}><small>{c}</small><b>{shift(c, -by)}</b></span>)}</p>
      <div className={css.wheel}><button type="button" aria-label="왼쪽으로 한 칸" onClick={() => roll(-1)}>◀</button><input type="range" min={0} max={25} value={by} aria-label="암호판을 민 칸 수" onChange={(e) => { setBy(Number(e.target.value)); setMsg(""); }} /><button type="button" aria-label="오른쪽으로 한 칸" onClick={() => roll(1)}>▶</button></div><p>{by}칸 밀었어요</p><button type="button" className={base.go} onClick={() => void send()}>이 낱말로 열기</button></>}
    <p role="status" className={base.msg}>{ok ? "자물쇠를 모두 열었어요!" : msg}</p>
  </div>;
}
