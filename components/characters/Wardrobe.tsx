"use client";

// 옷장 (GAME-33). 캐릭터를 고르면 그 캐릭터의 의상만 보인다. 의상이 있는 캐릭터만 나온다.
// 아직 없는 옷이 할인마트에 진열돼 있으면 여기서 바로 산다(GAME-86, 2026-12-03 사용자 요청). 값·잔액은 할인마트와 같은 DB 함수가 정한다.

import { useEffect, useRef, useState } from "react";
import { COSTUMES, type Character, type CostumeFile } from "@/lib/characters/model";
import { tellProfileChanged } from "@/lib/characters/mine";
import { footprintsChanged } from "@/lib/footprints/changed";
import type { Shop, ShopItem } from "@/lib/space/shop";
import styles from "./CharacterRoom.module.css";

async function shopPost(body: object): Promise<Shop> {
  const r = await fetch("/api/space/shop", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const d = await r?.json().catch(() => null);
  if (!r?.ok) throw new Error(d?.message ?? "발자국 상점에 닿지 못했어요. 잠시 뒤 다시 해 주세요.");
  return d.shop as Shop;
}

export default function Wardrobe({ costumes, roster, bases, dances, focus, onWear, onBought, onClose }: {
  costumes: CostumeFile[];
  roster: Character[];
  bases: Record<number, string>;
  /** 기본 옷 춤(GAME-161) */
  dances?: Record<number, string>;
  /** 카드에서 들어오면 그 캐릭터부터 보인다 */
  focus: number | null;
  onWear: (c: CostumeFile, on: boolean) => void;
  /** 옷장에서 의상을 샀을 때(옷장을 새로 읽는다) */
  onBought: () => void;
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
  const [shop, setShop] = useState<Shop | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  // 할인마트 진열대를 한 번 읽는다(못 읽으면 사기 버튼 없이 얻는 방법만 보인다)
  useEffect(() => { shopPost({}).then(setShop).catch(() => setShop(null)); }, []);
  const forSale = (c: CostumeFile) => shop?.items.find((i) => i.character === c.id && i.costume === c.costume && i.mine && !i.owned);
  const buy = async (i: ShopItem) => {
    if (!shop || !confirm(`${i.name}의 ${i.label}을 발자국 ${i.now}개로 살까요?`)) return;
    setBusy(true); setNote("");
    try {
      setShop(await shopPost({ do: "buy", character: i.character, costume: i.costume }));
      setNote(`${i.label}을 샀어요! 이제 입을 수 있어요.`);
      footprintsChanged(); tellProfileChanged(); onBought();
    } catch (e) { setNote((e as Error).message); }
    setBusy(false);
  };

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
            {shop && mine.some((c) => c.locked && forSale(c)) && <p className={styles.shopNote}>내 발자국 🐾 {shop.balance.toLocaleString()} · 아직 없는 옷은 여기서 바로 살 수 있어요{shop.items.some((i) => i.saleUntil) ? " (신상 20% 할인 중)" : ""}</p>}
            {note && <p className={styles.shopNote} role="status">{note}</p>}
            <div className={styles.grid}>
              <Outfit image={bases[who.id]} dance={dances?.[who.id]} name="기본 의상" worn={!on} onClick={() => on && onWear(on, false)} />
              {mine.map((c) => (
                <Outfit key={c.costume} image={c.image} dance={c.dance} name={`${COSTUMES[c.costume]?.icon ?? ""} ${COSTUMES[c.costume]?.name ?? "의상"}`} worn={c.wearing} preview={c.preview} locked={c.locked ? COSTUMES[c.costume]?.how ?? "" : undefined} sale={c.locked ? forSale(c) : undefined} canPay={!!shop && !busy} balance={shop?.balance ?? 0} onBuy={(i) => void buy(i)} onClick={() => !c.wearing && onWear(c, true)} />
              ))}
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}

function Outfit({ image, dance, name, worn, preview, locked, sale, canPay, balance, onBuy, onClick }: { image: string; /** 춤 그림(GAME-161): 카드에 마우스를 올리거나 키보드로 가면 춤춘다 */ dance?: string; name: string; worn: boolean; preview?: boolean; /** 얻지 못한 옷이면 얻는 방법 */ locked?: string;
  /** 발자국 상점에 진열된 옷이면 그 상품 */ sale?: ShopItem; canPay?: boolean; balance?: number; onBuy?: (i: ShopItem) => void; onClick: () => void }) {
  if (locked !== undefined) return (
    <div className={`${styles.card} ${styles.locked}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image} alt="아직 얻지 못한 의상" />
      <b>{name}</b>
      <span>🔒 {locked}</span>
      {sale && <button type="button" className={styles.buyOutfit} disabled={!canPay || (balance ?? 0) < sale.now} onClick={() => onBuy?.(sale)}>
        {(balance ?? 0) < sale.now ? `🐾 ${sale.now} · 발자국이 모자라요` : <>{sale.now < sale.price && <s>{sale.price}</s>} 🐾 {sale.now} 사기</>}
      </button>}
    </div>
  );
  return (
    <button type="button" aria-pressed={worn} className={styles.card} data-worn={worn} title={dance ? "올려 두면 춤춰요" : undefined} onClick={onClick}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.outfitStand} src={image} alt="" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {dance && <img className={styles.outfitDance} src={dance} alt="" loading="lazy" />}
      <b>{name}</b>
      <span>{preview ? (worn ? "미리 보는 중" : "미리 보기") : worn ? "입는 중" : "입기"}</span>
    </button>
  );
}
