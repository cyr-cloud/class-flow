"use client";

// 펫 컬렉션 (GAME-82, 2026-12-03 사용자 「컬렉션 화면에 상위 탭을 하나 더 만들어서 펫 컬렉션을 따로 볼 수 있게」).
// 모은 아기 드래곤이 무대에 앉아 있고, 아래에 여섯 마리 카드. 데리고 다닐 드래곤도 여기서 바꾼다.
// 알은 중세 왕국 용 둥지에서만 판다.

import { useState } from "react";
import type { Nest } from "@/lib/space/nest";
import { EGG_PRICE, FEED_PRICE, PETS, PET_STAGES, petImage, type PetId } from "@/lib/space/pets";
import { tellProfileChanged } from "@/lib/characters/mine";
import styles from "./CharacterRoom.module.css";

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");

export default function PetCollection({ nest: first, images, bg }: { nest: Nest | null; images: Record<string, string>; bg?: string }) {
  const [nest, setNest] = useState(first);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const owned = new Set(nest?.pets.map((p) => p.pet));
  const following = nest?.pets.find((p) => p.following)?.pet ?? null;
  const mine = PETS.filter((p) => owned.has(p.id));
  const stage = (id: string) => nest?.pets.find((p) => p.pet === id)?.stage ?? 0;

  async function follow(pet: PetId | null) {
    setBusy(true); setError("");
    const r = await fetch("/api/space/nest", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: "follow", pet }) }).catch(() => null);
    const d = await r?.json().catch(() => null);
    if (r?.ok && d?.nest) { setNest(d.nest); tellProfileChanged(); }
    else setError(typeof d?.message === "string" ? d.message : "바꾸지 못했어요. 잠시 뒤 다시 해 주세요.");
    setBusy(false);
  }

  if (!nest) return <p role="alert" className={styles.none}>펫 기록을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>;
  return (
    <>
      <div className={styles.stage} style={bg ? { backgroundImage: `url(${bg})` } : undefined}>
        {mine.length === 0 && <p className={styles.petEmpty}>아직 드래곤이 없어요.<br />중세 왕국 <b>🥚 용 둥지</b>에서 발자국 {EGG_PRICE.toLocaleString("ko-KR")}개로 알을 살 수 있어요.</p>}
        {mine.map((p, i) => (
          // 모은 드래곤이 무대 아래쪽에 고르게 앉아 있다
          // eslint-disable-next-line @next/next/no-img-element
          <img key={p.id} src={petImage(images, "sit", p.id, stage(p.id)) ?? petImage(images, "stand", p.id, stage(p.id))} alt={p.name} className={styles.petSit}
            style={{ left: `${((i + 1) / (mine.length + 1)) * 100}%`, top: `${i % 2 ? 80 : 88}%`, width: `${[11, 14, 17, 22][stage(p.id)]}%` }} />
        ))}
      </div>

      <div className={styles.bar}>
        <b>드래곤 {mine.length}/{PETS.length}</b>
        <div className={styles.prog}><i style={{ width: `${(mine.length / PETS.length) * 100}%` }} /></div>
      </div>
      {error && <p role="alert" className={styles.none}>{error}</p>}

      <div className={styles.grid}>
        {PETS.map((p) => {
          const got = owned.has(p.id);
          const on = following === p.id;
          return (
            <div key={p.id} className={cx(styles.card, got ? styles.legend : styles.locked, on && styles.rep)}>
              {on && <em className={styles.repTag}>함께</em>}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={petImage(images, "stand", p.id, stage(p.id))} alt="" loading="lazy" />
              <b>{got ? p.name : "???"}</b>
              {got && <small className={styles.petKind}>{p.kind} · {PET_STAGES[stage(p.id)]}</small>}
              <span title={got ? p.about : undefined}>{got ? p.about : "용 둥지의 알에서"}</span>
              {got && (
                <button type="button" disabled={busy} className={styles.petFollow} data-on={on} onClick={() => void follow(on ? null : p.id)}>
                  {on ? "둥지에 두기" : "데리고 다니기"}
                </button>
              )}
            </div>
          );
        })}
      </div>
      <p className={styles.foot}>드래곤 알은 중세 왕국 <b>🥚 용 둥지</b>에서 발자국 {EGG_PRICE.toLocaleString("ko-KR")}개예요. 아직 없는 드래곤 중 한 마리가 같은 확률로 깨어나고, 이미 가진 드래곤은 다시 나오지 않아요. 데리고 다니는 드래곤은 마을에서 나를 따라다녀요. 시장 노점의 <b>🧪 펫 영양제</b>(발자국 {FEED_PRICE.toLocaleString("ko-KR")}개)를 먹이면 한 단계씩 자라고(아기 → 꼬마 → 청소년 → 성인), 다 자라면 등에 타고 다녀요.</p>
    </>
  );
}
