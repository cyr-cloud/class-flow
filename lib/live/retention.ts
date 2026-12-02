// 실시간 수업 기록 보관 기간 (LEGAL-10 세기 2026-11-30, LEGAL-10b 지우기 2026-12-02).
//
// retentionReport는 세기만 한다. retentionPurge는 하루 한 번(cron) 1년 지난 수업을 정해진 개수만큼 지운다.
// 지우기 전에 지울 목록을 저장소(retention:log:<시각>)에 먼저 남긴다.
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
export interface PurgeKv extends RetentionKv {
  compareAndSet(key: string, prev: string | null, next: string): Promise<boolean>;
  del(keys: string[]): Promise<void>;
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

interface Expired { id: string; at: number; refs: Set<string>; backups: string[] }
interface Plan { report: RetentionReport; expired: Expired[]; keptRefs: Set<string>; orphans: string[] }

const refsOf = (raw: string) => [...found(raw, IMAGE), ...found(raw, PDF)];
const isPdf = (ref: string) => ref.startsWith("https://");

export async function retentionReport(kv: RetentionKv, now = Date.now(), days = RETENTION_DAYS, budgetMs = 45_000): Promise<RetentionReport> {
  return (await plan(kv, now, days, budgetMs)).report;
}

async function plan(kv: RetentionKv, now: number, days: number, budgetMs: number): Promise<Plan> {
  const deadline = Date.now() + budgetMs;
  const cutoff = now - days * DAY;
  const keys = await kv.keys("session:");
  const expired = new Map<string, Expired>();
  const keptRefs = new Set<string>();
  let unknown = 0;
  let oldest: number | null = null;

  await each(kv, keys, deadline, (key, raw) => {
    const at = lastUsed(parse(raw), now);
    const id = key.slice("session:".length);
    if (at !== null && (oldest === null || at < oldest)) oldest = at;
    if (at === null) unknown++;
    if (at !== null && at < cutoff) expired.set(id, { id, at, refs: new Set(refsOf(raw ?? "")), backups: [] });
    else refsOf(raw ?? "").forEach((x) => keptRefs.add(x));
  });

  // 백업에도 이미지·PDF가 들어 있다. 보관 중인 수업의 백업이 쓰는 것은 남겨야 한다.
  // 백업은 크고 많다. 지울 후보(만료된 수업, 1년 지난 이미지)가 있을 때만 읽는다.
  const oldImages = (await kv.keys("img:")).map((k) => k.slice("img:".length)).filter((id) => {
    const at = imageUploadedAt(id);
    return at !== null && at < cutoff;
  });
  const needBackups = expired.size > 0 || oldImages.some((id) => !keptRefs.has(id));
  let expiredBackups = 0;
  await each(kv, needBackups ? await kv.keys("backup:") : [], deadline, (key, value) => {
    // backup:<수업코드>:<번호> — 수업 코드에는 콜론이 들어가지 않는다
    const id = key.split(":")[1];
    const refs = refsOf(value ?? "");
    const owner = expired.get(id);
    if (owner) {
      expiredBackups++;
      owner.backups.push(key);
      refs.forEach((x) => owner.refs.add(x));
    } else {
      refs.forEach((x) => keptRefs.add(x));
    }
  });

  const expiredRefs = new Set([...expired.values()].flatMap((e) => [...e.refs]));
  const orphans = oldImages.filter((id) => !keptRefs.has(id) && !expiredRefs.has(id));
  const images = [...expiredRefs].filter((x) => !isPdf(x));
  const removable = images.filter((x) => !keptRefs.has(x)).length;
  return {
    expired: [...expired.values()].sort((a, b) => a.at - b.at),
    keptRefs,
    orphans,
    report: {
      checkedAt: now,
      days,
      sessions: keys.length,
      expiredSessions: expired.size,
      unknownSessions: unknown,
      expiredBackups,
      expiredImages: removable,
      sharedImages: images.length - removable,
      expiredPdfs: [...expiredRefs].filter((x) => isPdf(x) && !keptRefs.has(x)).length,
      orphanImages: orphans.length,
      oldestLastUsed: oldest,
    },
  };
}

// ── 지우기 (LEGAL-10b) ───────────────────────────────────────────────

/** Vercel Blob. 토큰이 없는 로컬에서는 null */
export interface PurgeFiles {
  list(prefix: string): Promise<string[]>; // 파일 주소(url)
  del(urlsOrPaths: string[]): Promise<void>;
}
/** 변환 대기열에서 그 수업들의 끝난 작업 — 원본 PPT·변환 PDF 경로 */
export interface PurgeConversions {
  files(sessionIds: string[]): Promise<string[]>;
  forget(sessionIds: string[]): Promise<number>;
}
export interface PurgeLog {
  at: number;
  days: number;
  sessions: { id: string; lastUsed: number }[];
  backups: number;
  images: number;
  pdfs: number;
  conversions: number;
  orphanImages: number;
  left: number; // 한도 때문에 다음 날로 넘긴 수업
}

export const PURGE_SESSIONS_PER_DAY = 30;
export const PURGE_IMAGES_PER_DAY = 500;
const LOG = "retention:log:";

/**
 * 1년 지난 수업을 오래된 것부터 하루 한도만큼 지운다. 지우기 직전에 수업을 다시 읽어 그새 쓰인 수업은 건너뛴다.
 * 다른 수업(보관 중이거나 아직 차례가 안 온 수업)이 쓰는 이미지·PDF는 지우지 않는다.
 * 파일을 먼저 지우고 성공해야 기록(키)을 지운다 — 중간에 실패하면 다음 날 다시 한다.
 */
export async function retentionPurge(
  kv: PurgeKv,
  opts: { now?: number; days?: number; limit?: number; imageLimit?: number; files?: PurgeFiles | null; conversions?: PurgeConversions | null; budgetMs?: number } = {},
): Promise<PurgeLog> {
  const now = opts.now ?? Date.now();
  const days = Math.max(opts.days ?? RETENTION_DAYS, RETENTION_DAYS); // 1년보다 짧게는 못 지운다
  const cutoff = now - days * DAY;
  const p = await plan(kv, now, days, opts.budgetMs ?? 40_000);
  const limit = opts.limit ?? PURGE_SESSIONS_PER_DAY;

  const protect = new Set(p.keptRefs);
  p.expired.slice(limit).forEach((e) => e.refs.forEach((x) => protect.add(x)));
  const batch: Expired[] = [];
  for (const e of p.expired.slice(0, limit)) {
    const at = lastUsed(parse(await kv.get(`session:${e.id}`)), now);
    if (at !== null && at < cutoff) batch.push(e);
    else e.refs.forEach((x) => protect.add(x)); // 그새 다시 쓰인 수업
  }

  const refs = new Set(batch.flatMap((e) => [...e.refs]).filter((x) => !protect.has(x)));
  const images = [...refs].filter((x) => !isPdf(x));
  const pdfs = new Set([...refs].filter(isPdf));
  const files = opts.files ?? null;
  if (files) for (const e of batch) (await files.list(`decks/${e.id}/`)).filter((u) => !protect.has(u)).forEach((u) => pdfs.add(u));
  const ids = batch.map((e) => e.id);
  // 변환 PDF를 다른(남는) 수업이 주소로 쓰고 있으면 남긴다
  const kept = [...protect].filter(isPdf);
  const converted = (ids.length && opts.conversions ? await opts.conversions.files(ids) : []).filter((path) => !kept.some((u) => u.endsWith(`/${path}`)));
  if ((pdfs.size || converted.length) && !files) throw new Error("파일 저장소(Blob)가 연결되지 않아 지우지 않았어요.");
  const orphans = p.orphans.filter((x) => !protect.has(x)).slice(0, opts.imageLimit ?? PURGE_IMAGES_PER_DAY);

  const log: PurgeLog = {
    at: now, days,
    sessions: batch.map((e) => ({ id: e.id, lastUsed: e.at })),
    backups: batch.reduce((n, e) => n + e.backups.length, 0),
    images: images.length, pdfs: pdfs.size, conversions: converted.length, orphanImages: orphans.length,
    left: Math.max(0, p.expired.length - limit),
  };
  if (!batch.length && !orphans.length) return log;

  // 1) 지울 목록을 먼저 남긴다
  await kv.compareAndSet(`${LOG}${now}`, null, JSON.stringify({ ...log, imageIds: [...images, ...orphans], files: [...pdfs, ...converted] }));
  // 2) 파일 3) 변환 대기열 4) 저장소 키(수업은 맨 마지막)
  const all = [...pdfs, ...converted];
  for (let i = 0; i < all.length; i += 100) await files!.del(all.slice(i, i + 100));
  if (ids.length && opts.conversions) await opts.conversions.forget(ids);
  const keys = [
    ...[...images, ...orphans].map((x) => `img:${x}`),
    ...batch.flatMap((e) => [...e.backups, `backup-index:${e.id}`]),
    ...ids.map((id) => `session:${id}`),
  ];
  for (let i = 0; i < keys.length; i += 100) await kv.del(keys.slice(i, i + 100));
  // 지운 목록도 1년 지나면 지운다
  const oldLogs = (await kv.keys(LOG)).filter((k) => Number(k.slice(LOG.length)) < cutoff);
  if (oldLogs.length) await kv.del(oldLogs);
  return log;
}

/** 관리자 화면에 보여 줄 최근 지운 기록 */
export async function recentPurges(kv: RetentionKv, count = 5): Promise<PurgeLog[]> {
  const keys = (await kv.keys(LOG)).sort((a, b) => Number(b.slice(LOG.length)) - Number(a.slice(LOG.length))).slice(0, count);
  const values = await Promise.all(keys.map((k) => kv.get(k)));
  return values.map((v) => parse(v) as PurgeLog | null).filter((v): v is PurgeLog => v !== null);
}
