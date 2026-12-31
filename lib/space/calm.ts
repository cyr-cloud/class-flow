// 마을 화면을 가볍게(GAME-349, 2026-12-31 사용자 「여러작업하고 있다보니 버퍼링이 꽤 걸려요! 최적화도 되면 좋을거 같아요」).
// 느린 컴퓨터(4배 느리게)로 재 보니 움직이는 효과 122개 중 91개가 화면 밖에서 돌고 있었다.

/** 화면 밖 이만큼까지는 미리 켜 둔다(걸어가며 갑자기 나타나지 않게) */
export const AWAY_MARGIN = 320;
/** 그림자 번짐, 이름표 무지개처럼 매번 다시 그려야 하는 효과는 이 간격으로만 바꾼다(ms) */
export const GLOW_STEP = 125;

/** 값이 바뀔 때만 적는다. 같은 값을 매 화면 다시 쓰면 브라우저가 계속 다시 계산한다 */
export function put(el: HTMLElement, key: string, value: string) {
  if (el.dataset[key] !== value) el.dataset[key] = value;
}

/** 지도 위 한 점이 화면에서 멀리 벗어났는지. view: 화면 크기, cam: 지도를 옮긴 만큼과 배율 */
export function isAway(at: { x: number; y: number }, cam: { x: number; y: number; z: number }, view: { width: number; height: number }, margin = AWAY_MARGIN + 160) {
  const x = at.x * cam.z + cam.x, y = at.y * cam.z + cam.y;
  return x < -margin || x > view.width + margin || y < -margin || y > view.height + margin;
}

/** 지도에 놓인 것(나무, 가로등, 건물, 전구)이 화면 밖이면 data-away를 달아 숨기고 효과를 멈춘다. 사람은 움직이므로 마을 루프가 따로 본다 */
export function watchAway(view: HTMLElement, world: HTMLElement) {
  if (typeof IntersectionObserver === 'undefined') return () => {};
  const seen = new IntersectionObserver((list) => {
    for (const e of list) (e.target as HTMLElement).toggleAttribute('data-away', !e.isIntersecting);
  }, { root: view, rootMargin: `${AWAY_MARGIN}px` });
  const add = (n: Node) => { if (n instanceof HTMLElement && n.hasAttribute('data-far')) seen.observe(n); };
  world.childNodes.forEach(add);
  const born = new MutationObserver((list) => { for (const m of list) { m.addedNodes.forEach(add); m.removedNodes.forEach((n) => { if (n instanceof HTMLElement) seen.unobserve(n); }); } });
  born.observe(world, { childList: true });
  return () => { seen.disconnect(); born.disconnect(); };
}

const HEAVY = ['filter', 'boxShadow', 'backgroundPosition', 'backgroundPositionX', 'backgroundPositionY'];
/** 끝없이 도는 무거운 효과인지. 그림자와 무지개, 그리고 SVG 안의 효과(미니맵 음악 막대)는 매번 화면 전체를 다시 계산하게 한다.
 *  data-step이 붙은 것(전구 수십 개)은 깜빡일 때마다 신호를 보내 화면을 깨운다. 한 번만 나오는 스킬 효과는 그대로 둔다 */
export function isHeavyGlow(a: Pick<Animation, 'effect'>) {
  const e = a.effect as KeyframeEffect | null;
  if (!e || e.getComputedTiming().iterations !== Infinity) return false;
  const frames = e.getKeyframes();
  // 장면을 넘기는 그림(양 떼와 탈것의 걸음)은 박자가 어긋나면 걸음이 튀므로 건드리지 않는다
  if (frames.some((k) => String(k.easing ?? '').startsWith('step'))) return false;
  return !!(e.target as SVGElement | null)?.ownerSVGElement || !!e.target?.closest?.('[data-step]') || frames.some((k) => HEAVY.some((h) => h in k));
}

/** 무거운 효과는 멈춰 두고 GLOW_STEP마다 시간만 옮긴다. 모양은 같고 다시 그리는 횟수만 줄어든다.
 *  나무 흔들림, 전구처럼 가벼운 배경 효과도 화면이 움직이는 동안(moving)에는 같은 방법으로 바꾼다 */
export function stepGlows(root: HTMLElement, moving: () => boolean) {
  if (typeof root.getAnimations !== 'function') return () => {};
  const heavy = new Set<Animation>(), light = new Set<Animation>(), known = new WeakSet<Animation>();
  let fresh = true, last = performance.now(), held = false;
  const mark = () => { fresh = true; };
  root.addEventListener('animationstart', mark);
  const timer = setInterval(() => {
    const now = performance.now(), ms = Math.min(1000, now - last); last = now;
    if (document.hidden) return;
    const move = moving();
    if (fresh) {
      fresh = false;
      for (const a of root.getAnimations({ subtree: true })) {
        if (known.has(a)) continue;
        known.add(a);
        const e = a.effect as KeyframeEffect | null;
        if (isHeavyGlow(a)) { a.pause(); heavy.add(a); }
        else if (e?.getComputedTiming().iterations === Infinity && e.target?.closest('[data-far]')) { if (held) a.pause(); light.add(a); }
      }
    }
    // 상태를 물으면(playState) 브라우저가 미뤄 둔 계산을 모두 끝낸다. 먼저 한꺼번에 묻고, 그다음 한꺼번에 바꾼다
    const live = (set: Set<Animation>) => [...set].filter((a) => { if (a.playState !== 'idle') return true; set.delete(a); return false; });
    const flip = move !== held, back = flip || move ? live(light) : [], step = live(heavy);
    held = move;
    if (flip) for (const a of back) { if (held) a.pause(); else a.play(); }
    if (held) step.push(...back);
    const times = step.map((a) => Number(a.currentTime ?? 0) + ms);
    step.forEach((a, i) => { a.currentTime = times[i]; });
  }, GLOW_STEP);
  return () => { clearInterval(timer); root.removeEventListener('animationstart', mark); for (const a of [...heavy, ...light]) if (a.playState === 'paused') a.play(); };
}

/** 스스로 돌아다니는 것(양, 호객꾼, 고양이, 직원)의 그리기. draw가 돌려준 만큼(ms) 쉬었다가 다시 그린다. 끄는 함수를 돌려준다 */
export function pace(draw: (t: number) => number) {
  let frame = 0, timer: ReturnType<typeof setTimeout> | undefined, on = true;
  const run = (t: number) => { const wait = draw(t); if (!on) return; if (wait > 0) timer = setTimeout(() => { frame = requestAnimationFrame(run); }, wait); else frame = requestAnimationFrame(run); };
  frame = requestAnimationFrame(run);
  return () => { on = false; cancelAnimationFrame(frame); clearTimeout(timer); };
}
/** 화면에 하나라도 보이면 1초에 25번쯤, 모두 화면 밖(data-away)이면 4번 */
export const paceOf = (els: (Element | null)[]) => (els.every((e) => !e || e.hasAttribute('data-away')) ? 250 : 26);
