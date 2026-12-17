"use client";
import { track } from "@/lib/analytics";

// 크리스마스 선물상자 (GAME-65). 트리 밑 선물 앞에서 E를 누르거나 선물을 누르면 열린다. 12월 하루 한 번.
// 나올 수 있는 것과 확률을 창에 그대로 보여 준다.

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { accountStatus } from "@/lib/auth/statusStore";
import { tellProfileChanged } from "@/lib/characters/mine";
import { footprintsChanged } from "@/lib/footprints/changed";
import type { BoxResult, BoxToday } from "@/lib/space/xmasBox";

async function post<T>(body: object): Promise<T> {
  const r = await fetch("/api/space/xmasbox", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const d = await r?.json().catch(() => null);
  if (!r?.ok) throw Error(typeof d?.message === "string" ? d.message : "연결하지 못했어요. 잠시 뒤 다시 해 주세요.");
  return d as T;
}

function Result({ r }: { r: BoxResult }) {
  if (r.result === "none") return <div className="text-center"><p className="text-5xl" aria-hidden="true">💨</p><p className="mt-2 text-xl font-bold">꽝!</p><p className="mt-1 text-sm text-ink-soft">내일 또 열어 보세요.</p></div>;
  if (r.result === "costume") return (
    <div className="text-center">
      <p className="text-sm font-bold text-mocha-deep">👗 새 의상이 나왔어요!</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {r.costume?.image ? <img src={r.costume.image} alt="" className="mx-auto mt-2 h-36 w-36 object-contain" /> : <p className="text-5xl" aria-hidden="true">👗</p>}
      <p className="text-xl font-bold">{r.character?.name}의 {r.costume?.name}</p>
      {r.duplicate
        ? <p className="mt-2 rounded-xl bg-cream px-3 py-2 text-sm font-semibold">이미 있는 의상이라 발자국 {r.amount}개로 바꿨어요.</p>
        : <p className="mt-1 text-sm text-ink-soft">옷장(마을의 「내 모습」)에서 갈아입을 수 있어요.</p>}
    </div>
  );
  if (r.result === "steps") return <div className="text-center"><p className="text-5xl" aria-hidden="true">🐾</p><p className="mt-2 text-xl font-bold">발자국 {r.amount}개!</p></div>;
  const c = r.character;
  return (
    <div className="text-center">
      <p className="text-sm font-bold text-mocha-deep">🎉 새 캐릭터가 나왔어요!</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {c?.image ? <img src={c.image} alt="" className="mx-auto mt-2 h-36 w-36 object-contain" /> : <p className="text-5xl" aria-hidden="true">🎉</p>}
      {(c?.grade === "희귀" || c?.grade === "전설") && <p className={`mx-auto mt-1 w-fit rounded-full border-2 px-3 py-0.5 text-xs font-bold ${c.grade === "전설" ? "border-[#d9a520] bg-[#fff6d8] text-[#8a6400]" : "border-[#a9b3bf] bg-[#f3f5f8] text-[#4f5b68]"}`}>{c.grade} 캐릭터</p>}
      <p className="text-xl font-bold">{c?.name}</p>
      <p className="text-sm text-mute">{c?.job}</p>
      {r.duplicate
        ? <p className="mt-2 rounded-xl bg-cream px-3 py-2 text-sm font-semibold">이미 있는 친구라 발자국 {r.amount}개로 바꿨어요.</p>
        : <>{c?.say && <p className="mt-2 text-sm font-semibold text-mocha-deep">“{c.say}”</p>}<Link href="/me/characters" className="mt-3 inline-block rounded-full bg-ink px-5 py-2 text-sm font-bold text-white hover:bg-mocha-deep">내 캐릭터 보러 가기</Link></>}
    </div>
  );
}

export default function XmasBoxDialog({ onClose, onLucky }: { onClose: () => void; onLucky?: (ticket: string) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  // 관리자는 하루 제한 없이 계속 열어 본다(DB가 확인)
  const admin = !!useSyncExternalStore(accountStatus.subscribe, accountStatus.read, accountStatus.server)?.admin;
  const [today, setToday] = useState<BoxToday | null>(null);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    ref.current?.showModal();
    post<BoxToday>({ do: "today" }).then(setToday).catch((e: Error) => setError(e.message));
  }, []);
  const open = async () => {
    setOpening(true); setError("");
    try {
      const [r] = await Promise.all([post<BoxResult>({ do: "open" }), new Promise((ok) => setTimeout(ok, 1300))]);
      setToday({ open: true, got: r });
      if (r.lucky) onLucky?.(r.lucky);
      if (r.result === "egg") track("egg_open", { kind: "xmas" }); // STAT-01
      if (r.amount > 0) footprintsChanged();
      if ((r.result === "egg" || r.result === "costume") && !r.duplicate) tellProfileChanged();
    } catch (e) { setError((e as Error).message); }
    setOpening(false);
  };
  const got = today?.got;
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} onPointerDown={(e) => e.stopPropagation()} aria-labelledby="box-title"
      className="m-auto w-[min(var(--space-dialog-w),calc(100vw-24px))] rounded-3xl border-0 bg-paper p-0 text-ink shadow-xl backdrop:bg-ink/50">
      <div className="sticky top-0 z-10 flex items-start justify-between bg-[#f6e3dd] px-6 pb-4 pt-6">
        <div>
          <p className="text-xs font-bold text-[#b3261e]">12월 한정 · 하루 한 번</p>
          <h2 id="box-title" className="mt-1 text-2xl font-bold">🎁 오늘의 선물상자</h2>
        </div>
        <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid h-10 w-10 place-items-center rounded-full text-xl hover:bg-paper/70">✕</button>
      </div>
      <div className="px-6 py-6" aria-live="polite">
        {error && <p role="alert" className="mb-3 text-center text-sm text-mocha-deep">{error}</p>}
        {!today && !error && <p className="text-center text-sm text-mute">선물상자를 가져오는 중…</p>}
        {today && !today.open && !got && <p className="text-center text-sm text-ink-soft">선물상자는 12월에만 열 수 있어요.</p>}
        {got && <Result r={got} />}
        {today?.open && !got && (
          <div className="text-center">
            <button type="button" onClick={open} disabled={opening} aria-label="선물상자 열기" className="mx-auto block text-7xl transition-transform hover:scale-110 disabled:cursor-wait">
              <span className={opening ? "inline-block motion-safe:animate-[wiggle_0.25s_ease-in-out_infinite_alternate]" : "inline-block motion-safe:animate-bounce"}>🎁</span>
            </button>
            <p className="mt-3 text-sm font-semibold">{opening ? "두근두근…" : "상자를 눌러 열어 보세요!"}</p>
          </div>
        )}
        {got && (admin
          ? <button type="button" onClick={() => setToday({ open: true, got: null })} className="mx-auto mt-4 block rounded-full bg-gardenia px-5 py-2 text-sm font-bold">🎁 한 번 더 열기 (관리자)</button>
          : <p className="mt-4 text-center text-xs text-mute">내일 또 열 수 있어요.</p>)}
      </div>
      <details className="border-t border-line px-6 py-3 text-xs text-ink-soft">
        <summary className="cursor-pointer font-semibold">무엇이 나오나요?</summary>
        <ul className="mt-2 grid gap-1">
          <li>🎉 캐릭터 20% — 오피스 1~16번 · 중세 왕국 17~32번 중 한 명(기본 70% · 희귀 25% · 전설 5%, 등급 안에서 두 컬렉션 반씩)</li>
          <li>👗 의상 10% — 내가 가진 캐릭터의 의상(크리스마스 1~6번 · 직업 1~16번). 이미 있는 의상이면 발자국 50개, 받을 수 있는 의상이 없으면(중세 왕국 캐릭터만 있을 때 등) 발자국 10개를 줘요</li>
          <li>🐾 발자국 40% — 1~100개 중 하나(많을수록 드물게: 1~9개 약 50% · 10~49개 약 35% · 50~100개 약 15%, 평균 약 21개)</li>
          <li>💨 꽝 30%</li>
          <li>이미 가진 캐릭터면 발자국 50개로 바꿔 줘요. 상자 발자국은 레벨(경험치)에는 들어가지 않아요.</li>
        </ul>
      </details>
    </dialog>
  );
}
