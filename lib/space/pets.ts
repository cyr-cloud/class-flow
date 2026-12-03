// 아기 드래곤 펫 (GAME-82, 2026-12-03 사용자 「아기 드래곤 만들어봐, 다 다르게 생긴애로」「수금지화목토」「6종」
// 「여기서 팔면 되겠다」(용 둥지)「펫이기 때문에 캐릭터보다 훨 작아야 함」, 랜덤 알 · 바로 부화).
// 용 둥지에서 발자국으로 알을 사면 아직 없는 드래곤 중 하나가 같은 확률로 바로 깨어난다. 값·뽑기는 DB 함수(buy_dragon_egg)가 정한다.

export const PETS = [
  { id: 'mercury', name: '수성 드래곤', about: '가장 작고 날쌘 은빛 드래곤' },
  { id: 'venus', name: '금성 드래곤', about: '복슬복슬 구름 갈기, 하트 날개' },
  { id: 'earth', name: '지구 드래곤', about: '이끼 등딱지에 꽃이 핀 거북 드래곤' },
  { id: 'mars', name: '화성 드래곤', about: '꼬리 끝에 불꽃이 타는 용감한 드래곤' },
  { id: 'jupiter', name: '목성 드래곤', about: '줄무늬 배가 통통한 가장 큰 드래곤' },
  { id: 'saturn', name: '토성 드래곤', about: '빛나는 고리를 두른 우아한 드래곤' },
] as const;
export type PetId = (typeof PETS)[number]['id'];
export const PET_IDS: readonly string[] = PETS.map((p) => p.id);
export const isPet = (v: unknown): v is PetId => typeof v === 'string' && PET_IDS.includes(v);
export const petName = (id: string) => PETS.find((p) => p.id === id)?.name ?? '드래곤';

/** 알 하나 값(발자국). DB(buy_dragon_egg)와 같아야 한다 */
export const EGG_PRICE = 150;

/** 동작 그림: stand 서기 · w 옆 걷기 · wf 앞 · wb 뒤 · sit 앉기 · held 집기. 저장소 space/pet-<동작>-<id>.webp */
export const PET_MOTIONS = ['stand', 'w', 'wf', 'wb', 'sit', 'held'] as const;
export type PetMotion = (typeof PET_MOTIONS)[number];
export const petFile = (m: PetMotion, id: string) => `pet-${m}-${id}`;
/** 알 그림: 0 그대로 · 1 금 감 · 2 깨짐 */
export const PET_EGG_FILES = ['pet-egg-0', 'pet-egg-1', 'pet-egg-2'] as const;
export const PET_FILES = [...PET_EGG_FILES, ...PETS.flatMap((p) => PET_MOTIONS.map((m) => petFile(m, p.id)))];
/** 부화 영상(힉스필드 Kling 3.0, 알 → 드래곤 5초, 2026-12-03 사용자 「알 깨지는 건 영상으로」). 저장소 space/pet-hatch-<id>.mp4 */
export const petHatch = (id: string) => `pet-hatch-${id}`;
export const PET_HATCH_FILES = PETS.map((p) => petHatch(p.id));

/** 용 둥지 앞 자리(중세 왕국). 가까이 가면 「🥚 드래곤 알 사기」 */
export const NEST_STAND = { x: 4720, y: 3400 } as const;
/** 둥지 앞·옆 어디서든(둥지 그림 폭 460) */
export const nearNest = (p: { x: number; y: number }) => Math.abs(p.x - NEST_STAND.x) < 330 && p.y > 3150 && p.y < 3560;
