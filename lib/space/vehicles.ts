// 야시장 탈것(GAME-307, 2026-12-29 사용자 「새로운 탈것 세개 천막」 「탈것은 각 특징별로 지나갈때 흔적을 남겨줘」).
// 드래곤 자리(입장권 pet)에 'bungeo' 꼴로 실어 보내서, 타기 · 내리기는 드래곤과 같은 길을 쓴다. 값과 가진 것은 DB(night_goods · user_rides)가 정한다.
export const VEHICLES = [
  { id: 'bungeo', name: '붕어빵 썰매', icon: '🐟', about: '지나간 길에 달콤한 팥앙금이 톡톡 떨어져요.' },
  { id: 'cloud', name: '둥둥 구름', icon: '☁️', about: '폭신한 구름 조각이 뒤로 흩날려요.' },
  { id: 'scooter', name: '네온 스쿠터', icon: '🛵', about: '뒤에서 매연이 뽀글뽀글 피어올라요.' },
] as const;
/** 야시장 꾸미기 · 탈것을 학생에게 보이는 때(DB night_goods.starts와 함께 연다). 그 전에는 관리자만 */
export const NIGHT_GOODS_FROM: string | null = '2027-01-01T18:00:00+09:00';
export const nightGoodsOpen = (now = Date.now()) => NIGHT_GOODS_FROM !== null && now >= Date.parse(NIGHT_GOODS_FROM);
export const NIGHT_DECOS: readonly string[] = ['mask-fox', 'pin-lantern', 'hat-candy'];
export type VehicleId = (typeof VEHICLES)[number]['id'];
export const isVehicle = (v: unknown): v is VehicleId => typeof v === 'string' && VEHICLES.some((x) => x.id === v);
export const vehicleOf = (id: unknown) => VEHICLES.find((x) => x.id === id);
export const vehicleImage = (id: VehicleId) => `/space/ride/${id}.webp`;
/** 마을 그림 이름표(드래곤 타기 그림과 같은 이름) → 주소. 움직일 때와 멈췄을 때가 같은 그림이고 흔들림은 CSS가 한다 */
export const VEHICLE_FILES: Record<string, string> = Object.fromEntries(VEHICLES.flatMap((v) => ['ride', 'ridestand'].map((m) => [`pet-${m}-${v.id}`, vehicleImage(v.id)])));

/** 흔적: 어떤 그림을 얼마나 자주, 탈것 어디에서(폭 대비, 오른쪽을 볼 때 뒤가 -), 어떻게 사라지는지 */
export interface Trail { pics: readonly string[]; every: number; back: number; up: number; life: number; size: number; kind: 'drop' | 'float' | 'puff' }
const pics = (id: VehicleId, ns: readonly number[]) => ns.map((n) => `/space/ride/${id}-t${n}.webp`);
export const TRAILS: Record<VehicleId, Trail> = {
  bungeo: { pics: pics('bungeo', [1, 2, 3]), every: 260, back: -0.32, up: 0.36, life: 2600, size: 42, kind: 'drop' },
  cloud: { pics: pics('cloud', [0, 1, 2, 3]), every: 150, back: -0.38, up: 0.22, life: 1500, size: 40, kind: 'float' },
  scooter: { pics: pics('scooter', [0, 1, 2, 3]), every: 130, back: -0.44, up: 0.14, life: 1400, size: 48, kind: 'puff' },
};
