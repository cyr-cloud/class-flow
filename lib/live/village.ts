// 마을에 보이는 지금 하는 강의 (GAME-42).
// 강사가 강의 화면을 열어 두면 라이브다(2026-12-01 사용자 결정). 강사 화면이 원래 보내는 확인 요청에서 1분에 한 번만 적는다.
// 아무나 만든 수업이 목록에 오르지 않게, 로그인한 강사·관리자의 화면만 적는다(부르는 쪽이 확인).

import { liveLessons, markSeen, parseOpen, type LiveLesson } from "./villageRules";
import { readSession, validId } from "./server";
import { kv } from "./storage";

const KEY = "village:open";
const MARK_EVERY = 45_000;
const marked = new Map<string, number>();

/** 이 서버에서 45초에 한 번만 확인한다. 열쇠마다 따로 세어, 틀린 열쇠가 진짜 강사의 차례를 빼앗지 못한다 */
export function shouldMark(code: string, token: string, now = Date.now()): boolean {
  const who = `${code}:${token.slice(0, 100)}`;
  if (now - (marked.get(who) ?? 0) < MARK_EVERY) return false;
  marked.set(who, now);
  if (marked.size > 200) for (const [k, at] of marked) if (now - at > MARK_EVERY) marked.delete(k);
  return true;
}

export async function markOpen(code: string): Promise<void> {
  if (!validId(code)) return;
  const now = Date.now();
  for (let i = 0; i < 4; i++) {
    const raw = await kv().get(KEY);
    const open = parseOpen(raw);
    if (now - (open[code] ?? 0) < MARK_EVERY) return;
    if (await kv().compareAndSet(KEY, raw, JSON.stringify(markSeen(open, code, now)))) return;
  }
}

export async function readLiveLessons(): Promise<LiveLesson[]> {
  const now = Date.now();
  const open = parseOpen(await kv().get(KEY));
  const codes = Object.keys(open);
  const read = await Promise.all(codes.map(async (code) => ({ code, seen: open[code], state: await readSession(code).catch(() => null) })));
  return liveLessons(read, now);
}
