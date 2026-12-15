import 'server-only';
import { createUserClient } from '@/lib/supabase/server';
import { PET_FILES, PET_HATCH_FILES, PET_FLY_FILES, PET_RIDE_FILES, PET_STAGE_FILES } from '@/lib/space/pets';
import { DANCE_IDS, dancePath, COLLECTIONS, EGG_FILES, LAST_ID, FRONT_BACK_IDS, JOB_IDS, SIT_IDS, VIDEO_IDS, MOTIONS, SEASONS, liveSeasons, backPath, backStandPath, bgPath, seasonPath, floorPath, frontPath, heldPath, imagePath, jobPath, parseRoster, sitPath, videoPath, walkPath, type Character } from './model';

const BUCKET = 'characters';
const TTL = 60 * 60 * 6;
const KEEP = 60 * 60 * 2 * 1000;
export const VILLAGE_FILES = ['library', 'office', 'officeroom', 'odesk', 'ochair', 'bossdesk', 'pantry', 'meettable', 'tv', 'gate', 'printer', 'lockers', 'sofa', 'odesk2', 'partition', 'ctable', 'wboard', 'roulette', 'cabinet', 'orug', 'cafe', 'liveroom', 'hall', 'stage', 'tree', 'poplar', 'hedge', 'flowers', 'lamp', 'bench', 'table2', 'cafechair', 'kiosk', 'fountain', 'pond', 'board', 'arch', 'desk2', 'chair', 'planter', 'sign', 'mat', 'xmastree', 'snowman', 'gifts', 'xmaslamp', 'npc-wood', 'npc-pudding', 'npc-chageun', 'npc-latte', 'npc-bibi', 'npc-sikppang', 'npc-ceo', 'npc-head', 'npc-manager', 'npc-assistant', 'npc-senior', 'npc-intern', 'bot', 'bot-caught', 'mailbox', 'ground-stone', 'ground-grass', 'ground-deck',
  // 중세 왕국(GAME-81): 업로드 뒤에 넣는다
  'mground', 'castle', 'mlibrary', 'tavern', 'nest', 'cottage', 'windmill', 'stall', 'marchgate', 'dfountain', 'dummy', 'target', 'rack', 'mlantern', 'flowerbox', 'barrels', 'banner',
  'mdesk', 'mchair', 'mstool', 'mtable', 'mbench', 'throne', 'sbench', 'lbench', 'npc-archmage', 'npc-scholar', 'npc-knight', 'npc-alchemist', 'npc-librarian', 'npc-apprentice',
  // 왕좌의 왕 머리 위 왕관(GAME-84, 2026-12-04 「왕이 된 사람 머리 위에 왕관도 얹어달라고」)
  'kingcrown',
  // 마을 사진관(GAME-93, 2026-12-05)
  'gallery',
  // 오늘의 의뢰판(2026-12-06, 자습관 왼쪽 가판대 자리): 업로드 뒤에 배포
  'questboard'];
/** 판타지 모험대 존(2026-12-06). 테스트가 끝날 때까지 관리자에게만 보낸다. 없어도 마을은 열린다 */
export const FANTASY_FILES = ['fground', 'guild', 'startower', 'alchemy', 'fshop', 'cliff', 'cave', 'treearch', 'fcottage', 'ghouse', 'qboard', 'campfire', 'campfire2', 'campfire3', 'campfire4', 'ftree', 'bigmush', 'flantern', 'ferns', 'logbridge', 'stringpole',
  'gtable', 'sdesk', 'fchair', 'mushstool', 'stump', 'logbench', 'owlchair', 'stbench',
  'npc-owlmaster', 'npc-owlclerk', 'npc-foxmerchant', 'npc-foxmage', 'npc-rabbitscout', 'npc-rabbithealer'];

export interface Files { roster: Character[]; url: Map<string, string> }
let saved: { at: number; files: Promise<Files | null> } | null = null;
/** 공개 전 계절 의상(붉은 양은 2027-01-01 0시 전)을 뺀 주소. 공개 상태가 바뀌면 다시 만든다 */
const views = new WeakMap<Files, { live: string; view: Files }>();
function released(f: Files): Files {
  const hidden = SEASONS.filter((s) => !liveSeasons().includes(s)).map((s) => `${s.costume}/`), live = hidden.join(',');
  const got = views.get(f);
  if (got && got.live === live) return got.view;
  const view = hidden.length ? { roster: f.roster, url: new Map([...f.url].filter(([p]) => !hidden.some((h) => p.startsWith(h)))) } : f;
  views.set(f, { live, view });
  return view;
}

// 명단과 그림 주소는 모두에게 같으므로 서버가 2시간 동안 들고 쓴다(화면마다 DB를 여러 번 오가지 않게).
// 반드시 볼 수 있는 사람인지 확인한 뒤에 부른다. 무엇을 브라우저로 보낼지는 부르는 쪽이 고른다.
// admin이 아니면 공개 전 계절 의상 그림 주소는 빠진다(2026-12-07 사용자 「1월에 공개, 그전엔 절대 비공개」 + 「나는 입어볼 수 있게」)
export function characterFiles(admin = false): Promise<Files | null> {
  return allFiles().then((f) => (f && !admin ? released(f) : f));
}

function allFiles(): Promise<Files | null> {
  if (saved && Date.now() - saved.at < KEEP) return saved.files;
  const files = load();
  const entry = { at: Date.now(), files };
  saved = entry;
  // 실패는 기억하지 않는다
  files.then((f) => { if (!f && saved === entry) saved = null; });
  return files;
}

async function load(): Promise<Files | null> {
  try {
    const bucket = (await createUserClient({ readOnly: true })).storage.from(BUCKET);
    const all = Array.from({ length: LAST_ID }, (_, i) => i + 1);
    const paths = [
      ...all.flatMap((id) => [imagePath(id), heldPath(id), walkPath(id)]),
      ...FRONT_BACK_IDS.flatMap((id) => [frontPath(id), backPath(id), backStandPath(id)]),
      ...SEASONS.flatMap((s) => s.ids.flatMap((id) => MOTIONS.map((m) => seasonPath(s.costume, id, m)))),
      ...SIT_IDS.map(sitPath), ...SIT_IDS.map(floorPath),
      ...JOB_IDS.flatMap((id) => MOTIONS.map((m) => jobPath(id, m))), ...DANCE_IDS.map(dancePath), ...VIDEO_IDS.map(videoPath), ...COLLECTIONS.map((c) => bgPath(c.bg)), EGG_FILES.egg, EGG_FILES.hatch,
      ...VILLAGE_FILES.map((n) => `space/${n}.webp`), ...FANTASY_FILES.map((n) => `space/${n}.webp`),
      // 아기 드래곤 펫(GAME-82): 없어도 마을은 열린다
      ...[...PET_FILES, ...PET_STAGE_FILES, ...PET_RIDE_FILES, ...PET_FLY_FILES].map((n) => `space/${n}.webp`), ...PET_HATCH_FILES.map((n) => `space/${n}.mp4`),
    ];
    // 한 번에 1000개를 넘게 서명하면 저장소가 거절한다(직업 의상 1~100 연결로 1200개를 넘김). 500개씩 나눠 받는다
    const chunks = Array.from({ length: Math.ceil(paths.length / 500) }, (_, i) => paths.slice(i * 500, i * 500 + 500));
    const [file, ...signed] = await Promise.all([bucket.download('roster.json'), ...chunks.map((c) => bucket.createSignedUrls(c, TTL))]);
    const failed = signed.find((s) => s.error);
    if (failed) throw failed.error;
    const data = signed.flatMap((s) => s.data ?? []);
    const roster = file.data && parseRoster(await file.data.text());
    if (!roster) return null;
    const url = new Map<string, string>();
    for (const d of data ?? []) if (d.path && d.signedUrl) url.set(d.path, d.signedUrl);
    return url.size ? { roster, url } : null;
  } catch (e) {
    console.error('[characters]', e);
    return null;
  }
}
