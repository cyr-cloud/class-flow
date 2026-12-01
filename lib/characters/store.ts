import 'server-only';
import { createUserClient } from '@/lib/supabase/server';
import { COLLECTIONS, EGG_FILES, VIDEO_IDS, XMAS, bgPath, costumePath, heldPath, imagePath, newlyOpened, openCollections, parseRoster, videoPath, walkPath, type Character } from './model';

const BUCKET = 'characters';
const TTL = 60 * 60 * 6;

export interface CharacterFiles {
  roster: Character[];
  images: Record<number, string>;
  held: Record<number, string>;
  walks: Record<number, string>;
  videos: Record<number, string>;
  backgrounds: Record<string, string>;
  /** 받은 크리스마스 의상. 입고 있으면 위 그림들이 의상 그림으로 바뀐다 */
  costumes: Record<number, { wearing: boolean }>;
}

export interface EggFiles { egg: string; hatch: string }
/** letter: 아직 안 연 유코 강사의 쪽지가 있는가 */
export interface EggResult { character: Character; image: string; opened: string | null; letter: boolean }
export interface LetterResult { id: number; name: string; image: string }
export interface Costume { id: number; wearing: boolean }
export interface Holdings { owned: number[]; signupOpened: boolean; costumes: Costume[] }

/** 실제 보유 기록(RLS: 본인 것만). 읽지 못하면 null */
export async function readHoldings(): Promise<Holdings | null> {
  try {
    const client = await createUserClient({ readOnly: true });
    const [{ data, error }, worn] = await Promise.all([
      client.from('user_characters').select('character_id, source').order('obtained_at'),
      client.from('user_costumes').select('character_id, wearing').eq('costume', XMAS),
    ]);
    if (error) return null;
    return {
      owned: data.map((r) => r.character_id as number),
      signupOpened: data.some((r) => r.source === 'signup'),
      costumes: (worn.data ?? []).map((r) => ({ id: r.character_id as number, wearing: r.wearing as boolean })),
    };
  } catch {
    return null;
  }
}

/** 알 그림과 열리는 그림. 준비되지 않았으면 null */
export async function readEgg(): Promise<EggFiles | null> {
  try {
    const bucket = (await createUserClient({ readOnly: true })).storage.from(BUCKET);
    const { data } = await bucket.createSignedUrls([EGG_FILES.egg, EGG_FILES.hatch], TTL);
    const [egg, hatch] = data ?? [];
    return egg?.signedUrl && hatch?.signedUrl ? { egg: egg.signedUrl, hatch: hatch.signedUrl } : null;
  } catch {
    return null;
  }
}

/** 알을 연다. 무엇이 나올지는 DB 함수가 정하고 기록한다. 더 나올 캐릭터가 없으면 null */
export async function openEgg(kind: 'signup' | 'test'): Promise<EggResult | null> {
  const client = await createUserClient();
  const bucket = client.storage.from(BUCKET);
  // 알을 쓰기 전에 명단부터 읽는다. 못 읽으면 알이 그대로 남는다.
  const file = await bucket.download('roster.json');
  const roster = file.data && parseRoster(await file.data.text());
  if (!roster) throw new Error('roster');
  const { data, error } = await client.rpc(kind === 'signup' ? 'open_signup_egg' : 'open_test_egg');
  if (error) throw error;
  if (data === null) return null;
  const got = data as number;
  const [{ data: rows, error: rowsError }, { data: signed }] = await Promise.all([
    client.from('user_characters').select('character_id'),
    bucket.createSignedUrl(imagePath(got), TTL),
  ]);
  const character = roster.find((c) => c.id === got);
  if (!character || rowsError || !signed) throw new Error('result');
  const before = rows.map((r) => r.character_id as number).filter((id) => id !== got);
  // 첫 알 뒤에 오는 쪽지. 못 읽어도 알림에서 다시 볼 수 있다.
  const notices = kind === 'signup' ? (await client.rpc('my_notices')).data : null;
  const letter = ((notices ?? []) as { key: string; read_at: string | null }[]).some((n) => n.key === XMAS && !n.read_at);
  return { character, image: signed.signedUrl, opened: newlyOpened(roster, before, got), letter };
}

/** 쪽지를 연다. 선물(첫 알 캐릭터의 크리스마스 의상)은 DB 함수가 준다 */
export async function openLetter(): Promise<LetterResult> {
  const client = await createUserClient();
  const bucket = client.storage.from(BUCKET);
  const file = await bucket.download('roster.json');
  const roster = file.data && parseRoster(await file.data.text());
  if (!roster) throw new Error('roster');
  const { data, error } = await client.rpc('open_xmas_letter');
  if (error) throw error;
  const id = data as number;
  const { data: signed } = await bucket.createSignedUrl(costumePath(id, 'stand'), TTL);
  const name = roster.find((c) => c.id === id)?.name;
  if (!signed || !name) throw new Error('letter');
  return { id, name, image: signed.signedUrl };
}

/** 갈아입기. 받은 의상이 아니면 false */
export async function wearCostume(id: number, on: boolean): Promise<boolean> {
  const { data, error } = await (await createUserClient()).rpc('wear_costume', { p_character: id, p_costume: XMAS, p_on: on });
  if (error) throw error;
  return data === true;
}

export async function resetMyCharacters(): Promise<void> {
  const { error } = await (await createUserClient()).rpc('reset_my_characters');
  if (error) throw error;
}

/** 열린 컬렉션만 남긴다. 닫힌 컬렉션의 그림과 이름은 브라우저로 보내지 않는다 */
export function onlyOpened(files: CharacterFiles, owned: number[]): CharacterFiles {
  const open = new Set(openCollections(files.roster, owned));
  const roster = files.roster.filter((c) => open.has(c.col));
  return {
    ...files,
    roster,
    images: Object.fromEntries(roster.map((c) => [c.id, files.images[c.id]])),
    backgrounds: Object.fromEntries(Object.entries(files.backgrounds).filter(([name]) => open.has(name))),
  };
}

// 비공개 버킷이라 사용자 세션(RLS: 관리자만)으로 읽고, 그림은 기한이 있는 주소로 준다.
// 걷는 그림, 집는 그림, 카드 영상은 모은 캐릭터 것만 준다.
export async function readCharacters(owned: number[], costumes: Costume[] = []): Promise<CharacterFiles | null> {
  try {
    const bucket = (await createUserClient({ readOnly: true })).storage.from(BUCKET);
    const file = await bucket.download('roster.json');
    const roster = file.data && parseRoster(await file.data.text());
    if (!roster) return null;
    const paths = [...roster.map((c) => imagePath(c.id)), ...owned.map(heldPath), ...owned.map(walkPath), ...COLLECTIONS.map((c) => bgPath(c.bg))];
    const videos = VIDEO_IDS.filter((id) => owned.includes(id));
    const worn = costumes.filter((c) => c.wearing).map((c) => c.id);
    const extra = worn.flatMap((id) => [costumePath(id, 'stand'), costumePath(id, 'walk'), costumePath(id, 'held')]);
    const { data } = await bucket.createSignedUrls([...paths, ...videos.map(videoPath), ...extra], TTL);
    const url = new Map<string, string>();
    for (const d of data ?? []) if (d.path && d.signedUrl) url.set(d.path, d.signedUrl);
    if (paths.some((p) => !url.has(p))) return null;
    // 의상 그림이 있는 캐릭터만 갈아입은 모습으로 보인다
    const dressed = new Map(worn.filter((id) => url.has(costumePath(id, 'stand'))).map((id) => [id, url.get(costumePath(id, 'stand'))!]));
    const motion = (kind: 'walk' | 'held', base: (id: number) => string) => Object.fromEntries(
      owned.map((id) => [id, url.get(dressed.has(id) ? costumePath(id, kind) : base(id))]).filter(([, src]) => src),
    ) as Record<number, string>;
    return {
      roster,
      images: Object.fromEntries(roster.map((c) => [c.id, dressed.get(c.id) ?? url.get(imagePath(c.id))!])),
      held: motion('held', heldPath),
      walks: motion('walk', walkPath),
      costumes: Object.fromEntries(costumes.map((c) => [c.id, { wearing: dressed.has(c.id) }])),
      // 영상은 없어도 그림으로 보이므로 빠진 것은 건너뛴다
      videos: Object.fromEntries(videos.filter((id) => url.has(videoPath(id))).map((id) => [id, url.get(videoPath(id))!])),
      backgrounds: Object.fromEntries(COLLECTIONS.map((c) => [c.name, url.get(bgPath(c.bg))!])),
    };
  } catch (e) {
    console.error('[characters]', e);
    return null;
  }
}
