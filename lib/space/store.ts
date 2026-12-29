import { createClient } from '@supabase/supabase-js';
import { golmokArt } from './golmok';
import 'server-only';
import { createHash, createHmac } from 'node:crypto';
import { CREATOR_FILES, FANTASY_FILES, VILLAGE_FILES, characterFiles } from '@/lib/characters/files';
import { COLLECTIONS, COSTUMES, VIDEO_IDS, bgPath, videoPath, type Character, openSpaces, JOB, JOB_IDS, SEASONS, backPath, backStandPath, seasonOfKey, liveSeasons, seasonPath, floorPath, frontPath, heldPath, imagePath, jobPath, lookKey, sitPath, walkPath, dancePath } from '@/lib/characters/model';
import { readHoldings } from '@/lib/characters/store';
import { GUARDIAN_FILES, awakeOf, isGuardian } from '@/lib/space/guardians';
import { VEHICLE_FILES, isVehicle } from '@/lib/space/vehicles';
import { PET_FILES, PET_HATCH_FILES, PET_FLY_FILES, PET_RIDE_FILES, PET_STAGE_FILES, isPet, petTag } from '@/lib/space/pets';
import { createUserClient } from '@/lib/supabase/server';

/** grade: 희귀·전설·유니크일 때만(GAME-94 이름표 테두리·전설 발밑 반짝임, 유니크 무지개 이름표 2026-12-06) */
export interface Look { stand: string; walk: string; front?: string; back?: string; /** 멈춘 뒷모습(GAME-163). 없으면 멈추면 정면(stand) */ backStand?: string; sit?: string; floor?: string; dance?: string; grade?: '희귀' | '전설' | '유니크' | '마스터' }

/** 여러 모습의 그림 주소. 볼 수 있는 사람인지 확인한 뒤에 부른다.
 *  공개 전 계절 의상은 관리자가 지금 입고 다니는 것만 학생에게도 보내고(GAME-282), 나머지는 기본 모습으로 보낸다 */
/** 아직 공개하지 않은 계절 의상을 입은 모습인가 */
const unreleasedKey = (key: string) => { const c = seasonOfKey(key); return !!c && !liveSeasons().some((s) => s.costume === c); };

/** 관리자가 대표 캐릭터에 지금 입고 있는 공개 전 의상(GAME-282, 2026-12-24 사용자 「아직 공개 안된 옷이어도 내가 입고 다니면 다른 사람들한테도 보이게 해줘, 그래야 홍보가 되지」).
 *  입고 있지 않은 옷은 주소를 주지 않는다. 못 읽으면 아무것도 보이지 않는다(기본 옷으로 보임) */
async function adminWorn(keys: string[]): Promise<Set<string>> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !secret) return new Set();
  const db = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: staff } = await db.from('profiles').select('id').contains('roles', ['admin']);
  const ids = (staff ?? []).map((p) => p.id as string);
  if (!ids.length) return new Set();
  const [avatars, worn] = await Promise.all([
    db.from('user_avatars').select('user_id, character_id').in('user_id', ids),
    db.from('user_costumes').select('user_id, character_id, costume').in('user_id', ids).eq('wearing', true),
  ]);
  const at = new Map((avatars.data ?? []).map((a) => [a.user_id as string, a.character_id as number]));
  const shown = new Set((worn.data ?? []).filter((w) => at.get(w.user_id as string) === w.character_id).map((w) => lookKey(w.character_id as number, w.costume as string)));
  return new Set(keys.filter((k) => shown.has(k)));
}

export async function readLooks(keys: string[], admin = false): Promise<Record<string, Look>> {
  const files = await characterFiles(admin), openUrl = files?.url;
  if (!openUrl) return {};
  // 공개 전 의상(GAME-282): 관리자가 지금 입고 다니는 것만 남에게도 보인다
  const soon = admin ? [] : keys.filter(unreleasedKey), promo = soon.length ? await adminWorn(soon) : new Set<string>();
  const allUrl = promo.size ? (await characterFiles(true))?.url ?? openUrl : openUrl;
  return Object.fromEntries([...new Set(keys)].flatMap((key) => {
    const id = Number.parseInt(key, 10), job = key.endsWith('j'), url = promo.has(key) ? allUrl : openUrl;
    const worn = seasonOfKey(key), season = worn && url.has(seasonPath(worn, id, 'stand')) ? worn : null;
    const at = (m: 'stand' | 'walk' | 'front' | 'back' | 'backstand' | 'sit' | 'floor' | 'dance', base: (n: number) => string) => url.get(season ? seasonPath(season, id, m) : job ? jobPath(id, m) : base(id));
    const stand = at('stand', imagePath);
    const g = files.roster.find((c) => c.id === id)?.g;
    const grade = g === '희귀' || g === '전설' || g === '유니크' || g === '마스터' ? g : undefined;
    return stand ? [[key, { stand, walk: at('walk', walkPath) ?? stand, front: at('front', frontPath), back: at('back', backPath), backStand: at('backstand', backStandPath), sit: at('sit', sitPath), floor: at('floor', floorPath), dance: at('dance', dancePath), ...(grade && { grade }) }]] : [];
  }));
}

/** 마을 부품 그림 주소. 지금은 모두에게 같은 그림(2026-12-22 크리에이터 스튜디오 공개로 관리자만 받던 그림이 없어졌다). 닫힌 존 그림을 다시 관리자에게만 보낼 때를 위해 admin은 남겨 둔다 */
/** golmok: 골목 마을에 들어갈 수 있는 사람(관리자 · openSpaces)에게만 골목 그림을 보낸다 */
export async function readVillage(golmok = false): Promise<Record<string, string> | null> {
  const url = (await characterFiles())?.url;
  // 펫 그림(GAME-82)은 있으면 같이 보낸다. 없다고 마을을 막지는 않는다
  const out = Object.fromEntries([...VILLAGE_FILES, ...PET_FILES, ...PET_STAGE_FILES, ...PET_RIDE_FILES, ...PET_FLY_FILES].flatMap((n) => { const u = url?.get(`space/${n}.webp`); return u ? [[n, u]] : []; }));
  // 성체 화성 드래곤의 걷기만 발끝과 몸 중심을 맞춘 프레임으로 교체한다.
  for (const name of ['pet-w-mars-3', 'pet-wf-mars-3', 'pet-wb-mars-3', 'pet-ride-mars']) {
    if (out[name]) out[name] = name === 'pet-ride-mars' ? '/media/mars-walk/pet-ride-mars-v2.webp' : `/media/mars-walk/${name}.webp`;
  }
  for (const id of ['mercury', 'venus', 'earth', 'jupiter', 'saturn']) {
    const name = `pet-ride-${id}`;
    if (out[name]) out[name] = `/media/dragon-rides/${name}-v2.webp`;
  }
  for (const n of PET_HATCH_FILES) { const u = url?.get(`space/${n}.mp4`); if (u) out[n] = u; }
  // 오방신수(GAME-188): 저장소가 아니라 앱에 둔 그림
  Object.assign(out, GUARDIAN_FILES, VEHICLE_FILES);
  // 판타지 모험대 그림(2026-12-14 학생 공개): 모두에게 보낸다. 들어갈 수 있는지는 마을 서버가 정한다
  // 오방신수의 집(ghouse, 2026-12-15 사용자 「건물도 오방신수의집에 맞게 변경해줘」): 신수 그림처럼 저장소가 아니라 앱에 둔다
  const fantasy = FANTASY_FILES.map((n) => [n, n.startsWith('npc-')
    ? `/media/fantasy-npcs/${n}.webp` : n === 'ghouse' ? '/media/guardians/house.webp' : url?.get(`space/${n}.webp`)] as const);
  if (fantasy.length && fantasy.every(([, u]) => u)) for (const [n, u] of fantasy) out[n] = u!;
  // 크리에이터 스튜디오(GAME-215, 2026-12-22 학생 공개): 모두에게 보낸다(모두 있을 때만). 들어갈 수 있는지는 마을 서버가 정한다. 바닥은 cground 이름으로 쓴다
  const creator = CREATOR_FILES.map((n) => [n === 'cr-ground' ? 'cground' : n, url?.get(`space/${n}.webp`)] as const);
  if (creator.length && creator.every(([, u]) => u)) for (const [n, u] of creator) out[n] = u!;
  // 골목 마을(GAME-269): 들어갈 수 있는 사람에게만 보낸다(2026-12-23 사용자 「원래 조건을 갖춘 학생만」). 그림은 저장소가 아니라 앱(public/space/golmok)에 있다
  if (golmok) Object.assign(out, golmokArt());
  if (out.alchemy) out.alchemy = '/media/spirit-workshop/building.webp';
  return VILLAGE_FILES.every((n) => out[n]) ? out : null;
}

/** 마을에 들어갈 캐릭터: 정해 둔 대표, 없으면 처음 모은 캐릭터 */
/** n: 모은 캐릭터 수(관리자용 staff 제외, 관리자 가입자 목록과 같은 기준) */
/** pet: 데리고 다니는 드래곤(GAME-82)과 단계(GAME-83, 'mars3'), 없으면 '' */
export async function spaceCharacter(): Promise<{ char: number; costume: string; spaces: string[]; n: number; pet: string } | null> {
  const [h, files, pet] = await Promise.all([readHoldings(), characterFiles(), followingPet()]);
  if (!h) return null;
  const char = h.avatar ?? h.staff[0] ?? h.owned[0];
  // 열린 컬렉션과 짝인 공간만 들어간다. 명단을 못 읽으면 처음부터 열린 컬렉션만
  return char ? { char, costume: h.costumes.find((c) => c.id === char && c.wearing)?.costume ?? '', spaces: openSpaces(files?.roster ?? [], h.owned), n: h.owned.filter((id) => !h.staff.includes(id)).length, pet } : null;
}

/** 데리고 다니는 드래곤. 표가 아직 없거나 읽지 못하면 '' (펫 없이 들어간다) */
async function followingPet(): Promise<string> {
  try {
    // 단계(GAME-83)가 붙은 값: 'mars' 아기 · 'mars3' 성인. stage 칸이 아직 없으면(0031 전) 아기로 읽는다
    const c = await createUserClient({ readOnly: true });
    // 야시장 탈것(GAME-307): 타고 있으면 드래곤 · 신수보다 먼저. 표가 아직 없으면 지나간다
    const v = await c.from('user_rides').select('ride').eq('riding', true).maybeSingle();
    if (!v.error && isVehicle(v.data?.ride)) return v.data.ride;
    // look(GAME-180): 고른 모습 단계. 칸이 아직 없으면(0250 전) 지금 단계로 읽는다
    // 신수(GAME-188): 끝 숫자가 각성 ★. awake_mins 칸이 아직 없으면(202612150001 전) 신수도 없다
    const g = await c.from('user_pets').select('pet, awake_mins').eq('following', true).maybeSingle();
    if (!g.error && isGuardian(g.data?.pet)) return `${g.data.pet}${awakeOf(Number(g.data.awake_mins ?? 0))}`;
    const l = await c.from('user_pets').select('pet, stage, look').eq('following', true).maybeSingle();
    const r = l.error ? await c.from('user_pets').select('pet, stage').eq('following', true).maybeSingle() : l;
    const data: { pet?: string; stage?: number; look?: number | null } | null = r.error ? (await c.from('user_pets').select('pet').eq('following', true).maybeSingle()).data : r.data;
    const stage = Number(data?.stage ?? 0);
    return isPet(data?.pet) ? petTag(data.pet, Math.min(stage, Math.max(0, Number(data.look ?? stage)))) : '';
  } catch {
    return '';
  }
}

/** 첫 알을 아직 열지 않았는가. 기록을 읽지 못하면 false */
export async function eggWaiting(): Promise<boolean> {
  const h = await readHoldings();
  return !!h && !h.signupOpened && h.owned.length === 0;
}

/** 수업 화면 아래를 걷는 내 캐릭터(대표, 입은 의상 그대로). 없으면 null */
export async function readStroll(admin = false): Promise<{ name: string; stand: string; walk: string; held: string } | null> {
  const [me, files] = await Promise.all([spaceCharacter(), characterFiles(admin)]);
  const name = files?.roster.find((c) => c.id === me?.char)?.name;
  if (!me || !name) return null;
  const key = lookKey(me.char, me.costume), look = (await readLooks([key], admin))[key];
  const season = seasonOfKey(key);
  const held = files?.url.get(season ? seasonPath(season, me.char, 'held') : me.costume === JOB ? jobPath(me.char, 'held') : heldPath(me.char));
  return look ? { name, stand: look.stand, walk: look.walk, held: held ?? look.stand } : null;
}

/** 의상 한 벌. 아직 얻지 못했으면 그림 없이 얻는 방법(how)만 */
export interface ClosetOutfit { costume: string; name: string; image?: string; how?: string }
/** 마을에서 고를 수 있는 내 캐릭터 하나. wearing: 지금 입은 의상(없으면 '') */
export interface ClosetItem { id: number; name: string; col: string; image: string; outfits: ClosetOutfit[]; wearing: string; /** 나이 · 성별 · 직업 · MBTI(내 모습 바꾸기에서 보인다) */ age: string; job: string; mbti: string;
  /** 소개 카드(2026-12-03 사용자 「보유 캐릭터 목록에서 바로 소개 카드」): 이야기·얻는 법과 소개 영상·컬렉션 배경 */ card: Character; video?: string; bg: string }

/** 내가 모은 캐릭터와 의상(안 모은 캐릭터는 보내지 않는다). 직업 의상은 관리자가 바로 입는다. 읽지 못하면 null */
export async function readCloset(admin: boolean): Promise<ClosetItem[] | null> {
  const [h, files] = await Promise.all([readHoldings(), characterFiles(admin)]);
  if (!h || !files) return null;
  return files.roster.flatMap((c) => {
    const image = files.url.get(imagePath(c.id));
    // 관리자는 마을에서 모든 캐릭터를 입어 볼 수 있다(2026-12-02 사용자 요청: 테스트용)
    if (!image || (!admin && !h.owned.includes(c.id))) return [];
    const outfits: ClosetOutfit[] = [
      ...SEASONS.map((s) => ({ costume: s.costume, ids: s.ids, path: seasonPath(s.costume, c.id, 'stand') })),
      { costume: JOB, ids: JOB_IDS, path: jobPath(c.id) },
    ].flatMap(({ costume, ids, path }) => {
      const picture = files.url.get(path), { name, icon, how } = COSTUMES[costume];
      if (!ids.includes(c.id) || !picture) return [];
      const got = h.costumes.some((x) => x.id === c.id && x.costume === costume) || admin;
      return [{ costume, name: `${icon} ${name}`, ...(got ? { image: picture } : { how }) }];
    });
    const worn = h.costumes.find((x) => x.id === c.id && x.wearing)?.costume ?? '';
    return [{ id: c.id, name: c.name, col: c.col, image, outfits, wearing: outfits.some((o) => o.image && o.costume === worn) ? worn : '', age: c.age, job: c.job, mbti: c.mbti,
      card: c, video: VIDEO_IDS.includes(c.id) ? files.url.get(videoPath(c.id)) : undefined, bg: files.url.get(bgPath(COLLECTIONS.find((x) => x.name === c.col)?.bg ?? '')) ?? '' }];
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

/** 내 팀 번호와 팀장 여부(GAME-190 팀장이 잠근 팀 방에 팀원이 드나들기). 팀이 없거나 못 읽으면 null — 입장은 막지 않는다
 *  name: 팀 이름(CLS-105b 강사 화면 팀 채팅 머리표). 못 읽으면 없다 */
export async function myTeamTag(): Promise<{ id: string; lead: boolean; name?: string } | null> {
  const client = await createUserClient();
  const { data, error } = await client.rpc('my_team_tag');
  const t = data as { id?: unknown; lead?: unknown } | null;
  if (error || !t || typeof t.id !== 'string') return null;
  const state = await client.rpc('classflow_team', { p_action: 'state', p_target: null, p_invite: null }).then((r) => r, () => null);
  const name = (state?.data as { team?: { name?: unknown } | null } | null)?.team?.name;
  return { id: t.id, lead: t.lead === true, ...(typeof name === 'string' && name.trim() ? { name: name.trim().slice(0, 30) } : {}) };
}

/** 실시간 서버 입장권. 계정 번호는 풀 수 없는 값으로 바꿔 넣는다. 수업 채팅 입장권과 섞어 쓸 수 없다 */
/** wing: 단 날개(2026-12-14 학생 공개). 날개를 달면 드래곤은 데리고 다니지 않는다(pet '') */
/** 내가 수강생 · 운영진인 과정(CLS-105c 팀 채팅 운영진 열람). DB 함수 my_course_tags가 아직 없거나 못 읽으면 null — 입장은 막지 않는다 */
export async function myCourseTags(): Promise<{ staff: string[]; student: string[] } | null> {
  const { data, error } = await (await createUserClient()).rpc('my_course_tags');
  const t = data as { staff?: unknown; student?: unknown } | null;
  const ids = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && /^[0-9a-f-]{36}$/i.test(x)).slice(0, 30) : []);
  return !error && t ? { staff: ids(t.staff), student: ids(t.student) } : null;
}

export function spaceTicket(secret: string, p: { userId: string; name: string; char: number; costume: string; spaces: string[]; admin: boolean; lv?: number; n?: number; pet?: string; wing?: string; /** 얼굴 꾸미기(GAME-244) `id:x:y:s:r,…`. 없으면 '' */ deco?: string; team?: { id: string; lead: boolean; name?: string } | null; /** CLS-105c 내가 수강생 · 운영진인 과정 번호(my_course_tags) */ courses?: { staff: string[]; student: string[] } | null; /** 칭호 열쇠(GAME-213, lib/space/titles.ts) */ title?: string; /** 사는 집의 가장 높은 등급 1~5(GAME-211 이름표 집 표시) */ home?: number }): string {
  const id = createHash('sha256').update(`${secret}:space:${p.userId}`).digest('hex');
  const courseTag = (c: string) => createHash('sha256').update(`${secret}:course:${c}`).digest('hex').slice(0, 16);
  const data = Buffer.from(JSON.stringify({ id, name: p.name, char: p.char, costume: p.costume, spaces: p.spaces, admin: p.admin, ...(p.title ? { title: p.title } : {}), ...(p.home ? { home: p.home } : {}), lv: p.lv, n: p.n, ...(p.deco ? { deco: p.deco } : {}), ...(p.wing ? { wing: p.wing } : p.pet ? { pet: p.pet } : {}), ...(p.team ? { team: createHash('sha256').update(`${secret}:team:${p.team.id}`).digest('hex').slice(0, 16), lead: p.team.lead, ...(p.team.name ? { tname: p.team.name.replace(/[\u0000-\u001f\u007f]/g, ' ') } : {}) } : {}), ...(p.courses?.student.length ? { crs: p.courses.student.slice(0, 30).map(courseTag) } : {}), ...(p.courses?.staff.length ? { ops: p.courses.staff.slice(0, 30).map(courseTag) } : {}), exp: Date.now() + 8 * 60 * 60 * 1000 })).toString('base64url');
  return `${data}.${createHmac('sha256', secret).update(`space:${data}`).digest('base64url')}`;
}
