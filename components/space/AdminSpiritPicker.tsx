"use client";

import { useEffect, useState } from "react";
import { SPIRIT_NAMES, SPIRIT_EFFECTS, spiritImage, spiritOffer, toStar, type Spirit, type SpiritOffer } from "@/lib/space/spiritBlessing";
import SpiritStarList from "./SpiritStarList";

export default function AdminSpiritPicker({ onChanged }: { onChanged: (offer: SpiritOffer) => void }) {
  const [offer, setOffer] = useState<SpiritOffer | null>(null);
  const [choice, setChoice] = useState<Spirit | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    let active = true;
    void spiritOffer().then((value) => {
      if (active) { setOffer(value); setChoice(value.element); }
    }).catch(() => { if (active) setMessage("가호 정보를 불러오지 못했어요. 창을 다시 열어 주세요."); });
    return () => { active = false; };
  }, []);

  async function apply() {
    if (!offer || !choice || busy) return;
    setBusy(true); setMessage("");
    try {
      const next = await spiritOffer({ element: choice, revision: offer.revision });
      setOffer(next); onChanged(next);
      setMessage(`${SPIRIT_NAMES[choice]}의 가호로 바꿨어요. 실제 효과와 나눔에도 적용돼요.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "가호를 바꾸지 못했어요.");
      const current = await spiritOffer().catch(() => null);
      if (current) setOffer(current);
    } finally { setBusy(false); }
  }

  return <section className="mt-4 rounded-2xl border border-line p-4" aria-label="관리자 정령 선택">
    <h3 className="font-bold">정령 가호 (관리자)</h3>
    <p className="mt-1 text-sm text-ink-soft">다섯 정령 중 하나를 무료로 선택해요. 표식, 나눔, 실제 보너스가 함께 바뀌어요.</p>
    <div role="group" aria-label="정령 가호" className="my-3 flex flex-wrap gap-2">
      {(Object.keys(SPIRIT_NAMES) as Spirit[]).map((element) => <button key={element} type="button" aria-pressed={choice === element}
        disabled={!offer || busy} onClick={() => setChoice(element)} title={SPIRIT_EFFECTS[element]}
        className="flex items-center gap-1 rounded-xl border border-line px-3 py-2 text-sm aria-pressed:border-mocha aria-pressed:bg-mocha-tint disabled:opacity-50">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={spiritImage(element)} alt="" width={28} height={28} />{SPIRIT_NAMES[element]}
        {offer?.element === element && <small>현재</small>}
      </button>)}
    </div>
    {choice && <div className="mb-3 max-w-xl text-sm"><b>신수 단계마다 이렇게 세져요</b><SpiritStarList element={choice} star={offer?.element === choice ? toStar(offer.stars) : null} /><p className="mt-1 text-xs text-ink-soft">진한 줄이 지금 실제로 적용되는 단계예요. 이동 탭에서 고르는 ★은 겉모습만 바꿔요.</p></div>}
    <button type="button" disabled={!offer || !choice || busy || (choice === offer.element && !offer.preview)} onClick={() => void apply()}
      className="rounded-xl bg-ink px-4 py-2 text-sm font-bold text-paper disabled:opacity-50">{busy ? "바꾸는 중…" : "이 가호로 바꾸기 (무료)"}</button>
    <p role="status" className="mt-2 text-sm">{message}</p>
  </section>;
}
