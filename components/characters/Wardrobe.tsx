"use client";

// 옷장 (GAME-33). 캐릭터를 고르면 그 캐릭터의 의상만 보인다. 의상이 있는 캐릭터만 나온다.

import { useEffect, useRef, useState } from "react";
import { COSTUMES, type Character, type CostumeFile } from "@/lib/characters/model";
import styles from "./CharacterRoom.module.css";

export default function Wardrobe({ costumes, roster, bases, focus, onWear, onClose }: {
  costumes: CostumeFile[];
  roster: Character[];
  bases: Record<number, string>;
  /** 카드에서 들어오면 그 캐릭터부터 보인다 */
  focus: number | null;
  onWear: (c: CostumeFile, on: boolean) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const picker = useRef<HTMLDivElement>(null);
  const people = roster.filter((c) => costumes.some((x) => x.id === c.id));
  const [pick, setPick] = useState(focus ?? costumes.find((c) => c.wearing)?.id ?? people[0]?.id);
  const [more, setMore] = useState({ left: false, right: false });
  const who = people.find((c) => c.id === pick);
  const mine = costumes.filter((c) => c.id === pick);
  const on = mine.find((c) => c.wearing);

  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
    // 고른 캐릭터가 가려져 있으면 보이게 민다
    const box = picker.current, chosen = box?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (!box) return;
    if (chosen) box.scrollLeft = chosen.offsetLeft - box.offsetLeft - 16;
    // 옆으로 더 있을 때만 화살표를 보인다. 마우스 휠로도 넘긴다.
    const check = () => setMore({ left: box.scrollLeft > 4, right: box.scrollLeft + box.clientWidth < box.scrollWidth - 4 });
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || box.scrollWidth <= box.clientWidth) return;
      e.preventDefault();
      box.scrollLeft += e.deltaY;
    };
    const size = new ResizeObserver(check);
    size.observe(box);
    box.addEventListener("scroll", check, { passive: true });
    box.addEventListener("wheel", wheel, { passive: false });
    return () => { size.disconnect(); box.removeEventListener("scroll", check); box.removeEventListener("wheel", wheel); };
  }, []);
  const slide = (way: 1 | -1) => picker.current?.scrollBy({ left: way * picker.current.clientWidth * 0.8 });

  return (
    <dialog ref={ref} className={styles.dialog} aria-label="옷장" onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}>
      <div className={styles.wardrobe}>
        <button type="button" className={styles.close} aria-label="닫기" onClick={() => ref.current?.close()}>×</button>
        <h2>옷장</h2>
        {!who ? <p className={styles.none}>아직 의상이 없어요. 의상을 받으면 여기에 걸려요.</p> : (
          <>
            <div className={styles.slider}>
            {more.left && <button type="button" className={styles.arrow} aria-label="이전 캐릭터" onClick={() => slide(-1)}>‹</button>}
            <div className={styles.people} ref={picker} role="group" aria-label="캐릭터 고르기">
              {people.map((c) => {
                const worn = costumes.find((x) => x.id === c.id && x.wearing);
                return (
                  <button key={c.id} type="button" aria-pressed={c.id === pick} onClick={() => setPick(c.id)}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <i><img src={worn?.image ?? bases[c.id]} alt="" /></i>
                    {c.name}
                  </button>
                );
              })}
            </div>
            {more.right && <button type="button" className={styles.arrow} data-next="true" aria-label="다음 캐릭터" onClick={() => slide(1)}>›</button>}
            </div>
            <h3 className={styles.grade}>{who.name}의 의상<i>{mine.filter((c) => !c.locked).length + 1}벌{mine.some((c) => c.locked) ? ` / 모두 ${mine.length + 1}벌` : ""}</i></h3>
            {mine.some((c) => c.preview) && <p className={styles.previewNote}>관리자 미리보기예요. 받지 않은 옷은 입어 봐도 저장되지 않아요.</p>}
            <div className={styles.grid}>
              <Outfit image={bases[who.id]} name="기본 의상" worn={!on} onClick={() => on && onWear(on, false)} />
              {mine.map((c) => (
                <Outfit key={c.costume} image={c.image} name={`${COSTUMES[c.costume]?.icon ?? ""} ${COSTUMES[c.costume]?.name ?? "의상"}`} worn={c.wearing} preview={c.preview} locked={c.locked ? COSTUMES[c.costume]?.how ?? "" : undefined} onClick={() => !c.wearing && onWear(c, true)} />
              ))}
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}

function Outfit({ image, name, worn, preview, locked, onClick }: { image: string; name: string; worn: boolean; preview?: boolean; /** 얻지 못한 옷이면 얻는 방법 */ locked?: string; onClick: () => void }) {
  if (locked !== undefined) return (
    <div className={`${styles.card} ${styles.locked}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image} alt="아직 얻지 못한 의상" />
      <b>{name}</b>
      <span>🔒 {locked}</span>
    </div>
  );
  return (
    <button type="button" aria-pressed={worn} className={styles.card} data-worn={worn} onClick={onClick}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image} alt="" />
      <b>{name}</b>
      <span>{preview ? (worn ? "미리 보는 중" : "미리 보기") : worn ? "입는 중" : "입기"}</span>
    </button>
  );
}
