// OX 퀴즈존(GAME-84) 서명. 마을 서버가 서명한 표(왕 자격 'oxking' · 선 자리 'oxside')를 확인하고,
// 사이트가 정한 문제('oxq')·정답('oxa')에 서명해 마을 서버가 믿게 한다. 비밀값은 CHAT_TOKEN_SECRET(입장권과 같다).
// 'server-only'를 붙이지 않은 건 node 테스트에서 바로 부르려고다. 화면 코드에서는 부르지 않는다.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

const mac = (secret: string, text: string) => createHmac('sha256', secret).update(text).digest('base64url');
/** 입장권 id와 같은 계산 — 표가 이 사람 것인지 본다 */
export const spaceId = (secret: string, userId: string) => createHash('sha256').update(`${secret}:space:${userId}`).digest('hex');

/** 마을 서버 표를 열어 본다. 서명·주인·만료가 다 맞을 때만 내용 */
export function openOxToken(secret: string, kind: 'oxking' | 'oxside', token: unknown, userId: string, now = Date.now()): Record<string, unknown> | null {
  if (typeof token !== 'string' || token.length > 1024) return null;
  const [data, sig, extra] = token.split('.');
  if (!data || !sig || extra !== undefined) return null;
  const want = Buffer.from(mac(secret, `space:${kind}:${data}`)), got = Buffer.from(sig);
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  let body: Record<string, unknown>;
  try { body = JSON.parse(Buffer.from(data, 'base64url').toString()); } catch { return null; }
  if (!body || typeof body !== 'object' || body.id !== spaceId(secret, userId) || typeof body.exp !== 'number' || body.exp <= now) return null;
  if (typeof body.round !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(body.round)) return null;
  return body;
}

export const signOxQuestion = (secret: string, round: string, seconds: number, statement: string) => mac(secret, `space:oxq:${round}:${seconds}:${statement}`);
export const signOxAnswer = (secret: string, round: string, answer: 'O' | 'X') => mac(secret, `space:oxa:${round}:${answer}`);
