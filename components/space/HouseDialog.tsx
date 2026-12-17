"use client";

// 집 분양 · 월세 · 등급 올리기 (GAME-211). 집 그림을 누르면 열린다.
// 빈 집: 입주하기 · 남의 집: 구경 · 내 집: 미리 내기 · 등급 올리기 · 나가기. 값과 잔액 확인 · 정산은 DB 함수(house_act)가 한다.

import { useEffect, useRef, useState } from "react";
import { footprintsChanged } from "@/lib/footprints/changed";
import { HOUSES, HOUSE_RENT, RENT_WARN_MS, houseTitle, leftText, parseBoard, upgradeCost, type House, type HouseBoard, type HouseDo } from "@/lib/space/houses";

const n = (v: number) => v.toLocaleString("ko-KR");
const frame = "m-auto max-h-[88dvh] w-[min(var(--space-dialog-w),calc(100vw-24px))] overflow-auto rounded-3xl border-0 bg-paper p-0 text-ink shadow-xl backdrop:bg-ink/50";

/** 집 상태를 읽거나 바꾼다. 실패하면 사용자에게 보여 줄 글을 던진다 */
export async function houseCall(body: { do?: HouseDo; house?: string; grade?: number } = {}): Promise<HouseBoard> {
  const r = await fetch("/api/space/house", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => null);
  const board = r.ok ? parseBoard(d?.board) : null;
  if (!board) throw new Error(d?.message ?? "집 정보를 불러오지 못했어요.");
  return board;
}

export default function HouseDialog({ house, board, onBoard, onClose }: { house: House; board: HouseBoard | null; onBoard: (b: HouseBoard) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [leaving, setLeaving] = useState(false);
  useEffect(() => { ref.current?.showModal(); }, []);
  const info = board?.houses.find((h) => h.id === house.id) ?? null, rent = HOUSE_RENT[house.zone], balance = board?.balance ?? 0;
  const left = info && board ? new Date(info.paidUntil).getTime() - new Date(board.now).getTime() : 0;
  const up = info ? upgradeCost(house, info.grade) : null;
  const act = (what: HouseDo) => {
    setBusy(true); setError("");
    houseCall({ do: what, house: house.id, grade: info?.grade })
      .then((b) => { onBoard(b); footprintsChanged(); setLeaving(false); if (what === "leave") ref.current?.close(); })
      .catch((e: Error) => setError(e.message))
      .finally(() => setBusy(false));
  };
  const button = "rounded-2xl px-4 py-3 text-base font-bold disabled:opacity-50";
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} aria-labelledby="house-title" className={frame}>
      <div className="sticky top-0 z-10 flex items-start justify-between bg-mocha-tint px-6 pb-4 pt-6">
        <div>
          <p className="text-xs font-bold text-mocha-deep">{houseTitle(house)}</p>
          <h2 id="house-title" className="mt-1 text-2xl font-bold">🏠 {info ? `${info.owner}의 집` : "빈 집 · 입주자 구함"}</h2>
          <p className="mt-1 text-sm text-ink-soft">{info ? `${info.grade}등급 · ${info.weeks}주째` : `주 월세 👣 ${n(rent)}`}</p>
        </div>
        <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl hover:bg-paper/70">✕</button>
      </div>
      <div className="space-y-3 px-6 py-5 text-sm" aria-live="polite">
        {!board && <p className="text-center text-mute">집 정보를 불러오는 중…</p>}
        {board && !info && (
          <>
            <ul className="space-y-1.5 rounded-2xl bg-cream px-4 py-3 leading-relaxed">
              <li>· 입주하면 첫 주 월세 <b>👣 {n(rent)}</b>을 내요. 한 주는 입주한 때부터 7일이에요.</li>
              <li>· 한 주가 끝나면 다음 주 월세가 자동으로 빠져요. <b>발자국이 모자라면 바로 집이 비고</b> 등급도 사라져요.</li>
              <li>· 발자국으로 집을 5등급까지 키울 수 있어요. 3등급부터 마당이 생겨요.</li>
              <li>· 낸 월세와 올리는 데 쓴 발자국은 <b>돌려받지 못해요.</b></li>
            </ul>
            <p className="text-center">내 발자국 <b>👣 {n(balance)}</b>{balance < rent && <span className="text-mocha-deep"> · {n(rent - balance)} 모자라요</span>}</p>
            <button type="button" disabled={busy || balance < rent} onClick={() => act("rent")} className={`${button} w-full bg-mocha text-paper`}>입주하기 · 👣 {n(rent)}</button>
          </>
        )}
        {board && info && !info.mine && <p className="rounded-2xl bg-cream px-4 py-3 text-center leading-relaxed">{info.owner} 님이 사는 집이에요.<br />빈 집에는 「입주자 구함」 팻말이 서 있어요.</p>}
        {board && info?.mine && (
          <>
            <div className="grid grid-cols-2 gap-2 text-center">
              <p className={`rounded-2xl px-2 py-2.5 ${left < RENT_WARN_MS && balance < rent ? "bg-[#fde3dc] text-[#a3301a]" : "bg-gardenia"}`}><b className="block text-[11px] text-mute">다음 월세까지</b>{leftText(left)}</p>
              <p className="rounded-2xl bg-gardenia px-2 py-2.5"><b className="block text-[11px] text-mute">내 발자국</b>👣 {n(balance)}</p>
            </div>
            <p className="text-center text-xs text-mute">{balance >= rent ? `마감 때 👣 ${n(rent)}이 자동으로 빠져요.` : `👣 ${n(rent - balance)}이 모자라요. 마감까지 못 채우면 집이 비고 등급이 사라져요.`}</p>
            <button type="button" disabled={busy || balance < rent || left > 7 * 24 * 3600 * 1000} onClick={() => act("prepay")} className={`${button} w-full border border-line-strong bg-paper`}>
              {left > 7 * 24 * 3600 * 1000 ? "다음 주까지 냈어요" : `한 주 미리 내기 · 👣 ${n(rent)}`}
            </button>
            {up !== null ? (
              <button type="button" disabled={busy || balance < up} onClick={() => act("upgrade")} className={`${button} w-full bg-mocha text-paper`}>
                {info.grade + 1}등급으로 올리기 · 👣 {n(up)}{balance < up ? ` (${n(up - balance)} 모자라요)` : ""}
              </button>
            ) : <p className="rounded-2xl bg-[#fff3c4] px-4 py-3 text-center font-bold text-[#5c3d00]">👑 가장 높은 5등급이에요</p>}
            {leaving ? (
              <div className="rounded-2xl bg-[#fde3dc] px-4 py-3 text-center">
                <p className="leading-relaxed text-[#a3301a]">정말 나갈까요? 등급과 남은 기간이 사라지고<br />낸 발자국은 돌려받지 못해요.</p>
                <div className="mt-2 flex justify-center gap-2">
                  <button type="button" disabled={busy} onClick={() => act("leave")} className="rounded-full bg-[#a3301a] px-4 py-1.5 font-bold text-paper disabled:opacity-50">나가기</button>
                  <button type="button" onClick={() => setLeaving(false)} className="rounded-full border border-line-strong bg-paper px-4 py-1.5">취소</button>
                </div>
              </div>
            ) : <button type="button" onClick={() => setLeaving(true)} className="mx-auto block rounded-full px-3 py-1 text-xs text-mute hover:bg-gardenia">집에서 나가기</button>}
          </>
        )}
        {error && <p role="alert" className="text-center text-mocha-deep">{error}</p>}
      </div>
    </dialog>
  );
}

/** 마을에 들어올 때: 마감 3일 안쪽인 내 집 경고 + 못 내서 비워진 집 알림. 알릴 것이 없으면 그리지 않는다 */
export function HouseNotice({ board, onSeen, onClose }: { board: HouseBoard; onSeen: () => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const now = new Date(board.now).getTime();
  const due = board.houses.filter((h) => h.mine && new Date(h.paidUntil).getTime() - now < RENT_WARN_MS);
  const need = due.reduce((sum, h) => sum + HOUSE_RENT[HOUSES.find((x) => x.id === h.id)!.zone], 0), short = need - board.balance;
  const name = (id: string) => houseTitle(HOUSES.find((x) => x.id === id)!);
  return (
    <dialog ref={ref} onClose={() => { if (board.lost.length) onSeen(); onClose(); }} onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} aria-labelledby="house-notice" className={frame}>
      <div className={`px-6 pb-4 pt-6 ${short > 0 || board.lost.length ? "bg-[#fde3dc]" : "bg-mocha-tint"}`}>
        <h2 id="house-notice" className="text-2xl font-bold">{board.lost.length ? "🏚️ 집이 비워졌어요" : short > 0 ? "⚠️ 월세가 모자라요" : "🏠 월세 마감이 다가와요"}</h2>
      </div>
      <div className="space-y-3 px-6 py-5 text-base">
        {board.lost.map((l) => <p key={l.id} className="rounded-2xl bg-cream px-4 py-3 leading-relaxed"><b>{name(l.house)}</b> ({l.grade}등급)<br />월세를 내지 못해 집이 비워졌어요. 다시 입주하면 1등급부터 시작해요.</p>)}
        {due.map((h) => <p key={h.id} className="rounded-2xl bg-cream px-4 py-3 leading-relaxed"><b>{name(h.id)}</b> ({h.grade}등급)<br />마감까지 <b>{leftText(new Date(h.paidUntil).getTime() - now)}</b> · 다음 주 월세 👣 {n(HOUSE_RENT[HOUSES.find((x) => x.id === h.id)!.zone])}</p>)}
        {due.length > 0 && (
          <p className={`text-center leading-relaxed ${short > 0 ? "font-bold text-[#a3301a]" : "text-ink-soft"}`}>
            내 발자국 👣 {n(board.balance)}<br />
            {short > 0 ? `👣 ${n(short)}이 모자라요. 못 내면 집이 비고 등급이 1로 돌아가요.` : "마감 때 자동으로 빠져요. 집을 누르면 미리 낼 수 있어요."}
          </p>
        )}
        <button type="button" onClick={() => ref.current?.close()} className="w-full rounded-2xl bg-mocha px-4 py-3 text-base font-bold text-paper">확인</button>
      </div>
    </dialog>
  );
}
