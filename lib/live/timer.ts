// 쉬는 시간 타이머 (TIMER-01·02·03·04).
// 쉬는 시간 · 점심시간에 강사가 켠다. 「몇 분 동안」 또는 「몇 시까지」로 정한다.
// 수업 상태(session.timer)에 넣으면 학생 화면도 같은 시간을 본다.
// 남은 시간은 저장하지 않고 «끝나는 시각»만 저장한다 — 화면마다 지금 시각과 빼서 계산.
// 일시정지하면 끝나는 시각 대신 «남은 시간»을 저장한다.
// 음악(유튜브 플레이리스트 · 영상)은 강사 화면에서만 튼다.

export interface TimerMusic {
  /** 유튜브 플레이리스트 id */
  list?: string;
  /** 유튜브 영상 id (플레이리스트와 같이 있으면 그 영상부터) */
  video?: string;
}

export interface LiveTimer {
  /** 처음 정한 길이(+1분 하면 늘어남) */
  totalMs: number;
  /** 돌아가는 중일 때 끝나는 시각(ms). 일시정지면 null */
  endsAt: number | null;
  /** 일시정지일 때 남은 시간(ms). 돌아가는 중이면 null */
  pausedLeftMs: number | null;
  /** 「쉬는 시간」 「점심시간」 같은 이름 */
  label?: string | null;
  /** 타이머가 도는 동안 강사 화면에서 틀 노래 */
  music?: TimerMusic | null;
  /** 화면 앞에 크게 띄울지(쉬는 시간 · 점심시간). 실습 시간엔 끈다 */
  big?: boolean;
  /** 이번 타이머 구분값(시작할 때 새로). 학생이 「작게 보기」 한 것을 기억하는 데 쓴다 */
  id?: string;
}

export type TimerExtra = Pick<LiveTimer, "label" | "music" | "big">;

export const TIMER_MAX_MS = 3 * 60 * 60 * 1000;
export const TIMER_PRESETS_MIN = [5, 10, 15, 20, 30, 60] as const;
export const TIMER_LABELS = ["쉬는 시간", "점심시간", "실습 시간"] as const;
const LABEL_MAX = 12;

export function timerLeft(timer: LiveTimer, now: number): number {
  if (timer.endsAt === null) return Math.max(0, timer.pausedLeftMs ?? 0);
  return Math.max(0, timer.endsAt - now);
}

/** 「몇 분 동안」 */
export function startTimer(ms: number, now: number, extra: TimerExtra = {}): LiveTimer {
  const total = clamp(ms);
  return { ...cleanExtra(extra), id: now.toString(36), totalMs: total, endsAt: now + total, pausedLeftMs: null };
}

/** 「몇 시까지」. "13:30" 처럼 받는다. 이미 지났거나 3시간보다 멀면 던진다 */
export function startUntil(hhmm: string, now: number, extra: TimerExtra = {}): LiveTimer {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) throw new Error("끝나는 시각을 확인해 주세요.");
  const end = new Date(now);
  end.setHours(Number(m[1]), Number(m[2]), 0, 0);
  const ms = end.getTime() - now;
  if (ms <= 0) throw new Error("이미 지난 시각이에요.");
  if (ms > TIMER_MAX_MS) throw new Error("타이머는 3시간까지 정할 수 있어요.");
  return { ...cleanExtra(extra), id: now.toString(36), totalMs: ms, endsAt: end.getTime(), pausedLeftMs: null };
}

export function pauseTimer(timer: LiveTimer, now: number): LiveTimer {
  if (timer.endsAt === null) return timer;
  return { ...timer, endsAt: null, pausedLeftMs: timerLeft(timer, now) };
}

export function resumeTimer(timer: LiveTimer, now: number): LiveTimer {
  if (timer.endsAt !== null) return timer;
  return { ...timer, endsAt: now + (timer.pausedLeftMs ?? 0), pausedLeftMs: null };
}

/** 1분 더. 이미 끝났으면 지금부터 1분 */
export function addToTimer(timer: LiveTimer, ms: number, now: number): LiveTimer {
  const left = timerLeft(timer, now);
  const next = clamp(left + ms);
  const totalMs = clamp(Math.max(timer.totalMs, next) + (left > 0 ? ms : 0));
  if (timer.endsAt === null) return { ...timer, totalMs, endsAt: null, pausedLeftMs: next };
  return { ...timer, totalMs, endsAt: now + next, pausedLeftMs: null };
}

/** 「4:05」 「12:00」 「1:02:03」 */
export function formatLeft(ms: number): string {
  const s = Math.ceil(Math.max(0, ms) / 1000);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const two = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${two(m)}:${two(sec)}` : `${m}:${two(sec)}`;
}

/** 끝나는 시각 「13:30」 */
export function formatClock(at: number): string {
  const d = new Date(at);
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`;
}

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const LIST_ID = /^[A-Za-z0-9_-]{10,64}$/;

/** 유튜브 주소에서 플레이리스트 · 영상 id를 꺼낸다. 못 알아보면 null */
export function parseYoutube(raw: string): TimerMusic | null {
  let u: URL;
  try {
    u = new URL(raw.trim().replace(/^(?!https?:\/\/)/, "https://"));
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^(www|m|music)\./, "");
  const part = u.pathname.split("/").filter(Boolean);
  let video: string | null = null;
  if (host === "youtu.be") video = part[0] ?? null;
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (part[0] === "watch") video = u.searchParams.get("v");
    else if (["shorts", "live", "embed"].includes(part[0] ?? "") && part[1] !== "videoseries") video = part[1] ?? null;
  } else return null;
  const list = u.searchParams.get("list");
  const out: TimerMusic = {};
  if (list && LIST_ID.test(list)) out.list = list;
  if (video && VIDEO_ID.test(video)) out.video = video;
  return out.list || out.video ? out : null;
}

/** 강사 화면에 넣을 유튜브 플레이어 주소 */
export function musicEmbedUrl(music: TimerMusic): string {
  const q = new URLSearchParams({ autoplay: "1", rel: "0" });
  if (music.list) {
    q.set("list", music.list);
    return `https://www.youtube-nocookie.com/embed/${music.video ?? "videoseries"}?${q}`;
  }
  // 영상 하나는 그대로 튼다. loop · playlist 를 붙이면 라이브 방송(로파이 등)이 「재생할 수 없음」이 된다
  return `https://www.youtube-nocookie.com/embed/${music.video}?${q}`;
}

/** 서버가 받는 값 확인. 잘못되면 던진다 */
export function checkTimer(raw: unknown): LiveTimer {
  const t = raw as Partial<LiveTimer> | null;
  const ok = (v: unknown) => typeof v === "number" && Number.isFinite(v);
  if (!t || typeof t !== "object" || Array.isArray(t) || !ok(t.totalMs) ||
    (t.endsAt !== null && !ok(t.endsAt)) || (t.pausedLeftMs !== null && !ok(t.pausedLeftMs)) ||
    (t.endsAt === null) === (t.pausedLeftMs === null))
    throw new Error("타이머 값을 확인해 주세요.");
  const totalMs = t.totalMs as number, endsAt = t.endsAt as number | null, paused = t.pausedLeftMs as number | null;
  if (totalMs <= 0 || totalMs > TIMER_MAX_MS) throw new Error("타이머는 3시간까지 정할 수 있어요.");
  if (paused !== null && (paused < 0 || paused > TIMER_MAX_MS)) throw new Error("타이머 값을 확인해 주세요.");
  // 강사 컴퓨터 시계가 조금 틀려도 받아 주되, 터무니없는 값은 막는다
  if (endsAt !== null && Math.abs(endsAt - Date.now()) > TIMER_MAX_MS + 10 * 60 * 1000)
    throw new Error("타이머 시각을 확인해 주세요.");
  if (t.label !== undefined && t.label !== null && (typeof t.label !== "string" || t.label.trim().length > LABEL_MAX))
    throw new Error(`타이머 이름은 ${LABEL_MAX}자까지 적을 수 있어요.`);
  let music: TimerMusic | null = null;
  if (t.music !== undefined && t.music !== null) {
    const m = t.music as TimerMusic;
    if (typeof m !== "object" || Array.isArray(m) ||
      (m.list !== undefined && (typeof m.list !== "string" || !LIST_ID.test(m.list))) ||
      (m.video !== undefined && (typeof m.video !== "string" || !VIDEO_ID.test(m.video))) ||
      (!m.list && !m.video)) throw new Error("음악 주소를 확인해 주세요.");
    music = { ...(m.list ? { list: m.list } : {}), ...(m.video ? { video: m.video } : {}) };
  }
  if (t.big !== undefined && typeof t.big !== "boolean") throw new Error("타이머 값을 확인해 주세요.");
  if (t.id !== undefined && (typeof t.id !== "string" || !/^[a-z0-9]{1,16}$/.test(t.id))) throw new Error("타이머 값을 확인해 주세요.");
  return {
    ...cleanExtra({ label: t.label, music, big: t.big }), ...(t.id ? { id: t.id } : {}),
    totalMs, endsAt, pausedLeftMs: paused,
  };
}

function cleanExtra(extra: TimerExtra): TimerExtra {
  const label = typeof extra.label === "string" ? extra.label.replace(/\s+/g, " ").trim().slice(0, LABEL_MAX) : "";
  return { label: label || null, music: extra.music ?? null, big: extra.big ?? false };
}

function clamp(ms: number) {
  return Math.min(TIMER_MAX_MS, Math.max(1000, Math.round(ms)));
}
