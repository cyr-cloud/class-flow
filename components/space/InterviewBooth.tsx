"use client";

// 크리에이터 스튜디오 인터뷰 부스(GAME-240, 2026-12-20 사용자 「다음」 → 질문지 「인터뷰 부스」 · 「이어지는 면접 3턴」).
// 내가 면접관: 지원자 캐릭터가 답하면 가장 좋은 꼬리 질문을 네 개 중에서 고르고, 캐릭터가 그 질문에 또 답한다. 한 면접에 세 번.
// 틀려도 캐릭터는 가장 좋은 질문에 답하며 이어 간다. 하루 면접 2번, 맞힌 선택마다 발자국 2. 그 뒤로는 연습(발자국 없음).
// 면접 내용 · 정답은 DB에만 있고, 고른 뒤에야 정답 · 해설이 온다. 학생이 쓴 글은 없다.

import { useEffect, useRef, useState } from "react";
import { footprintsChanged } from "@/lib/footprints/changed";

interface Turn { n: number; options: string[]; pick?: number; answer?: number; why?: string; reply?: string }
interface Who { name: string; age: string; job: string; image: string }
interface Interview { slot: number; id: string; char: number; role: string; opening: string; first: string; done: boolean; gained: number; turns: Turn[]; tip?: string; who?: Who; won?: number }
interface IvState { day: string; reward: number; items: Interview[]; practice: Interview | null }

async function iv(body: Record<string, unknown>) {
  const r = await fetch("/api/space/studiointerview", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error(j?.message ?? "잠시 뒤 다시 해 주세요.");
  return j;
}

function Me({ text, tone }: { text: string; tone?: "good" | "bad" }) {
  return (
    <div className="flex justify-end">
      <p className={`max-w-[80%] rounded-2xl rounded-br-sm px-3 py-2 text-sm ${tone === "bad" ? "bg-cream text-mute line-through" : "bg-mocha text-paper"}`}>{text}</p>
    </div>
  );
}
function Them({ who, text }: { who?: Who; text: string }) {
  return (
    <div className="flex items-end gap-2">
      {who?.image ? <img src={who.image} alt="" className="h-12 w-12 shrink-0 object-contain" /> : <span className="h-12 w-12 shrink-0 rounded-xl bg-cream" />}
      <p className="max-w-[80%] rounded-2xl rounded-bl-sm border border-line bg-paper px-3 py-2 text-sm leading-relaxed">{text}</p>
    </div>
  );
}

export default function InterviewBooth() {
  const [state, setState] = useState<IvState | null>(null);
  const [error, setError] = useState("");
  const [at, setAt] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let live = true;
    iv({ do: "today" }).then((j) => { if (live) setState(j.interview); }).catch((e: Error) => { if (live) setError(e.message); });
    return () => { live = false; };
  }, []);

  const today = state?.items ?? [];
  const firstOpen = today.findIndex((i) => !i.done);
  const prac = state?.practice ?? null;
  // at: 0~1 = 오늘 면접, 2 = 연습
  const idx = at ?? (firstOpen === -1 ? (prac ? 2 : Math.max(0, today.length - 1)) : firstOpen);
  const item = idx === 2 ? prac : today[idx];
  const turnsKey = item ? `${item.id}:${item.turns.length}:${item.done}` : "";
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [turnsKey]);

  if (error && !state) return <p className="px-6 py-6 text-sm text-ink-soft">{error}</p>;
  if (!state) return <p className="px-6 py-6 text-sm text-mute">지원자를 부르는 중…</p>;

  const won = today.reduce((s, i) => s + (i.gained ?? 0), 0);
  const current = item && !item.done ? item.turns[item.turns.length - 1] : undefined;

  function saved(r: Interview) {
    if (r.slot === 0) setState((s) => s && { ...s, practice: r });
    else setState((s) => s && { ...s, items: s.items.map((i) => (i.slot === r.slot ? r : i)) });
    setAt(r.slot === 0 ? 2 : r.slot - 1);
    if (r.won) footprintsChanged();
  }
  async function choose(n: number) {
    if (!item || busy || item.done) return;
    setBusy(true); setError("");
    try { const j = await iv({ do: "answer", slot: item.slot, pick: n }); saved(j.result); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  async function more() {
    setError("");
    try { const j = await iv({ do: "practice" }); setState((s) => s && { ...s, practice: j.item }); setAt(2); }
    catch (e) { setError((e as Error).message); }
  }

  return (
    <div className="px-6 py-5">
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="면접">
        {today.map((i, n) => {
          const right = i.turns.filter((t) => t.pick !== undefined && t.pick === t.answer).length;
          return (
            <button key={i.slot} type="button" role="tab" aria-selected={n === idx} onClick={() => setAt(n)}
              className={`rounded-full border px-3 py-1 text-xs font-bold ${n === idx ? "border-ink bg-ink text-paper" : "border-line-strong bg-paper text-ink-soft"}`}>
              면접 {n + 1}{i.done ? ` · ${right}/3` : ""}
            </button>
          );
        })}
        {prac && <button type="button" role="tab" aria-selected={idx === 2} onClick={() => setAt(2)}
          className={`rounded-full border px-3 py-1 text-xs font-bold ${idx === 2 ? "border-ink bg-ink text-paper" : "border-line-strong bg-paper text-ink-soft"}`}>연습</button>}
        <span className="ml-auto text-xs text-mute">맞힌 질문마다 발자국 {state.reward} · 오늘 {won}개</span>
      </div>

      {item ? (
        <div className="mt-4">
          <div className="flex items-center gap-3 rounded-2xl bg-cream px-3 py-2">
            {item.who?.image ? <img src={item.who.image} alt="" className="h-14 w-14 shrink-0 object-contain" /> : null}
            <div className="text-sm">
              <p className="font-bold">{item.who?.name ?? "지원자"} · {item.role} 지원</p>
              <p className="text-xs text-mute">{[item.who?.age && `${item.who.age}세`, item.who?.job].filter(Boolean).join(" · ")}{item.slot === 0 ? " · 연습 면접(발자국 없음)" : ""}</p>
            </div>
          </div>

          <div className="mt-3 max-h-[32vh] space-y-2 overflow-y-auto pr-1">
            <Me text={item.opening} />
            <Them who={item.who} text={item.first} />
            {item.turns.filter((t) => t.pick !== undefined).map((t) => {
              const ok = t.pick === t.answer;
              return (
                <div key={t.n} className="space-y-2">
                  {!ok && <Me text={t.options[(t.pick ?? 1) - 1]} tone="bad" />}
                  <Me text={t.options[(t.answer ?? 1) - 1]} />
                  <p className={`mx-auto max-w-[90%] rounded-xl px-3 py-1.5 text-xs ${ok ? "bg-tendril/15 text-ink" : "bg-mocha-tint text-ink-soft"}`}>
                    <b>{ok ? "좋은 질문이에요! " : "더 좋은 질문이 있었어요. "}</b>{t.why}
                  </p>
                  {t.reply && <Them who={item.who} text={t.reply} />}
                </div>
              );
            })}
            <div ref={end} />
          </div>

          {current && (
            <div className="mt-3">
              <p className="text-xs font-bold text-mocha-deep">꼬리 질문 {current.n}/3 · 이 답에 무엇을 물을까요?</p>
              <div className="mt-2 grid gap-2">
                {current.options.map((o, n) => (
                  <button key={n} type="button" disabled={busy} onClick={() => choose(n + 1)}
                    className="rounded-xl border border-line-strong bg-paper px-3 py-2 text-left text-sm hover:border-mocha disabled:opacity-60">{o}</button>
                ))}
              </div>
            </div>
          )}

          {item.done && (
            <div className="mt-3 rounded-2xl bg-cream px-4 py-3 text-sm">
              <p className="font-bold">면접 끝! 좋은 꼬리 질문 {item.turns.filter((t) => t.pick === t.answer).length}/3{item.gained ? ` · 발자국 ${item.gained}개` : ""}</p>
              {item.tip && <p className="mt-1 text-ink-soft">💡 {item.tip}</p>}
            </div>
          )}
        </div>
      ) : <p className="mt-4 text-sm text-mute">준비된 면접이 없어요.</p>}

      {firstOpen === -1 && today.length > 0 && (
        <button type="button" onClick={more} className="mt-4 rounded-full border border-mocha px-3 py-1.5 text-xs font-bold text-mocha-deep hover:bg-mocha-tint">연습 면접 한 번 더 (발자국 없음)</button>
      )}
      {error && <p className="mt-3 text-sm text-mocha-deep">{error}</p>}
    </div>
  );
}
