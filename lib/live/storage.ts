// 수업 상태·게시판을 담는 공유 키-값 저장소.
//
// 로컬 개발에서는 `.classflow` 폴더의 파일, 배포(Vercel)에서는 Supabase(LIVE_STORE=supabase) 또는 Upstash Redis를 쓴다.
// Vercel 함수는 파일시스템이 읽기 전용인 데다 요청마다 다른 인스턴스로 갈 수 있어서,
// 파일로 두면 강사가 넘긴 슬라이드가 학생 화면에 전달되지 않는다.
//
// 환경변수(UPSTASH_REDIS_REST_URL·UPSTASH_REDIS_REST_TOKEN)가 없으면 파일로 떨어진다.
// 그래야 받아서 `npm run dev`만 해도 아무 설정 없이 돌아간다.
//
// 학생 여러 명이 거의 동시에 응답하면 read-modify-write가 서로를 덮어쓴다.
// 그래서 쓰기는 전부 "읽어둔 값이 그대로일 때만 쓴다"(compare-and-set)로 하고,
// 실패하면 호출한 쪽이 다시 읽어서 얹는다.

import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";

export interface Kv {
  get(key: string): Promise<string | null>;
  /**
   * 저장된 값이 `prev`와 같을 때만 `next`로 바꾼다.
   * `prev`가 null이면 "아직 값이 없을 때만" 쓴다. 바뀌어 있으면 false.
   */
  compareAndSet(key: string, prev: string | null, next: string): Promise<boolean>;
  /** 앞부분이 같은 열쇠 전부. 저장소를 훑으므로 관리자 점검에서만 쓴다 */
  keys(prefix: string): Promise<string[]>;
  /** 앞부분이 같은 열쇠의 값 전부(한 번에 읽는다). 레크레이션의 학생 답처럼 작은 묶음에만 쓴다 (CLS-148) */
  many(prefix: string): Promise<string[]>;
  /** 보관 기간이 지난 기록과 끝난 레크레이션 지우기에서만 쓴다 */
  del(keys: string[]): Promise<void>;
}

// ── 파일 구현 (로컬) ─────────────────────────────────────────────────
// Node는 단일 스레드라, 중간에 await 없이 동기 fs만 쓰면 읽기→쓰기 사이가 끼어들지 않는다.

const folder = path.join(process.cwd(), ".classflow");

function fileOf(key: string): string {
  // 키에 `:`가 들어가는데 윈도우 파일명에 못 쓴다
  return path.join(folder, `${key.replace(/:/g, "_")}.json`);
}

const fileKv: Kv = {
  async keys(prefix) {
    if (!existsSync(folder)) return [];
    // 파일 이름은 `:`가 `_`로 바뀌어 있다. 백업은 backup_<코드>_<번호>라 마지막 `_`를 되돌린다.
    const start = prefix.replace(/:/g, "_");
    return readdirSync(folder).filter((f) => f.startsWith(start) && f.endsWith(".json")).map((f) => {
      const rest = f.slice(start.length, -".json".length);
      return prefix + (prefix === "backup:" ? rest.replace(/_(\d+)$/, ":$1") : rest);
    });
  },
  async many(prefix) {
    if (!existsSync(folder)) return [];
    const start = prefix.replace(/:/g, "_");
    return readdirSync(folder).filter((f) => f.startsWith(start) && f.endsWith(".json")).map((f) => readFileSync(path.join(folder, f), "utf8"));
  },
  async get(key) {
    const file = fileOf(key);
    return existsSync(file) ? readFileSync(file, "utf8") : null;
  },
  async del(keys) {
    for (const key of keys) rmSync(fileOf(key), { force: true });
  },

  async compareAndSet(key, prev, next) {
    const file = fileOf(key);
    mkdirSync(folder, { recursive: true });
    // Windows 동기화/백신이 잠깐 파일을 잡을 수 있다. 대기 뒤에는 CAS를 다시
    // 확인하므로 그 사이 저장된 다른 참가자의 답변을 덮어쓰지 않는다.
    for (let attempt = 0; attempt < 8; attempt++) {
      const current = existsSync(file) ? readFileSync(file, "utf8") : null;
      if (current !== prev) return false;
      try {
        writeFileSync(`${file}.tmp`, next);
        renameSync(`${file}.tmp`, file);
        return true;
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code;
        if (attempt === 7 || (code !== "EPERM" && code !== "EBUSY" && code !== "EACCES")) throw error;
        await new Promise(resolve => setTimeout(resolve, 15 * (attempt + 1)));
      }
    }
    return false;
  },
};

// ── Upstash Redis 구현 (배포) ────────────────────────────────────────
// REST API라 fetch만으로 충분하다 — 패키지를 더 얹지 않는다.

// 읽어둔 값이 그대로일 때만 덮어쓴다. 문자열을 통째로 비교하므로 JSON을 파싱할 필요가 없다.
const CAS = `
local current = redis.call('GET', KEYS[1])
local expected = ARGV[2]
if (current == false and expected == '') or (current ~= false and current == expected) then
  redis.call('SET', KEYS[1], ARGV[1])
  return 1
end
return 0
`;

function upstash(): Kv | null {
  // 로컬 검증 시 .env의 운영 Redis가 설정돼 있어도 접근하지 않는다.
  if (process.env.CLASSFLOW_LOCAL_ONLY === "1" && !process.env.VERCEL) return null;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;

  async function call(command: unknown[]): Promise<unknown> {
    const res = await fetch(url!.replace(/\/$/, ""), {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(command),
      cache: "no-store",
    });
    const body = (await res.json()) as { result?: unknown; error?: string };
    if (!res.ok || body.error) throw new Error(body.error ?? `저장소 오류 (${res.status})`);
    return body.result ?? null;
  }

  return {
    async keys(prefix) {
      const found = new Set<string>();
      let cursor = "0";
      do {
        const [next, batch] = (await call(["SCAN", cursor, "MATCH", `${prefix}*`, "COUNT", "500"])) as [string, string[]];
        batch.forEach((k) => found.add(k));
        cursor = String(next);
      } while (cursor !== "0");
      return [...found];
    },
    async many(prefix) {
      const keys = await this.keys(prefix);
      return keys.length ? ((await call(["MGET", ...keys])) as (string | null)[]).filter((v): v is string => typeof v === "string") : [];
    },
    async get(key) {
      const result = await call(["GET", key]);
      return typeof result === "string" ? result : null;
    },
    async del(keys) {
      if (keys.length) await call(["DEL", ...keys]);
    },
    async compareAndSet(key, prev, next) {
      // 값이 없는 경우를 빈 문자열로 넘긴다 (Lua에 nil을 인자로 줄 수 없다)
      const result = await call(["EVAL", CAS, "1", key, next, prev ?? ""]);
      return Number(result) === 1;
    },
  };
}

// ── Supabase 구현 (배포, OPS-08) ─────────────────────────────────────
// 2026-12-13: Upstash 무료 한도(명령 월 50만 · 전송 10GB)를 수업 화면의 상태 조회가 다 써서 운영이 멈췄다.
// 이미 쓰고 있는 Supabase의 live_kv 표로 옮긴다(yuco-store 202612130001_live_kv.sql). LIVE_STORE=supabase일 때만 쓴다.
// 서버 열쇠(service_role)로만 읽고 쓴다 — 이 파일은 서버에서만 불린다.

function supabase(): Kv | null {
  if (process.env.LIVE_STORE !== "supabase") return null;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !secret) return null;
  const headers = { apikey: secret, Authorization: `Bearer ${secret}`, "Content-Type": "application/json" };

  async function rest(path: string, init: RequestInit = {}): Promise<unknown> {
    const res = await fetch(`${base}/rest/v1/${path}`, { ...init, headers: { ...headers, ...init.headers }, cache: "no-store" });
    const text = await res.text();
    if (!res.ok) throw new Error(`저장소 오류 (${res.status})`);
    return text ? JSON.parse(text) : null;
  }
  const rpc = (name: string, args: unknown) => rest(`rpc/${name}`, { method: "POST", body: JSON.stringify(args) });

  // 바뀌지 않은 값은 다시 받지 않는다 — 번호(ver)만 확인한다. 수업 상태는 한 번에 십몇 KB라 이게 전송량의 대부분이다.
  // 그림(img:)처럼 큰 것은 기억하지 않는다.
  const seen = new Map<string, { ver: number; value: string }>();
  const remember = (key: string, ver: number, value: string) => {
    if (value.length > 400_000) { seen.delete(key); return; }
    seen.delete(key);
    seen.set(key, { ver, value });
    if (seen.size > 300) seen.delete(seen.keys().next().value!);
  };

  return {
    async get(key) {
      const had = seen.get(key);
      const rows = (await rpc("live_kv_get", { p_key: key, p_ver: had?.ver ?? null })) as { ver: number; value: string | null }[];
      const row = rows[0];
      if (!row) { seen.delete(key); return null; }
      if (row.value === null) return had!.value;
      remember(key, Number(row.ver), row.value);
      return row.value;
    },
    async compareAndSet(key, prev, next) {
      const ver = Number(await rpc("live_kv_cas", { p_key: key, p_prev: prev, p_next: next }));
      if (ver > 0) remember(key, ver, next);
      else seen.delete(key);
      return ver > 0;
    },
    async keys(prefix) {
      const like = encodeURIComponent(`${prefix.replace(/[\\%_]/g, "\\$&")}*`);
      const found: string[] = [];
      for (let from = 0; ; from += 1000) {
        const rows = (await rest(`live_kv?select=key&key=like.${like}&order=key&offset=${from}&limit=1000`)) as { key: string }[];
        found.push(...rows.map((r) => r.key));
        if (rows.length < 1000) return found;
      }
    },
    async many(prefix) {
      const like = encodeURIComponent(`${prefix.replace(/[\\%_]/g, "\\$&")}*`);
      const rows = (await rest(`live_kv?select=value&key=like.${like}&order=key&limit=1000`)) as { value: string }[];
      return rows.map((r) => r.value);
    },
    async del(keys) {
      for (let i = 0; i < keys.length; i += 50) {
        const list = keys.slice(i, i + 50).map((k) => `"${k.replace(/["\\]/g, "\\$&")}"`).join(",");
        await rest(`live_kv?key=in.(${encodeURIComponent(list)})`, { method: "DELETE" });
        keys.slice(i, i + 50).forEach((k) => seen.delete(k));
      }
    },
  };
}

let cached: Kv | null = null;

export function kv(): Kv {
  if (!cached) cached = supabase() ?? upstash() ?? fileKv;
  return cached;
}

/** 배포에서 공유 저장소가 붙어 있는지 — 화면에 안내를 띄우는 데 쓴다 */
export function isShared(): boolean {
  if (process.env.LIVE_STORE === "supabase" && process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) return true;
  return Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
}
