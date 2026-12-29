"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { SPIRIT_NAMES, spiritImage, spiritOffer, toStar, type Spirit, type SpiritOffer } from "@/lib/space/spiritBlessing";
import SpiritStarList from "./SpiritStarList";
import { strongestSpirit } from "@/lib/space/spirits";
import { footprintsChanged } from "@/lib/footprints/changed";

export default function SpiritWorkshopDialog({ onClose, offer, onOffer, onGuardian }: { onClose: () => void; offer: SpiritOffer | null; onOffer: (offer: SpiritOffer) => void; /** 오방신수 모시기(GAME-188) */ onGuardian?: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const date = useRef<HTMLInputElement>(null);
  const time = useRef<HTMLInputElement>(null);
  const [offerReady, setOfferReady] = useState(false);
  const [offerFailed, setOfferFailed] = useState(false);
  const [offerAttempt, setOfferAttempt] = useState(0);
  const [reselect, setReselect] = useState(false);
  const [result, setResult] = useState<Spirit | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const cost = offer?.element ? offer.changeCost : offer?.firstCost;
  const alreadyOwned = !!result && result === offer?.element;
  const paid = useRef(false);
  useEffect(() => { dialog.current?.showModal(); }, []);

  useEffect(() => {
    let active = true;
    void spiritOffer().then((current) => {
      if (!active) return;
      onOffer(current);
      setOfferReady(true);
    }).catch(() => {
      if (active) setOfferFailed(true);
    });
    return () => { active = false; };
  }, [offerAttempt, onOffer]);

  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const spirit = strongestSpirit(date.current?.value ?? "", time.current?.value ?? "");
    setError(!spirit);
    if (!spirit) return;
    event.currentTarget.reset();
    setResult(spirit);
    setMessage("");
  }

  async function purchase() {
    if (paid.current || !result || !offer || alreadyOwned || cost === undefined || offer.balance < cost) return;
    paid.current = true;
    setBusy(true);
    setMessage("");
    try {
      const next = await spiritOffer({ element: result, revision: offer.revision });
      onOffer(next);
      footprintsChanged();
      setMessage("정령이 동행하기 시작했어요.");
    } catch (failure) {
      setMessage(failure instanceof Error ? failure.message : "가호를 받지 못했어요.");
      const current = await spiritOffer().catch(() => null);
      if (current) onOffer(current);
    } finally {
      paid.current = false;
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="spirit-workshop-title"
      onKeyDown={(event) => event.stopPropagation()}
      // 마을 바닥의 눌러 걷기 처리로 넘어가면 날짜·시간 고르는 창이 열리지 않는다(다른 창과 같게 막는다)
      onPointerDown={(event) => event.stopPropagation()}
      className="m-auto w-[min(400px,calc(100%-2rem))] rounded-3xl border-0 bg-paper p-6 text-ink shadow-xl backdrop:bg-ink/55">
      <header className="mb-5 flex items-center justify-between gap-3">
        <h2 id="spirit-workshop-title" className="text-xl font-bold">정령 공방</h2>
        <button type="button" onClick={() => dialog.current?.close()} aria-label="닫기" className="grid h-9 w-9 place-items-center rounded-full hover:bg-gardenia">✕</button>
      </header>
      {offer && <p className="mb-3 text-sm text-ink-soft">보유 발자국 {offer.balance.toLocaleString("ko-KR")}개{offer.element && ` · 내 가호 ${SPIRIT_NAMES[offer.element]}`}</p>}
      {!offerReady ? (
        <div className="grid gap-3 text-sm text-ink-soft">
          <p role="status">{offerFailed ? "가호 정보를 불러오지 못했어요." : "가호를 확인하고 있어요…"}</p>
          {offerFailed && (
            <button type="button" className="rounded-xl bg-mocha px-4 py-2.5 font-bold text-paper" onClick={() => {
              setOfferFailed(false);
              setOfferAttempt((attempt) => attempt + 1);
            }}>다시 불러오기</button>
          )}
        </div>
      ) : result ? (
        <div className="grid justify-items-center gap-3 py-4" role="status">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={spiritImage(result)} alt="" width={88} height={88} draggable={false} />
          <p className="text-lg font-bold">가장 강한 속성 · {SPIRIT_NAMES[result]}</p>
          <section className="w-full rounded-2xl border border-line p-3 text-left text-sm" aria-label="가호 효과"><b>{SPIRIT_NAMES[result]}의 가호 · 신수 단계마다 이렇게 세져요</b><SpiritStarList element={result} star={alreadyOwned ? toStar(offer?.stars) : null} /></section>
          {alreadyOwned ? <p className="text-sm text-ink-soft">이미 이 정령과 동행하고 있어요.</p> :
            cost !== undefined && offer ? <>
              <button type="button" onClick={() => void purchase()} disabled={busy || offer.balance < cost}
                className="rounded-xl bg-mocha px-4 py-2.5 font-bold text-paper disabled:opacity-50">
                {busy ? "처리 중…" : `${offer.element ? "가호 교체하기" : "첫 가호 받기"} · 발자국 ${cost}개`}
              </button>
              {offer.balance < cost && <p className="text-sm text-mocha-deep">발자국이 {cost - offer.balance}개 모자라요.</p>}
            </> : <p className="text-sm text-mocha-deep">구매 정보를 불러오지 못했어요.</p>}
          {message && <p className="text-sm">{message}</p>}
        </div>
      ) : offer?.element && !reselect ? (
        <div className="grid gap-3">
          <section className="w-full rounded-2xl border border-line p-3 text-left text-sm" aria-label="가호 효과"><b>{SPIRIT_NAMES[offer.element]}의 가호 · 신수 단계마다 이렇게 세져요</b><SpiritStarList element={offer.element} star={toStar(offer.stars)} /></section>
          <p className="text-lg font-bold">정령을 다시 선택하시겠어요?</p>
          <p className="text-sm text-ink-soft">현재 {SPIRIT_NAMES[offer.element]}의 정령과 함께하고 있어요. 다른 정령으로 교체할 때 발자국 {offer.changeCost}개가 필요해요.</p>
          <div className="mt-1 flex flex-wrap gap-2">
            <button type="button" onClick={() => dialog.current?.close()}
              className="flex-1 rounded-xl border border-line px-3 py-2.5 font-bold">지금 정령과 계속하기</button>
            <button type="button" onClick={() => setReselect(true)}
              className="flex-1 rounded-xl bg-mocha px-3 py-2.5 font-bold text-paper">다시 선택하기</button>
          </div>
        </div>
      ) : (
        <form onSubmit={calculate} autoComplete="off" className="grid gap-4">
          <label className="grid gap-1 text-sm font-bold">양력 생년월일
            <input ref={date} type="date" min="1900-01-01" required className="min-w-0 rounded-xl border border-line bg-cream p-2.5 text-base" />
            <span className="text-xs font-normal text-ink-soft">숫자를 직접 입력하거나 달력 아이콘으로 골라 주세요.</span>
          </label>
          <label className="grid gap-1 text-sm font-bold"><span>태어난 시·분 <span className="font-normal text-ink-soft">(선택)</span></span>
            <input ref={time} type="time" step={60} className="min-w-0 rounded-xl border border-line bg-cream p-2.5 text-base" />
            <span className="text-xs font-normal text-ink-soft">모르면 비워 두세요. 태어난 날까지만으로 알아봐요. 시간을 넣으면 더 정확해요.</span>
          </label>
          {error && <p role="alert" className="text-sm text-mocha-deep">생년월일과 시간을 다시 확인해 주세요.</p>}
          <button type="submit" className="rounded-xl bg-mocha px-4 py-2.5 font-bold text-paper">내 정령 알아보기</button>
        </form>
      )}
      {onGuardian && offerReady && (
        <button type="button" onClick={onGuardian} className="mt-4 w-full rounded-xl border border-mocha px-4 py-2.5 font-bold text-mocha-deep">🐉 오방신수 모시기</button>
      )}
      <details className="mt-5 border-t border-line pt-3 text-xs leading-6 text-ink-soft">
        <summary className="cursor-pointer font-bold">오행 표식의 상생·상극</summary>
        <p>목(나무) · 화(불) · 토(흙) · 금(쇠) · 수(물)</p>
        <p>상생: 목 → 화 → 토 → 금 → 수 → 목</p>
        <p>상극: 목 → 토 → 수 → 화 → 금 → 목</p>
        <p>겹치는 표식끼리 작용해요. 상생은 한 방향이에요. 새로 심은 기운이 기존 표식을 키우는 관계(물→나무→불→흙→쇠→물)일 때만 기존 표식이 1분 늘고 더 크게 자라요. 새 기운은 흡수되어 따로 남지 않아요. 거꾸로(나무 옆에 불)는 아무 일 없이 둘 다 남아요. 기본 5분, 처음 심은 때부터 최대 10분이라 그 뒤로는 더 늘지 않아요.</p>
        <p>상극도 한 방향이에요. 새로 심은 기운이 기존 표식을 이기는 관계(화살표 방향)일 때만 기존 표식이 지워져요. 거꾸로(기존 물 옆에 불)는 막지 않고 둘 다 남아요. 같은 속성도 함께 남아요.</p>
      </details>
    </dialog>
  );
}
