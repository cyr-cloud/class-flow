"use client";

// 그림으로 말해요(GAME-253) 화면. 마을 서버(chat-server/draw.mjs)가 판을 돌리고, 여기서는 그림판 · 맞히기 · 순위 · 꼴등 얼굴 낙서를 보여 준다.
// 어느 존에서든 참가한다. 참가한 사람에게는 화면 가운데 큰 창이 뜨고(「작게」로 접을 수 있다), 안 한 사람은 모집 카드만 본다.
import { useCallback, useEffect, useRef, useState } from "react";
import type { Socket } from "socket.io-client";
import { DOODLE_COLORS, DOODLE_WIDTHS, ERASER_SIZES, StrokeSvg, doodleBox, eraserHits, putBack, shiftBy, stickerSize, takeOut, type Stroke, type Taken } from "./Doodle";
import { DOODLE_STICKERS, STICKER_MAX, STICKER_MIN, StickerIcon } from "./DoodleStickers";
import GatherNames from "./GatherNames";
import BigCall from "./BigCall";
import { useStandEyes } from "./DecoLayer";

export interface DrawView {
  id: string; phase: "gather" | "pick" | "draw" | "reveal" | "doodle"; left: number; host: string;
  players: { pid: string; name: string; score: number; /** 접속이 끊겨 돌아오기를 기다리는 중 */ away?: boolean }[]; round: number; rounds: number; drawer: string | null;
  len?: number; hint?: string | null; guessed?: string[]; word?: string; /** 영어 단어 */ en?: boolean; /** 정답을 공개할 때: 다른 이름과 뜻 */ also?: string; mean?: string; loser?: string; fast?: boolean; /** 이번 차례에 남은 패스 */ passLeft?: number;
}
/** 펜 · 지우개 · 스티커 번호 */
type Tool = "pen" | "erase" | "move" | number;
/** 앞 8자는 한 획(또는 스티커 하나)의 이름, 뒤는 나뉜 토막 번호: 지우개는 토막만, 옮기기는 획 전체를 잡는다 */
const newId = () => Math.random().toString(36).slice(2, 10).padEnd(8, "0");
const GROUP = 8;
/** 사이트가 준 제시어. mean은 그리는 사람이 뜻을 알고 그리게 보여 준다 */
interface Word { word: string; sig: string; also?: string[]; mean?: string }
/** 이전 · 다음 버튼이 되돌리는 한 번의 동작(내가 한 것만). lines의 add: 그린 것이면 true, 지운 것이면 false */
type Did = { t: "lines"; add: boolean; ids: string[]; items: Taken[] } | { t: "move"; ids: string[]; dx: number; dy: number } | { t: "edit"; i: string; from: { s?: number; r?: number }; to: { s?: number; r?: number } };
const DID_MAX = 80;
interface Rank { pid: string; name: string; score: number; rank: number }
interface Line { id: number; name: string; text: string; kind: "say" | "hit" | "close" | "info" }

const secondsOf = (v: DrawView | null, at: number, now: number) => (v ? Math.max(0, Math.ceil((v.left - (now - at)) / 1000)) : 0);

export default function DrawGame({ getSocket, me, view, viewAt, quiet, standOf, tell }: {
  getSocket: () => Socket | null; me: string; view: DrawView | null; viewAt: number;
  /** 집중하거나 다른 것을 겨루는 중: 모집을 큰 창 대신 위쪽 띠로 */ quiet?: boolean;
  /** 사람의 서 있는 그림(꼴등 얼굴 낙서 그림판에 쓴다) */
  standOf: (pid: string) => string | undefined; tell: (text: string) => void;
}) {
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [words, setWords] = useState<Word[] | null>(null);
  const [myWord, setMyWord] = useState<Word | null>(null);
  const [rightWord, setRightWord] = useState<string | null>(null);
  const [ranks, setRanks] = useState<Rank[] | null>(null);
  const [callOff, setCallOff] = useState(false);
  const [small, setSmall] = useState(false);
  const [guess, setGuess] = useState("");
  const [color, setColor] = useState(0);
  const [width, setWidth] = useState(1);
  const [tool, setTool] = useState<Tool>("pen");
  const [now, setNow] = useState(() => Date.now());
  const [past, setPast] = useState<Did[]>([]), [future, setFuture] = useState<Did[]>([]);
  const did = (d: Did) => { setPast((v) => [...v.slice(1 - DID_MAX), d]); setFuture([]); };
  const counter = useRef(0), says = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = says.current; if (el) el.scrollTop = el.scrollHeight; }, [lines]);
  const mine = !!view?.players.some((p) => p.pid === me);
  const add = useCallback((l: Omit<Line, "id">) => setLines((v) => [...v.slice(-40), { ...l, id: ++counter.current }]), []);

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t); }, []);
  // 판 단계가 바뀌면 그림판을 비우고(서버가 다시 준다) 내 제시어 · 맞힌 답을 지운다
  const phaseKey = view ? `${view.id}:${view.round}:${view.phase}` : "";
  const [seenKey, setSeenKey] = useState("");
  if (phaseKey !== seenKey) {
    setSeenKey(phaseKey);
    if (view?.phase === "pick" || view?.phase === "doodle") { setStrokes([]); setTool("pen"); setPast([]); setFuture([]); }
    if (view?.phase === "pick") { setRightWord(null); if (view.drawer !== me) { setWords(null); setMyWord(null); } }
    if (view?.phase === "gather") { setRanks(null); setCallOff(false); setSmall(false); setLines([]); }
  }

  useEffect(() => {
    const s = getSocket();
    if (!s) return;
    const onLine = (l: Stroke) => setStrokes((v) => [...v, l]);
    const onClear = () => setStrokes([]);
    const onErased = (ids: string[]) => setStrokes((v) => v.filter((l) => !l.i || !ids.includes(l.i)));
    const onPick = async ({ ticket }: { ticket: string }) => {
      setWords(null); setMyWord(null);
      try {
        const r = await fetch("/api/space/draw", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: "words", ticket }) });
        const d = await r.json().catch(() => null);
        if (!r.ok || !Array.isArray(d?.words)) throw Error(d?.message);
        setWords(d.words);
      } catch (e) { tell(e instanceof Error && e.message ? e.message : "제시어를 받지 못했어요."); }
    };
    const onSay = ({ name, text, close }: { name: string; text: string; close?: boolean }) => add({ name, text: close ? `${text} (거의 맞았어요! 나만 보여요)` : text, kind: close ? "close" : "say" });
    const onHit = ({ name, fast }: { name: string; fast?: boolean }) => add({ name, text: fast ? "⚡ 30초 안에 맞혔어요! +50점" : "정답을 맞혔어요! 🎉", kind: "hit" });
    const onRight = ({ word }: { word: string }) => setRightWord(word);
    const onEnd = ({ ranks: r, why }: { ranks: Rank[]; why?: string }) => { if (why === "few") tell("🎨 그림으로 말해요는 3명부터 할 수 있어요."); else setRanks(r); };
    const onReward = async ({ ticket, rank }: { ticket: string; rank: number }) => {
      try {
        const r = await fetch("/api/space/draw", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: "reward", ticket }) });
        const d = await r.json().catch(() => null);
        if (!r.ok) throw Error(d?.message);
        const paid = Number(d?.reward?.paid) || 0;
        tell(paid ? `🎨 ${rank}등! 발자국 ${paid}개를 받았어요` : d?.reward?.reason === "limit" ? `🎨 ${rank}등! 오늘 보상은 3판까지라 발자국은 없어요` : `🎨 ${rank}등!`);
      } catch (e) { tell(e instanceof Error && e.message ? e.message : "보상을 받지 못했어요."); }
    };
    const onDoodled = ({ n }: { pid: string; n: number }) => { if (n) add({ name: "🎨", text: "얼굴 낙서 완성! 6시간 동안 이대로 다녀요", kind: "info" }); };
    const onMoved = ({ ids, dx, dy }: { ids: string[]; dx: number; dy: number }) => setStrokes((v) => shiftBy(v, ids, dx, dy)?.list ?? v);
    const onEdited = ({ i, ...v }: { i: string; s?: number; r?: number }) => setStrokes((l) => l.map((x) => (x.i === i ? { ...x, ...v } : x)));
    const onPassed = ({ name }: { name: string }) => add({ name, text: "모르는 단어라 패스! 같은 사람이 새 단어를 골라요 🙋", kind: "info" });
    const onRestored = (items: Taken[]) => setStrokes((v) => putBack(v, items));
    // 접속이 끊겼다가 돌아왔다: 못 받은 그림을 다시 받고, 그리는 사람이면 제 단어를 다시 받는다
    const onResume = ({ word, mean }: { word?: string; mean?: string }) => {
      if (word) setMyWord({ word, sig: "", mean });
      s.timeout(4000).emit("draw:sync", (err: Error | null, r?: { strokes?: Stroke[] }) => { if (!err && Array.isArray(r?.strokes)) setStrokes(r.strokes); });
    };
    s.on("draw:resume", onResume);
    s.on("draw:restored", onRestored);
    s.on("draw:passed", onPassed);
    s.on("draw:edited", onEdited);
    s.on("draw:moved", onMoved);
    s.on("draw:line", onLine); s.on("draw:clear", onClear); s.on("draw:erased", onErased); s.on("draw:pick", onPick); s.on("draw:say", onSay); s.on("draw:hit", onHit);
    s.on("draw:right", onRight); s.on("draw:end", onEnd); s.on("draw:reward", onReward); s.on("draw:doodled", onDoodled);
    return () => {
      s.off("draw:resume", onResume);
      s.off("draw:restored", onRestored);
      s.off("draw:passed", onPassed);
      s.off("draw:edited", onEdited);
      s.off("draw:moved", onMoved);
      s.off("draw:line", onLine); s.off("draw:clear", onClear); s.off("draw:erased", onErased); s.off("draw:pick", onPick); s.off("draw:say", onSay); s.off("draw:hit", onHit);
      s.off("draw:right", onRight); s.off("draw:end", onEnd); s.off("draw:reward", onReward); s.off("draw:doodled", onDoodled);
    };
    // 2026-12-23 사용자 「제시어를 고르는 중만 나오고」: 이 화면은 마을 연결보다 먼저 떠서 처음엔 연결이 없다.
    // 예전엔 그때 한 번만 걸어 보고 끝나 제시어 · 선 · 정답 글이 하나도 오지 않았다 → 판 소식(viewAt)이 올 때마다 다시 건다(존을 옮겨 새로 연결돼도 걸린다)
  }, [getSocket, add, tell, viewAt]);
  // 창을 새로 열었을 때(다시 접속 · 늦게 그린 선) 지금까지의 그림을 받아 온다
  useEffect(() => {
    if (!mine || !view || view.phase === "gather" || view.phase === "pick") return;
    getSocket()?.timeout(4000).emit("draw:sync", (err: Error | null, r?: { strokes?: Stroke[] }) => { if (!err && Array.isArray(r?.strokes)) setStrokes(r.strokes); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mine, view?.id, view?.round, view?.phase === "doodle"]);

  const act = (event: "draw:join" | "draw:leave") => getSocket()?.emit(event, (r: { ok: boolean; error?: string }) => { if (!r.ok) tell(r.error ?? "지금은 할 수 없어요."); });
  const left = secondsOf(view, viewAt, now);
  const drawing = !!view && mine && ((view.phase === "draw" && view.drawer === me) || (view.phase === "doodle" && view.loser !== me));

  // 이전(back) · 다음: 2026-12-29 사용자 「스티커랑 그리기 할때 이전/다음 버튼도 있음 좋을거같대」
  const step = (back: boolean) => {
    const d = (back ? past : future).at(-1);
    if (!d || !drawing) return;
    let next = d;
    if (d.t === "lines") {
      if (back === d.add) {
        next = { ...d, items: takeOut(strokes, d.ids) };
        getSocket()?.emit("draw:erase", d.ids);
        setStrokes((v) => v.filter((l) => !l.i || !d.ids.includes(l.i)));
      } else { getSocket()?.emit("draw:restore", d.ids); setStrokes((v) => putBack(v, d.items)); }
    } else if (d.t === "move") {
      const dx = back ? -d.dx : d.dx, dy = back ? -d.dy : d.dy;
      getSocket()?.emit("draw:move", { ids: d.ids, dx, dy });
      setStrokes((v) => shiftBy(v, d.ids, dx, dy)?.list ?? v);
    } else {
      const v = back ? d.from : d.to;
      getSocket()?.emit("draw:edit", { i: d.i, ...v });
      setStrokes((l) => l.map((x) => (x.i === d.i ? { ...x, ...v } : x)));
    }
    if (back) { setPast((v) => v.slice(0, -1)); setFuture((v) => [...v, next]); } else { setFuture((v) => v.slice(0, -1)); setPast((v) => [...v, next]); }
  };
  useEffect(() => {
    if (!drawing || small) return;
    const key = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (!(e.ctrlKey || e.metaKey) || k !== "z" && k !== "y" || (e.target as HTMLElement | null)?.closest?.("input, textarea")) return;
      e.preventDefault(); step(k === "z" && !e.shiftKey);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  // 결과 카드(판이 끝난 뒤 잠깐)
  if (!view && ranks) return (
    <div className="fixed left-1/2 top-1/2 z-[60] w-[min(420px,calc(100vw-24px))] -translate-x-1/2 -translate-y-1/2 rounded-3xl border-4 border-[#e4cf93] bg-[#fff8e6] p-5 text-ink shadow-2xl" role="dialog" aria-label="그림으로 말해요 결과" onPointerDown={(e) => e.stopPropagation()}>
      <b className="block text-center text-2xl font-black">🎨 그림으로 말해요 결과</b>
      <ol className="mt-3 space-y-1.5">
        {ranks.map((r, i) => (
          <li key={r.pid} className={`flex items-center justify-between rounded-2xl px-3 py-2 ${r.pid === me ? "bg-mocha-tint font-bold" : "bg-paper"}`}>
            <span>{r.rank <= 3 ? ["🥇", "🥈", "🥉"][r.rank - 1] : `${r.rank}등`} {r.name}{i === ranks.length - 1 && ranks.length >= 3 ? ", 꼴등 😵" : ""}</span><span className="tabular-nums text-ink-soft">{r.score}점</span>
          </li>
        ))}
      </ol>
      <button type="button" className="mt-4 w-full rounded-full bg-ink py-2.5 font-bold text-paper" onClick={() => setRanks(null)}>닫기</button>
    </div>
  );
  if (!view) return null;

  // 모집 중: 안 한 사람에게는 가운데 카드, 한 사람에게는 위쪽 막대
  if (view.phase === "gather") {
    if (!mine) return callOff || quiet ? (
      <div className="fixed left-1/2 top-[64px] z-[45] grid w-max max-w-[calc(100vw-16px)] -translate-x-1/2 justify-items-center gap-1.5 rounded-3xl bg-paper/95 px-4 py-1.5 text-sm font-bold text-ink shadow-lg" onPointerDown={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2">🎨 그림으로 말해요 모집 중: {view.players.length}명, {left}초 <button type="button" className="rounded-full bg-mocha px-3 py-1 text-xs text-white" onClick={() => act("draw:join")}>참가</button></div>
        <GatherNames players={view.players} me={me} />
      </div>
    ) : (
      <BigCall icon="🎨" tab="🎨 그림으로 말해요 모집 중" title="그림으로 말해요 모집 중!" onClose={() => setCallOff(true)}
        actions={[{ label: "안 할래요", onClick: () => setCallOff(true) }, { label: "참가하기", main: true, onClick: () => act("draw:join") }]}>
        <p className="text-lg font-bold">{view.players.length}명 참가, 시작까지 <em className="not-italic text-[#d9432f] tabular-nums">{left}초</em></p>
        <GatherNames players={view.players} me={me} card />
        <p>한 명씩 돌아가며 그리고 맞혀요. 10문제, 1~3등 발자국, 꼴등은 얼굴 낙서 6시간!</p>
      </BigCall>
    );
    return (
      <div className="fixed left-1/2 top-[64px] z-[45] grid w-max max-w-[calc(100vw-16px)] -translate-x-1/2 justify-items-center gap-1.5 rounded-3xl bg-paper/95 px-4 py-1.5 text-sm font-bold text-ink shadow-lg" onPointerDown={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2">🎨 그림으로 말해요 모집 중: {view.players.length}명, {left}초 <button type="button" className="rounded-full border border-line px-3 py-1 text-xs" onClick={() => act("draw:leave")}>참가 취소</button></div>
        <GatherNames players={view.players} me={me} />
      </div>
    );
  }

  const drawerName = view.players.find((p) => p.pid === view.drawer)?.name ?? "";
  const hitter = view.guessed?.length ? view.players.find((p) => p.pid === view.guessed![0])?.name ?? "누군가" : "";
  const loserName = view.players.find((p) => p.pid === view.loser)?.name ?? "";
  // 참가하지 않은 사람: 위쪽 막대만
  if (!mine || small) return (
    <div className="fixed left-1/2 top-[64px] z-[45] flex -translate-x-1/2 items-center gap-2 rounded-full bg-paper/95 px-4 py-1.5 text-sm font-bold text-ink shadow-lg" onPointerDown={(e) => e.stopPropagation()}>
      🎨 그림으로 말해요{view.phase === "doodle" ? `: ${loserName}님 얼굴 낙서 중` : view.phase === "reveal" ? `: 정답 「${view.word}」` : `: 문제 ${Math.min(view.round, view.rounds)}/${view.rounds}`}, {left}초
      {mine && <button type="button" className="rounded-full bg-mocha px-3 py-1 text-xs text-white" onClick={() => setSmall(false)}>크게 보기</button>}
    </div>
  );

  const send = () => {
    const t = guess.trim();
    if (!t) return;
    getSocket()?.emit("draw:guess", t, (r: { ok: boolean; right?: boolean; error?: string }) => { if (!r.ok && r.error) tell(r.error); });
    setGuess("");
  };
  const choose = (w: Word) => getSocket()?.emit("draw:choose", w, (r: { ok: boolean; error?: string }) => { if (r.ok) { setMyWord(w); setWords(null); } else tell(r.error ?? "고르지 못했어요."); });
  const iDraw = view.drawer === me, passLeft = view.passLeft ?? 0;
  const pass = () => getSocket()?.emit("draw:pass", (r: { ok: boolean; error?: string }) => { if (!r.ok) tell(r.error ?? "지금은 패스할 수 없어요."); });
  const top = view.phase === "doodle"
    ? (view.loser === me ? "😵 꼴등! 친구들이 내 얼굴에 낙서하고 있어요" : `😈 꼴등 ${loserName}님 얼굴에 낙서해요!`)
    : view.phase === "pick" ? (iDraw ? (passLeft < 2 ? "🙋 새 단어가 나왔어요. 그대로 내 차례예요!" : "✏️ 그릴 제시어를 골라요") : `✏️ ${drawerName}님이 제시어를 고르는 중`)
    : view.phase === "reveal" ? "정답 공개!"
    : iDraw ? `✏️ 내가 그릴 차례: 「${myWord?.word ?? ""}」` : rightWord ? `🎉 맞혔어요! 「${rightWord}」` : `✏️ ${drawerName}님이 그리는 중, ${"○".repeat(view.len ?? 0)}${view.hint ? `, ${view.en ? "첫 글자" : "초성"} 「${view.hint}」` : ` (${view.en ? "영어 " : ""}${view.len}글자)`}`;

  return (
    <div data-keys-off="" className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/40 p-2" role="dialog" aria-label="그림으로 말해요" onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
      <div className="flex max-h-full w-[min(980px,100%)] flex-col overflow-hidden rounded-3xl bg-paper text-ink shadow-2xl">
        <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 bg-mocha-tint px-4 py-2.5 md:flex-nowrap">
          <b className="shrink-0">🎨 {view.phase === "doodle" ? "벌칙 타임" : `문제 ${Math.min(view.round, view.rounds)}/${view.rounds}`}</b>
          <span className="order-last w-full break-keep text-center text-base font-black md:order-none md:w-auto md:min-w-0 md:flex-1 md:text-lg">{top}</span>
          <b className={`ml-auto tabular-nums md:ml-0 ${left <= 10 ? "text-[#d9432f]" : ""}`}>⏱ {left}초</b>
          <button type="button" className="rounded-full border border-line px-3 py-1 text-xs font-bold" onClick={() => setSmall(true)}>작게</button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-3 p-3 md:flex-row">
          <div className="flex min-w-0 flex-col items-center gap-2">
            <div className="relative">
            <Board key={view.phase === "doodle" ? "doodle" : "draw"} tall={view.phase === "doodle"} strokes={strokes} drawing={drawing} color={color} width={width} tool={tool} getSocket={getSocket} onLocal={(l) => setStrokes((v) => [...v, l])}
              onPlaced={() => setTool("move")} onEdit={(i, v) => setStrokes((l) => l.map((x) => (x.i === i ? { ...x, ...v } : x)))}
              onMove={(ids, dx, dy) => setStrokes((v) => shiftBy(v, ids, dx, dy)?.list ?? v)}
              onErase={(ids) => setStrokes((v) => v.filter((l) => !l.i || !ids.includes(l.i)))}
              onDid={did} face={view.phase === "doodle" && view.loser ? standOf(view.loser) : undefined} />
            {/* 정답은 그림판 한가운데에 크게(2026-12-29 사용자 「맞췄으면 뭔지도 보여줘야지 … 가운데 떠야지」) */}
            {view.phase === "reveal" && (
              <div className="pointer-events-none absolute inset-0 grid place-items-center p-4" role="status">
                <div className="max-w-full rounded-3xl border-4 border-[#e4cf93] bg-[#fff8e6]/95 px-8 py-5 text-center shadow-2xl">
                  <p className="text-base font-bold text-mocha-deep">정답은</p>
                  <p className="break-keep text-5xl font-black leading-tight md:text-6xl">{view.word}</p>
                  {view.also && <p className="text-xl font-bold text-ink-soft">{view.also}</p>}
                  {view.mean && <p className="mt-1 max-w-[22em] break-keep text-base text-ink-soft">{view.mean}</p>}
                  <p className="mt-2 break-keep text-lg font-bold">{hitter ? <>{view.fast ? "⚡" : "🎉"} {hitter}님이 {view.fast ? "빨리 " : ""}맞혔어요!</> : "아무도 못 맞혔어요 😢"}</p>
                </div>
              </div>
            )}
            </div>
            {view.phase === "draw" && iDraw && myWord?.mean && <p className="max-w-[560px] break-keep text-center text-sm font-bold text-mocha-deep">💡 {myWord.mean}</p>}
            {drawing && (
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {DOODLE_COLORS.map((c, i) => <button key={c} type="button" aria-label={`색 ${i + 1}`} onClick={() => { setColor(i); setTool("pen"); }} className={`h-7 w-7 rounded-full border-2 ${tool === "pen" && color === i ? "border-ink" : "border-line"}`} style={{ background: c }} />)}
                <span className="mx-1 hidden h-6 w-px bg-line md:block" />
                {DOODLE_WIDTHS.map((w, i) => <button key={w} type="button" aria-label={`굵기 ${i + 1}`} onClick={() => setWidth(i)} className={`grid h-8 w-8 place-items-center rounded-full border-2 ${width === i ? "border-ink" : "border-line"}`}><span className="rounded-full bg-ink" style={{ width: 4 + i * 4, height: 4 + i * 4 }} /></button>)}
                <span className="flex gap-1">
                <button type="button" disabled={!past.length} title="이전으로 되돌리기 (Ctrl+Z)" onClick={() => step(true)} className="rounded-full border-2 border-line px-2.5 py-1 text-xs font-bold disabled:opacity-40">↩ 이전</button>
                <button type="button" disabled={!future.length} title="되돌린 것을 다시 하기 (Ctrl+Y)" onClick={() => step(false)} className="rounded-full border-2 border-line px-2.5 py-1 text-xs font-bold disabled:opacity-40">↪ 다음</button>
                </span>
                <span className="flex gap-1">
                <button type="button" aria-pressed={tool === "move"} onClick={() => setTool(tool === "move" ? "pen" : "move")} className={`rounded-full border-2 px-2.5 py-1 text-xs font-bold ${tool === "move" ? "border-ink bg-mocha-tint" : "border-line"}`}>✋ 옮기기</button>
                <button type="button" aria-pressed={tool === "erase"} onClick={() => setTool(tool === "erase" ? "pen" : "erase")} className={`rounded-full border-2 px-2.5 py-1 text-xs font-bold ${tool === "erase" ? "border-ink bg-mocha-tint" : "border-line"}`}>🧽 지우개</button>
                </span>
                {view.phase === "draw" && <button type="button" className="ml-1 rounded-full border border-line px-3 py-1.5 text-xs font-bold" onClick={() => { if (!strokes.length) return; const ids = strokes.flatMap((l) => l.i ?? []); did({ t: "lines", add: false, ids, items: takeOut(strokes, ids) }); getSocket()?.emit("draw:clear"); setStrokes([]); }}>전체 지우기</button>}
                {view.phase === "draw" && passLeft > 0 && <button type="button" className="rounded-full border border-line px-3 py-1.5 text-xs font-bold" onClick={pass}>🙋 다른 단어로 바꾸기 ({passLeft}번)</button>}
              </div>
            )}
            {drawing && view.phase === "doodle" && tool === "move" && <p className="text-center text-xs font-bold text-mocha-deep">스티커를 누르면 나오는 네모의 귀퉁이로 크기, ↻로 기울기를 바꿔요</p>}
            {drawing && view.phase === "doodle" && (
              <div className="grid max-w-[min(600px,calc(100vw-40px))] shrink-0 auto-cols-max grid-flow-col grid-rows-2 gap-1.5 overflow-x-auto pb-1 md:flex md:max-h-[92px] md:flex-wrap md:justify-center md:overflow-y-auto" role="group" aria-label="스티커, 옆으로 넘기면 더 있어요">
                {DOODLE_STICKERS.map((s, i) => <button key={s.name} type="button" title={s.name} aria-label={`${s.name} 스티커`} aria-pressed={tool === i} onClick={() => setTool(tool === i ? "pen" : i)} className={`h-9 w-9 shrink-0 rounded-xl border-2 p-0.5 md:h-10 md:w-10 ${tool === i ? "border-ink bg-mocha-tint" : "border-line bg-paper"}`}><StickerIcon index={i} /></button>)}
              </div>
            )}
            {view.phase === "pick" && iDraw && (
              <div className="flex flex-wrap justify-center gap-2">{words ? words.map((w) => <button key={w.word} type="button" className={`max-w-[250px] bg-ink px-6 py-3 text-lg font-black text-paper ${w.mean ? "rounded-3xl" : "rounded-full"}`} onClick={() => choose(w)}>{w.word}{w.mean && <small className="mt-0.5 block break-keep text-xs font-normal leading-snug text-paper/80">{w.mean}</small>}</button>) : <span className="text-sm text-mute">제시어를 가져오는 중…</span>}{words && passLeft > 0 && <button type="button" className="rounded-full border-2 border-line-strong bg-paper px-4 py-3 font-bold" onClick={pass}>🙋 둘 다 몰라요. 다른 단어 보기 ({passLeft}번)</button>}</div>
            )}
          </div>
          <div className="flex min-h-0 w-full flex-col gap-2 md:w-72">
            <ol className="space-y-1 text-sm">
              {[...view.players].sort((a, b) => b.score - a.score).map((p) => (
                <li key={p.pid} className={`flex justify-between rounded-xl px-2.5 py-1 ${p.pid === me ? "bg-mocha-tint font-bold" : "bg-cream"}`}>
                  <span className="truncate">{p.pid === view.drawer ? "✏️ " : view.guessed?.includes(p.pid) ? "✅ " : ""}{p.name}{p.away && <small className="font-normal text-mute"> 다시 오는 중</small>}</span><span className="tabular-nums">{p.score}</span>
                </li>
              ))}
            </ol>
            {/* 글이 늘어도 창이 길어지지 않게: 칸은 고정하고 안에서만 넘긴다(2026-12-29 사용자 「채팅칠때마다 길어져 … 창 고정시켜」) */}
            <div className="relative min-h-[72px] flex-1 md:min-h-[160px]"><div ref={says} className="absolute inset-0 space-y-0.5 overflow-auto rounded-xl bg-cream p-2 text-sm">
              {lines.map((l) => <p key={l.id} className={l.kind === "hit" ? "font-bold text-tendril" : l.kind === "close" ? "text-[#d9432f]" : l.kind === "info" ? "text-mocha-deep" : ""}><b>{l.name}</b> {l.text}</p>)}
            </div></div>
            {view.phase === "draw" && !iDraw && !rightWord && left > 40 && <p className="text-center text-xs font-bold text-mocha-deep">⚡ {left - 40}초 안에 맞히면 50점 더!</p>}
            {view.phase === "draw" && !iDraw && !rightWord && (
              <form className="flex gap-1.5" onSubmit={(e) => { e.preventDefault(); send(); }}>
                <input value={guess} onChange={(e) => setGuess(e.target.value)} maxLength={20} placeholder="정답을 적어요" className="min-w-0 flex-1 rounded-full border border-line px-3 py-2" autoFocus />
                <button type="submit" className="rounded-full bg-ink px-4 font-bold text-paper">보내기</button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** 그림판(0~1000 칸). 그리는 사람은 손가락을 따라 선을 만들고 조금씩 나눠 보낸다 */
function Board({ tall, strokes, drawing, color, width, tool, getSocket, onLocal, onErase, onMove, onPlaced, onEdit, onDid, face }: {
  tall: boolean; tool: Tool; onErase: (ids: string[]) => void; onMove: (ids: string[], dx: number, dy: number) => void; /** 스티커를 붙였다 */ onPlaced: () => void; onEdit: (i: string, v: { s?: number; r?: number }) => void; onDid: (d: Did) => void;
  strokes: readonly Stroke[]; drawing: boolean; color: number; width: number; getSocket: () => Socket | null; onLocal: (s: Stroke) => void; face?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const cur = useRef<number[] | null>(null);
  const [live, setLive] = useState<number[] | null>(null);
  const wiped = useRef(new Set<string>()), before = useRef<readonly Stroke[]>([]);
  const wipe = ([x, y]: number[]) => {
    const ids = strokes.filter((l) => l.i && !wiped.current.has(l.i) && eraserHits(l, x, y, ERASER_SIZES[width])).map((l) => l.i!);
    if (!ids.length) return;
    for (const id of ids) wiped.current.add(id);
    getSocket()?.emit("draw:erase", ids);
    onErase(ids);
  };
  // 잡은 것: 옮기기에서는 아무거나, 스티커를 고른 채로는 이미 붙은 스티커만(빈 곳을 누르면 새로 붙인다)
  const [held, setHeld] = useState<{ ids: string[]; x: number; y: number; dx: number; dy: number } | null>(null);
  // 고른 스티커: 네모의 귀퉁이를 끌면 크기, 위쪽 점을 끌면 기울기(내 모습 꾸미기와 같은 방식)
  const [sel, setSel] = useState<string | null>(null), [fix, setFix] = useState<{ s: number; r: number } | null>(null);
  const fixDown = (e: React.PointerEvent) => { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); const t = strokes.find((l) => l.i === sel); if (t) setFix({ s: stickerSize(t), r: t.r ?? 0 }); };
  const fixMove = (e: React.PointerEvent<HTMLElement>) => {
    e.stopPropagation();
    const t = strokes.find((l) => l.i === sel); if (!fix || !t) return;
    const [x, y] = point(e), dx = x - t.p[0], dy = y - t.p[1];
    setFix(e.currentTarget.dataset.fix === "s" ? { ...fix, s: Math.round(Math.max(STICKER_MIN, Math.min(STICKER_MAX, Math.hypot(dx, dy) * Math.SQRT2))) } : { ...fix, r: Math.round((Math.atan2(dy, dx) * 180) / Math.PI + 90) });
  };
  const fixUp = (e: React.PointerEvent<HTMLElement>) => { e.stopPropagation(); const t = strokes.find((l) => l.i === sel); if (!fix || !sel || !t) return; const v = e.currentTarget.dataset.fix === "s" ? { s: fix.s } : { r: fix.r }; getSocket()?.emit("draw:edit", { i: sel, ...v }); onEdit(sel, v); onDid({ t: "edit", i: sel, from: v.s === undefined ? { r: t.r ?? 0 } : { s: stickerSize(t) }, to: v }); setFix(null); };
  const strokeId = useRef(""), part = useRef(0);
  const grab = ([x, y]: number[]) => {
    const top = [...strokes].reverse().find((l) => l.i && (tool === "move" || l.k !== undefined) && eraserHits(l, x, y, tool === "move" ? 24 : 0));
    if (!top) return false;
    const head = top.i!.slice(0, GROUP);
    setSel(top.k !== undefined ? top.i! : null);
    setHeld({ ids: strokes.filter((l) => l.i?.slice(0, GROUP) === head).map((l) => l.i!), x, y, dx: 0, dy: 0 });
    return true;
  };
  const moved = held ? shiftBy(strokes, held.ids, held.dx, held.dy)?.list ?? strokes : strokes, shown = fix ? moved.map((l) => (l.i === sel ? { ...l, ...fix } : l)) : moved;
  const picked = drawing && tool === "move" ? shown.find((l) => l.i === sel && l.k !== undefined) : undefined;
  const down = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drawing) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const at = point(e);
    if ((tool === "move" || typeof tool === "number") && grab(at)) return;
    if (tool === "move") { setSel(null); return; }
    strokeId.current = newId(); part.current = 0;
    cur.current = at; setLive([...at]);
    if (tool === "erase") { wiped.current = new Set(); before.current = strokes; wipe(at); }
  };
  const move = (e: React.PointerEvent) => {
    if (held) { const [x, y] = point(e); setHeld({ ...held, dx: x - held.x, dy: y - held.y }); return; }
    const p = cur.current;
    if (!drawing || !p) return;
    const at = point(e);
    if (tool !== "pen") { cur.current = at; setLive([...at]); if (tool === "erase") wipe(at); return; }
    if (Math.hypot(at[0] - p[p.length - 2], at[1] - p[p.length - 1]) < 4) return;
    p.push(...at); setLive([...p]);
    if (p.length >= 40) flush(false);
  };
  const up = () => {
    if (held) {
      if (held.dx || held.dy) { getSocket()?.emit("draw:move", { ids: held.ids, dx: held.dx, dy: held.dy }); onMove(held.ids, held.dx, held.dy); const r = shiftBy(strokes, held.ids, held.dx, held.dy); if (r && (r.dx || r.dy)) onDid({ t: "move", ids: held.ids, dx: r.dx, dy: r.dy }); }
      setHeld(null);
      return;
    }
    if (tool === "erase") {
      const ids = [...wiped.current];
      if (cur.current && ids.length) onDid({ t: "lines", add: false, ids, items: takeOut(before.current, ids) });
      wiped.current = new Set(); cur.current = null; setLive(null);
      return;
    }
    if (!cur.current) return;
    flush(true);
    onDid({ t: "lines", add: true, items: [], ids: typeof tool === "number" ? [strokeId.current] : Array.from({ length: part.current }, (_, n) => strokeId.current + n.toString(36)) });
  };
  const point = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    return [Math.round(((e.clientX - r.left) / r.width) * 1000), Math.round(((e.clientY - r.top) / r.height) * 1000)].map((v) => Math.max(0, Math.min(1000, v)));
  };
  const flush = (end: boolean) => {
    const p = cur.current;
    if (!p || p.length < 2) return;
    const line: Stroke = typeof tool === "number" ? { p: [...p], c: 0, w: width, k: tool, i: strokeId.current } : { p: [...p], c: color, w: width, i: strokeId.current + (part.current++).toString(36) };
    getSocket()?.emit("draw:line", line);
    onLocal(line);
    if (typeof tool === "number") { setSel(line.i!); onPlaced(); }
    cur.current = end ? null : p.slice(-2);
    setLive(cur.current ? [...cur.current] : null);
  };
  return (
    <div ref={box} className={`relative aspect-square ${tall ? "w-[min(560px,calc(100vw-40px),calc(100dvh-300px))]" : "w-[min(560px,calc(100vw-40px),calc(100dvh-230px))]"} touch-none overflow-hidden rounded-2xl border-2 border-line bg-white`}
      style={{ cursor: !drawing ? "default" : held ? "grabbing" : tool === "move" ? "grab" : "crosshair" }}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      {face && <FaceUnder stand={face} />}
      <StrokeSvg strokes={live && tool !== "erase" ? [...shown, typeof tool === "number" ? { p: live, c: 0, w: width, k: tool } : { p: live, c: color, w: width }] : shown} className="absolute inset-0 h-full w-full" />
      {picked && (
        <div className="absolute border-2 border-dashed border-[#3e8ed0]" style={{ left: `${picked.p[0] / 10}%`, top: `${picked.p[1] / 10}%`, width: `${stickerSize(picked) / 10}%`, aspectRatio: "1", transform: `translate(-50%, -50%) rotate(${picked.r ?? 0}deg)`, pointerEvents: "none" }}>
          {[["left-0 top-0", 0], ["left-full top-0", 1], ["left-0 top-full", 2], ["left-full top-full", 3]].map(([at, n]) => <span key={n} role="slider" aria-label="스티커 크기" aria-valuenow={stickerSize(picked)} aria-valuemin={STICKER_MIN} aria-valuemax={STICKER_MAX} data-fix="s" onPointerDown={fixDown} onPointerMove={fixMove} onPointerUp={fixUp} onPointerCancel={() => setFix(null)} className={`pointer-events-auto absolute ${at} -ml-3 -mt-3 grid h-6 w-6 cursor-nwse-resize touch-none place-items-center`}><i className="h-3.5 w-3.5 rounded-full border-2 border-[#3e8ed0] bg-white" /></span>)}
          <span role="slider" aria-label="스티커 기울기" aria-valuenow={picked.r ?? 0} aria-valuemin={-180} aria-valuemax={180} data-fix="r" onPointerDown={fixDown} onPointerMove={fixMove} onPointerUp={fixUp} onPointerCancel={() => setFix(null)} className="pointer-events-auto absolute left-1/2 top-0 -ml-3.5 -mt-9 grid h-7 w-7 cursor-grab touch-none place-items-center rounded-full border-2 border-[#3e8ed0] bg-white text-sm font-black text-[#3e8ed0]">↻</span>
        </div>
      )}
      {live && tool === "erase" && <span className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink bg-paper/60" style={{ left: `${live[0] / 10}%`, top: `${live[1] / 10}%`, width: `${ERASER_SIZES[width] / 5}%`, aspectRatio: "1" }} />}
    </div>
  );
}

/** 꼴등 얼굴 낙서: 그림판이 얼굴 낙서 칸과 딱 맞게 캐릭터 그림을 깔아 둔다 */
function FaceUnder({ stand }: { stand: string }) {
  const eyes = useStandEyes(stand);
  const b = doodleBox(eyes);
  const w = 100 / b.size; // 그림판 폭 대비 캐릭터 그림 폭(%)
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={stand} alt="" draggable={false} className="pointer-events-none absolute max-w-none select-none" style={{ width: `${w}%`, left: `${50 - b.cx * w}%`, top: `${50 - b.cy * w}%` }} />
  );
}
