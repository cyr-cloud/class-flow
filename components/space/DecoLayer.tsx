"use client";

import { useEffect, useState } from "react";
import { decodeDeco, decoBackImage, decoImage, decoItem, headLift, type DecoLayer as Layer, type DecoPlaced } from "@/lib/space/decoList";
import { BODY_EYES, EYES_FALLBACK, eyesFor, eyesFound, eyesOf, MOTION_SHIFT, type DecoMotion, type Eyes } from "@/lib/space/decoEyes";
import styles from "./DecoLayer.module.css";

/** 서 있는 그림에서 두 눈을 잰다. 재는 동안은 평균 자리 */
export function useStandEyes(stand: string | undefined): Eyes {
  const [got, setGot] = useState<{ src: string; eyes: Eyes } | null>(null);
  useEffect(() => {
    if (!stand) return;
    let alive = true;
    void eyesOf(stand).then((eyes) => { if (alive) setGot({ src: stand, eyes }); });
    return () => { alive = false; };
  }, [stand]);
  return got && got.src === stand ? got.eyes : EYES_FALLBACK;
}

/** 앉은 그림에서 직접 잰 두 눈. 옷마다 앉은 자세 · 머리 크기가 달라 서 있는 그림에서 옮겨 쓰면 어긋난다
 * (2026-12-23 사용자 「설때는 괜찮은데 앉을때는 귀가 안맞아」). 못 찾으면 null → 예전처럼 옮겨 쓴다 */
function useFoundEyes(src: string | undefined): Eyes | null {
  const [got, setGot] = useState<{ src: string; eyes: Eyes | null } | null>(null);
  useEffect(() => {
    if (!src) return;
    let alive = true;
    void eyesFound(src).then((eyes) => { if (alive) setGot({ src, eyes }); });
    return () => { alive = false; };
  }, [src]);
  return got && got.src === src ? got.eyes : null;
}

/** 붙인 꾸미기 한 장. 위치 단위는 lib/space/decoList.ts 머리말. exact: eyes가 이 동작 그림에서 직접 잰 값 */
export function decoStyle(d: DecoPlaced, eyes: Eyes, motion: DecoMotion, exact = false): React.CSSProperties {
  const tail = decoItem(d.id)?.group === "tail";
  const e = tail ? eyesFor(BODY_EYES, motion) : exact ? eyes : eyesFor(eyes, motion), h = MOTION_SHIFT[motion].h;
  // 뒤에서 보면 좌우가 바뀐다. 꼬리는 뒷모습에서 뿌리가 등 가운데로, 옆모습(오른쪽을 봄)에서 엉덩이 쪽으로 온다. 뒷모습과 바닥에 앉은 모습에서는 조금 올린다(2027-01-02 사용자 「뒷모습에서 꼬리 위치 위로」)
  const side = motion === "side", back = motion === "back" || side, x = side ? 12 - d.x : back ? (tail ? 62 - d.x : -d.x) : d.x, y = d.y - (tail ? (motion === "back" ? 28 : motion === "floor" ? 16 : 0) : 0);
  return {
    left: `${(e.cx + (x / 100) * e.d) * 100}%`,
    top: `${((e.cy + ((y + headLift(d.id, e)) / 100) * e.d) / h) * 100}%`,
    width: `${(d.s / 100) * e.d * 100}%`,
    transform: back ? `translate(-50%, -50%) rotate(${-d.r}deg) scaleX(-1)` : `translate(-50%, -50%) rotate(${d.r}deg)`,
  };
}

/**
 * 캐릭터 그림 한 장 위(또는 뒤)에 얹는 꾸미기 층. className에 그 그림과 같은 동작 클래스를 넘기면
 * 마을의 보이기 · 숨기기 규칙(걷기 · 앉기 · 뒷모습)을 그대로 따른다.
 */
export default function DecoLayer({ list, eyes, motion, layer, className, exact = false }: { list: readonly DecoPlaced[]; eyes: Eyes; motion: DecoMotion; layer: "back" | "front"; className?: string; exact?: boolean }) {
  const shown = list.filter((d) => { if (motion === "back" && !decoBackImage(d.id)) return false; const it = decoItem(d.id); if (motion === "side" && it?.group !== "tail") return false; const l: Layer | undefined = motion === "back" && it?.group === "tail" ? "front" : it?.layer; return layer === "back" ? l === "back" : l === "front" || l === "blend"; });
  if (!shown.length) return null;
  return (
    <span className={`${styles.layer} ${className ?? ""}`} style={{ aspectRatio: `1 / ${MOTION_SHIFT[motion].h}` }} aria-hidden="true">
      {shown.map((d, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={`${d.id}${i}`} className={styles.item} data-blend={decoItem(d.id)?.layer === "blend" || undefined} src={(motion === "back" && decoBackImage(d.id)) || decoImage(d.id)} alt="" draggable={false} style={decoStyle(d, eyes, motion, exact)} />
      ))}
    </span>
  );
}

/** 마을의 한 사람: 서기 · 앞으로 걷기 · 앉기 · 바닥에 앉기 그림마다 같은 동작 클래스로 꾸미기 층을 하나씩 둔다.
 * hasRide: 다 자란 펫 등에 앉은 그림(rider)에도 앉기 층을 하나 더 둔다(2026-12-28 사용자 「이상태에서는 꾸미기가 안보이네?」) */
export function PersonDeco({ deco, stand, hasFront, hasSit, hasFloor, hasRide = false, hasBack = false, hasBackStand = false, layer, classes, sit, floor }: { /** 뒤로 걷기 · 멈춘 뒷모습 그림이 있다(GAME-305: 귀 · 모자만) */ hasBack?: boolean; hasBackStand?: boolean; hasRide?: boolean; sit?: string; floor?: string; deco: string | undefined; stand: string | undefined; hasFront: boolean; hasSit: boolean; hasFloor: boolean; layer: "back" | "front"; classes: { stand: string; front: string; sit: string; floor: string; ride?: string; back?: string; backStand?: string; /** 옆으로 걷기: 꼬리만 */ walk?: string } }) {
  const list = decodeDeco(deco);
  const eyes = useStandEyes(list.length ? stand : undefined);
  const sitEyes = useFoundEyes(list.length && (hasSit || hasRide) ? sit : undefined), floorEyes = useFoundEyes(list.length && hasFloor ? floor : undefined);
  if (!list.length || !stand) return null;
  return <>
    <DecoLayer list={list} eyes={eyes} motion="stand" layer={layer} className={classes.stand} />
    {hasFront && <DecoLayer list={list} eyes={eyes} motion="front" layer={layer} className={classes.front} />}
    {hasBack && classes.back && <DecoLayer list={list} eyes={eyes} motion="back" layer={layer} className={classes.back} />}
    {hasBackStand && classes.backStand && <DecoLayer list={list} eyes={eyes} motion="back" layer={layer} className={classes.backStand} />}
    {classes.walk && layer === "back" && list.some((d) => decoItem(d.id)?.group === "tail") && <DecoLayer list={list} eyes={eyes} motion="side" layer={layer} className={classes.walk} />}
    {hasSit && <DecoLayer list={list} eyes={sitEyes ?? eyes} exact={!!sitEyes} motion="sit" layer={layer} className={classes.sit} />}
    {hasRide && <DecoLayer list={list} eyes={sitEyes ?? eyes} exact={!!sitEyes} motion="sit" layer={layer} className={classes.ride} />}
    {hasFloor && <DecoLayer list={list} eyes={floorEyes ?? eyes} exact={!!floorEyes} motion="floor" layer={layer} className={classes.floor} />}
  </>;
}

/**
 * 크기를 CSS로 맞춘(object-fit: contain) 그림 위에 꾸미기를 얹는다. 「내 모습 바꾸기」 큰 미리보기처럼
 * 그림 상자와 실제 그림 자리가 다를 때 쓴다(2026-12-22 사용자 「이쪽에는 꾸미기한게 적용이 안되는듯」).
 * 그림을 감싼 부모(position: relative) 안에서 그림이 실제로 그려진 칸을 재어, 뒤(귀) · 앞 두 층을 그 칸에 놓는다.
 */
export function DecoOnImage({ imgRef, src, deco, z = 1 }: { imgRef: React.RefObject<HTMLImageElement | null>; src: string | undefined; deco: string | undefined; z?: number }) {
  const list = decodeDeco(deco);
  const eyes = useStandEyes(list.length ? src : undefined);
  const [box, setBox] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  const on = list.length > 0;
  useEffect(() => {
    const img = imgRef.current, parent = img?.parentElement;
    if (!on || !img || !parent) return;
    const measure = () => {
      const r = img.getBoundingClientRect(), p = parent.getBoundingClientRect();
      const nw = img.naturalWidth || 1, nh = img.naturalHeight || 1, k = Math.min(r.width / nw, r.height / nh);
      const width = nw * k, height = nh * k;
      setBox({ left: r.left - p.left - parent.clientLeft + (r.width - width) / 2, top: r.top - p.top - parent.clientTop + (r.height - height) / 2, width, height });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(img); ro.observe(parent);
    // 드래곤 · 탈것 · 날개가 나중에 나타나면 캐릭터가 크기는 그대로 옆으로만 비켜선다. 크기 관찰로는 모르니 감싼 칸의 표시와 안쪽 그림이 바뀔 때도 다시 잰다
    const mo = new MutationObserver(measure);
    mo.observe(parent, { attributes: true, attributeFilter: ["data-adult", "data-wing"], childList: true });
    img.addEventListener("transitionend", measure);
    img.addEventListener("load", measure);
    return () => { ro.disconnect(); mo.disconnect(); img.removeEventListener("load", measure); img.removeEventListener("transitionend", measure); };
  }, [imgRef, src, on]);
  if (!on || !box) return null;
  const place = (layer: "back" | "front", zIndex: number) => (
    <span aria-hidden="true" style={{ position: "absolute", ...box, zIndex, pointerEvents: "none" }}>
      <DecoLayer list={list} eyes={eyes} motion="stand" layer={layer} />
    </span>
  );
  return <>{place("back", 0)}{place("front", z + 1)}</>;
}
