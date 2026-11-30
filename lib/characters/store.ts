import 'server-only';
import { createUserClient } from '@/lib/supabase/server';
import { COLLECTIONS, EGG_FILES, VIDEO_IDS, bgPath, heldPath, imagePath, newlyOpened, openCollections, parseRoster, videoPath, walkPath, type Character } from './model';

const BUCKET = 'characters';
const TTL = 60 * 60 * 6;

export interface CharacterFiles {
  roster: Character[];
  images: Record<number, string>;
  held: Record<number, string>;
  walks: Record<number, string>;
  videos: Record<number, string>;
  backgrounds: Record<string, string>;
}

export interface EggFiles { egg: string; hatch: string }
export interface EggResult { character: Character; image: string; opened: string | null }
export interface Holdings { owned: number[]; signupOpened: boolean }

/** 실제 보유 기록(RLS: 본인 것만). 읽지 못하면 null */
export async function readHoldings(): Promise<Holdings | null> {
  try {
    const { data, error } = await (await createUserClient({ readOnly: true })).from('user_characters').select('character_id, source').order('obtained_at');
    if (error) return null;
    return { owned: data.map((r) => r.character_id as number), signupOpened: data.some((r) => r.source === 'signup') };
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
  return { character, image: signed.signedUrl, opened: newlyOpened(roster, before, got) };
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
export async function readCharacters(owned: number[]): Promise<CharacterFiles | null> {
  try {
    const bucket = (await createUserClient({ readOnly: true })).storage.from(BUCKET);
    const file = await bucket.download('roster.json');
    const roster = file.data && parseRoster(await file.data.text());
    if (!roster) return null;
    const paths = [...roster.map((c) => imagePath(c.id)), ...owned.map(heldPath), ...owned.map(walkPath), ...COLLECTIONS.map((c) => bgPath(c.bg))];
    const videos = VIDEO_IDS.filter((id) => owned.includes(id));
    const { data } = await bucket.createSignedUrls([...paths, ...videos.map(videoPath)], TTL);
    const url = new Map<string, string>();
    for (const d of data ?? []) if (d.path && d.signedUrl) url.set(d.path, d.signedUrl);
    if (paths.some((p) => !url.has(p))) return null;
    return {
      roster,
      images: Object.fromEntries(roster.map((c) => [c.id, url.get(imagePath(c.id))!])),
      held: Object.fromEntries(owned.map((id) => [id, url.get(heldPath(id))!])),
      walks: Object.fromEntries(owned.map((id) => [id, url.get(walkPath(id))!])),
      // 영상은 없어도 그림으로 보이므로 빠진 것은 건너뛴다
      videos: Object.fromEntries(videos.filter((id) => url.has(videoPath(id))).map((id) => [id, url.get(videoPath(id))!])),
      backgrounds: Object.fromEntries(COLLECTIONS.map((c) => [c.name, url.get(bgPath(c.bg))!])),
    };
  } catch (e) {
    console.error('[characters]', e);
    return null;
  }
}
