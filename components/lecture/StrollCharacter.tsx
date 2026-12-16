"use client";

// 수업 화면에서 슬라이드 아래를 걷는 내 캐릭터 (GAME-39). 내 화면에만 보이고 강사 화면에는 없다.
// 캐릭터를 쓸 수 있는 사람만 받아 온다(GAME-46). 로그인 전 학생은 서버에 아무것도 묻지 않는다.

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { accountStatus } from "@/lib/auth/statusStore";
import { CHEERS, STROLL, mayStroll, nextSpot, strollStore } from "@/lib/characters/stroll";
import { myCharacter, type MyCharacter } from "@/lib/characters/mine";
import type { DeckSlide } from "@/lib/types";
import styles from "./StrollCharacter.module.css";

/** over: 전체 화면처럼 슬라이드 위 아래쪽을 걷는다 */
export default function StrollCharacter({ slide, started, over = false }: { slide: DeckSlide | null; started: boolean; over?: boolean }) {
  const status = useSyncExternalStore(accountStatus.subscribe, accountStatus.read, accountStatus.server);
  const off = useSyncExternalStore(strollStore.subscribe, strollStore.read, strollStore.server) === "off";
  const me = useSyncExternalStore(myCharacter.subscribe, myCharacter.read, myCharacter.server);
  const ready = !!status?.game && started;

  useEffect(() => { if (ready && !off) void myCharacter.load(); }, [ready, off]);

  if (!ready || off || !mayStroll(slide, started)) return null;
  return me ? <Lane me={me} over={over} onLost={() => myCharacter.clear()} /> : null;
}

/** 캐릭터 보이기 켬/끔 한 줄(CLS-89 · 2026-12-16 사용자 「캐릭터 걸어다니는거 숨기기, 보이기 버튼도 디자인이 통일되어있지가 않음」
 *  → 「캐릭터 숨기기 보이기도 사이드바쪽에 통합해봐」). 수업 화면 오른쪽 카드 열과 전체화면 조작 바에 같은 모양으로 둔다.
 *  설정은 이 브라우저에 기억된다(strollStore) — 화면을 옮겨도 그대로. dark = 전체화면 검은 바 */
export function StrollToggle({ dark = false }: { dark?: boolean }) {
  const status = useSyncExternalStore(accountStatus.subscribe, accountStatus.read, accountStatus.server);
  const on = useSyncExternalStore(strollStore.subscribe, strollStore.read, strollStore.server) !== "off";
  if (!status?.game) return null;
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => strollStore.write(on ? "off" : "")}
      title={on ? "누르면 수업 화면에서 걷는 내 캐릭터를 숨겨요" : "누르면 수업 화면에 내 캐릭터가 다시 걸어 다녀요"}
      className={dark
        ? "flex items-center gap-2 rounded-full border border-white/25 px-3 py-2 text-sm text-white/80 transition-colors hover:border-white hover:text-white"
        : "pointer-events-auto flex items-center gap-2 rounded-full border border-line-strong bg-paper px-3 py-2 text-sm font-semibold text-ink shadow-sm hover:border-mocha"}>
      캐릭터 보이기
      <span aria-hidden className={`relative inline-block h-5 w-9 rounded-full transition-colors ${on ? "bg-mocha" : dark ? "bg-white/25" : "bg-line-strong"}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-paper shadow transition-[left] ${on ? "left-[1.125rem]" : "left-0.5"}`} />
      </span>
    </button>
  );
}

function Lane({ me, over, onLost }: { me: MyCharacter; over: boolean; onLost: () => void }) {
  const lane = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLButtonElement>(null);
  const [talk, setTalk] = useState("");
  const [hop, setHop] = useState(0);

  useEffect(() => (body.current && lane.current ? stroll(body.current, lane.current) : undefined), []);
  useEffect(() => {
    if (!talk) return;
    const t = setTimeout(() => setTalk(""), 2600);
    return () => clearTimeout(t);
  }, [talk, hop]);

  function cheer() {
    if (body.current?.dataset.dragged === "true") return;
    const others = CHEERS.filter((c) => c !== talk);
    setHop((n) => n + 1);
    setTalk(others[Math.floor(Math.random() * others.length)]);
  }

  return (
    <div className={styles.lane} data-over={over} ref={lane}>
      <button ref={body} type="button" className={styles.body} title="누르면 인사하고, 끌면 집을 수 있어요" aria-label={`내 캐릭터 ${me.name}`} onClick={cheer}>
        {talk && <span className={styles.talk} role="status">{talk}</span>}
        <span key={hop} className={hop ? styles.hop : undefined}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.stand} src={me.stand} alt="" draggable={false} onError={onLost} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.walk} src={me.walk} alt="" draggable={false} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.held} src={me.held} alt="" draggable={false} />
        </span>
      </button>
    </div>
  );
}

/** 걷기와 집어 들기. 걷기는 한 번에 한 구간씩 CSS로 옮긴다(쉬는 동안은 아무 일도 하지 않는다). 정리 함수를 돌려준다 */
function stroll(el: HTMLElement, box: HTMLElement): () => void {
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const room = () => Math.max(0, box.clientWidth);
  const most = () => Math.max(0, room() - STROLL.size);
  let x = most() / 2;
  let timer: ReturnType<typeof setTimeout>;
  let grab: { id: number; x: number; y: number; lastX: number; at: number; on: boolean } | null = null;

  const put = (to: number, y = 0, transition = "none") => {
    el.style.transition = transition;
    el.style.transform = `translate(${to}px, ${y}px)`;
  };
  const rest = (ms: number) => { clearTimeout(timer); timer = setTimeout(step, ms); };
  function step() {
    if (still.matches || document.hidden || box.clientWidth === 0) { rest(4000); return; }
    const to = nextSpot(x, room(), Math.random());
    const seconds = Math.abs(to - x) / STROLL.speed;
    el.dataset.left = String(to < x);
    el.dataset.go = "true";
    put(to, 0, `transform ${seconds}s linear`);
    x = to;
    timer = setTimeout(() => { el.dataset.go = "false"; rest(1800 + Math.random() * 4200); }, seconds * 1000);
  }

  const down = (e: PointerEvent) => {
    if (e.button !== 0 || grab) return;
    el.dataset.dragged = "false";
    grab = { id: e.pointerId, x: e.clientX, y: e.clientY, lastX: e.clientX, at: e.timeStamp, on: false };
    el.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (!grab || grab.id !== e.pointerId) return;
    if (!grab.on && Math.hypot(e.clientX - grab.x, e.clientY - grab.y) < 7) return;
    if (!grab.on) {
      grab.on = true;
      clearTimeout(timer);
      el.dataset.go = "false";
      el.dataset.held = "true";
      el.dataset.dragged = "true";
    }
    const speed = (e.clientX - grab.lastX) / Math.max(16, e.timeStamp - grab.at);
    grab.lastX = e.clientX;
    grab.at = e.timeStamp;
    el.style.setProperty("--tilt", `${Math.max(-24, Math.min(24, speed * 16))}deg`);
    const r = box.getBoundingClientRect();
    // 머리 꼭대기를 잡는다. 띠보다 아래로는 내려가지 않는다
    x = Math.max(0, Math.min(most(), e.clientX - r.left - STROLL.size / 2));
    put(e.clientX - r.left - STROLL.size / 2, Math.min(0, e.clientY - (r.bottom - el.offsetHeight) - 6));
  };
  const up = (e: PointerEvent) => {
    if (!grab || grab.id !== e.pointerId) return;
    const on = grab.on;
    grab = null;
    if (!on) return;
    el.dataset.held = "false";
    el.style.setProperty("--tilt", "0deg");
    put(x, 0, still.matches ? "none" : "transform 0.35s cubic-bezier(0.5, 0, 0.9, 0.6)");
    rest(2000);
  };

  put(x);
  rest(1200);
  // 폭이 줄면 밖에 남지 않게 안으로 옮긴다
  const fit = new ResizeObserver(() => {
    if (x <= most() || grab?.on || box.clientWidth === 0) return;
    x = most();
    el.dataset.go = "false";
    put(x);
    rest(1500);
  });
  fit.observe(box);
  el.addEventListener("pointerdown", down);
  el.addEventListener("pointermove", move);
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", up);
  return () => {
    clearTimeout(timer);
    fit.disconnect();
    el.removeEventListener("pointerdown", down);
    el.removeEventListener("pointermove", move);
    el.removeEventListener("pointerup", up);
    el.removeEventListener("pointercancel", up);
  };
}
