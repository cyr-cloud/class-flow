"use client";
import { useSyncExternalStore } from "react";

// 2026-12-22 「갤럭시에서는 조이스틱이 안 나온다」: 일부 갤럭시는 hover: hover로 알려서 첫 기준에 안 걸렸다.
// 손가락 입력이 주된 기기이거나, 손가락 입력이 있는 좁은 화면이면 터치 기기로 본다.
const QUERY = "(hover: none) and (pointer: coarse), (pointer: coarse), (any-pointer: coarse) and (max-width: 900px)";
/** 자판 없이 손가락으로 쓰는 기기(조이스틱이 보이는 기기와 같은 기준) */
export const isTouch = () => window.matchMedia(QUERY).matches;
function follow(tell: () => void) {
  const m = window.matchMedia(QUERY);
  m.addEventListener("change", tell);
  return () => m.removeEventListener("change", tell);
}
export const useTouch = () => useSyncExternalStore(follow, isTouch, () => false);
