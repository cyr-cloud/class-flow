import { guardianOf, isGuardian, type GuardianId } from './guardians.ts';
import { isVehicle, vehicleImage, vehicleOf, type VehicleId } from './vehicles.ts';

// 아기 드래곤 펫 (GAME-82, 2026-12-03 사용자 「아기 드래곤 만들어봐, 다 다르게 생긴애로」「수금지화목토」「6종」
// 「여기서 팔면 되겠다」(용 둥지)「펫이기 때문에 캐릭터보다 훨 작아야 함」, 랜덤 알 · 바로 부화).
// 용 둥지에서 발자국으로 알을 사면 아직 없는 드래곤 중 하나가 같은 확률로 바로 깨어난다. 값·뽑기는 DB 함수(buy_dragon_egg)가 정한다.

export const PETS = [
  { id: 'mercury', name: '은방울', kind: '수성 드래곤', about: '가장 작고 날쌘 은빛 드래곤' },
  { id: 'venus', name: '솜사탕', kind: '금성 드래곤', about: '복슬복슬 구름 갈기, 하트 날개' },
  { id: 'earth', name: '새싹이', kind: '지구 드래곤', about: '이끼 등딱지에 꽃이 핀 거북 드래곤' },
  { id: 'mars', name: '불꽃이', kind: '화성 드래곤', about: '꼬리 끝에 불꽃이 타는 용감한 드래곤' },
  { id: 'jupiter', name: '통통이', kind: '목성 드래곤', about: '줄무늬 배가 통통한 가장 큰 드래곤' },
  { id: 'saturn', name: '링링이', kind: '토성 드래곤', about: '빛나는 고리를 두른 우아한 드래곤' },
] as const;
export type PetId = (typeof PETS)[number]['id'];
export const PET_IDS: readonly string[] = PETS.map((p) => p.id);
export const isPet = (v: unknown): v is PetId => typeof v === 'string' && PET_IDS.includes(v);
export const petName = (id: string) => PETS.find((p) => p.id === id)?.name ?? guardianOf(id)?.name ?? vehicleOf(id)?.name ?? '드래곤';
/** 작은 종류 이름(「화성 드래곤」). 이름은 귀엽게, 종류는 작게 (2026-12-03 사용자 「펫 이름이 너무 귀엽지가 않아」) */
export const petKind = (id: string) => PETS.find((p) => p.id === id)?.kind ?? '드래곤';

/** 알 하나 값(발자국). DB(buy_dragon_egg)와 같아야 한다 */
export const EGG_PRICE = 1500;

/** 동작 그림: stand 서기 · w 옆 걷기 · wf 앞 · wb 뒤 · bs 멈춘 뒷모습 · sit 앉기 · held 집기. 저장소 space/pet-<동작>-<id>.webp
 *  bs(GAME-164, 2026-12-11 사용자 「드래곤도 같이 뒷모습」): 뒤로 걷기 4장 중 발이 고르게 닿은 장. 주인이 뒤로 걷다 멈추면 같이 뒷모습으로 선다 */
export const PET_MOTIONS = ['stand', 'w', 'wf', 'wb', 'bs', 'sit', 'held'] as const;
export type PetMotion = (typeof PET_MOTIONS)[number];
/** 단계(0 아기)의 그림 이름. 1~3단계는 끝에 -<단계>가 붙는다(pet-w-mars-3) */
export const petFile = (m: PetMotion | 'puff', id: string, stage = 0) => `pet-${m}-${id}${stage ? `-${stage}` : ''}`;
/** 알 그림: 0 그대로 · 1 금 감 · 2 깨짐 */
export const PET_EGG_FILES = ['pet-egg-0', 'pet-egg-1', 'pet-egg-2'] as const;
export const PET_FILES = [...PET_EGG_FILES, ...PETS.flatMap((p) => PET_MOTIONS.map((m) => petFile(m, p.id)))];
/** 부화 영상(힉스필드 Kling 3.0, 알 → 드래곤 5초, 2026-12-03 사용자 「알 깨지는 건 영상으로」). 저장소 space/pet-hatch-<id>.mp4 */
export const petHatch = (id: string) => `pet-hatch-${id}`;
export const PET_HATCH_FILES = PETS.map((p) => petHatch(p.id));

/** 진화 단계(GAME-83, 2026-12-03 사용자 「아기 - 꼬마 - 청소년 - 성인」「영양제를 사서 멕이면 펫이 진화」「영양제는 100발자국 정도」
 * 「성인이 되면 드래곤을 타고 다닐 수 있게, 드래곤 위에 캐릭터가 앉아 있도록」). DB feed_pet과 같아야 한다 */
export const PET_STAGES = ['아기', '꼬마', '청소년', '성인', '비행'] as const;
/** 영양제로 자랄 수 있는 끝 단계. 2026-12-09 GAME-141 「한단계 더 추가해줘 드래곤, 날아다닐수있게」 → 성인에게 한 번 더 먹이면 4 비행 */
export const MAX_STAGE = PET_STAGES.length - 1;
/** 탈 수 있는 단계(성인 이상). 비행 단계도 걸을 때·옆에 있을 때는 성인 그림·크기를 쓴다 */
export const ADULT_STAGE = 3;
/** 타고 날 수 있는 단계. 날면 장애물을 모두 지나간다(마을 구역 밖으로는 못 나간다) */
export const FLY_STAGE = 4;
export const FEED_PRICE = 500;
/** 마을에서 펫 폭(px). 아기는 캐릭터의 1/3쯤, 성인은 캐릭터가 올라탈 만큼 */
/** 탈 때 폭(안장 그림이 아직 없을 때). 안장 그림이 있으면 드래곤마다 RIDE_SEAT.w */
export const RIDE_WIDTH = 300;
/** 가만히 있을 때 뿜는 것(2026-12-03 사용자 「불드래곤은 가만 있을 때 불 뿜는 거, 물드래곤은 물 뿜는 거」). 그림 pet-puff-<id>[-단계] */
export const PET_PUFF: Record<string, string> = { mars: '불', mercury: '물', venus: '하트 구름', earth: '꽃잎', jupiter: '번개', saturn: '별가루' };
/** 1~3단계 그림과 뿜기 그림. 아직 없으면 아래 단계 그림을 쓴다 */
export const PET_STAGE_FILES = PETS.flatMap((p) => [0, 1, 2, 3].flatMap((st) => [...(st ? PET_MOTIONS.map((m) => petFile(m, p.id, st)) : []), petFile('puff', p.id, st)]));
/** 탈 때 그림(2026-12-04 사용자 「드래곤을 아예 앞모습을 없애고 … 살짝 사선으로 옆모습」「드래곤 위에 안장도 추가」「사선이랑 90도 좀 차이나게」).
 * 성인만: 안장 단 사선 모습 걷기(pet-ride-<id>)·서기(pet-ridestand-<id>). 탈 때는 위·아래로 가도 앞·뒤 모습을 쓰지 않는다 */
export const rideFile = (id: string, still = false) => `pet-${still ? 'ridestand' : 'ride'}-${id}`;
export const PET_RIDE_FILES = PETS.flatMap((p) => [rideFile(p.id), rideFile(p.id, true)]);
/** 날 때 그림(GAME-141): 날개 편 사선 모습 날갯짓(pet-fly-<id>)·떠 있기(pet-flystand-<id>). 칸 840x540(탈 때 480칸보다 폭 1.75배·높이 1.125배).
 * 처음엔 840x480이라 날갯짓하며 뿔이 칸 위에서 잘렸다(2026-12-09 「뿔도 잘려보여」「다위로 공간 넓혀야할듯」) */
export const flyFile = (id: string, still = false) => `pet-${still ? 'flystand' : 'fly'}-${id}`;
export const PET_FLY_FILES = PETS.flatMap((p) => [flyFile(p.id), flyFile(p.id, true)]);
export const FLY_CANVAS = 840 / 540;
/** 날 그림 칸 높이 / 탈 그림 칸 높이: 같은 배율로 그리면 탈 때와 같은 크기 */
export const FLY_TALL = 540 / 480;
/** 날 때 그림 배율. 1.15로 키워 봤다가 사용자가 「크기는 맞네」(지금 크기 그대로)라고 해서 1로 둔다(2026-12-09) */
export const FLY_SCALE = 1;
/** 날 때 안장 자리(날 그림 840x540 기준 비율). 솜사탕·통통이는 사용자 말대로 재어 둔 자리보다 조금 위로. generated/characters/pet/site/fly/seats.json */
// 사용자가 후보 그림(generated/characters/pet/flypick.py)에서 고른 자리: 모두 3번(조금 위), 링링이는 오른쪽으로 조금(2026-12-09 「다 3정도가 적당한데 링링이는 오른쪽으로 좀만 이동」)
export const FLY_SEAT: Record<string, { x: number; y: number }> = {
  mercury: { x: 0.45, y: 0.35 }, venus: { x: 0.445, y: 0.385 }, earth: { x: 0.485, y: 0.35 },
  mars: { x: 0.4, y: 0.37 }, jupiter: { x: 0.426, y: 0.31 }, saturn: { x: 0.485, y: 0.375 },
};
/** 움직이는 그림 장마다 안장이 서 있는 그림(ridestand·flystand)보다 얼마나 옮겨 가는지(칸 폭·높이 비율, 오른쪽을 볼 때).
 * 걷기·날갯짓 그림 안에서 안장이 오르내리는데 캐릭터는 그대로라 떨어져 보였다(2026-12-10 「캐릭터가 드래곤이랑 떨어지는 경우가 발생함」).
 * 서 있는 그림의 안장 무늬를 장마다 찾아 잰 값. 솜사탕 날기는 서 있는 그림과 자세가 달라 눈으로 잰 값 */
export const RIDE_STEPS: Record<string, [number, number][]> = {
  mercury: [[-0.0354, 0.0084], [0, 0], [0.0104, -0.0166], [0, 0]],
  venus: [[-0.0396, -0.0188], [0, 0], [0, 0], [0, 0]],
  earth: [[-0.0104, 0.0062], [0, 0], [-0.0104, -0.0063], [0, 0]],
  mars: [[-0.0063, -0.0042], [0, 0], [-0.0063, -0.0125], [0, 0]],
  jupiter: [[-0.0167, 0], [0, 0], [0.0083, -0.0021], [0, 0]],
  saturn: [[-0.0146, -0.0458], [0, 0], [-0.0083, -0.0438], [0, 0]],
  // 오방신수(GAME-188, 2026-12-15 사용자 「걸어갈 땐 캐릭터가 그대로 있으니 위치가 안 맞아」): 걷는 그림은 서 있는 그림보다 몸이 높고 안장이 장마다 옮겨 간다
  cheongryong: [[0, -0.0417], [-0.0083, -0.0667], [0.0021, -0.0521], [-0.0083, -0.0667]],
  jujak: [[0.0437, -0.0271], [-0.0396, -0.0271], [0.0187, -0.0271], [-0.0396, -0.0271]],
  baekho: [[0.0125, -0.0354], [-0.0167, -0.0396], [0.0146, -0.0417], [-0.0167, -0.0396]],
  hyeonmu: [[0.0063, -0.0125], [-0.0208, -0.0292], [0.0063, -0.0292], [-0.0208, -0.0292]],
  hwangryong: [[0.0104, 0.0021], [-0.0104, -0.0042], [0.0104, -0.0125], [-0.0104, -0.0104]],
};
export const FLY_STEPS: Record<string, [number, number][]> = {
  mercury: [[0.0298, 0.1037], [-0.0024, 0.0741], [0.0226, 0], [-0.0024, 0.0741]],
  venus: [[0.0107, 0.05], [0, 0.0407], [0.0179, -0.0093], [0, 0.0407]],
  earth: [[0.006, 0.0778], [0.0012, 0.0796], [0.0012, 0], [0.0012, 0.0796]],
  mars: [[0.0798, 0.1093], [0.0036, 0.0796], [0.0524, 0.0019], [0.0036, 0.0796]],
  jupiter: [[0.0417, 0.1093], [-0.0036, 0.0981], [0.0405, 0], [-0.0036, 0.0981]],
  saturn: [[0, 0], [0, 0], [0, 0], [0, 0]],
};
/** 날갯짓 장마다 드래곤 몸(머리·몸통)이 떠 있기 그림(flystand)보다 얼마나 옮겨 가는지(칸 폭·높이 비율, 오른쪽을 볼 때).
 * 날 때 그림을 이만큼 반대로 옮겨 몸을 제자리에 두고, 탄 캐릭터는 안장과 몸의 차이(FLY_STEPS - FLY_BODY)만 따라간다.
 * 링링이만 몸이 안 움직여 부드럽고 다른 드래곤은 위아래·옆으로 흔들렸다(2026-12-10 「화속성 드래곤은 아직도 파닥거리는데」 「비너스도 옆으로 흔들린다는데」).
 * 몸통 가운데 띠를 떠 있기 그림과 맞대어(교차 상관) 잰 값. 솜사탕은 안장도 이 값을 쓴다 */
export const FLY_BODY: Record<string, [number, number][]> = {
  mercury: [[0.0286, 0.0926], [0, 0.0722], [0.0214, 0], [0, 0.0722]],
  venus: [[0.0107, 0.05], [0, 0.0407], [0.0179, -0.0093], [0, 0.0407]],
  earth: [[0.0048, 0.0796], [0, 0.0796], [0.0012, 0], [0, 0.0796]],
  mars: [[0.0488, 0.1], [0, 0.087], [0.05, 0.0037], [0, 0.087]],
  jupiter: [[0.0417, 0.1074], [-0.0012, 0.0963], [0.0393, 0], [-0.0012, 0.0963]],
  saturn: [[0, 0], [0, 0], [0, 0], [0, 0]],
};
/** 안장 자리(탈 때 그림 480칸 기준 비율, 오른쪽을 볼 때)와 탈 때 드래곤 폭(px). 캐릭터 앉은 그림의 밑이 안장에 오게 올린다.
 * 폭은 드래곤마다 다르다: 사선 모습에서 몸이 좁은 드래곤(솜사탕 등)은 더 크게(2026-12-04 사용자 「베누스는 너무 좁아보이는데? 그냥 드래곤을 더 크게」) */
export const RIDE_SEAT: Record<string, { x: number; y: number; w: number }> = {
  mercury: { x: 0.45, y: 0.43, w: 380 },
  venus: { x: 0.47, y: 0.42, w: 400 }, // 2026-12-07 은방울처럼 45도쯤 사선으로 다시 그림(「솜사탕 성인이 약간 어색…」「너무 90도」「조금더 위로 올려야겠다 캐릭터」)
  earth: { x: 0.45, y: 0.39, w: 360 },
  mars: { x: 0.41, y: 0.44, w: 340 },
  jupiter: { x: 0.49, y: 0.36, w: 340 },
  saturn: { x: 0.44, y: 0.43, w: 380 },
  // 오방신수(GAME-188, 2026-12-15): 탈 때 그림 서기(pet-ridestand)에서 안장 윗면 가운데를 잰 값. 덩치가 커서 드래곤보다 조금 크게
  cheongryong: { x: 0.47, y: 0.45, w: 400 },
  jujak: { x: 0.46, y: 0.38, w: 400 },
  baekho: { x: 0.37, y: 0.40, w: 400 },
  hyeonmu: { x: 0.46, y: 0.29, w: 420 },
  hwangryong: { x: 0.424, y: 0.415, w: 400 },
  // 야시장 탈것(GAME-307). 2027-01-01 「위치가 좀더 밑으로 앉아야할듯」: 발이 아니라 엉덩이가 방석에 닿게 내림
  bungeo: { x: 0.4, y: 0.485, w: 245 },
  cloud: { x: 0.52, y: 0.535, w: 245 },
  scooter: { x: 0.41, y: 0.46, w: 240 },
};
/** 탈 때 부딪힘 판정 반폭(px): 드래곤 몸통(그림 폭의 약 56%)의 절반. 그림 양 끝(꼬리·날개 끝)은 겹쳐도 된다 */
export const rideHalf = (id: string) => Math.round((RIDE_SEAT[id]?.w ?? RIDE_WIDTH) * 0.28);
/** 뿜기 그림을 서 있는 그림 키에 맞추는 배율(키 비율, 그림 밑 96% 기준). 뿜기 그림이 몇몇은 더 작게 그려져서
 * 가만히 있다 뿜을 때 갑자기 작아 보였다(2026-12-09 사용자 「앉아서 하품하는 이미지에서 갑자기 크기가 작아져」). 키 = 단계(0~3) */
export const PUFF_SCALE: Record<string, number> = {
  'mercury-3': 1.09, 'venus-3': 1.14, 'mars-3': 1.17, 'jupiter-0': 1.18, 'jupiter-1': 1.2, 'jupiter-2': 1.04, 'jupiter-3': 1.04, 'saturn-0': 1.13,
};
export const puffScale = (id: string, stage: number) => PUFF_SCALE[`${id}-${Math.min(stage, ADULT_STAGE)}`] ?? 1;
/** 옆에 있을 때 단계별 폭(px). 아기 64에서 성인(탈 때와 같은 크기)까지 단계마다 같은 크기만큼 커진다.
 * 처음엔 같은 배율(약 1.8배)이었으나 마지막에 갑자기 커 보여서 바꿈(2026-12-09 「너무 갑자기 커지지않아?」 → 「같은 크기만큼씩」).
 * 2026-12-09 사용자 「드래곤이 내렸을때 너무 작아짐, 탔을때랑 비슷한 크기로」「진화할수록 크기 비율이 일정하게 늘어나도록」.
 * 그림(480칸)마다 드래곤이 차지하는 비율이 비슷해서, 성인 폭을 탈 때 폭(RIDE_SEAT.w)과 같게 두면 키가 탈 때와 비슷해진다 */
export const PET_BABY_WIDTH = 64;
export function petWidth(id: string, stage: number): number {
  const adult = RIDE_SEAT[id]?.w ?? RIDE_WIDTH, st = Math.max(0, Math.min(ADULT_STAGE, stage));
  return Math.round(PET_BABY_WIDTH + (adult - PET_BABY_WIDTH) * (st / ADULT_STAGE));
}
/** 그림 주소: 그 단계 그림이 없으면 한 단계씩 내려가며 찾는다 */
export function petImage(images: Record<string, string>, m: PetMotion | 'puff', id: string, stage = 0): string | undefined {
  if (isVehicle(id)) return m === 'puff' ? undefined : vehicleImage(id);
  if (m === 'puff' && id === 'mercury' && stage === 3) return '/space/pet-puff-mercury-3-clean.webp';
  for (let st = stage; st >= 0; st--) { const u = images[petFile(m, id, st)]; if (u) return u; }
  return undefined;
}
/** 마을 입장권·실시간 서버에 싣는 값: 'mars'(아기) · 'mars3'(성인) · 'mars4'(비행) */
export const petTag = (id: string, stage: number) => (stage > 0 ? `${id}${stage}` : id);
/** 신수(GAME-188)는 늘 다 자란 모습(성인 단계)이고, 끝 숫자는 각성 ★(1~3)다: 'cheongryong2' */
export function parsePetTag(tag: string | undefined): { id: PetId | GuardianId | VehicleId; stage: number; awake?: number } | null {
  const m = /^([a-z]+)([0-4]?)$/.exec(tag ?? '');
  if (m && isGuardian(m[1])) return { id: m[1], stage: ADULT_STAGE, awake: Math.min(3, Math.max(1, Number(m[2] || 1))) };
  if (m && !m[2] && isVehicle(m[1])) return { id: m[1], stage: ADULT_STAGE };
  return m && isPet(m[1]) ? { id: m[1], stage: Number(m[2] || 0) } : null;
}

/** 펫 영양제 파는 곳: 중세 시장 노점(까망 연금술사 옆). 가까이 가면 「🧪 펫 영양제」 */
export const FEED_STAND = { x: 3850, y: 1840 } as const;
/** 노점(폭 440, 밑동 y 1760) 앞 어디서든. 아래 주점 탁자(y 2080)와는 겹치지 않는다 */
export const nearFeed = (p: { x: number; y: number }) => Math.abs(p.x - FEED_STAND.x) < 250 && p.y > 1700 && p.y < 1980;

/** 용 둥지 앞 자리(중세 왕국). 가까이 가면 「🥚 드래곤 알 사기」 */
export const NEST_STAND = { x: 4720, y: 3400 } as const;
/** 둥지 앞·옆 어디서든(둥지 그림 폭 460) */
export const nearNest = (p: { x: number; y: number }) => Math.abs(p.x - NEST_STAND.x) < 330 && p.y > 3150 && p.y < 3560;
