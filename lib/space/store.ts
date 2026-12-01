import 'server-only';
import { createHash, createHmac } from 'node:crypto';
import { COSTUMES, XMAS, costumePath, imagePath, walkPath } from '@/lib/characters/model';
import { createUserClient } from '@/lib/supabase/server';

const BUCKET = 'characters';
const TTL = 60 * 60 * 6;

/** 모습 하나: "4" 또는 "4x"(크리스마스 의상) */
export const lookKey = (char: number, costume: string) => (costume === XMAS ? `${char}x` : String(char));
export interface Look { stand: string; walk: string }

/** 여러 모습의 그림 주소 */
export async function readLooks(keys: string[]): Promise<Record<string, Look>> {
  const list = [...new Set(keys)].map((key) => ({ key, id: Number.parseInt(key, 10), dressed: key.endsWith('x') }));
  if (!list.length) return {};
  const paths = list.flatMap(({ id, dressed }) => (dressed ? [costumePath(id, 'stand'), costumePath(id, 'walk')] : [imagePath(id), walkPath(id)]));
  const { data } = await (await createUserClient({ readOnly: true })).storage.from(BUCKET).createSignedUrls(paths, TTL);
  const url = new Map((data ?? []).flatMap((d) => (d.path && d.signedUrl ? [[d.path, d.signedUrl] as const] : [])));
  return Object.fromEntries(list.flatMap(({ key }, i) => {
    const stand = url.get(paths[i * 2]), walk = url.get(paths[i * 2 + 1]);
    return stand ? [[key, { stand, walk: walk ?? stand }]] : [];
  }));
}

/** 마을 부품 그림 주소 */
export async function readVillage(names: string[]): Promise<Record<string, string> | null> {
  const { data } = await (await createUserClient({ readOnly: true })).storage.from(BUCKET).createSignedUrls(names.map((n) => `space/${n}.webp`), TTL);
  const out = Object.fromEntries((data ?? []).flatMap((d) => (d.path && d.signedUrl ? [[d.path.slice(6, -5), d.signedUrl]] : [])));
  return names.every((n) => out[n]) ? out : null;
}

/** 그 캐릭터가 지금 입은 의상. 없으면 빈 글자 */
export async function wornCostume(char: number): Promise<string> {
  const { data } = await (await createUserClient({ readOnly: true })).from('user_costumes').select('costume').eq('character_id', char).eq('wearing', true).limit(1);
  const costume = data?.[0]?.costume;
  return typeof costume === 'string' && COSTUMES[costume] ? costume : '';
}

/** 실시간 서버 입장권. 계정 번호는 풀 수 없는 값으로 바꿔 넣는다. 수업 채팅 입장권과 섞어 쓸 수 없다 */
export function spaceTicket(secret: string, p: { userId: string; name: string; char: number; costume: string; admin: boolean }): string {
  const id = createHash('sha256').update(`${secret}:space:${p.userId}`).digest('hex');
  const data = Buffer.from(JSON.stringify({ id, name: p.name, char: p.char, costume: p.costume, admin: p.admin, exp: Date.now() + 8 * 60 * 60 * 1000 })).toString('base64url');
  return `${data}.${createHmac('sha256', secret).update(`space:${data}`).digest('base64url')}`;
}
