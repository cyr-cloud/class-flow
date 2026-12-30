"use client";
import { track } from "@/lib/analytics";

// 크리스마스 선물상자 (GAME-65). 트리 밑 선물 앞에서 E를 누르거나 선물을 누르면 열린다. 12월 하루 한 번.
// 나올 수 있는 것과 확률을 창에 그대로 보여 준다.

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import styles from "./XmasBoxDialog.module.css";
import { accountStatus } from "@/lib/auth/statusStore";
import { tellProfileChanged } from "@/lib/characters/mine";
import { footprintsChanged } from "@/lib/footprints/changed";
import type { BoxResult, BoxToday } from "@/lib/space/xmasBox";

/** 새해 붉은 양 선물(GAME-335)도 같은 창을 쓴다. 확률은 크리스마스와 같고 나오는 캐릭터와 의상만 다르다 */
const EVENTS = {
  xmas: { api: "xmasbox", when: "12월 한정, 하루 한 번", title: "🎁 오늘의 선물상자", tone: "bg-[#f6e3dd]", icon: "🎁", open: "선물상자 열기", hint: "상자를 눌러 열어 보세요!", loading: "선물상자를 가져오는 중…", closed: "선물상자는 12월에만 열 수 있어요.", again: "내일 또 열어 보세요.", tomorrow: "내일 또 열 수 있어요.",
    eggs: "캐릭터 20%: 오피스와 중세 왕국 32명 중 한 명(기본 70%, 희귀 25%, 전설 5%)", looks: "의상 10%: 내가 가진 캐릭터의 크리스마스 의상이나 직업 의상" },
  sheep: { api: "sheepbox", when: "2027년 1월 한정, 하루 한 번", title: "🐑 붉은 양의 새해 선물", tone: "bg-[#fbe0d8]", icon: "🧧", open: "새해 선물 열기", hint: "복주머니를 눌러 열어 보세요!", loading: "새해 선물을 가져오는 중…", closed: "붉은 양은 1월에만 만날 수 있어요.", again: "내일 또 붉은 양을 잡아 보세요.", tomorrow: "오늘 선물은 받았어요. 내일 또 붉은 양을 잡아 보세요.",
    eggs: "캐릭터 20%: 오피스, 중세 왕국, 판타지 모험대, 크리에이터 스튜디오, 골목 마을 80명 중 한 명(기본 70%, 희귀 25%, 전설 5%)", looks: "의상 10%: 내가 가진 캐릭터의 붉은 양 의상이나 직업 의상" },
} as const;

async function post<T>(api: string, body: object): Promise<T> {
  const r = await fetch(`/api/space/${api}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const d = await r?.json().catch(() => null);
  if (!r?.ok) throw Error(typeof d?.message === "string" ? d.message : "연결하지 못했어요. 잠시 뒤 다시 해 주세요.");
  return d as T;
}

function Result({ r, again }: { r: BoxResult; again: string }) {
  if (r.result === "none") return <div className="text-center"><p className="text-5xl" aria-hidden="true">💨</p><p className="mt-2 text-xl font-bold">꽝!</p><p className="mt-1 text-sm text-ink-soft">{again}</p></div>;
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

export default function XmasBoxDialog({ event = "xmas", onClose, onLucky }: { event?: keyof typeof EVENTS; onClose: () => void; onLucky?: (ticket: string) => void }) {
  const ref = useRef<HTMLDialogElement>(null), ev = EVENTS[event];
  // 관리자는 하루 제한 없이 계속 열어 본다(DB가 확인)
  const admin = !!useSyncExternalStore(accountStatus.subscribe, accountStatus.read, accountStatus.server)?.admin;
  const [today, setToday] = useState<BoxToday | null>(null);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState("");
  const open = useCallback(async () => {
    setOpening(true); setError("");
    try {
      const [r] = await Promise.all([post<BoxResult>(ev.api, { do: "open" }), new Promise((ok) => setTimeout(ok, 1500))]);
      setToday({ open: true, got: r });
      if (r.lucky) onLucky?.(r.lucky);
      if (r.result === "egg") track("egg_open", { kind: event }); // STAT-01
      if (r.amount > 0) footprintsChanged();
      if ((r.result === "egg" || r.result === "costume") && !r.duplicate) tellProfileChanged();
    } catch (e) { setError((e as Error).message); }
    setOpening(false);
  }, [ev.api, event, onLucky]);
  const openRef = useRef(open);
  useEffect(() => { openRef.current = open; }, [open]);
  useEffect(() => {
    ref.current?.showModal();
    let gone = false;
    post<BoxToday>(ev.api, { do: "today" }).then((t) => {
      if (gone) return;
      setToday(t);
      // 양을 잡으면 복주머니가 저절로 열린다(2026-12-30 사용자 「양을 잡으면 복주머니가 열리면서 선물이 나오는걸로」)
      if (event === "sheep" && t.open && !t.got) void openRef.current();
    }).catch((e: Error) => setError(e.message));
    return () => { gone = true; };
  }, [ev.api, event]);
  const got = today?.got;
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} onPointerDown={(e) => e.stopPropagation()} aria-labelledby="box-title"
      className="m-auto w-[min(var(--space-dialog-w),calc(100vw-24px))] rounded-3xl border-0 bg-paper p-0 text-ink shadow-xl backdrop:bg-ink/50">
      <div className={`sticky top-0 z-10 flex items-start justify-between ${ev.tone} px-6 pb-4 pt-6`}>
        <div>
          <p className="text-xs font-bold text-[#b3261e]">{ev.when}</p>
          <h2 id="box-title" className="mt-1 text-2xl font-bold">{ev.title}</h2>
        </div>
        <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid h-10 w-10 place-items-center rounded-full text-xl hover:bg-paper/70">✕</button>
      </div>
      <div className="px-6 py-6" aria-live="polite">
        {error && <p role="alert" className="mb-3 text-center text-sm text-mocha-deep">{error}</p>}
        {!today && !error && <p className="text-center text-sm text-mute">{ev.loading}</p>}
        {today && !today.open && !got && <p className="text-center text-sm text-ink-soft">{ev.closed}</p>}
        {got && event === "sheep" ? (
          <div className={styles.bagBox}>
            <div className={styles.gift}><Result r={got} again={ev.again} /></div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={styles.opened} src="/space/bag-open.webp" alt="" />
          </div>
        ) : got && <Result r={got} again={ev.again} />}
        {today?.open && !got && (
          <div className="text-center">
            <button type="button" onClick={open} disabled={opening} aria-label={ev.open} className="mx-auto block text-7xl transition-transform hover:scale-110 disabled:cursor-wait">
              {event === "sheep" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className={styles.bag} data-opening={opening || undefined} src="/space/bag.webp" alt="" />
              ) : <span className={opening ? "inline-block motion-safe:animate-[wiggle_0.25s_ease-in-out_infinite_alternate]" : "inline-block motion-safe:animate-bounce"}>{ev.icon}</span>}
            </button>
            <p className="mt-3 text-sm font-semibold">{opening ? (event === "sheep" ? "붉은 양을 잡았어요! 복주머니가 열려요…" : "두근두근…") : ev.hint}</p>
          </div>
        )}
        {got && (admin
          ? <button type="button" onClick={() => setToday({ open: true, got: null })} className="mx-auto mt-4 block rounded-full bg-gardenia px-5 py-2 text-sm font-bold">{ev.icon} 한 번 더 열기 (관리자)</button>
          : <p className="mt-4 text-center text-xs text-mute">{ev.tomorrow}</p>)}
      </div>
      <details className="border-t border-line px-6 py-3 text-xs text-ink-soft">
        <summary className="cursor-pointer font-semibold">무엇이 나오나요?</summary>
        <ul className="mt-2 grid gap-1">
          <li>🎉 {ev.eggs}</li>
          <li>👗 {ev.looks}. 받을 수 있는 의상이 없으면 발자국 10개를 줘요</li>
          <li>🐾 발자국 40%: 1개부터 100개까지, 많을수록 드물게 나와요(평균 약 21개)</li>
          <li>💨 꽝 30%</li>
          <li>이미 가진 캐릭터나 의상이면 발자국 50개로 바꿔 줘요. 여기서 받은 발자국은 레벨(경험치)에는 들어가지 않아요.</li>
        </ul>
      </details>
    </dialog>
  );
}
