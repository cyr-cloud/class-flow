// 팀 통화(GAME-357) 서명. 마을 서버가 준 표('call': 지금 그 팀 구역에 있는 사람)를 확인하고, 만들어 준 중계 연결('callses')에 서명한다.
// 화면 코드에서는 부르지 않는다(비밀값은 CHAT_TOKEN_SECRET). 'server-only'를 붙이지 않은 건 node 시험에서 부르려고다.
import { createHmac, timingSafeEqual } from 'node:crypto';

export const CALL_KINDS = ['mic', 'cam', 'screen'] as const;
export type CallKind = (typeof CALL_KINDS)[number];
export interface CallTicket { pid: string; room: number; zone: string }

const mac = (secret: string, kind: string, data: string) => createHmac('sha256', secret).update(`space:${kind}:${data}`).digest();
function open(secret: string, kind: string, token: unknown, now: number): Record<string, unknown> | null {
  if (typeof token !== 'string' || token.length > 1024) return null;
  const [data, sig, extra] = token.split('.');
  if (!data || !sig || extra !== undefined) return null;
  const want = mac(secret, kind, data), got = Buffer.from(sig, 'base64url');
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  try { const b = JSON.parse(Buffer.from(data, 'base64url').toString()); return b && typeof b === 'object' && typeof b.exp === 'number' && b.exp > now ? b : null; } catch { return null; }
}

export function openCallTicket(secret: string, token: unknown, now = Date.now()): CallTicket | null {
  const b = open(secret, 'call', token, now);
  return b && typeof b.pid === 'string' && /^[a-f0-9]{12}$/.test(b.pid) && Number.isInteger(b.room) && typeof b.zone === 'string' && /^team\d{1,2}$/.test(b.zone) ? { pid: b.pid, room: b.room as number, zone: b.zone } : null;
}
export function signCallSession(secret: string, t: CallTicket, session: string, now = Date.now()): string {
  const data = Buffer.from(JSON.stringify({ pid: t.pid, room: t.room, zone: t.zone, session, exp: now + 12 * 3600_000 })).toString('base64url');
  return `${data}.${mac(secret, 'callses', data).toString('base64url')}`;
}
/** 내 연결인지. 표와 사람, 방, 구역이 모두 같아야 한다 */
export function openCallSession(secret: string, token: unknown, t: CallTicket, now = Date.now()): string | null {
  const b = open(secret, 'callses', token, now);
  return b && b.pid === t.pid && b.room === t.room && b.zone === t.zone && typeof b.session === 'string' ? b.session : null;
}
/** 구역을 나간 사람의 연결(마을 서버가 서명) */
export const openCallGone = (secret: string, token: unknown, now = Date.now()): string | null => { const b = open(secret, 'callgone', token, now); return typeof b?.session === 'string' ? b.session : null; };
/** 보내는 것의 이름. 방과 구역이 들어 있어서, 다른 구역의 것은 이름부터 만들 수 없다 */
export const trackName = (t: { room: number; zone: string }, pid: string, kind: CallKind, n: number) => `${t.room}.${t.zone}.${pid}.${kind}.${n}`;
