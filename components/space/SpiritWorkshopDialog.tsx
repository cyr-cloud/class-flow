"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { SPIRIT_NAMES, spiritImage, spiritOffer, type Spirit, type SpiritOffer } from "@/lib/space/spiritBlessing";
import { strongestSpirit } from "@/lib/space/spirits";
import { footprintsChanged } from "@/lib/footprints/changed";

export default function SpiritWorkshopDialog({ onClose, offer, onOffer }: { onClose: () => void; offer: SpiritOffer | null; onOffer: (offer: SpiritOffer) => void }) {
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

  // 칸 어디를 눌러도 고르는 창이 열리게(브라우저 기본은 오른쪽 작은 아이콘만)
  const openPicker = (event: React.MouseEvent<HTMLInputElement>) => { try { event.currentTarget.showPicker(); } catch { /* 지원하지 않는 브라우저는 직접 입력 */ } };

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
            <input ref={date} type="date" min="1900-01-01" required onClick={openPicker} className="min-w-0 rounded-xl border border-line bg-cream p-2.5 text-base" />
          </label>
          <label className="grid gap-1 text-sm font-bold"><span>태어난 시·분 <span className="font-normal text-ink-soft">(선택)</span></span>
            <input ref={time} type="time" step={60} onClick={openPicker} className="min-w-0 rounded-xl border border-line bg-cream p-2.5 text-base" />
            <span className="text-xs font-normal text-ink-soft">모르면 비워 두세요. 태어난 날까지만으로 알아봐요. 시간을 넣으면 더 정확해요.</span>
          </label>
          {error && <p role="alert" className="text-sm text-mocha-deep">생년월일과 시간을 다시 확인해 주세요.</p>}
          <button type="submit" className="rounded-xl bg-mocha px-4 py-2.5 font-bold text-paper">내 정령 알아보기</button>
        </form>
      )}
    </dialog>
  );
}
