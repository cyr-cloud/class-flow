import 'server-only';
import { createHash, createHmac } from 'node:crypto';

/** 유튜브에 실제로 있고 다른 사이트에서 재생할 수 있는 영상인지 확인한다(제목만 받는다) */
export async function checkVideo(v: string): Promise<{ title: string } | null> {
  try {
    const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${v}`)}`, { signal: AbortSignal.timeout(5000), cache: 'no-store' });
    if (!r.ok) return null;
    const d: unknown = await r.json();
    const title = typeof (d as { title?: unknown }).title === 'string' ? (d as { title: string }).title.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, 80) : '';
    return title ? { title } : null;
  } catch {
    return null;
  }
}

/** 마을 서버에 보여 줄 표. 본인 계정에 묶이고 2분 동안만 쓴다 */
export function videoTicket(secret: string, p: { userId: string; v: string; title: string }): string {
  const id = createHash('sha256').update(`${secret}:space:${p.userId}`).digest('hex');
  const data = Buffer.from(JSON.stringify({ id, v: p.v, title: p.title, exp: Date.now() + 120000 })).toString('base64url');
  return `${data}.${createHmac('sha256', secret).update(`video:${data}`).digest('base64url')}`;
}

/** 선물상자에서 새 전설 캐릭터를 뽑았다는 표(GAME-94). 마을 서버가 확인하고 모든 마을에 축하를 띄운다. 본인 계정에 묶이고 2분만 쓴다 */
export function luckyTicket(secret: string, p: { userId: string; char: string }): string {
  const id = createHash('sha256').update(`${secret}:space:${p.userId}`).digest('hex');
  const data = Buffer.from(JSON.stringify({ id, char: p.char, exp: Date.now() + 120000, n: createHash('sha256').update(`${Date.now()}:${Math.random()}`).digest('hex').slice(0, 16) })).toString('base64url');
  return `${data}.${createHmac('sha256', secret).update(`lucky:${data}`).digest('base64url')}`;
}
