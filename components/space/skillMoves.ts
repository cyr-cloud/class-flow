// 스킬에 걸린 사람이 튀어 오르고 도는 움직임(GAME-334). 예전에는 CSS 애니메이션이라 두 가지로 빠졌다(2026-12-30 사용자 「연속으로 눌렀을때 튀어오르거나 하는 효과가 안먹히는경우가 꽤 있는듯」)
// 1) 이어서 누르면 같은 data-fx가 그대로 남아 다시 시작하지 않았다 2) 탈것을 타고 움직이면 탈것의 흔들림에 덮였다
// 그래서 걸릴 때마다 새로 재생하고, 날기와 타기의 움직임 위에 더한다(composite add)
import type { SkillKind } from "@/lib/space/skills";

export interface Move { frames: Keyframe[]; ms: number; delay?: number; times?: number; /** 가까운 순서마다 늦추기(ms) */ step?: number; ease?: string; origin?: string }
const MOVE_ID = "skill-move";
const at = (y: number, r = 0, x = 0): Keyframe => ({ translate: `${x}px ${y}px`, rotate: `${r}deg` });
const HOP = [at(0), { ...at(-26), offset: 0.45 }, at(0)];
const FLOAT = [at(0), { ...at(-38, -9), offset: 0.18 }, { ...at(-50, 8, 6), offset: 0.45 }, { ...at(-40, -7, -6), offset: 0.75 }, at(0)];
const shake = (offset: number, x: number): Keyframe => ({ ...at(0, 0, x), filter: "grayscale(1) brightness(0.72)", offset });

export const MOVES: Partial<Record<SkillKind, Move>> = {
  fire: { frames: HOP, ms: 420, times: 5, ease: "ease-out" },
  secret: { frames: HOP, ms: 400, times: 2, ease: "ease-out" },
  wave: { frames: HOP, ms: 750, times: 3, step: 160, ease: "ease-out" },
  quake: { frames: [at(0), { ...at(-150, 14), offset: 0.45 }, { ...at(-146, -12), offset: 0.6 }, at(0)], ms: 1050, times: 2, step: 56, ease: "cubic-bezier(0.2, 0.7, 0.4, 1)" },
  nose: { frames: [at(0), { ...at(-46, 180), offset: 0.5 }, at(0, 360)], ms: 900, delay: 250, origin: "50% 60%", ease: "cubic-bezier(0.4, 0, 0.3, 1)" },
  float: { frames: FLOAT, ms: 6000, ease: "ease-in-out" },
  reboot: { frames: [shake(0, 0), shake(0.1, 3), shake(0.18, -3), shake(0.26, 3), shake(0.34, -3), shake(0.42, 3), shake(0.5, 0), { ...at(-24), filter: "grayscale(0) brightness(1.7)", offset: 0.55 }, { ...at(0), filter: "grayscale(0) brightness(1)", offset: 0.65 }, { ...at(0), filter: "grayscale(0) brightness(1)", offset: 1 }], ms: 4000 },
  idea: { frames: HOP, ms: 460, times: 2, ease: "ease-out" },
  blossom: { frames: [at(0), { ...at(-34, 180), offset: 0.5 }, at(0, 360)], ms: 1500, origin: "50% 60%", ease: "ease-in-out" },
  levelup: { frames: HOP, ms: 480, times: 3, ease: "ease-out" },
  welcome: { frames: HOP, ms: 520, times: 3, ease: "ease-out" },
  hero: { frames: [at(0), { ...at(-190, -10), offset: 0.42 }, { ...at(-190, 6), offset: 0.55 }, { ...at(0), offset: 0.8 }, { ...at(5), offset: 0.88 }, at(0)], ms: 1500, ease: "ease-in-out" },
  propeller: { frames: FLOAT, ms: 5200, ease: "ease-in-out" },
  puzzle: { frames: HOP, ms: 460, delay: 1150, times: 2, ease: "ease-out" },
  wormhole: { frames: [{ ...at(0), scale: "1" }, { ...at(10, 540), scale: "0.02", offset: 0.3 }, { ...at(10, 540), scale: "0.02", offset: 0.55 }, { ...at(-46, 720), scale: "1.18", offset: 0.78 }, { ...at(0, 720), scale: "1" }], ms: 3000, origin: "50% 88%", ease: "ease-in-out" },
  lunch: { frames: HOP, ms: 460, delay: 900, times: 2, ease: "ease-out" },
  spin: { frames: [at(0), { ...at(-62, 40), offset: 0.2 }, { ...at(-70, 320), offset: 0.8 }, at(0, 360)], ms: 5200, origin: "50% 60%", ease: "ease-in-out" },
  inspect: { frames: [at(0), { ...at(-12, 0, -5), offset: 0.3 }, { ...at(0, 0, 5), offset: 0.6 }, at(0)], ms: 260, times: 4 },
  treasure: { frames: HOP, ms: 460, times: 3, ease: "ease-out" },
  melody: { frames: [at(0), { ...at(-8, -5, -6), offset: 0.25 }, { ...at(-8, 5, 6), offset: 0.75 }, at(0)], ms: 1500, times: 3, origin: "50% 96%", ease: "ease-in-out" },
};

/** 걸릴 때마다 처음부터 재생한다. 탈것에 탄 사람은 사람만, 아니면 몸 전체. css는 SpaceRoom.module.css의 몸(body)과 탄 그림(rider) 클래스 */
export function playMove(el: HTMLElement | null | undefined, kind: SkillKind, order: number, css: { body: string; rider: string }): void {
  const m = MOVES[kind];
  if (!el || !m || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const riding = el.dataset.ride === "true" && el.dataset.rest !== "true";
  const frames = m.frames.map((f) => ({ ...f, easing: m.ease ?? "linear" }));
  for (const t of el.querySelectorAll<HTMLElement>(`.${riding ? css.rider : css.body}`)) {
    for (const a of t.getAnimations()) if (a.id === MOVE_ID) a.cancel();
    const time = { id: MOVE_ID, duration: m.ms, delay: (m.delay ?? 0) + (m.step ?? 0) * order, iterations: m.times ?? 1 };
    // 도는 기준점은 더하지 않고 바꿔 끼운다. 더하면 50%에 50%가 더해져 몸 바깥을 축으로 돌아 옆으로 날아간다(2026-12-31)
    if (m.origin) t.animate([{ transformOrigin: m.origin }, { transformOrigin: m.origin }], time);
    t.animate(frames, { ...time, composite: "add" });
  }
}
