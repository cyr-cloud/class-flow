// 실시간 수업 기록 보관 기간 점검 (LEGAL-10, 2026-11-30).
//
// 지금은 "세기만" 한다 — 여기에는 지우는 코드가 없다. 숫자를 확인한 뒤 삭제를 따로 켠다.
//
// 기준은 마지막으로 바뀐 날(session.updatedAt)이다. 수업을 연 날은 저장돼 있지 않고,
// 같은 코드로 여러 번 수업하는 강사도 있어서 연 날로 세면 쓰는 중인 수업이 지워질 수 있다.
// 날짜를 알 수 없는 기록은 절대 만료로 보지 않는다.

export const RETENTION_DAYS = 365;
const DAY = 24 * 60 * 60 * 1000;

export interface RetentionKv {
  get(key: string): Promise<string | null>;
  keys(prefix: string): Promise<string[]>;
}

export interface RetentionReport {
  checkedAt: number;
  days: number;
  sessions: number;
  expiredSessions: number;
  unknownSessions: number; // 날짜를 알 수 없어 건드리지 않는 수업
  expiredBackups: number;
  expiredImages: number; // 만료된 수업에서만 쓰는 이미지
  sharedImages: number; // 보관 중인 수업도 써서 남기는 이미지
  expiredPdfs: number;
  orphanImages: number; // 어느 수업에도 없고 1년이 지난 이미지
  oldestLastUsed: number | null;
}

const IMAGE = /\/api\/image\/([a-z0-9]+)/g;
const PDF = /https:\/\/[^"\\\s]+\/decks\/[^"\\\s]+\.pdf/g;

function found(text: string, re: RegExp): string[] {
  return [...text.matchAll(re)].map((m) => m[1] ?? m[0]);
}

function parse(raw: string | null): Record<string, unknown> | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    return value && typeof value === "object" ? value : null;
  } catch {
    return null;
  }
}

/** 마지막으로 바뀐 시각. 알 수 없거나 말이 안 되는 값이면 null */
export function lastUsed(state: Record<string, unknown> | null, now: number): number | null {
  const session = state?.session as { updatedAt?: unknown } | undefined;
  const deck = state?.deck as { updatedAt?: unknown } | null | undefined;
  const times = [session?.updatedAt, deck?.updatedAt].filter((t): t is number => typeof t === "number" && Number.isFinite(t) && t > 0);
  if (!times.length) return null;
  const last = Math.max(...times);
  // 미래 날짜는 시계가 틀린 것이므로 믿지 않는다
  return last > now + DAY ? null : last;
}

/** 이미지 번호 앞부분은 올린 시각(36진수)이다 — app/api/image/route.ts */
export function imageUploadedAt(id: string): number | null {
  const at = parseInt(id.slice(0, 8), 36);
  return Number.isFinite(at) && at > Date.UTC(2025, 0, 1) && at < Date.UTC(2050, 0, 1) ? at : null;
}

// 하나씩 기다리면 운영에서 1분을 넘는다. 몇 개씩 같이 읽고, 시간이 다 되면 반쪽 숫자 대신 오류를 낸다.
const PARALLEL = 12;
export class RetentionTimeout extends Error {}
async function each(kv: RetentionKv, keys: string[], deadline: number, visit: (key: string, raw: string | null) => void) {
  for (let i = 0; i < keys.length; i += PARALLEL) {
    if (Date.now() > deadline) throw new RetentionTimeout("보관 기간 점검이 너무 오래 걸려요.");
    const batch = keys.slice(i, i + PARALLEL);
    const values = await Promise.all(batch.map((k) => kv.get(k)));
    batch.forEach((k, j) => visit(k, values[j]));
  }
}

export async function retentionReport(kv: RetentionKv, now = Date.now(), days = RETENTION_DAYS, budgetMs = 45_000): Promise<RetentionReport> {
  const deadline = Date.now() + budgetMs;
  const cutoff = now - days * DAY;
  const keys = await kv.keys("session:");
  const kept: string[] = [];
  const expired: string[] = [];
  const keptRefs = new Set<string>();
  const expiredImages = new Set<string>();
  const expiredPdfs = new Set<string>();
  let unknown = 0;
  let oldest: number | null = null;

  await each(kv, keys, deadline, (key, raw) => {
    const at = lastUsed(parse(raw), now);
    const id = key.slice("session:".length);
    if (at !== null && (oldest === null || at < oldest)) oldest = at;
    if (at === null) unknown++;
    if (at !== null && at < cutoff) {
      expired.push(id);
      found(raw ?? "", IMAGE).forEach((x) => expiredImages.add(x));
      found(raw ?? "", PDF).forEach((x) => expiredPdfs.add(x));
    } else {
      kept.push(id);
      [...found(raw ?? "", IMAGE), ...found(raw ?? "", PDF)].forEach((x) => keptRefs.add(x));
    }
  });

  // 백업에도 이미지·PDF가 들어 있다. 보관 중인 수업의 백업이 쓰는 것은 남겨야 한다.
  const expiredIds = new Set(expired);
  // 백업은 크고 많다. 지울 후보(만료된 수업, 1년 지난 이미지)가 있을 때만 읽는다.
  const oldImages = (await kv.keys("img:")).map((k) => k.slice("img:".length)).filter((id) => {
    const at = imageUploadedAt(id);
    return at !== null && at < cutoff;
  });
  const needBackups = expired.length > 0 || oldImages.some((id) => !keptRefs.has(id));
  let expiredBackups = 0;
  await each(kv, needBackups ? await kv.keys("backup:") : [], deadline, (key, value) => {
    // backup:<수업코드>:<번호> — 수업 코드에는 콜론이 들어가지 않는다
    const id = key.split(":")[1];
    const raw = value ?? "";
    const refs = [...found(raw, IMAGE), ...found(raw, PDF)];
    if (expiredIds.has(id)) {
      expiredBackups++;
      found(raw, IMAGE).forEach((x) => expiredImages.add(x));
      found(raw, PDF).forEach((x) => expiredPdfs.add(x));
    } else {
      refs.forEach((x) => keptRefs.add(x));
    }
  });

  const orphan = oldImages.filter((id) => !keptRefs.has(id) && !expiredImages.has(id)).length;

  const removable = [...expiredImages].filter((x) => !keptRefs.has(x)).length;
  return {
    checkedAt: now,
    days,
    sessions: keys.length,
    expiredSessions: expired.length,
    unknownSessions: unknown,
    expiredBackups,
    expiredImages: removable,
    sharedImages: expiredImages.size - removable,
    expiredPdfs: [...expiredPdfs].filter((x) => !keptRefs.has(x)).length,
    orphanImages: orphan,
    oldestLastUsed: oldest,
  };
}
