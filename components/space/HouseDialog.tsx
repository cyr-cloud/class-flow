"use client";

// 집 분양 · 월세 · 등급 올리기 (GAME-211). 집 그림을 누르면 열린다.
// 빈 집: 입주하기 · 남의 집: 구경 · 내 집: 미리 내기 · 등급 올리기 · 나가기. 값과 잔액 확인 · 정산은 DB 함수(house_act)가 한다.

import { useEffect, useRef, useState } from "react";
import MateBox from "./MateBox";
import { footprintsChanged } from "@/lib/footprints/changed";
import { HOUSES, HOUSE_GO_FROM, HOUSE_GREET_MAX, HOUSE_RENT, RENT_WARN_MS, YARD, dwellers, houseTitle, leftText, parseBoard, upgradeCost, type House, type HouseBoard, type HouseDo } from "@/lib/space/houses";
import { ADULT_STAGE, parsePetTag, petImage, petName } from "@/lib/space/pets";

const n = (v: number) => v.toLocaleString("ko-KR");
const frame = "m-auto max-h-[88dvh] w-[min(var(--space-dialog-w),calc(100vw-24px))] overflow-auto rounded-3xl border-0 bg-paper p-0 text-ink shadow-xl backdrop:bg-ink/50";

/** 집 상태를 읽거나 바꾼다. 실패하면 사용자에게 보여 줄 글을 던진다 */
export async function houseCall(body: { do?: HouseDo; house?: string; grade?: number; pick?: [string, string]; text?: string } = {}): Promise<HouseBoard> {
  const r = await fetch("/api/space/house", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => null);
  const board = r.ok ? parseBoard(d?.board) : null;
  if (!board) throw new Error(d?.message ?? "집 정보를 불러오지 못했어요.");
  return board;
}

export default function HouseDialog({ house, board, art, onBoard, onClose }: { house: House; board: HouseBoard | null; /** 마을 그림 주소(드래곤 · 신수 얼굴) */ art: Record<string, string>; onBoard: (b: HouseBoard) => void; onClose: () => void }) {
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
  // 마당 두 칸(3등급부터): 칸을 누르면 아래에 내 드래곤 · 신수 목록이 펼쳐지고 거기서 고른다
  // (2026-12-17 사용자 「누를때마다 다음거로 바뀌게 만들지말고 밑에 내가 데리고 있는 펫 목록 띄우고 그중 선택하게」). 다른 칸에 둔 친구는 고를 수 없다
  const [slotOpen, setSlotOpen] = useState<0 | 1 | null>(null);
  const idOf = (tag: string | null) => board?.pets.find((p) => p.tag === tag)?.id ?? "";
  const put = (slot: 0 | 1, id: string) => {
    if (!info || !board) return;
    const now: [string, string] = [idOf(info.yard[0]), idOf(info.yard[1])];
    setSlotOpen(null);
    if (now[slot] === id) return;
    now[slot] = id;
    setBusy(true); setError("");
    houseCall({ do: "yard", house: house.id, pick: now }).then(onBoard).catch((e: Error) => setError(e.message)).finally(() => setBusy(false));
  };
  const face = (tag: string | null) => { const t = parsePetTag(tag ?? undefined); return t ? { name: petName(t.id), src: petImage(art, "stand", t.id, Math.min(t.stage, ADULT_STAGE)) } : null; };
  /** 등급 · 발자국과 상관없는 요청(인사말 쓰기 · 신고 · 관리자 지우기) */
  const simple = (what: HouseDo, text?: string) => {
    setBusy(true); setError("");
    houseCall({ do: what, house: house.id, text }).then(onBoard).catch((e: Error) => setError(e.message)).finally(() => setBusy(false));
  };
  const button = "rounded-2xl px-4 py-3 text-base font-bold disabled:opacity-50";
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} aria-labelledby="house-title" className={frame}>
      <div className="sticky top-0 z-10 flex items-start justify-between bg-mocha-tint px-6 pb-4 pt-6">
        <div>
          <p className="text-xs font-bold text-mocha-deep">{houseTitle(house)}</p>
          <h2 id="house-title" className="mt-1 text-2xl font-bold">🏠 {info ? `${dwellers(info)}의 집` : "빈 집: 입주자 구함"}</h2>
          <p className="mt-1 text-sm text-ink-soft">{info ? `${info.grade}등급, ${info.weeks}주째` : `주 월세 👣 ${n(rent)}`}</p>
        </div>
        <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl hover:bg-paper/70">✕</button>
      </div>
      <div className="space-y-3 px-6 py-5 text-sm" aria-live="polite">
        {!board && <p className="text-center text-mute">집 정보를 불러오는 중…</p>}
        {board && !info && (
          <>
            <ul className="space-y-1.5 rounded-2xl bg-cream px-4 py-3 leading-relaxed">
              <li>입주하면 첫 주 월세 <b>👣 {n(rent)}</b>을 내요. 한 주는 입주한 때부터 7일이에요.</li>
              <li>한 주가 끝나면 다음 주 월세가 자동으로 빠져요. <b>발자국이 모자라면 바로 집이 비고</b> 등급도 사라져요.</li>
              <li>발자국으로 집을 5등급까지 키울 수 있어요. 3등급부터 마당이 생겨요.</li>
              <li>낸 월세와 올리는 데 쓴 발자국은 <b>돌려받지 못해요.</b></li>
            </ul>
            <p className="text-center">내 발자국 <b>👣 {n(balance)}</b>{balance < rent && <span className="text-mocha-deep">, {n(rent - balance)} 모자라요</span>}</p>
            <button type="button" disabled={busy || balance < rent} onClick={() => act("rent")} className={`${button} w-full bg-mocha text-paper`}>입주하기, 👣 {n(rent)}</button>
          </>
        )}
        {board && info && !info.mine && (
          <div className="rounded-2xl bg-cream px-4 py-3 text-center leading-relaxed">
            {info.greet && <b className="mb-1 block break-words text-base">“{info.greet}”</b>}
            {info.greetHidden && <p className="text-xs text-[#a3301a]">신고가 쌓여 다른 사람에게는 가려진 인사말이에요.</p>}
            <p>{dwellers(info)} 님이 사는 집이에요.</p>
            {info.greet && (
              <p className="mt-2 flex justify-center gap-2 text-xs">
                <button type="button" disabled={busy || info.reported} onClick={() => simple("report")} className="rounded-full border border-line-strong bg-paper px-3 py-1 disabled:opacity-50">{info.reported ? "신고했어요" : "🚨 인사말 신고"}</button>
                {board.admin && <button type="button" disabled={busy} onClick={() => simple("ungreet")} className="rounded-full bg-[#a3301a] px-3 py-1 font-bold text-paper disabled:opacity-50">관리자: 인사말 지우기{info.reports ? ` (신고 ${info.reports})` : ""}</button>}
              </p>
            )}
          </div>
        )}
        {board && info && !info.mine && <MateBox key={`${info.mateMe}`} info={info} rent={rent} asked={board.asks.some((a) => a.house === info.id)} onBoard={onBoard} />}
        {board && info?.mine && (
          <>
            <div className="grid grid-cols-2 gap-2 text-center">
              <p className={`rounded-2xl px-2 py-2.5 ${left < RENT_WARN_MS && balance < rent ? "bg-[#fde3dc] text-[#a3301a]" : "bg-gardenia"}`}><b className="block text-[11px] text-mute">다음 월세까지</b><span className={left < RENT_WARN_MS ? "font-bold text-[#a3301a]" : ""}>{leftText(left)}</span></p>
              <p className="rounded-2xl bg-gardenia px-2 py-2.5"><b className="block text-[11px] text-mute">내 발자국</b>👣 {n(balance)}</p>
            </div>
            <p className="text-center text-xs text-mute">{info.mate && !info.mateEnds ? `마감 때 룸메이트와 👣 ${n(rent / 2)}씩 자동으로 빠져요.` : balance >= rent ? `마감 때 👣 ${n(rent)}이 자동으로 빠져요.` : `👣 ${n(rent - balance)}이 모자라요. 마감까지 못 채우면 집이 비고 등급이 사라져요.`}</p>
            {!info.mate && <button type="button" disabled={busy || balance < rent || left > 7 * 24 * 3600 * 1000} onClick={() => act("prepay")} className={`${button} w-full border border-line-strong bg-paper`}>
              {left > 7 * 24 * 3600 * 1000 ? "다음 주까지 냈어요" : `한 주 미리 내기, 👣 ${n(rent)}`}
            </button>}
            <MateBox key={info.mate ?? info.asked ?? ""} info={info} rent={rent} asked={false} onBoard={onBoard} />
            {up !== null ? (
              <button type="button" disabled={busy || balance < up} onClick={() => act("upgrade")} className={`${button} w-full bg-mocha text-paper`}>
                {info.grade + 1}등급으로 올리기, 👣 {n(up)}{balance < up ? ` (${n(up - balance)} 모자라요)` : ""}
              </button>
            ) : <p className="rounded-2xl bg-[#fff3c4] px-4 py-3 text-center font-bold text-[#5c3d00]">👑 가장 높은 5등급이에요</p>}
            {info.grade >= YARD.from ? (
              <div className="rounded-2xl bg-cream px-4 py-3">
                <p className="font-bold">🌿 마당 <span className="font-normal text-mute">칸을 누르고 아래에서 친구를 골라요</span></p>
                {board.pets.length === 0 ? <p className="mt-1 text-mute">아직 드래곤이나 신수가 없어요. 생기면 마당에 둘 수 있어요.</p> : (
                  <>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {([0, 1] as const).map((slot) => { const f = face(info.yard[slot]); return (
                      <button key={slot} type="button" disabled={busy} aria-expanded={slotOpen === slot} onClick={() => setSlotOpen(slotOpen === slot ? null : slot)} className={`flex min-h-24 flex-col items-center justify-center rounded-2xl border bg-paper px-2 py-2 disabled:opacity-50 ${slotOpen === slot ? "border-mocha ring-2 ring-mocha" : "border-line-strong"}`}>
                        <span className="text-[11px] text-mute">문 {slot ? "오른쪽" : "왼쪽"}</span>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {f?.src && <img src={f.src} alt="" className="h-14 w-auto" draggable={false} />}
                        <b>{f ? f.name : "빈 칸"}</b>
                      </button>
                    ); })}
                  </div>
                  {slotOpen !== null && (() => { const here = idOf(info.yard[slotOpen]), other = idOf(info.yard[1 - slotOpen]); return (
                    <div className="mt-2 rounded-2xl border border-line bg-paper p-2">
                      <p className="px-1 pb-1 text-[11px] text-mute">문 {slotOpen ? "오른쪽" : "왼쪽"}에 둘 친구</p>
                      <div className="grid max-h-56 grid-cols-4 gap-1.5 overflow-y-auto sm:grid-cols-5">
                        <button type="button" disabled={busy} aria-pressed={here === ""} onClick={() => put(slotOpen, "")} className={`flex min-h-20 flex-col items-center justify-center rounded-xl border px-1 py-1 text-xs disabled:opacity-50 ${here === "" ? "border-mocha bg-mocha-tint font-bold" : "border-line"}`}>
                          <span className="text-xl" aria-hidden="true">🚫</span>빈 칸
                        </button>
                        {board.pets.map((p) => { const f = face(p.tag), taken = p.id === other; return (
                          <button key={p.id} type="button" disabled={busy || taken} aria-pressed={here === p.id} title={taken ? "다른 칸에 있어요" : undefined} onClick={() => put(slotOpen, p.id)} className={`flex min-h-20 flex-col items-center justify-center rounded-xl border px-1 py-1 text-xs disabled:opacity-40 ${here === p.id ? "border-mocha bg-mocha-tint font-bold" : "border-line"}`}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            {f?.src && <img src={f.src} alt="" className="h-10 w-auto" draggable={false} />}
                            <span className="max-w-full truncate">{f?.name ?? p.id}</span>
                            {taken && <span className="text-[10px] text-mute">다른 칸</span>}
                          </button>
                        ); })}
                      </div>
                    </div>
                  ); })()}
                  </>
                )}
              </div>
            ) : <p className="text-center text-xs text-mute">{info.grade < HOUSE_GO_FROM ? "2등급부터 어디서든 「내 집으로 가기」를 쓸 수 있어요(위쪽 존 이름을 누르면 나와요)." : "위쪽 존 이름을 누르면 「내 집으로 가기」가 있어요. 3등급부터 마당이 생기고 드래곤과 신수를 둘 수 있어요."}</p>}
            <GreetBox key={info.greet} now={info.greet} hidden={info.greetHidden} busy={busy} onSave={(text) => simple("greet", text)} />
            {leaving ? (
              <div className="rounded-2xl bg-[#fde3dc] px-4 py-3 text-center">
                <p className="leading-relaxed text-[#a3301a]">정말 나갈까요? {info.mate ? <>집은 {info.mate} 님이 이어받아요.<br />둔 가구는 내 가방으로 돌아오고, 낸 발자국은 돌려받지 못해요.</> : <>등급과 남은 기간이 사라지고<br />낸 발자국은 돌려받지 못해요.</>}</p>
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

/** 내 집 인사말 쓰기: 문패 아래와 집 창에 보인다. 빈 글로 저장하면 지워진다 */
function GreetBox({ now, hidden, busy, onSave }: { now: string; hidden: boolean; busy: boolean; onSave: (text: string) => void }) {
  const [text, setText] = useState(now);
  return (
    <form className="rounded-2xl bg-cream px-4 py-3" onSubmit={(e) => { e.preventDefault(); onSave(text); }}>
      <label htmlFor="house-greet" className="font-bold">💬 한 줄 인사말 <span className="font-normal text-mute">문패 아래에 보여요</span></label>
      <div className="mt-2 flex gap-2">
        <input id="house-greet" value={text} maxLength={HOUSE_GREET_MAX} onChange={(e) => setText(e.target.value)} placeholder="예: 어서 오세요, 반가워요!" autoComplete="off"
          className="min-w-0 flex-1 rounded-xl border border-line-strong bg-paper px-3 py-2 text-sm" />
        <button type="submit" disabled={busy || text.trim() === now} className="shrink-0 rounded-xl bg-mocha px-3 py-2 text-sm font-bold text-paper disabled:opacity-50">저장</button>
      </div>
      <p className="mt-1 text-[11px] text-mute">{text.length} / {HOUSE_GREET_MAX}자, 다른 사람이 보는 글이에요. 이름과 연락처 같은 개인정보나 남을 불편하게 하는 말은 쓰지 마세요. 신고가 쌓이면 가려져요.</p>
      {hidden && <p className="mt-1 text-xs font-bold text-[#a3301a]">신고가 쌓여 지금은 가려져 있어요. 고쳐 쓰면 다시 보여요.</p>}
    </form>
  );
}

/** 마감 24시간 전부터 화면 위에 계속 보이는 남은 시간. 누르면 그 집 창이 열린다 */
export function HouseDueChip({ left, onOpen }: { left: number; onOpen: () => void }) {
  return (
    <button type="button" onPointerDown={(e) => e.stopPropagation()} onClick={onOpen}
      className="fixed left-1/2 top-[72px] z-[60] -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-[#a3301a] bg-[#fde3dc] px-4 py-1.5 text-sm font-bold text-[#a3301a] shadow-md">
      🏠 월세 마감까지 {leftText(left)}, 눌러서 확인
    </button>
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
        {due.map((h) => <p key={h.id} className="rounded-2xl bg-cream px-4 py-3 leading-relaxed"><b>{name(h.id)}</b> ({h.grade}등급)<br /><b className="text-lg text-[#a3301a]">⏰ 마감까지 {leftText(new Date(h.paidUntil).getTime() - now)}</b><br />다음 주 월세 👣 {n(HOUSE_RENT[HOUSES.find((x) => x.id === h.id)!.zone])}</p>)}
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
