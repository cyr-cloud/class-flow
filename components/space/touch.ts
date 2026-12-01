"use client";
import { useSyncExternalStore } from "react";

const QUERY = "(hover: none) and (pointer: coarse)";
/** 자판 없이 손가락으로 쓰는 기기(조이스틱이 보이는 기기와 같은 기준) */
export const isTouch = () => window.matchMedia(QUERY).matches;
function follow(tell: () => void) {
  const m = window.matchMedia(QUERY);
  m.addEventListener("change", tell);
  return () => m.removeEventListener("change", tell);
}
export const useTouch = () => useSyncExternalStore(follow, isTouch, () => false);
