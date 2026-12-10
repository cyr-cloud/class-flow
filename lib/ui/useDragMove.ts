"use client";
// 떠 있는 카드를 끌어서 옮기기 (2026-12-10 사용자 「모달은 드래그해서 옮길수 있도록 해줘」).
// 원래 자리에서 얼마나 옮겼는지(dx, dy)만 이 브라우저에 기억한다. 화면 밖으로는 못 나가게 막는다. 두 번 누르면 제자리.
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";

type Offset = { x: number; y: number };
const ZERO: Offset = { x: 0, y: 0 };
const KEEP = 8; // 화면 가장자리에 남길 여백(px)

function read(key: string): Offset {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "null");
    return v && Number.isFinite(v.x) && Number.isFinite(v.y) ? { x: v.x, y: v.y } : ZERO;
  } catch { return ZERO; }
}

/** 카드 요소가 화면 안에 남도록 옮긴 거리를 줄인다 */
type Box = { left: number; top: number; right: number; bottom: number };
export function clampOffset(want: Offset, base: Box, view: { w: number; h: number }): Offset {
  const x = Math.min(Math.max(want.x, KEEP - base.left), view.w - KEEP - base.right);
  const y = Math.min(Math.max(want.y, KEEP - base.top), view.h - KEEP - Math.min(base.bottom, base.top + 48));
  return { x: Math.round(x), y: Math.round(y) };
}

export function useDragMove<T extends HTMLElement>(key: string) {
  const el = useRef<T | null>(null);
  // 콜백 ref로 넘긴다(렌더 중에 ref 객체를 읽지 않게)
  const ref = useCallback((node: T | null) => { el.current = node; }, []);
  const [offset, setOffset] = useState<Offset>(ZERO);
  const drag = useRef<{ id: number; sx: number; sy: number; from: Offset; base: Box } | null>(null);

  // 서버 그림과 맞추려고 처음엔 제자리, 브라우저에서 기억한 자리로 옮긴다
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setOffset(read(key)); }, [key]);

  const onPointerDown = useCallback((e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest("button, a, input, select, textarea")) return;
    if (!el.current) return;
    const r = el.current.getBoundingClientRect();
    // 옮기기 전 원래 자리
    const base = { left: r.left - offset.x, top: r.top - offset.y, right: r.right - offset.x, bottom: r.bottom - offset.y };
    drag.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, from: offset, base };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  }, [offset]);

  const onPointerMove = useCallback((e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    setOffset(clampOffset({ x: d.from.x + e.clientX - d.sx, y: d.from.y + e.clientY - d.sy }, d.base, { w: window.innerWidth, h: window.innerHeight }));
  }, []);

  const end = useCallback((e: PointerEvent<HTMLElement>) => {
    if (!drag.current || drag.current.id !== e.pointerId) return;
    drag.current = null;
    setOffset((o) => { try { localStorage.setItem(key, JSON.stringify(o)); } catch {} return o; });
  }, [key]);

  const reset = useCallback(() => { setOffset(ZERO); try { localStorage.removeItem(key); } catch {} }, [key]);

  const style: CSSProperties | undefined = offset.x || offset.y ? { translate: `${offset.x}px ${offset.y}px` } : undefined;
  const handle = { onPointerDown, onPointerMove, onPointerUp: end, onPointerCancel: end, onDoubleClick: reset, title: "끌어서 옮길 수 있어요 · 두 번 누르면 제자리", style: { cursor: "grab", touchAction: "none" } as CSSProperties };
  return { ref, style, handle };
}
