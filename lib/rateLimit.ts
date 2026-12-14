// 로그인 없이 부를 수 있는 API의 남용 막기: 같은 사이트 확인 + 횟수 제한.
//
// 횟수는 수업 상태와 같은 공유 저장소에 센다(배포: Upstash Redis, 로컬: `.classflow` 파일).
// IP는 그대로 저장하지 않고 비밀값으로 해시하며, 시간 창이 지나면 기록이 사라진다.
// 저장소가 고장 나면 로컬에서는 그냥 통과시키고, 배포에서는 막는다(AI 비용이 새지 않게).
//
// 기본값은 환경변수로 바꾼다: AI_RATE_PER_HOUR(AI 기능마다 IP당), AI_DAILY_CAP(전체 하루),
// IMAGE_RATE_PER_HOUR, SLIDES_RATE_PER_HOUR. 0으로 두면 그 기능을 잠근다.

import { createHmac } from "node:crypto";
import { kv } from "./live/storage";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const KST = 9 * HOUR;

/** 열쇠의 횟수를 1 올리고 올린 값을 돌려준다. ttl이 지나면 사라진다. */
export interface Counter {
  hit(key: string, ttl: number, now: number): Promise<number>;
}

// 올리기와 만료 걸기를 한 번에 — 따로 하면 중간에 끊겼을 때 만료 없는 열쇠가 남는다
const INCR = `
local n = redis.call('INCR', KEYS[1])
if n == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end
return n
`;

const LOCAL_KEY = "ratelimit:local";

/** 파일 저장소에는 만료가 없어서, 문서 하나에 모아 두고 쓸 때마다 지난 것을 지운다 */
const localCounter: Counter = {
  async hit(key, ttl, now) {
    for (let attempt = 0; attempt < 20; attempt++) {
      const raw = await kv().get(LOCAL_KEY);
      const saved: Record<string, { n: number; until: number }> = raw ? JSON.parse(raw) : {};
      const next = Object.fromEntries(Object.entries(saved).filter(([, v]) => v.until > now));
      const n = (next[key]?.n ?? 0) + 1;
      next[key] = { n, until: next[key]?.until ?? now + ttl };
      if (await kv().compareAndSet(LOCAL_KEY, raw, JSON.stringify(next))) return n;
    }
    throw new Error("횟수를 저장하지 못했어요.");
  },
};

// storage.ts의 kv()와 같은 조건으로 고른다
function counter(): Counter {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token || (process.env.CLASSFLOW_LOCAL_ONLY === "1" && !process.env.VERCEL)) return localCounter;
  return {
    async hit(key, ttl) {
      const res = await fetch(url.replace(/\/$/, ""), {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(["EVAL", INCR, "1", key, String(ttl)]),
        cache: "no-store",
        signal: AbortSignal.timeout(3000),
      });
      const body = (await res.json()) as { result?: unknown; error?: string };
      const n = Number(body.result);
      if (!res.ok || body.error || !Number.isInteger(n) || n < 1) throw new Error(body.error ?? `저장소 오류 (${res.status})`);
      return n;
    },
  };
}

/** Vercel이 붙이는 실제 접속 IP. IPv6는 한 사람이 주소를 계속 바꿀 수 있어 /64로 묶는다. */
export function clientIp(request: Request): string {
  const ip = (request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for")?.split(",")[0] || "").trim().toLowerCase();
  if (!ip) return "unknown";
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(ip);
  if (mapped) return mapped[1];
  if (!ip.includes(":")) return ip;
  const [head, tail] = ip.split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const full = tail === undefined ? left : [...left, ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right];
  return full.slice(0, 4).map((part) => part.replace(/^0+(?=.)/, "")).join(":");
}

/** 브라우저가 우리 화면에서 보낸 요청인지. 아니면 돌려줄 응답, 맞으면 null */
export function rejectCrossSite(request: Request): Response | null {
  // 개발 서버는 127.0.0.1로 들어와도 주소를 localhost로 바꿔 놓는다. 실제 Host도 함께 비교한다.
  const url = new URL(request.url);
  const origin = request.headers.get("origin");
  if (origin && (origin === url.origin || origin === `${url.protocol}//${request.headers.get("host")}`)) return null;
  return Response.json({ error: "잘못된 요청이에요." }, { status: 403 });
}

function setting(name: string, fallback: number): number {
  const raw = process.env[name]?.trim() ?? "";
  return /^\d{1,9}$/.test(raw) ? Number(raw) : fallback;
}

interface Options { counter?: Counter; now?: number; production?: boolean }

async function hit(key: string, window: number, limit: number, offset: number, message: string, options: Options): Promise<Response | null> {
  const now = options.now ?? Date.now();
  const bucket = Math.floor((now + offset) / window);
  const left = (bucket + 1) * window - offset - now;
  try {
    const n = await (options.counter ?? counter()).hit(`ratelimit:${key}:${bucket}`, left, now);
    if (n <= limit) return null;
    return Response.json({ error: message }, { status: 429, headers: { "Retry-After": String(Math.ceil(left / 1000)) } });
  } catch {
    if (!(options.production ?? (!!process.env.VERCEL || process.env.NODE_ENV === "production"))) return null;
    return Response.json({ error: "지금은 요청을 처리할 수 없어요. 잠시 뒤 다시 시도해 주세요." }, { status: 503 });
  }
}

/** IP당 한 시간 횟수 제한. 넘으면 돌려줄 응답(429·503), 괜찮으면 null */
export async function limitPerHour(request: Request, name: string, env: string, fallback: number, options: Options = {}): Promise<Response | null> {
  const secret = process.env.UPSTASH_REDIS_REST_TOKEN || "classflow-local";
  const who = createHmac("sha256", secret).update(clientIp(request)).digest("hex").slice(0, 32);
  return hit(`${name}:${who}`, HOUR, setting(env, fallback), 0, "요청이 너무 많아요. 잠시 뒤 다시 시도해 주세요.", options);
}

/** IP와 상관없는 공용 한도 (SEC-02 ③). 수업 하나·사이트 전체처럼 여러 사람이 같이 쓰는 양을 묶는다 */
export async function limitShared(name: string, per: "hour" | "day", env: string, fallback: number, options: Options = {}): Promise<Response | null> {
  return hit(`shared-${name}`, per === "day" ? DAY : HOUR, setting(env, fallback), per === "day" ? KST : 0, "지금은 올릴 수 있는 양을 넘었어요. 잠시 뒤 다시 시도해 주세요.", options);
}

/** AI 호출 직전에 부른다: IP당 한 시간 제한 + 전체 하루 한도(한국 시간 자정에 초기화) */
export async function limitAi(request: Request, name: string, perHour: number, options: Options = {}): Promise<Response | null> {
  return (await limitPerHour(request, `ai-${name}`, "AI_RATE_PER_HOUR", perHour, options))
    ?? hit("ai-day", DAY, setting("AI_DAILY_CAP", 400), KST, "오늘 쓸 수 있는 AI 횟수를 모두 썼어요. 내일 다시 시도해 주세요.", options);
}
