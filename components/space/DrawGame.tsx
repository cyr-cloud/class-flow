"use client";

// 그림으로 말해요(GAME-253) 화면. 마을 서버(chat-server/draw.mjs)가 판을 돌리고, 여기서는 그림판 · 맞히기 · 순위 · 꼴등 얼굴 낙서를 보여 준다.
// 어느 존에서든 참가한다. 참가한 사람에게는 화면 가운데 큰 창이 뜨고(「작게」로 접을 수 있다), 안 한 사람은 모집 카드만 본다.
import { useCallback, useEffect, useRef, useState } from "react";
import type { Socket } from "socket.io-client";
import { DOODLE_COLORS, DOODLE_WIDTHS, StrokeSvg, doodleBox, type Stroke } from "./Doodle";
import { useStandEyes } from "./DecoLayer";

export interface DrawView {
  id: string; phase: "gather" | "pick" | "draw" | "reveal" | "doodle"; left: number; host: string;
  players: { pid: string; name: string; score: number }[]; round: number; rounds: number; drawer: string | null;
  len?: number; hint?: string | null; guessed?: string[]; word?: string; loser?: string;
}
interface Rank { pid: string; name: string; score: number; rank: number }
interface Line { id: number; name: string; text: string; kind: "say" | "hit" | "close" | "info" }

const secondsOf = (v: DrawView | null, at: number, now: number) => (v ? Math.max(0, Math.ceil((v.left - (now - at)) / 1000)) : 0);

export default function DrawGame({ getSocket, me, view, viewAt, standOf, tell }: {
  getSocket: () => Socket | null; me: string; view: DrawView | null; viewAt: number;
  /** 사람의 서 있는 그림(꼴등 얼굴 낙서 그림판에 쓴다) */
  standOf: (pid: string) => string | undefined; tell: (text: string) => void;
}) {
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [words, setWords] = useState<{ word: string; sig: string }[] | null>(null);
  const [myWord, setMyWord] = useState<string | null>(null);
  const [rightWord, setRightWord] = useState<string | null>(null);
  const [ranks, setRanks] = useState<Rank[] | null>(null);
  const [callOff, setCallOff] = useState(false);
  const [small, setSmall] = useState(false);
  const [guess, setGuess] = useState("");
  const [color, setColor] = useState(0);
  const [width, setWidth] = useState(1);
  const [now, setNow] = useState(() => Date.now());
  const counter = useRef(0);
  const mine = !!view?.players.some((p) => p.pid === me);
  const add = useCallback((l: Omit<Line, "id">) => setLines((v) => [...v.slice(-40), { ...l, id: ++counter.current }]), []);

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t); }, []);
  // 판 단계가 바뀌면 그림판을 비우고(서버가 다시 준다) 내 제시어 · 맞힌 답을 지운다
  const phaseKey = view ? `${view.id}:${view.round}:${view.phase}` : "";
  const [seenKey, setSeenKey] = useState("");
  if (phaseKey !== seenKey) {
    setSeenKey(phaseKey);
    if (view?.phase === "pick" || view?.phase === "doodle") setStrokes([]);
    if (view?.phase === "pick") { setRightWord(null); if (view.drawer !== me) { setWords(null); setMyWord(null); } }
    if (view?.phase === "gather") { setRanks(null); setCallOff(false); setSmall(false); setLines([]); }
  }

  useEffect(() => {
    const s = getSocket();
    if (!s) return;
    const onLine = (l: Stroke) => setStrokes((v) => [...v, l]);
    const onClear = () => setStrokes([]);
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
    const onHit = ({ name }: { name: string }) => add({ name, text: "정답을 맞혔어요! 🎉", kind: "hit" });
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
    s.on("draw:line", onLine); s.on("draw:clear", onClear); s.on("draw:pick", onPick); s.on("draw:say", onSay); s.on("draw:hit", onHit);
    s.on("draw:right", onRight); s.on("draw:end", onEnd); s.on("draw:reward", onReward); s.on("draw:doodled", onDoodled);
    return () => {
      s.off("draw:line", onLine); s.off("draw:clear", onClear); s.off("draw:pick", onPick); s.off("draw:say", onSay); s.off("draw:hit", onHit);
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

  // 결과 카드(판이 끝난 뒤 잠깐)
  if (!view && ranks) return (
    <div className="fixed left-1/2 top-1/2 z-[60] w-[min(420px,calc(100vw-24px))] -translate-x-1/2 -translate-y-1/2 rounded-3xl border-4 border-[#e4cf93] bg-[#fff8e6] p-5 text-ink shadow-2xl" role="dialog" aria-label="그림으로 말해요 결과" onPointerDown={(e) => e.stopPropagation()}>
      <b className="block text-center text-2xl font-black">🎨 그림으로 말해요 결과</b>
      <ol className="mt-3 space-y-1.5">
        {ranks.map((r, i) => (
          <li key={r.pid} className={`flex items-center justify-between rounded-2xl px-3 py-2 ${r.pid === me ? "bg-mocha-tint font-bold" : "bg-paper"}`}>
            <span>{r.rank <= 3 ? ["🥇", "🥈", "🥉"][r.rank - 1] : `${r.rank}등`} {r.name}{i === ranks.length - 1 && ranks.length >= 3 ? " · 꼴등 😵" : ""}</span><span className="tabular-nums text-ink-soft">{r.score}점</span>
          </li>
        ))}
      </ol>
      <button type="button" className="mt-4 w-full rounded-full bg-ink py-2.5 font-bold text-paper" onClick={() => setRanks(null)}>닫기</button>
    </div>
  );
  if (!view) return null;

  // 모집 중: 안 한 사람에게는 가운데 카드, 한 사람에게는 위쪽 막대
  if (view.phase === "gather") {
    if (!mine) return callOff ? (
      <div className="fixed left-1/2 top-[64px] z-[45] flex -translate-x-1/2 items-center gap-2 rounded-full bg-paper/95 px-4 py-1.5 text-sm font-bold text-ink shadow-lg" onPointerDown={(e) => e.stopPropagation()}>
        🎨 그림으로 말해요 모집 중 · {view.players.length}명 · {left}초 <button type="button" className="rounded-full bg-mocha px-3 py-1 text-xs text-white" onClick={() => act("draw:join")}>참가</button>
      </div>
    ) : (
      <div className="fixed left-1/2 top-[42%] z-[45] flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2.5 rounded-[28px] border-[3px] border-[#e4cf93] bg-[#fff3d4] px-11 pb-6 pt-7 text-center shadow-2xl" role="dialog" aria-label="그림으로 말해요 모집" onPointerDown={(e) => e.stopPropagation()}>
        <button type="button" className="absolute right-3 top-2 h-8 w-8 rounded-full text-2xl leading-none text-mute" aria-label="닫기" onClick={() => setCallOff(true)}>×</button>
        <b className="whitespace-nowrap text-[clamp(26px,6vw,40px)] font-black text-ink">🎨 그림으로 말해요 모집 중!</b>
        <span className="text-lg font-bold text-ink-soft">{view.players.length}명 참가 · 시작까지 <em className="not-italic text-[#d9432f] tabular-nums">{left}초</em></span>
        <span className="text-sm text-ink-soft">한 명씩 돌아가며 그리고 맞혀요 · 10문제 · 1~3등 발자국, 꼴등은 얼굴 낙서 6시간!</span>
        <button type="button" className="mt-1 rounded-full bg-mocha px-11 py-3 text-[22px] font-black text-white shadow-[0_4px_0_#855e4c]" onClick={() => act("draw:join")}>참가하기</button>
      </div>
    );
    return (
      <div className="fixed left-1/2 top-[64px] z-[45] flex -translate-x-1/2 items-center gap-2 rounded-full bg-paper/95 px-4 py-1.5 text-sm font-bold text-ink shadow-lg" onPointerDown={(e) => e.stopPropagation()}>
        🎨 그림으로 말해요 모집 중 · {view.players.length}명 · {left}초 <button type="button" className="rounded-full border border-line px-3 py-1 text-xs" onClick={() => act("draw:leave")}>참가 취소</button>
      </div>
    );
  }

  const drawerName = view.players.find((p) => p.pid === view.drawer)?.name ?? "";
  const loserName = view.players.find((p) => p.pid === view.loser)?.name ?? "";
  // 참가하지 않은 사람: 위쪽 막대만
  if (!mine || small) return (
    <div className="fixed left-1/2 top-[64px] z-[45] flex -translate-x-1/2 items-center gap-2 rounded-full bg-paper/95 px-4 py-1.5 text-sm font-bold text-ink shadow-lg" onPointerDown={(e) => e.stopPropagation()}>
      🎨 그림으로 말해요 {view.phase === "doodle" ? `· ${loserName}님 얼굴 낙서 중` : `· 문제 ${Math.min(view.round, view.rounds)}/${view.rounds}`} · {left}초
      {mine && <button type="button" className="rounded-full bg-mocha px-3 py-1 text-xs text-white" onClick={() => setSmall(false)}>크게 보기</button>}
    </div>
  );

  const send = () => {
    const t = guess.trim();
    if (!t) return;
    getSocket()?.emit("draw:guess", t, (r: { ok: boolean; right?: boolean; error?: string }) => { if (!r.ok && r.error) tell(r.error); });
    setGuess("");
  };
  const choose = (w: { word: string; sig: string }) => getSocket()?.emit("draw:choose", w, (r: { ok: boolean; error?: string }) => { if (r.ok) { setMyWord(w.word); setWords(null); } else tell(r.error ?? "고르지 못했어요."); });
  const iDraw = view.drawer === me;
  const top = view.phase === "doodle"
    ? (view.loser === me ? "😵 꼴등! 친구들이 내 얼굴에 낙서하고 있어요" : `😈 꼴등 ${loserName}님 얼굴에 낙서해요!`)
    : view.phase === "pick" ? (iDraw ? "✏️ 그릴 제시어를 골라요" : `✏️ ${drawerName}님이 제시어를 고르는 중`)
    : view.phase === "reveal" ? `정답: ${view.word}`
    : iDraw ? `✏️ 내가 그릴 차례 · 「${myWord ?? ""}」` : rightWord ? `🎉 맞혔어요! 「${rightWord}」` : `✏️ ${drawerName}님이 그리는 중 · ${"○".repeat(view.len ?? 0)}${view.hint ? ` · 첫 글자 「${view.hint}」` : ""} (${view.len}글자)`;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/40 p-2" role="dialog" aria-label="그림으로 말해요" onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
      <div className="flex max-h-full w-[min(980px,100%)] flex-col overflow-hidden rounded-3xl bg-paper text-ink shadow-2xl">
        <div className="flex items-center gap-3 bg-mocha-tint px-4 py-2.5">
          <b className="shrink-0">🎨 {view.phase === "doodle" ? "벌칙 타임" : `문제 ${Math.min(view.round, view.rounds)}/${view.rounds}`}</b>
          <span className="min-w-0 flex-1 truncate text-center text-lg font-black">{top}</span>
          <b className={`tabular-nums ${left <= 10 ? "text-[#d9432f]" : ""}`}>⏱ {left}초</b>
          <button type="button" className="rounded-full border border-line px-3 py-1 text-xs font-bold" onClick={() => setSmall(true)}>작게</button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-3 p-3 md:flex-row">
          <div className="flex min-w-0 flex-col items-center gap-2">
            <Board strokes={strokes} drawing={drawing} color={color} width={width} getSocket={getSocket} onLocal={(l) => setStrokes((v) => [...v, l])}
              face={view.phase === "doodle" && view.loser ? standOf(view.loser) : undefined} />
            {drawing && (
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {DOODLE_COLORS.map((c, i) => <button key={c} type="button" aria-label={`색 ${i + 1}`} onClick={() => setColor(i)} className={`h-7 w-7 rounded-full border-2 ${color === i ? "border-ink" : "border-line"}`} style={{ background: c }} />)}
                <span className="mx-1 h-6 w-px bg-line" />
                {DOODLE_WIDTHS.map((w, i) => <button key={w} type="button" aria-label={`굵기 ${i + 1}`} onClick={() => setWidth(i)} className={`grid h-8 w-8 place-items-center rounded-full border-2 ${width === i ? "border-ink" : "border-line"}`}><span className="rounded-full bg-ink" style={{ width: 4 + i * 4, height: 4 + i * 4 }} /></button>)}
                {view.phase === "draw" && <button type="button" className="ml-1 rounded-full border border-line px-3 py-1.5 text-xs font-bold" onClick={() => { getSocket()?.emit("draw:clear"); setStrokes([]); }}>전체 지우기</button>}
              </div>
            )}
            {view.phase === "pick" && iDraw && (
              <div className="flex gap-2">{words ? words.map((w) => <button key={w.word} type="button" className="rounded-full bg-ink px-6 py-3 text-lg font-black text-paper" onClick={() => choose(w)}>{w.word}</button>) : <span className="text-sm text-mute">제시어를 가져오는 중…</span>}</div>
            )}
          </div>
          <div className="flex min-h-0 w-full flex-col gap-2 md:w-72">
            <ol className="space-y-1 text-sm">
              {[...view.players].sort((a, b) => b.score - a.score).map((p) => (
                <li key={p.pid} className={`flex justify-between rounded-xl px-2.5 py-1 ${p.pid === me ? "bg-mocha-tint font-bold" : "bg-cream"}`}>
                  <span className="truncate">{p.pid === view.drawer ? "✏️ " : view.guessed?.includes(p.pid) ? "✅ " : ""}{p.name}</span><span className="tabular-nums">{p.score}</span>
                </li>
              ))}
            </ol>
            <div className="min-h-[120px] flex-1 space-y-0.5 overflow-auto rounded-xl bg-cream p-2 text-sm">
              {lines.map((l) => <p key={l.id} className={l.kind === "hit" ? "font-bold text-tendril" : l.kind === "close" ? "text-[#d9432f]" : l.kind === "info" ? "text-mocha-deep" : ""}><b>{l.name}</b> {l.text}</p>)}
            </div>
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
function Board({ strokes, drawing, color, width, getSocket, onLocal, face }: {
  strokes: readonly Stroke[]; drawing: boolean; color: number; width: number; getSocket: () => Socket | null; onLocal: (s: Stroke) => void; face?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const cur = useRef<number[] | null>(null);
  const [live, setLive] = useState<number[] | null>(null);
  const point = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    return [Math.round(((e.clientX - r.left) / r.width) * 1000), Math.round(((e.clientY - r.top) / r.height) * 1000)].map((v) => Math.max(0, Math.min(1000, v)));
  };
  const flush = (end: boolean) => {
    const p = cur.current;
    if (!p || p.length < 2) return;
    const line = { p: [...p], c: color, w: width };
    getSocket()?.emit("draw:line", line);
    onLocal(line);
    cur.current = end ? null : p.slice(-2);
    setLive(cur.current ? [...cur.current] : null);
  };
  return (
    <div ref={box} className="relative aspect-square w-[min(560px,calc(100vw-40px),calc(100dvh-230px))] touch-none overflow-hidden rounded-2xl border-2 border-line bg-white"
      style={{ cursor: drawing ? "crosshair" : "default" }}
      onPointerDown={(e) => { if (!drawing) return; e.currentTarget.setPointerCapture(e.pointerId); cur.current = point(e); setLive([...cur.current]); }}
      onPointerMove={(e) => { if (!drawing || !cur.current) return; const [x, y] = point(e); const p = cur.current; if (Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) < 4) return; p.push(x, y); setLive([...p]); if (p.length >= 40) flush(false); }}
      onPointerUp={() => flush(true)} onPointerCancel={() => flush(true)}>
      {face && <FaceUnder stand={face} />}
      <StrokeSvg strokes={live ? [...strokes, { p: live, c: color, w: width }] : strokes} className="absolute inset-0 h-full w-full" />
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
