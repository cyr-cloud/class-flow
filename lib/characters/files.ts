import 'server-only';
import { unstable_cache } from 'next/cache';
import { createUserClient } from '@/lib/supabase/server';
import { PET_FILES, PET_HATCH_FILES, PET_FLY_FILES, PET_RIDE_FILES, PET_STAGE_FILES } from '@/lib/space/pets';
import { SIGN_KEEP, SIGN_TTL, stableSigned, type Pair, type Shared } from './signed';
import { HIDDEN_IDS, DANCE_IDS, dancePath, SKILL_POSES, skillPath, COLLECTIONS, EGG_FILES, LAST_ID, FRONT_BACK_IDS, JOB_IDS, SIT_IDS, VIDEO_IDS, MOTIONS, SEASONS, liveSeasons, backPath, backStandPath, bgPath, seasonPath, floorPath, frontPath, heldPath, imagePath, jobPath, parseRoster, sitPath, videoPath, walkPath, type Character } from './model';

const BUCKET = 'characters';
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
/** 크리에이터 스튜디오 존 그림(GAME-215). 바닥(cr-ground)과 부품. 모두 있을 때만 관리자 화면에 보낸다 */
export const CREATOR_FILES = ['cr-ground', 'cr-flower', 'cr-easel', 'cr-gallery', 'cr-bench', 'cr-plant', 'cr-editdesk', 'cr-lamp', 'cr-cork', 'cr-screen', 'cr-backdrop', 'cr-shelf2', 'cr-camera', 'cr-dchair', 'cr-drawer', 'cr-pddesk', 'cr-white', 'cr-foam', 'cr-softbox', 'cr-cabinet', 'cr-armchair', 'cr-rack', 'cr-vanity', 'cr-mic', 'cr-mixer', 'cr-table', 'cr-mdesk', 'cr-archl', 'cr-stage2', 'cr-staff-ad-run-side', 'cr-staff-ad-run-front', 'cr-staff-ad-run-back', 'cr-staff-ad-walk-side', 'cr-staff-ad-walk-front', 'cr-staff-ad-walk-back', 'cr-staff-fm-run-side', 'cr-staff-fm-run-front', 'cr-staff-fm-run-back', 'cr-staff-fm-walk-side', 'cr-staff-fm-walk-front', 'cr-staff-fm-walk-back', 'cr-staff-snd-run-side', 'cr-staff-snd-run-front', 'cr-staff-snd-run-back', 'cr-staff-snd-walk-side', 'cr-staff-snd-walk-front', 'cr-staff-snd-walk-back', 'cr-pd',
  // 맞으면 주저앉는 표정(GAME-248)
  'cr-staff-ad-hit-cry', 'cr-staff-ad-hit-wow', 'cr-staff-ad-hit-x', 'cr-staff-fm-hit-cry', 'cr-staff-fm-hit-wow', 'cr-staff-fm-hit-x', 'cr-staff-snd-hit-cry', 'cr-staff-snd-hit-wow', 'cr-staff-snd-hit-x'];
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
  // 공개 전 컬렉션(조선 시대): 명단과 그림 주소를 모두 뺀다
  const closed = COLLECTIONS.filter((c) => c.hidden), secret = new Set(closed.map((c) => bgPath(c.bg)));
  const isClosed = (p: string) => secret.has(p) || HIDDEN_IDS.includes(Number(/^(?!space\/).*\/(\d{3})\.(?:webp|mp4)$/.exec(p)?.[1]));
  const view = { roster: f.roster.filter((c) => !closed.some((x) => x.name === c.col)), url: new Map([...f.url].filter(([p]) => !hidden.some((h) => p.startsWith(h)) && !isClosed(p))) };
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
      ...JOB_IDS.flatMap((id) => MOTIONS.map((m) => jobPath(id, m))), ...DANCE_IDS.map(dancePath), ...Object.entries(SKILL_POSES).flatMap(([id, looks]) => looks.map((c) => skillPath(Number(id), c))), ...VIDEO_IDS.map(videoPath), ...COLLECTIONS.map((c) => bgPath(c.bg)), EGG_FILES.egg, EGG_FILES.hatch,
      ...VILLAGE_FILES.map((n) => `space/${n}.webp`), ...FANTASY_FILES.map((n) => `space/${n}.webp`), ...CREATOR_FILES.map((n) => `space/${n}.webp`),
      // 아기 드래곤 펫(GAME-82): 없어도 마을은 열린다
      ...[...PET_FILES, ...PET_STAGE_FILES, ...PET_RIDE_FILES, ...PET_FLY_FILES].map((n) => `space/${n}.webp`), ...PET_HATCH_FILES.map((n) => `space/${n}.mp4`),
    ];
    // 주소는 묶음으로 나눠 모든 서버가 같이 쓰는 저장소(Next 데이터 캐시)에 6일 두고, 주소 자체는 8일 산다(PERF-01).
    // 예전에는 서버마다 2시간마다 새 주소를 만들어 브라우저가 같은 그림을 매번 다시 받았다(Supabase 전송량 초과).
    // 한 묶음은 100개 안팎이라 「한 번에 1000개 넘게 서명하면 거절」에 걸리지 않는다
    const sign = async (group: string[]): Promise<Pair[]> => {
      const { data, error } = await bucket.createSignedUrls(group, SIGN_TTL);
      if (error) throw error;
      // 저장소에 아직 없는 그림은 빠진 채로 돌려준다(없어도 마을은 열린다). 나중에 올라오면 stableSigned가 빠진 것만 다시 서명한다
      return (data ?? []).flatMap((d): Pair[] => (d.path && d.signedUrl ? [[d.path, d.signedUrl]] : []));
    };
    const shared: Shared = (key, make) => unstable_cache(make, ['character-files', ...key], { revalidate: SIGN_KEEP })();
    // 공개 전 명단은 다른 파일에 둔다. 아직 없어도 마을과 옷장은 그대로 열린다
    const [file, extra, pairs] = await Promise.all([bucket.download('roster.json'), bucket.download('roster-joseon.json'), stableSigned(paths, sign, shared)]);
    const base = file.data && parseRoster(await file.data.text());
    if (!base) return null;
    const more = (extra.data && parseRoster(await extra.data.text())) || [], has = new Set(pairs.map(([p]) => p));
    const roster = [...base, ...more.filter((c) => !base.some((b) => b.id === c.id) && [imagePath(c.id), heldPath(c.id), walkPath(c.id)].every((p) => has.has(p)))];
    const url = new Map<string, string>(pairs);
    return url.size ? { roster, url } : null;
  } catch (e) {
    console.error('[characters]', e);
    return null;
  }
}
