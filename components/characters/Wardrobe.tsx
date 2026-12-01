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
  const who = people.find((c) => c.id === pick);
  const mine = costumes.filter((c) => c.id === pick);
  const on = mine.find((c) => c.wearing);

  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
    // 고른 캐릭터가 가려져 있으면 보이게 민다
    const box = picker.current, chosen = box?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (box && chosen) box.scrollLeft = chosen.offsetLeft - box.offsetLeft - 16;
  }, []);

  return (
    <dialog ref={ref} className={styles.dialog} aria-label="옷장" onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}>
      <div className={styles.wardrobe}>
        <button type="button" className={styles.close} aria-label="닫기" onClick={() => ref.current?.close()}>×</button>
        <h2>옷장</h2>
        {!who ? <p className={styles.none}>아직 의상이 없어요. 의상을 받으면 여기에 걸려요.</p> : (
          <>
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
            <h3 className={styles.grade}>{who.name}의 의상<i>{mine.length + 1}벌</i></h3>
            <div className={styles.grid}>
              <Outfit image={bases[who.id]} name="기본 의상" worn={!on} onClick={() => on && onWear(on, false)} />
              {mine.map((c) => (
                <Outfit key={c.costume} image={c.image} name={`${COSTUMES[c.costume]?.icon ?? ""} ${COSTUMES[c.costume]?.name ?? "의상"}`} worn={c.wearing} onClick={() => !c.wearing && onWear(c, true)} />
              ))}
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}

function Outfit({ image, name, worn, onClick }: { image: string; name: string; worn: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={worn} className={styles.card} data-worn={worn} onClick={onClick}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image} alt="" />
      <b>{name}</b>
      <span>{worn ? "입는 중" : "입기"}</span>
    </button>
  );
}
