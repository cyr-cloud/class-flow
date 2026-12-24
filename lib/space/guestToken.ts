// 초대 손님 표(GAME-281). 마을 서버(space.mjs guest:pass)가 서명한 「지금 이 존에 손님으로 와 있다」를 연다. 비밀값은 CHAT_TOKEN_SECRET.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { spaceId } from './oxToken.ts';

/** DB가 문제를 존마다 막는 곳만. 오피스 · 중세는 원래 막지 않는다 */
export const GUEST_ZONES = ['fantasy', 'creator', 'golmok'] as const;
export type GuestZone = (typeof GUEST_ZONES)[number];

export function openGuestToken(secret: string, token: unknown, userId: string, now = Date.now()): GuestZone | null {
  if (typeof token !== 'string' || token.length > 1024) return null;
  const [data, sig, extra] = token.split('.');
  if (!data || !sig || extra !== undefined) return null;
  const want = Buffer.from(createHmac('sha256', secret).update(`space:guest:${data}`).digest('base64url')), got = Buffer.from(sig);
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  let b: Record<string, unknown>;
  try { b = JSON.parse(Buffer.from(data, 'base64url').toString()); } catch { return null; }
  if (!b || b.id !== spaceId(secret, userId) || typeof b.exp !== 'number' || b.exp <= now) return null;
  return GUEST_ZONES.find((z) => z === b.zone) ?? null;
}
