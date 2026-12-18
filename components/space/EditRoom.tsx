"use client";

// 크리에이터 스튜디오 편집실(GAME-231, 2026-12-18 사용자 「다음거 개발해」 → 질문지 「스튜디오 편집실」).
// 4지선다가 아니라 손으로 고친다: ✂️ 문장 자르기(군더더기 조각 누르기) · 🧩 순서 놓기(카드를 차례로 누르기) · 🔍 고칠 곳 찾기(줄 세 개 고르기).
// 책상마다 하루 세 문제, 맞히면 발자국 2. 세 문제를 다 풀면 연습 문제(발자국 없음)를 계속 풀 수 있다.
// 가상 신인 캐릭터의 글을 고치는 것이라 학생이 쓴 글은 없다. 정답은 DB에만 있고, 풀고 나서야 온다.

import { useEffect, useState } from "react";
import { footprintsChanged } from "@/lib/footprints/changed";

type Desk = "cut" | "order" | "spot";
interface EditItem { desk: Desk; slot: number; id: string; title: string; parts: string[]; pick?: number[]; correct?: boolean; gained?: number; answer?: number[]; why?: string; notes?: string[]; tip?: string }
interface EditState { day: string; reward: number; items: EditItem[] }

const DESKS: { id: Desk; label: string; how: string; right: string }[] = [
  { id: "cut", label: "✂️ 문장 자르기", how: "빼도 뜻이 그대로인 군더더기 말을 눌러 지워요. 다시 누르면 되살아나요.", right: "깔끔하게 잘랐어요!" },
  { id: "order", label: "🧩 순서 놓기", how: "카드를 앞에 올 것부터 차례로 눌러요. 놓은 카드를 다시 누르면 빠져요.", right: "흐름이 딱 맞아요!" },
  { id: "spot", label: "🔍 고칠 곳 찾기", how: "고쳐야 할 줄 세 개를 골라요.", right: "매의 눈이에요!" },
];

async function edit(body: Record<string, unknown>) {
  const r = await fetch("/api/space/studioedit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error(j?.message ?? "잠시 뒤 다시 해 주세요.");
  return j;
}

export default function EditRoom() {
  const [state, setState] = useState<EditState | null>(null);
  const [error, setError] = useState("");
  const [desk, setDesk] = useState<Desk>("cut");
  const [at, setAt] = useState<number | null>(null);
  const [practice, setPractice] = useState<Partial<Record<Desk, EditItem>>>({});

  useEffect(() => {
    let live = true;
    edit({ do: "today" }).then((j) => { if (live) setState(j.edit); }).catch((e: Error) => { if (live) setError(e.message); });
    return () => { live = false; };
  }, []);

  if (error && !state) return <p className="px-6 py-6 text-sm text-ink-soft">{error}</p>;
  if (!state) return <p className="px-6 py-6 text-sm text-mute">편집실 원고를 가져오는 중…</p>;

  const today = state.items.filter((i) => i.desk === desk && i.slot > 0);
  const firstOpen = today.findIndex((i) => i.pick === undefined);
  const allDone = today.length > 0 && firstOpen === -1;
  const prac = practice[desk];
  // at: 0~2 = 오늘 문제, 3 = 연습
  const idx = at ?? (firstOpen === -1 ? (prac ? 3 : Math.max(0, today.length - 1)) : firstOpen);
  const item = idx === 3 ? prac : today[idx];
  const deskInfo = DESKS.find((d) => d.id === desk)!;
  const right = (d: Desk) => state.items.filter((i) => i.desk === d && i.slot > 0 && i.correct).length;

  function saved(r: EditItem) {
    if (r.slot === 0) setPractice((p) => ({ ...p, [r.desk]: r }));
    else setState((s) => s && { ...s, items: s.items.map((i) => (i.desk === r.desk && i.slot === r.slot ? r : i)) });
    // 푼 문제에 머물러 결과 · 해설을 보여 준다(운영에서 보니 바로 다음 문제로 넘어가 해설이 안 보였다)
    setAt(r.slot === 0 ? 3 : r.slot - 1);
    if (r.gained) footprintsChanged();
  }
  async function more() {
    setError("");
    try { const j = await edit({ do: "practice", desk }); setPractice((p) => ({ ...p, [desk]: j.item })); setAt(3); }
    catch (e) { setError((e as Error).message); }
  }

  return (
    <div className="px-6 py-5">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="편집실 책상">
        {DESKS.map((d) => (
          <button key={d.id} type="button" role="tab" aria-selected={d.id === desk} onClick={() => { setDesk(d.id); setAt(null); setError(""); }}
            className={`rounded-full border px-3 py-1.5 text-xs font-bold ${d.id === desk ? "border-mocha-deep bg-mocha text-paper" : "border-line-strong bg-paper text-ink-soft"}`}>
            {d.label} <span className="opacity-80">{right(d.id)}/3</span>
          </button>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-2" role="tablist" aria-label="문제">
        {today.map((i, n) => (
          <button key={i.slot} type="button" role="tab" aria-selected={n === idx} onClick={() => setAt(n)}
            className={`rounded-full border px-3 py-1 text-xs font-bold ${n === idx ? "border-ink bg-ink text-paper" : "border-line-strong bg-paper text-ink-soft"}`}>
            {n + 1}번 {i.pick === undefined ? "" : i.correct ? "⭕" : "❌"}
          </button>
        ))}
        {prac && <button type="button" role="tab" aria-selected={idx === 3} onClick={() => setAt(3)}
          className={`rounded-full border px-3 py-1 text-xs font-bold ${idx === 3 ? "border-ink bg-ink text-paper" : "border-line-strong bg-paper text-ink-soft"}`}>연습 {prac.pick === undefined ? "" : prac.correct ? "⭕" : "❌"}</button>}
        <span className="ml-auto text-xs text-mute">맞힌 문제마다 🐾 {state.reward} · 책상마다 하루 3문제</span>
      </div>

      {!item ? <p className="mt-6 text-sm text-ink-soft">이 책상은 오늘 준비된 원고가 없어요.</p>
        : <Problem key={`${item.desk}${item.slot}${item.id}`} item={item} how={deskInfo.how} rightWord={deskInfo.right} onSaved={saved} />}

      {error && <p className="mt-2 text-xs text-rosetan">{error}</p>}
      {item?.pick !== undefined && idx < 3 && firstOpen !== -1 && <button type="button" onClick={() => setAt(null)} className="mt-3 w-full rounded-full border border-line-strong py-2.5 text-sm font-bold">다음 원고 →</button>}
      {allDone && (item?.pick !== undefined || !item) && (
        <div className="mt-3 text-center">
          <button type="button" onClick={more} className="w-full rounded-full border border-line-strong py-2.5 text-sm font-bold">연습 원고 하나 더 (발자국 없음)</button>
          {idx < 3 && <p className="mt-2 text-xs text-mute">오늘 이 책상 원고는 끝! 내일 새 원고가 와요.</p>}
        </div>
      )}
    </div>
  );
}

function Problem({ item, how, rightWord, onSaved }: { item: EditItem; how: string; rightWord: string; onSaved: (r: EditItem) => void }) {
  const [pick, setPick] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const done = item.pick !== undefined;
  const shownPick = done ? item.pick! : pick;
  const answer = item.answer ?? [];
  const toggle = (n: number) => { if (!done) setPick((p) => (p.includes(n) ? p.filter((x) => x !== n) : [...p, n])); };
  const ready = item.desk === "order" ? pick.length === item.parts.length : item.desk === "spot" ? pick.length === 3 : pick.length > 0;

  async function submit() {
    if (!ready || busy) return;
    setBusy(true); setError("");
    try { const j = await edit({ do: "answer", desk: item.desk, slot: item.slot, pick }); onSaved(j.result); }
    catch (e) { setError((e as Error).message); setBusy(false); }
  }

  return (
    <div className="mt-4">
      <p className="text-[15px] font-bold leading-relaxed">{item.title}</p>
      <p className="mt-1 text-xs text-mute">{how}</p>

      {item.desk === "cut" && (
        <p className="mt-3 rounded-2xl border border-line bg-paper px-4 py-4 text-[15px] leading-[2.2]">
          {item.parts.map((w, i) => {
            const n = i + 1, cut = shownPick.includes(n), should = answer.includes(n);
            const tone = !done ? (cut ? "bg-rosetan/15 text-mute line-through" : "hover:bg-cream")
              : should ? (cut ? "bg-tendril/20 text-mute line-through" : "bg-tendril/20 ring-2 ring-tendril")
              : cut ? "bg-rosetan/20 line-through ring-2 ring-rosetan" : "";
            return <button key={n} type="button" disabled={done || busy} onClick={() => toggle(n)} aria-pressed={cut}
              className={`mx-0.5 rounded-lg px-1.5 py-0.5 ${tone}`}>{w}</button>;
          })}
        </p>
      )}

      {item.desk === "order" && (
        <>
          <ol className="mt-3 space-y-2" aria-label="놓은 순서">
            {Array.from({ length: item.parts.length }, (_, k) => {
              const n = shownPick[k];
              const ok = done && n !== undefined && answer[k] === n;
              return <li key={k} className={`flex min-h-12 items-center gap-2 rounded-2xl border border-dashed px-3 py-2 text-sm ${n === undefined ? "border-line text-mute" : done ? (ok ? "border-tendril bg-tendril/15" : "border-rosetan bg-rosetan/15") : "border-mocha-deep bg-mocha-tint"}`}>
                <b className="text-mocha-deep">{k + 1}</b>
                {n === undefined ? <span>여기에 놓을 카드를 아래에서 눌러요</span>
                  : <button type="button" disabled={done || busy} onClick={() => toggle(n)} className="flex-1 text-left leading-relaxed">{item.parts[n - 1]}</button>}
              </li>;
            })}
          </ol>
          {!done && <ul className="mt-3 grid gap-2" aria-label="카드">
            {item.parts.map((c, i) => pick.includes(i + 1) ? null : (
              <li key={i}><button type="button" disabled={busy} onClick={() => toggle(i + 1)} className="w-full rounded-2xl border border-line bg-paper px-4 py-3 text-left text-sm leading-relaxed hover:bg-cream">{c}</button></li>
            ))}
          </ul>}
          {done && !item.correct && <ol className="mt-3 space-y-1 rounded-2xl bg-cream px-4 py-3 text-sm">
            <li className="font-bold">바른 순서</li>
            {answer.map((n, k) => <li key={k}>{k + 1}. {item.parts[n - 1]}</li>)}
          </ol>}
        </>
      )}

      {item.desk === "spot" && (
        <ol className="mt-3 space-y-1.5">
          {item.parts.map((line, i) => {
            const n = i + 1, on = shownPick.includes(n), should = answer.includes(n);
            const tone = !done ? (on ? "border-mocha-deep bg-mocha-tint" : "border-line bg-paper hover:bg-cream")
              : should ? "border-tendril bg-tendril/15" : on ? "border-rosetan bg-rosetan/15" : "border-line bg-paper";
            return <li key={n}><button type="button" disabled={done || busy || (!on && pick.length >= 3)} onClick={() => toggle(n)} aria-pressed={on}
              className={`w-full rounded-xl border px-3 py-2 text-left text-sm leading-relaxed disabled:cursor-default ${tone}`}>
              <b className="mr-2 text-mocha-deep">{n}</b>{line}{done && should ? " ✏️" : ""}
            </button></li>;
          })}
        </ol>
      )}

      {done ? (
        <div className="mt-4 rounded-2xl bg-cream px-4 py-3 text-sm">
          <p className="font-bold">{item.correct ? `⭕ ${rightWord}${item.slot === 0 ? " (연습)" : item.gained ? ` 🐾 +${item.gained}` : " (이 원고 발자국은 이미 받았어요)"}` : "❌ 아쉬워요. 초록색이 편집자의 답이에요."}</p>
          {item.why && <p className="mt-1 text-ink-soft">{item.why}</p>}
          {item.notes?.map((n) => <p key={n} className="mt-1 text-ink-soft">· {n}</p>)}
          {item.tip && <p className="mt-2 font-bold text-mocha-deep">📒 PD 수첩: {item.tip}</p>}
        </div>
      ) : (
        <button type="button" disabled={!ready || busy} onClick={submit}
          className="mt-4 w-full rounded-full bg-ink py-3 text-sm font-bold text-paper disabled:opacity-40">
          {busy ? "확인하는 중…" : item.desk === "spot" ? `이 세 줄을 고칠래요 (${pick.length}/3)` : item.desk === "order" ? `이 순서로 편집 (${pick.length}/${item.parts.length})` : `이렇게 자를게요 (${pick.length}곳)`}
        </button>
      )}
      {error && <p className="mt-2 text-xs text-rosetan">{error}</p>}
    </div>
  );
}
