"use client";

// 크리에이터 스튜디오 매니저 데스크(GAME-242, 2026-12-21 사용자 「스튜디오 안 준비 중인 방들 이어서 만들어」 → 질문지 「매니저 데스크 → 무대」 · 「공고 1장 + 경험 카드 4장 중 고르기」).
// 나는 신인 캐릭터의 매니저: 가상 채용 공고(주요 업무 · 꼭 필요한 것 · 있으면 좋은 것)를 보고, 신인의 경험 카드 넷 중 가장 앞에 내세울 하나를 고른다.
// 하루 세 장, 맞히면 발자국 2. 그 뒤로는 연습(발자국 없음). 정답 · 해설은 DB에만 있고 고른 뒤에야 온다. 학생이 쓴 글은 없다.

import { useEffect, useState } from "react";
import { footprintsChanged } from "@/lib/footprints/changed";

interface Who { name: string; age: string; job: string; image: string }
interface Posting { duty: string; must: string; plus: string }
interface Card { slot: number; id: string; char: number; role: string; posting: Posting; cards: string[]; pick?: number; correct?: boolean; gained?: number; answer?: number; why?: string; tip?: string; who?: Who; won?: number }
interface MgState { day: string; reward: number; items: Card[]; practice: Card | null }

async function mg(body: Record<string, unknown>) {
  const r = await fetch("/api/space/studiomanager", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error(j?.message ?? "잠시 뒤 다시 해 주세요.");
  return j;
}

export default function ManagerDesk() {
  const [state, setState] = useState<MgState | null>(null);
  const [error, setError] = useState("");
  const [at, setAt] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    mg({ do: "today" }).then((j) => { if (live) setState(j.manager); }).catch((e: Error) => { if (live) setError(e.message); });
    return () => { live = false; };
  }, []);

  if (error && !state) return <p className="px-6 py-6 text-sm text-ink-soft">{error}</p>;
  if (!state) return <p className="px-6 py-6 text-sm text-mute">신인 서류를 펼치는 중…</p>;

  const today = state.items ?? [];
  const firstOpen = today.findIndex((i) => i.pick === undefined);
  const prac = state.practice ?? null;
  // at: 0~2 = 오늘 문제, 3 = 연습
  const idx = at ?? (firstOpen === -1 ? (prac ? 3 : Math.max(0, today.length - 1)) : firstOpen);
  const item = idx === 3 ? prac : today[idx];
  const won = today.reduce((s, i) => s + (i.gained ?? 0), 0);
  const done = item?.pick !== undefined;

  function saved(r: Card) {
    if (r.slot === 0) setState((s) => s && { ...s, practice: r });
    else setState((s) => s && { ...s, items: s.items.map((i) => (i.slot === r.slot ? r : i)) });
    setAt(r.slot === 0 ? 3 : r.slot - 1);
    if (r.won) footprintsChanged();
  }
  async function choose(n: number) {
    if (!item || busy || done) return;
    setBusy(true); setError("");
    try { const j = await mg({ do: "answer", slot: item.slot, pick: n }); saved(j.result); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  async function more() {
    setError("");
    try { const j = await mg({ do: "practice" }); setState((s) => s && { ...s, practice: j.item }); setAt(3); }
    catch (e) { setError((e as Error).message); }
  }

  return (
    <div className="px-6 py-5">
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="서류">
        {today.map((i, n) => (
          <button key={i.slot} type="button" role="tab" aria-selected={n === idx} onClick={() => setAt(n)}
            className={`rounded-full border px-3 py-1 text-xs font-bold ${n === idx ? "border-ink bg-ink text-paper" : "border-line-strong bg-paper text-ink-soft"}`}>
            서류 {n + 1}{i.pick !== undefined ? (i.correct ? " · ⭕" : " · ❌") : ""}
          </button>
        ))}
        {prac && <button type="button" role="tab" aria-selected={idx === 3} onClick={() => setAt(3)}
          className={`rounded-full border px-3 py-1 text-xs font-bold ${idx === 3 ? "border-ink bg-ink text-paper" : "border-line-strong bg-paper text-ink-soft"}`}>연습</button>}
        <span className="ml-auto text-xs text-mute">맞히면 발자국 {state.reward} · 오늘 {won}개</span>
      </div>

      {item ? (
        <div className="mt-4">
          <div className="flex items-center gap-3 rounded-2xl bg-cream px-3 py-2">
            {item.who?.image ? <img src={item.who.image} alt="" className="h-14 w-14 shrink-0 object-contain" /> : null}
            <div className="text-sm">
              <p className="font-bold">내 신인 {item.who?.name ?? ""} · {item.role} 지원</p>
              <p className="text-xs text-mute">{[item.who?.age && `${item.who.age}세`, item.who?.job].filter(Boolean).join(" · ")}{item.slot === 0 ? " · 연습(발자국 없음)" : ""}</p>
            </div>
          </div>

          <div className="mt-3 rounded-2xl border border-line-strong bg-paper px-4 py-3 text-sm">
            <p className="text-xs font-bold text-mocha-deep">📄 채용 공고 · {item.role}</p>
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
              <dt className="text-xs text-mute">주요 업무</dt><dd>{item.posting.duty}</dd>
              <dt className="text-xs font-bold text-ink">꼭 필요한 것</dt><dd className="font-bold">{item.posting.must}</dd>
              <dt className="text-xs text-mute">있으면 좋은 것</dt><dd className="text-ink-soft">{item.posting.plus}</dd>
            </dl>
          </div>

          <p className="mt-3 text-xs font-bold text-mocha-deep">{done ? "고른 카드" : "이 공고에 가장 먼저 내세울 경험 카드는?"}</p>
          <div className="mt-2 grid gap-2">
            {item.cards.map((c, n) => {
              const no = n + 1;
              const tone = !done ? "border-line-strong bg-paper hover:border-mocha"
                : no === item.answer ? "border-tendril bg-tendril/15"
                : no === item.pick ? "border-mocha bg-mocha-tint line-through text-ink-soft" : "border-line bg-paper text-mute";
              return (
                <button key={n} type="button" disabled={busy || done} onClick={() => choose(no)}
                  className={`rounded-xl border px-3 py-2 text-left text-sm disabled:cursor-default ${tone}`}>
                  <span className="mr-1.5 text-xs font-bold text-mute">카드 {no}</span>{c}
                  {done && no === item.answer && <span className="ml-1.5 text-xs font-bold text-ink">✓ 앞에 내세울 카드</span>}
                </button>
              );
            })}
          </div>

          {done && (
            <div className="mt-3 rounded-2xl bg-cream px-4 py-3 text-sm">
              <p className="font-bold">{item.correct ? "좋은 선택이에요!" : "더 좋은 카드가 있었어요."}{item.gained ? ` · 발자국 ${item.gained}개` : ""}</p>
              {item.why && <p className="mt-1 text-ink-soft">{item.why}</p>}
              {item.tip && <p className="mt-1 text-ink-soft">💡 {item.tip}</p>}
            </div>
          )}
        </div>
      ) : <p className="mt-4 text-sm text-mute">준비된 서류가 없어요.</p>}

      {firstOpen === -1 && today.length > 0 && (
        <button type="button" onClick={more} className="mt-4 rounded-full border border-mocha px-3 py-1.5 text-xs font-bold text-mocha-deep hover:bg-mocha-tint">연습 서류 한 장 더 (발자국 없음)</button>
      )}
      {error && <p className="mt-3 text-sm text-mocha-deep">{error}</p>}
    </div>
  );
}
