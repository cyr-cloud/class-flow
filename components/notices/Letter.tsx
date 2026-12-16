"use client";

// 유코 강사의 쪽지 (GAME-28). 봉투를 누르면 열리고, 깜짝 선물이 나온다. 알 화면과 헤더 알림이 함께 쓴다.

import { useState } from "react";
import type { LetterResult } from "@/lib/characters/store";
import { LETTERS, XMAS } from "@/lib/characters/model";
import styles from "./Letter.module.css";

/** 알림을 다시 읽으라고 헤더에 알린다 */
export const NOTICES_CHANGED = "classflow:notices";

/** kind: 어느 쪽지인지(LETTERS 키 = 의상 이름). 크리스마스(GAME-28) · 붉은 양(GAME-108) */
export default function Letter({ kind = XMAS, onDone, onLater }: { kind?: string; onDone: () => void; onLater: () => void }) {
  const say = LETTERS[kind] ?? LETTERS[XMAS];
  const [busy, setBusy] = useState(false);
  const [gift, setGift] = useState<LetterResult | null>(null);
  const [shown, setShown] = useState(false);
  const [error, setError] = useState("");

  async function open() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/characters/letter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind }) });
      const data = await r.json();
      if (!r.ok) { setError(data.message); return; }
      new Image().src = data.image;
      setGift(data);
      window.dispatchEvent(new Event(NOTICES_CHANGED));
    } catch {
      setError("연결하지 못했어요. 쪽지는 그대로 있으니 다시 눌러 주세요.");
    } finally {
      setBusy(false);
    }
  }

  if (!gift) {
    return (
      <div className={styles.letter}>
        <button type="button" className={styles.envelope} data-busy={busy} onClick={() => void open()} aria-label="쪽지 열어 보기" autoFocus>💌</button>
        <h2>유코 강사에게서 쪽지가 도착했어요</h2>
        <p role={error ? "alert" : undefined}>{error || (busy ? "쪽지를 여는 중이에요…" : "쪽지를 눌러 열어 보세요.")}</p>
        <button type="button" className={styles.later} onClick={onLater}>나중에 볼게요</button>
      </div>
    );
  }
  const all = gift.more ? [gift, ...gift.more] : [gift], names = all.map((g) => g.name).join(" · ");
  if (!shown) {
    return (
      <div className={styles.letter}>
        <div className={styles.paper}>
          <p className={styles.to}>{say.to ?? "첫 캐릭터를 만난 당신에게"}</p>
          <p>반가워요, 유코예요!<br />{say.hello ? `${names} ${say.hello}` : `${gift.name} 캐릭터와 함께 시작하게 됐네요.`}</p>
          <p>{say.month}<br />작은 선물을 하나 준비했어요.</p>
          <p className={styles.from}>유코 드림</p>
        </div>
        <button type="button" className={styles.main} autoFocus onClick={() => setShown(true)}>🎁 선물 열어 보기</button>
      </div>
    );
  }
  return (
    <div className={styles.letter}>
      <div className={styles.gift}>
        {say.marks.map((mark, i) => <i key={i} aria-hidden="true">{mark}</i>)}
        <div className={styles.row}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {all.map((g) => <img key={g.id} src={g.image} alt={`${say.gift}을 입은 ${g.name}`} />)}
        </div>
      </div>
      <h2>{say.gift} 깜짝 선물!</h2>
      <p>{names} 캐릭터의 {say.gift}이에요.<br />옷장에서 언제든 갈아입을 수 있어요.</p>
      <button type="button" className={styles.main} autoFocus onClick={onDone}>입은 모습 보러 가기</button>
    </div>
  );
}
