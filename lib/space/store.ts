import 'server-only';
import { createHash, createHmac } from 'node:crypto';
import { VILLAGE_FILES, characterFiles } from '@/lib/characters/files';
import { XMAS, backPath, costumePath, floorPath, frontPath, heldPath, imagePath, sitPath, walkPath } from '@/lib/characters/model';
import { readHoldings } from '@/lib/characters/store';
import { createUserClient } from '@/lib/supabase/server';

/** 모습 하나: "4" 또는 "4x"(크리스마스 의상) */
export const lookKey = (char: number, costume: string) => (costume === XMAS ? `${char}x` : String(char));
export interface Look { stand: string; walk: string; front?: string; back?: string; sit?: string; floor?: string }

/** 여러 모습의 그림 주소. 볼 수 있는 사람인지 확인한 뒤에 부른다 */
export async function readLooks(keys: string[]): Promise<Record<string, Look>> {
  const url = (await characterFiles())?.url;
  if (!url) return {};
  return Object.fromEntries([...new Set(keys)].flatMap((key) => {
    const id = Number.parseInt(key, 10), dressed = key.endsWith('x');
    const at = (m: 'stand' | 'walk' | 'front' | 'back' | 'sit' | 'floor', base: (n: number) => string) => url.get(dressed ? costumePath(id, m) : base(id));
    const stand = at('stand', imagePath);
    return stand ? [[key, { stand, walk: at('walk', walkPath) ?? stand, front: at('front', frontPath), back: at('back', backPath), sit: at('sit', sitPath), floor: at('floor', floorPath) }]] : [];
  }));
}

/** 마을 부품 그림 주소 */
export async function readVillage(): Promise<Record<string, string> | null> {
  const url = (await characterFiles())?.url;
  const out = Object.fromEntries(VILLAGE_FILES.flatMap((n) => { const u = url?.get(`space/${n}.webp`); return u ? [[n, u]] : []; }));
  return VILLAGE_FILES.every((n) => out[n]) ? out : null;
}

/** 마을에 들어갈 캐릭터: 정해 둔 대표, 없으면 처음 모은 캐릭터 */
export async function spaceCharacter(): Promise<{ char: number; costume: string } | null> {
  const h = await readHoldings();
  if (!h) return null;
  const char = h.avatar ?? h.staff[0] ?? h.owned[0];
  return char ? { char, costume: h.costumes.some((c) => c.id === char && c.wearing) ? XMAS : '' } : null;
}

/** 첫 알을 아직 열지 않았는가. 기록을 읽지 못하면 false */
export async function eggWaiting(): Promise<boolean> {
  const h = await readHoldings();
  return !!h && !h.signupOpened && h.owned.length === 0;
}

/** 수업 화면 아래를 걷는 내 캐릭터(대표, 입은 의상 그대로). 없으면 null */
export async function readStroll(): Promise<{ name: string; stand: string; walk: string; held: string } | null> {
  const [me, files] = await Promise.all([spaceCharacter(), characterFiles()]);
  const name = files?.roster.find((c) => c.id === me?.char)?.name;
  if (!me || !name) return null;
  const key = lookKey(me.char, me.costume), look = (await readLooks([key]))[key];
  const held = files?.url.get(me.costume === XMAS ? costumePath(me.char, 'held') : heldPath(me.char));
  return look ? { name, stand: look.stand, walk: look.walk, held: held ?? look.stand } : null;
}

/** 마을에서 고를 수 있는 내 캐릭터 하나. xmas: 받은 크리스마스 의상 그림 */
export interface ClosetItem { id: number; name: string; col: string; image: string; xmas?: string; wearing: boolean }

/** 내가 모은 캐릭터와 받은 의상만(안 모은 것은 보내지 않는다). 읽지 못하면 null */
export async function readCloset(): Promise<ClosetItem[] | null> {
  const [h, files] = await Promise.all([readHoldings(), characterFiles()]);
  if (!h || !files) return null;
  return files.roster.flatMap((c) => {
    const image = files.url.get(imagePath(c.id));
    if (!image || !h.owned.includes(c.id)) return [];
    const got = h.costumes.find((x) => x.id === c.id);
    const xmas = got && files.url.get(costumePath(c.id, 'stand'));
    return [{ id: c.id, name: c.name, col: c.col, image, ...(xmas ? { xmas } : {}), wearing: !!xmas && got.wearing }];
  });
}

/** 마친 안내(RLS: 본인 것만). 읽지 못하면 null — 이때는 안내를 띄우지 않는다 */
export async function readSteps(): Promise<string[] | null> {
  try {
    const { data, error } = await (await createUserClient({ readOnly: true })).from('user_space_steps').select('step');
    return error ? null : data.map((r) => r.step as string);
  } catch {
    return null;
  }
}

export async function finishStep(step: string): Promise<boolean> {
  const { data, error } = await (await createUserClient()).rpc('finish_space_step', { p_step: step });
  return !error && data === true;
}

/** 실시간 서버 입장권. 계정 번호는 풀 수 없는 값으로 바꿔 넣는다. 수업 채팅 입장권과 섞어 쓸 수 없다 */
export function spaceTicket(secret: string, p: { userId: string; name: string; char: number; costume: string; admin: boolean }): string {
  const id = createHash('sha256').update(`${secret}:space:${p.userId}`).digest('hex');
  const data = Buffer.from(JSON.stringify({ id, name: p.name, char: p.char, costume: p.costume, admin: p.admin, exp: Date.now() + 8 * 60 * 60 * 1000 })).toString('base64url');
  return `${data}.${createHmac('sha256', secret).update(`space:${data}`).digest('base64url')}`;
}
