"use client";

// 옷장 (GAME-33). 가진 의상을 모아 보고 입고 벗는다. 의상이 늘어도 카드에 단추가 늘지 않는다.

import { useEffect, useRef } from "react";
import { COSTUMES, type Character, type CostumeFile } from "@/lib/characters/model";
import styles from "./CharacterRoom.module.css";

export default function Wardrobe({ costumes, roster, bases, focus, onWear, onClose }: {
  costumes: CostumeFile[];
  roster: Character[];
  bases: Record<number, string>;
  /** 카드에서 들어오면 그 캐릭터의 의상만 먼저 보인다 */
  focus: number | null;
  onWear: (c: CostumeFile, on: boolean) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  const name = (id: number) => roster.find((c) => c.id === id)?.name ?? "";
  const shown = focus === null ? costumes : costumes.filter((c) => c.id === focus);
  const sets = Object.entries(COSTUMES).map(([key, set]) => ({ key, ...set, items: shown.filter((c) => c.costume === key) })).filter((s) => s.items.length);

  return (
    <dialog ref={ref} className={styles.dialog} aria-label="옷장" onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}>
      <div className={styles.wardrobe}>
        <button type="button" className={styles.close} aria-label="닫기" onClick={() => ref.current?.close()}>×</button>
        <h2>{focus === null ? "옷장" : `${name(focus)}의 옷장`}</h2>
        <p className={styles.meta}>{shown.length ? `의상 ${shown.length}벌 · 눌러서 입고, 다시 누르면 벗어요` : "아직 의상이 없어요"}</p>
        {sets.map((s) => (
          <section key={s.key}>
            <h3 className={styles.grade}>{s.icon} {s.name}<i>{s.items.length}벌</i></h3>
            <div className={styles.grid}>
              {s.items.map((c) => (
                <button key={`${c.id}-${c.costume}`} type="button" aria-pressed={c.wearing} className={styles.card} data-worn={c.wearing} onClick={() => onWear(c, !c.wearing)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.image} alt="" />
                  <b>{name(c.id)}</b>
                  <span>{c.wearing ? "입는 중" : "입기"}</span>
                </button>
              ))}
            </div>
          </section>
        ))}
        {shown.some((c) => c.wearing) && (
          <section>
            <h3 className={styles.grade}>기본 의상으로</h3>
            <div className={styles.grid}>
              {shown.filter((c) => c.wearing).map((c) => (
                <button key={c.id} type="button" className={styles.card} onClick={() => onWear(c, false)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={bases[c.id]} alt="" />
                  <b>{name(c.id)}</b>
                  <span>벗기</span>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </dialog>
  );
}
