"use client";

import { useEffect, useState } from "react";
import { decodeDeco, decoImage, decoItem, type DecoLayer as Layer, type DecoPlaced } from "@/lib/space/decoList";
import { EYES_FALLBACK, eyesFor, eyesOf, MOTION_SHIFT, type DecoMotion, type Eyes } from "@/lib/space/decoEyes";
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

/** 붙인 꾸미기 한 장. 위치 단위는 lib/space/decoList.ts 머리말 */
export function decoStyle(d: DecoPlaced, eyes: Eyes, motion: DecoMotion): React.CSSProperties {
  const e = eyesFor(eyes, motion), h = MOTION_SHIFT[motion].h;
  return {
    left: `${(e.cx + (d.x / 100) * e.d) * 100}%`,
    top: `${((e.cy + (d.y / 100) * e.d) / h) * 100}%`,
    width: `${(d.s / 100) * e.d * 100}%`,
    transform: `translate(-50%, -50%) rotate(${d.r}deg)`,
  };
}

/**
 * 캐릭터 그림 한 장 위(또는 뒤)에 얹는 꾸미기 층. className에 그 그림과 같은 동작 클래스를 넘기면
 * 마을의 보이기 · 숨기기 규칙(걷기 · 앉기 · 뒷모습)을 그대로 따른다.
 */
export default function DecoLayer({ list, eyes, motion, layer, className }: { list: readonly DecoPlaced[]; eyes: Eyes; motion: DecoMotion; layer: "back" | "front"; className?: string }) {
  const shown = list.filter((d) => { const l: Layer | undefined = decoItem(d.id)?.layer; return layer === "back" ? l === "back" : l === "front" || l === "blend"; });
  if (!shown.length) return null;
  return (
    <span className={`${styles.layer} ${className ?? ""}`} style={{ aspectRatio: `1 / ${MOTION_SHIFT[motion].h}` }} aria-hidden="true">
      {shown.map((d, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={`${d.id}${i}`} className={styles.item} data-blend={decoItem(d.id)?.layer === "blend" || undefined} src={decoImage(d.id)} alt="" draggable={false} style={decoStyle(d, eyes, motion)} />
      ))}
    </span>
  );
}

/** 마을의 한 사람: 서기 · 앞으로 걷기 · 앉기 · 바닥에 앉기 그림마다 같은 동작 클래스로 꾸미기 층을 하나씩 둔다 */
export function PersonDeco({ deco, stand, hasFront, hasSit, hasFloor, layer, classes }: { deco: string | undefined; stand: string | undefined; hasFront: boolean; hasSit: boolean; hasFloor: boolean; layer: "back" | "front"; classes: { stand: string; front: string; sit: string; floor: string } }) {
  const list = decodeDeco(deco);
  const eyes = useStandEyes(list.length ? stand : undefined);
  if (!list.length || !stand) return null;
  return <>
    <DecoLayer list={list} eyes={eyes} motion="stand" layer={layer} className={classes.stand} />
    {hasFront && <DecoLayer list={list} eyes={eyes} motion="front" layer={layer} className={classes.front} />}
    {hasSit && <DecoLayer list={list} eyes={eyes} motion="sit" layer={layer} className={classes.sit} />}
    {hasFloor && <DecoLayer list={list} eyes={eyes} motion="floor" layer={layer} className={classes.floor} />}
  </>;
}
