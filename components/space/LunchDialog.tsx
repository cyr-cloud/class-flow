"use client";

// 오피스 점심 룰렛 창(GAME-73, 2026-12-03 사용자 「보드 대신 룰렛으로 바꾸고 오늘 점심 메뉴 랜덤 추첨기로」).
// 서버가 뽑은 번호(n)가 오면 바퀴가 돌다가 그 메뉴 칸에 멈추고, 추천 한 줄을 보여 준다.
// 「현재 위치 입력 있음 더 좋을듯, 그 근처 밥집 추천」: 동네 이름을 직접 적으면 「동네 + 메뉴」로 지도 검색을 연다.
// 위치는 서버로 보내지 않고 이 브라우저에만 기억한다(GPS·위치 정보 수집 없음).

import { useEffect, useRef, useState } from "react";
import { LUNCH, mapSearch } from "@/lib/space/lunch";
import styles from "./Lunch.module.css";

const SLICES = 12, SPIN = 3200, AREA_KEY = "classflow-lunch-area";
const COLORS = ["#ffe59a", "#bfe8cf", "#ffc9a8", "#bcdcf5", "#fff1cf", "#d3ecb0", "#ffb3a0", "#d9c8f0"];

/** 결과 칸 하나 + 나머지는 다른 메뉴로 채운 바퀴 */
function wheelFor(n: number) {
  const others = LUNCH.map((_, i) => i).filter((i) => i !== n).sort(() => Math.random() - 0.5).slice(0, SLICES - 1);
  const at = Math.floor(Math.random() * SLICES);
  others.splice(at, 0, n);
  return { items: others, at };
}

function readArea() { try { return localStorage.getItem(AREA_KEY) ?? ""; } catch { return ""; } }
function saveArea(v: string) { try { localStorage.setItem(AREA_KEY, v); } catch { /* 저장 못 해도 괜찮다 */ } }

export default function LunchDialog({ spin, onClose }: {
  /** 서버에 돌려 달라고 한다. 뽑힌 번호나 못 돌린 까닭을 돌려준다 */
  spin: () => Promise<{ ok: boolean; n?: number; error?: string }>;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [wheel, setWheel] = useState(() => wheelFor(Math.floor(Math.random() * LUNCH.length)));
  const [turn, setTurn] = useState(0);
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [area, setArea] = useState(readArea);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);

  async function go() {
    if (busy) return;
    setBusy(true);
    setMessage("");
    setPicked(null);
    const r = await spin();
    if (!r.ok || r.n === undefined) { setBusy(false); setMessage(r.error ?? "돌리지 못했어요."); return; }
    const w = wheelFor(r.n), n = r.n;
    setWheel(w);
    // 바늘(위)에 결과 칸 가운데가 오도록: 지금 각도에서 다섯 바퀴 이상 더 돈다
    setTurn((t) => t - (t % 360) + 360 * 6 - (w.at * 360) / SLICES - 180 / SLICES);
    setTimeout(() => { setPicked(n); setBusy(false); }, SPIN);
  }

  const menu = picked === null ? null : LUNCH[picked];
  const step = 360 / SLICES, R = 100;
  const pt = (deg: number, r = R) => [Math.sin((deg * Math.PI) / 180) * r, -Math.cos((deg * Math.PI) / 180) * r];
  return (
    <dialog ref={ref} className={styles.dialog} onClose={onClose} onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}>
      <button type="button" className={styles.close} aria-label="닫기" onClick={() => ref.current?.close()}>✕</button>
      <h2>🎡 오늘 점심 뭐 먹지?</h2>
      <p className={styles.sub}>메뉴 {LUNCH.length}가지 중에서 하나를 골라 드려요. 뽑힌 메뉴는 오피스 사람들에게도 보여요.</p>
      <div className={styles.wheelBox}>
        <svg viewBox="-110 -118 220 228" className={styles.wheel} aria-hidden>
          <g style={{ transform: `rotate(${turn}deg)`, transition: busy ? `transform ${SPIN}ms cubic-bezier(0.15, 0.85, 0.25, 1)` : "none" }}>
            {wheel.items.map((m, i) => {
              const [x1, y1] = pt(i * step), [x2, y2] = pt((i + 1) * step), [tx, ty] = pt((i + 0.5) * step, 72);
              return (
                <g key={i}>
                  <path d={`M0 0 L${x1} ${y1} A${R} ${R} 0 0 1 ${x2} ${y2} Z`} fill={COLORS[i % COLORS.length]} stroke="#7a4b2a" strokeWidth="1.5" />
                  <text x={tx} y={ty} transform={`rotate(${(i + 0.5) * step} ${tx} ${ty})`} className={styles.icon}>{LUNCH[m].icon}</text>
                </g>
              );
            })}
            <circle r={R} fill="none" stroke="#a9692f" strokeWidth="7" />
            <circle r="15" fill="#b07a45" stroke="#7a4b2a" strokeWidth="2.5" />
          </g>
          <path d="M-11 -116 L11 -116 L0 -94 Z" fill="#e2452f" stroke="#7a2a1a" strokeWidth="2" />
        </svg>
      </div>
      <div className={styles.result} aria-live="polite">
        {menu ? (
          <>
            <b>{menu.icon} {menu.name}</b> <small>{menu.kind}</small>
            <p>{menu.why}</p>
          </>
        ) : <p className={styles.wait}>{busy ? "두구두구…" : "버튼을 눌러 룰렛을 돌려 보세요"}</p>}
      </div>
      {message && <p className={styles.error}>{message}</p>}
      <button type="button" className={styles.spin} disabled={busy} onClick={go}>{busy ? "돌아가는 중…" : menu ? "한 번 더 돌리기" : "룰렛 돌리기"}</button>
      {menu && (
        <div className={styles.near}>
          <label>지금 있는 곳 <input value={area} maxLength={30} placeholder="예: 강남역, 성수동" onChange={(e) => { setArea(e.target.value); saveArea(e.target.value); }} /></label>
          <div className={styles.links}>
            <a href={mapSearch(area, menu.name)} target="_blank" rel="noopener noreferrer">네이버 지도에서 근처 {menu.name} 찾기</a>
            <a href={mapSearch(area, menu.name, "kakao")} target="_blank" rel="noopener noreferrer">카카오맵</a>
          </div>
          <small>적은 곳은 이 브라우저에만 기억해요. 지도 검색은 새 창으로 열려요.</small>
        </div>
      )}
    </dialog>
  );
}
