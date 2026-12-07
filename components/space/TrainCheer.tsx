"use client";

// 훈련장에서 정답을 맞히면 「훈련 성공!」과 함께 고양이가 튀어나온다(GAME-117, 2026-12-07 사용자 「정답 맞출때 훈련성공! 이러면서 고양이 GIF 튀어나옴」).
// 실제 치즈 기사로 교체(GAME-117, 2026-12-07 사용자 「너무 허접하다」「SVG 고양이는 없애고 실제 npc-knight 그림을 쓴다」).
// 서버가 준 서명 URL만 쓰며 그림을 못 받으면 글자만 표시한다. 2.4초 뒤 사라지고 클릭을 막지 않는다.

import { useEffect, useState } from "react";
import s from "./TrainCheer.module.css";

const SPARKS = [
  { t: "✨", dx: "-120px", dy: "-90px", left: "38%", top: "40%" },
  { t: "🐾", dx: "110px", dy: "-100px", left: "58%", top: "40%" },
  { t: "⭐", dx: "-90px", dy: "40px", left: "40%", top: "55%" },
  { t: "✨", dx: "120px", dy: "30px", left: "56%", top: "55%" },
];

export default function TrainCheer({ show, knightUrl, text = "훈련 성공!", onDone }: { show: number; knightUrl?: string; text?: string; onDone: () => void }) {
  const [loadedUrl, setLoadedUrl] = useState<string>();
  const [failedUrl, setFailedUrl] = useState<string>();
  const hasKnight = !!knightUrl && loadedUrl === knightUrl && failedUrl !== knightUrl;
  // 첫 정답 전에 받아 두고, 주소가 바뀌면 새 그림의 로딩 결과만 쓴다.
  useEffect(() => {
    if (!knightUrl) return;
    const image = new Image();
    image.onload = () => setLoadedUrl(knightUrl);
    image.onerror = () => setFailedUrl(knightUrl);
    image.src = knightUrl;
    return () => { image.onload = null; image.onerror = null; };
  }, [knightUrl]);
  useEffect(() => {
    if (!show) return;
    const t = window.setTimeout(onDone, 2400);
    return () => window.clearTimeout(t);
  }, [show, onDone]);
  if (!show) return null;
  return (
    <div className={s.wrap} key={show} role="status" aria-live="polite">
      {hasKnight && SPARKS.map((p, i) => (
        <span key={i} aria-hidden className={s.spark} style={{ left: p.left, top: p.top, ["--dx" as string]: p.dx, ["--dy" as string]: p.dy }}>{p.t}</span>
      ))}
      <div className={s.card}>
        {hasKnight && (
          // 비공개 서명 URL은 마을과 같이 원본 그림으로 표시한다.
          // eslint-disable-next-line @next/next/no-img-element
          <img className={s.cat} src={knightUrl} alt="치즈 기사" draggable={false} onError={() => setFailedUrl(knightUrl)} />
        )}
        <p className={s.text}>{text}</p>
      </div>
    </div>
  );
}
