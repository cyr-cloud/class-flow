import 'server-only';
import { createUserClient } from '@/lib/supabase/server';
import { characterFiles } from './files';
import { COLLECTIONS, HIDDEN_IDS, EGG_FILES, JOB, OWNER_IDS, JOB_IDS, VIDEO_IDS, XMAS, LETTERS, SEASONS, bgPath, seasonPath, heldPath, dancePath, imagePath, jobPath, newlyOpened, openCollections, videoPath, walkPath, type Character, type CostumeFile } from './model';


export interface CharacterFiles {
  roster: Character[];
  images: Record<number, string>;
  held: Record<number, string>;
  walks: Record<number, string>;
  /** 기본 옷 춤(GAME-161). 없는 캐릭터는 빠진다 */
  dances: Record<number, string>;
  videos: Record<number, string>;
  backgrounds: Record<string, string>;
  /** 가진 의상. 입은 모습으로 바꾸는 것은 화면이 한다 */
  costumes: CostumeFile[];
}

export interface EggFiles { egg: string; hatch: string }
/** letter: 아직 안 연 유코 강사의 쪽지(알림 키 = 의상 이름, LETTERS). 없으면 null */
export interface EggResult { character: Character; image: string; opened: string | null; letter: string | null }
/** more: 한 쪽지에 의상이 여러 벌일 때 둘째부터(GAME-205 투표 선물) */
export interface LetterResult { id: number; name: string; image: string; kind: string; more?: { id: number; name: string; image: string }[] }
export interface Costume { id: number; costume: string; wearing: boolean }
export interface Holdings { owned: number[]; signupOpened: boolean; costumes: Costume[]; avatar: number | null; staff: number[] }

/** 실제 보유 기록(RLS: 본인 것만). 읽지 못하면 null */
export async function readHoldings(): Promise<Holdings | null> {
  try {
    const client = await createUserClient({ readOnly: true });
    const [{ data, error }, worn, avatar] = await Promise.all([
      client.from('user_characters').select('character_id, source').order('obtained_at'),
      client.from('user_costumes').select('character_id, costume, wearing'),
      client.from('user_avatars').select('character_id').maybeSingle(),
    ]);
    if (error) return null;
    return {
      owned: data.map((r) => r.character_id as number),
      signupOpened: data.some((r) => r.source === 'signup'),
      staff: data.filter((r) => r.source === 'staff').map((r) => r.character_id as number),
      avatar: (avatar.data?.character_id as number | undefined) ?? null,
      costumes: (worn.data ?? []).map((r) => ({ id: r.character_id as number, costume: r.costume as string, wearing: r.wearing as boolean })),
    };
  } catch {
    return null;
  }
}

/** 알 그림과 열리는 그림. 준비되지 않았으면 null */
export async function readEgg(): Promise<EggFiles | null> {
  const url = (await characterFiles())?.url;
  const egg = url?.get(EGG_FILES.egg), hatch = url?.get(EGG_FILES.hatch);
  return egg && hatch ? { egg, hatch } : null;
}

/** 알을 연다. 무엇이 나올지는 DB 함수가 정하고 기록한다. 더 나올 캐릭터가 없으면 null */
export async function openEgg(kind: 'signup' | 'test'): Promise<EggResult | null> {
  const client = await createUserClient();
  // 알을 쓰기 전에 명단부터 읽는다. 못 읽으면 알이 그대로 남는다.
  const files = await characterFiles();
  if (!files) throw new Error('roster');
  const { roster, url } = files;
  const { data, error } = await client.rpc(kind === 'signup' ? 'open_signup_egg' : 'open_test_egg');
  if (error) throw error;
  if (data === null) return null;
  const got = data as number;
  const { data: rows, error: rowsError } = await client.from('user_characters').select('character_id');
  const character = roster.find((c) => c.id === got), image = url.get(imagePath(got));
  if (!character || rowsError || !image) throw new Error('result');
  const before = rows.map((r) => r.character_id as number).filter((id) => id !== got);
  // 첫 알 뒤에 오는 쪽지. 못 읽어도 알림에서 다시 볼 수 있다.
  const notices = kind === 'signup' ? (await client.rpc('my_notices')).data : null;
  const letter = ((notices ?? []) as { key: string; read_at: string | null }[]).find((n) => Object.hasOwn(LETTERS, n.key) && !n.read_at)?.key ?? null;
  return { character, image, opened: newlyOpened(roster, before, got), letter };
}

/** 쪽지를 연다. 선물(첫 알 캐릭터의 계절 의상: 크리스마스 · 붉은 양)은 DB 함수가 준다. kind = LETTERS 키 */
export async function openLetter(kind: string = XMAS): Promise<LetterResult> {
  const files = await characterFiles();
  if (!files) throw new Error('roster');
  const { data, error } = await (await createUserClient()).rpc(LETTERS[kind].rpc);
  if (error) throw error;
  // 쪽지 하나에 한 벌(번호) 또는 여러 벌(번호 목록, 투표 선물)
  const costume = LETTERS[kind].costume ?? kind;
  const gifts = (Array.isArray(data) ? (data as number[]) : [data as number]).map((id) => ({ id, image: files.url.get(seasonPath(costume, id, 'stand')), name: files.roster.find((c) => c.id === id)?.name }));
  if (!gifts.length || gifts.some((g) => !g.image || !g.name)) throw new Error('letter');
  const [first, ...more] = gifts as { id: number; name: string; image: string }[];
  return { ...first, kind, ...(more.length ? { more } : {}) };
}

/** 갈아입기. 받은 의상이 아니면 false */
export async function wearCostume(id: number, on: boolean, costume: string = XMAS): Promise<boolean> {
  const { data, error } = await (await createUserClient()).rpc('wear_costume', { p_character: id, p_costume: costume, p_on: on });
  if (error) throw error;
  return data === true;
}

/** 대표 캐릭터 정하기. 가진 캐릭터가 아니면 false */
export async function setAvatar(id: number): Promise<boolean> {
  const { data, error } = await (await createUserClient()).rpc('set_avatar', { p_character: id });
  if (error) throw error;
  return data === true;
}

/** 발자국으로 캐릭터 데려오기(GAME-139). 값·잔액·판매 범위는 DB가 정한다. 막히면 오류 글 */
export async function buyCharacter(id: number, expected: number | null = null): Promise<string | null> {
  const { error } = await (await createUserClient()).rpc('spirit_shop_buy', { p_character: id, p_costume: null, p_expected: expected });
  return error ? (error.code === 'P0001' ? error.message : '데려오지 못했어요. 잠시 뒤 다시 해 주세요.') : null;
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

// 비공개 버킷이라 그림은 기한이 있는 주소로 준다. 볼 수 있는 사람인지 확인한 뒤에 부른다.
// 걷는 그림, 집는 그림, 카드 영상은 모은 캐릭터 것만 준다.
// jobFor: 직업 의상을 바로 입을 수 있는 캐릭터(관리자가 가진 것). 저장된다.
// everyCostume: 관리자 미리보기. 받지 않은 의상도 모두 걸어 본다. 아니면 얻지 못한 의상은 그림자(locked)로만 걸린다.
// admin: 공개 전 계절 의상도 보인다(관리자 확인용)
export async function readCharacters(owned: number[], costumes: Costume[] = [], everyCostume = false, jobFor: number[] = [], admin = false): Promise<CharacterFiles | null> {
  const files = await characterFiles(admin);
  if (!files) return null;
  const { url } = files;
  // 주인이 정해진 캐릭터는 그 주인에게만 보인다
  const known = new Set(files.roster.map((c) => c.id));
  owned = owned.filter((id) => !HIDDEN_IDS.includes(id) || known.has(id));
  const roster = files.roster.filter((c) => !OWNER_IDS.includes(c.id) || owned.includes(c.id));
  const must = [...roster.map((c) => imagePath(c.id)), ...owned.map(heldPath), ...owned.map(walkPath), ...COLLECTIONS.filter((c) => !c.hidden).map((c) => bgPath(c.bg))];
  if (must.some((p) => !url.has(p))) return null;
  // 공개 전 캐릭터는 그림이 없거나 관리자가 아니면 빠진다
  const unowned = { preview: everyCostume, locked: !everyCostume };
  const pick = (ids: number[], path: (id: number) => string) => Object.fromEntries(ids.map((id) => [id, url.get(path(id))!]));
  return {
    roster,
    images: pick(roster.map((c) => c.id), imagePath),
    held: pick(owned, heldPath),
    walks: pick(owned, walkPath),
    dances: pick(owned.filter((id) => url.has(dancePath(id))), dancePath),
    // 그림이 있는 의상만. 걷기·집기는 없으면 서 있는 그림으로 대신한다
    costumes: [
      ...SEASONS.flatMap(({ costume, ids }) => [...costumes.filter((c) => c.costume === costume).map((c) => ({ ...c, preview: false, locked: false })), ...ids.filter((id) => !costumes.some((c) => c.id === id && c.costume === costume)).map((id) => ({ id, wearing: false, ...unowned }))]
        .filter((c) => owned.includes(c.id)).flatMap(({ id, wearing, preview, locked }) => {
          const image = url.get(seasonPath(costume, id, 'stand'));
          return image ? [{ id, costume, wearing, image, ...(locked ? {} : { walk: url.get(seasonPath(costume, id, 'walk')), held: url.get(seasonPath(costume, id, 'held')), dance: url.get(seasonPath(costume, id, 'dance')) }), preview, locked }] : [];
        })),
      ...JOB_IDS.filter((id) => owned.includes(id)).flatMap((id) => {
        const image = url.get(jobPath(id)), got = costumes.find((c) => c.id === id && c.costume === JOB);
        const mine = got || jobFor.includes(id) ? { preview: false, locked: false } : unowned;
        return image ? [{ id, costume: JOB, wearing: got?.wearing ?? false, image, ...(mine.locked ? {} : { walk: url.get(jobPath(id, 'walk')), held: url.get(jobPath(id, 'held')), dance: url.get(jobPath(id, 'dance')) }), ...mine }] : [];
      }),
    ],
    // 영상은 없어도 그림으로 보이므로 빠진 것은 건너뛴다
    videos: pick(VIDEO_IDS.filter((id) => owned.includes(id) && url.has(videoPath(id))), videoPath),
    backgrounds: Object.fromEntries(COLLECTIONS.filter((c) => url.has(bgPath(c.bg))).map((c) => [c.name, url.get(bgPath(c.bg))!])),
  };
}
