"use client";

// 크리에이터 스튜디오 녹음 부스(GAME-239, 2026-12-20 사용자 「스튜디오 내에도 준비중인거 아직 많이 남았는데」 → 질문지 「녹음 부스」).
// 「1초 듣고 맞히기」: 캐릭터 카드 영상의 목소리를 1초만 듣고 네 명 중 누구인지 고른다. 틀리면 2초 · 3초로 늘려 다시 듣는다.
// 하루 5문제, 1초에 맞히면 발자국 3 · 2초 2 · 3초 1. 5문제 뒤로는 연습(발자국 없음).
// 소리 파일 이름은 무작위라 이름으로 정답을 알 수 없고, 누구인지는 DB만 안다. 지금 들을 길이의 파일만 받는다.

import { useEffect, useRef, useState } from "react";
import { footprintsChanged } from "@/lib/footprints/changed";

interface Choice { id: number; name: string; col: string; image: string }
interface BoothItem { slot: number; options: number[]; choices: Choice[]; heard: number; wrong: number[]; clip: string; pick?: number; correct?: boolean; gained?: number; answer?: number }
interface BoothState { day: string; reward: number[]; items: BoothItem[]; practice: BoothItem | null }

async function booth(body: Record<string, unknown>) {
  const r = await fetch("/api/space/studiobooth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error(j?.message ?? "잠시 뒤 다시 해 주세요.");
  return j;
}

export default function RecordBooth() {
  const [state, setState] = useState<BoothState | null>(null);
  const [error, setError] = useState("");
  const [at, setAt] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [playing, setPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    let live = true;
    booth({ do: "today" }).then((j) => { if (live) setState(j.booth); }).catch((e: Error) => { if (live) setError(e.message); });
    return () => { live = false; };
  }, []);

  if (error && !state) return <p className="px-6 py-6 text-sm text-ink-soft">{error}</p>;
  if (!state) return <p className="px-6 py-6 text-sm text-mute">녹음 부스 테이프를 감는 중…</p>;

  const today = state.items;
  const firstOpen = today.findIndex((i) => i.pick === undefined);
  const prac = state.practice;
  // at: 0~4 = 오늘 문제, 5 = 연습
  const idx = at ?? (firstOpen === -1 ? (prac ? 5 : Math.max(0, today.length - 1)) : firstOpen);
  const item = idx === 5 ? prac : today[idx];
  const won = today.reduce((s, i) => s + (i.gained ?? 0), 0);
  const done = item?.pick !== undefined;

  function play() {
    const a = audio.current;
    if (!a) return;
    a.currentTime = 0;
    a.play().catch(() => setNote("소리를 틀지 못했어요. 한 번 더 눌러 주세요."));
  }
  function saved(r: BoothItem) {
    if (r.slot === 0) setState((s) => s && { ...s, practice: r });
    else setState((s) => s && { ...s, items: s.items.map((i) => (i.slot === r.slot ? r : i)) });
    setAt(r.slot === 0 ? 5 : r.slot - 1);
    if (r.gained) footprintsChanged();
    if (r.pick === undefined) {
      setNote(`아쉬워요! 이번엔 ${r.heard}초 들려 드릴게요.`);
      // 길이가 바뀐 소리를 바로 틀어 준다(누른 직후라 브라우저가 막지 않는다)
      setTimeout(play, 60);
    } else setNote(r.correct ? (r.gained ? `정답! 발자국 ${r.gained}개를 받았어요.` : "정답이에요!") : "아쉬워요. 정답을 확인해 보세요.");
  }
  async function choose(id: number) {
    if (!item || busy || done) return;
    setBusy(true); setError(""); setNote("");
    try { const j = await booth({ do: "answer", slot: item.slot, pick: id }); saved(j.result); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  async function more() {
    setError(""); setNote("");
    try { const j = await booth({ do: "practice" }); setState((s) => s && { ...s, practice: j.item }); setAt(5); }
    catch (e) { setError((e as Error).message); }
  }

  return (
    <div className="px-6 py-5">
      <p className="text-sm text-ink-soft">카드 영상 속 목소리를 1초만 듣고 누구인지 맞혀요. 틀리면 2초 · 3초로 늘려 들려 드려요.</p>
      <p className="mt-1 text-xs text-mute">발자국: 1초에 맞히면 {state.reward[0]} · 2초 {state.reward[1]} · 3초 {state.reward[2]} · 오늘 {won}개 받음</p>

      <div className="mt-3 flex flex-wrap items-center gap-2" role="tablist" aria-label="문제">
        {today.map((i, n) => (
          <button key={i.slot} type="button" role="tab" aria-selected={n === idx} onClick={() => { setAt(n); setNote(""); }}
            className={`rounded-full border px-3 py-1 text-xs font-bold ${n === idx ? "border-ink bg-ink text-paper" : "border-line-strong bg-paper text-ink-soft"}`}>
            {n + 1}{i.pick !== undefined ? (i.correct ? " ✓" : " ✕") : ""}
          </button>
        ))}
        {prac && <button type="button" role="tab" aria-selected={idx === 5} onClick={() => { setAt(5); setNote(""); }}
          className={`rounded-full border px-3 py-1 text-xs font-bold ${idx === 5 ? "border-ink bg-ink text-paper" : "border-line-strong bg-paper text-ink-soft"}`}>연습</button>}
      </div>

      {item ? (
        <div className="mt-4">
          <audio ref={audio} key={item.clip} src={`/booth/${item.clip}.mp3`} preload="auto" onPlay={() => setPlaying(true)} onEnded={() => setPlaying(false)} onPause={() => setPlaying(false)} />
          <div className="flex items-center gap-3">
            <button type="button" onClick={play}
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-mocha text-2xl text-paper shadow-sm hover:bg-mocha-deep" aria-label={`${done ? 3 : item.heard}초 듣기`}>
              {playing ? "🔊" : "▶"}
            </button>
            <div>
              <p className="text-lg font-bold">{done ? "3초 다시 듣기" : `${item.heard}초 듣기`}</p>
              <p className="text-xs text-mute">{item.slot === 0 ? "연습 문제 · 발자국 없음" : done ? "" : `지금 맞히면 발자국 ${state.reward[item.heard - 1]}`}</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            {item.choices.map((c) => {
              const isWrong = item.wrong.includes(c.id), isAnswer = done && item.answer === c.id;
              return (
                <button key={c.id} type="button" disabled={busy || done || isWrong} onClick={() => choose(c.id)}
                  className={`flex items-center gap-2 rounded-2xl border p-2 text-left transition ${isAnswer ? "border-tendril bg-tendril/15" : isWrong ? "border-line bg-cream opacity-50" : "border-line-strong bg-paper hover:border-mocha"}`}>
                  {c.image ? <img src={c.image} alt="" className="h-14 w-14 shrink-0 object-contain" /> : <span className="h-14 w-14 shrink-0 rounded-xl bg-cream" />}
                  <span className="min-w-0">
                    <span className="block font-bold">{c.name}{isWrong ? " ✕" : isAnswer ? " ✓" : ""}</span>
                    <span className="block truncate text-xs text-mute">{c.col}</span>
                  </span>
                </button>
              );
            })}
          </div>
          {note && <p className={`mt-3 text-sm font-bold ${item.correct ? "text-tendril" : "text-mocha-deep"}`}>{note}</p>}
        </div>
      ) : <p className="mt-4 text-sm text-mute">준비된 목소리가 없어요.</p>}

      {firstOpen === -1 && (
        <div className="mt-5 rounded-2xl bg-cream px-4 py-3 text-sm">
          <p className="font-bold">오늘 다섯 문제를 다 풀었어요. 발자국 {won}개!</p>
          <button type="button" onClick={more} className="mt-2 rounded-full border border-mocha px-3 py-1.5 text-xs font-bold text-mocha-deep hover:bg-mocha-tint">연습 한 문제 더 (발자국 없음)</button>
        </div>
      )}
      {error && <p className="mt-3 text-sm text-mocha-deep">{error}</p>}
    </div>
  );
}
