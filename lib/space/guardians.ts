import type { Spirit } from "./spiritBlessing.ts";

// 오방신수 탈것 (GAME-188, 2026-12-15 사용자 「만들어서 마을에 연결해」).
// 정령 속성마다 신수 하나. 내 정령의 신수는 발자국 3,000, 다른 속성은 내 신수를 모신 뒤 5,000(DB buy_guardian이 정한다).
// 드래곤처럼 데리고 다니고 탄다(같은 user_pets 줄). 날지 않는 대신 타고 있으면 바위·건물을 반투명하게 통과한다.
// 각성 ★1~3: 데리고 다니며 집중한 시간(DB focus_end). 마을 입장권 pet 값 끝 숫자가 ★다(cheongryong2).
// 그림: generated/characters/guardian(기준 guardians-deluxe.png) → public/media/guardians/pet-<동작>-<id>.webp

export const GUARDIANS = [
  { id: "cheongryong", name: "청룡", element: "wood", color: "#5fd38a", about: "동쪽을 지키는 푸른 용" },
  { id: "jujak", name: "주작", element: "fire", color: "#ff7a3d", about: "남쪽을 지키는 불꽃 새" },
  { id: "hwangryong", name: "황룡", element: "earth", color: "#f5c542", about: "가운데를 지키는 황금 용" },
  { id: "baekho", name: "백호", element: "metal", color: "#dfe7ef", about: "서쪽을 지키는 하얀 호랑이" },
  { id: "hyeonmu", name: "현무", element: "water", color: "#5cb8ff", about: "북쪽을 지키는 거북과 뱀" },
] as const satisfies readonly { id: string; name: string; element: Spirit; color: string; about: string }[];
export type GuardianId = (typeof GUARDIANS)[number]["id"];
export const GUARDIAN_IDS: readonly string[] = GUARDIANS.map((g) => g.id);
export const isGuardian = (v: unknown): v is GuardianId => typeof v === "string" && GUARDIAN_IDS.includes(v);
export const guardianOf = (id: string) => GUARDIANS.find((g) => g.id === id);
export const guardianFor = (element: Spirit | null | undefined) => GUARDIANS.find((g) => g.element === element);

/** ★3 가호 문양(신수가 둥글게 감싼 문장). 정령 공방 물방울 그림이 「간지가 안 난다」고 해서 새로 그렸다(2026-12-15) */
export const guardianCrest = (element: Spirit) => `/media/guardians/crest-${element}.webp`;

/** ★3 달성 축하 표의 char 앞머리. 마을 서버는 전설 캐릭터 축하(lucky)와 같은 표로 받고, 화면이 이 앞머리로 문구를 가른다 */
export const GUARDIAN_LUCKY = "guardian:";

/** 값(발자국). DB buy_guardian과 같아야 한다 */
export const GUARDIAN_PRICE = { own: 3000, other: 5000 } as const;
/** 각성 기준(분). ★2 600분 · ★3 1800분. DB guardian_awake와 같아야 한다 */
export const GUARDIAN_AWAKE = [0, 600, 1800] as const;
export const awakeOf = (mins: number) => (mins >= GUARDIAN_AWAKE[2] ? 3 : mins >= GUARDIAN_AWAKE[1] ? 2 : 1);

/** 마을 그림 이름(드래곤 펫과 같은 이름 규칙)과 주소 */
const MOTIONS = ["stand", "w", "wf", "wb", "bs", "sit", "held", "ride", "ridestand"] as const;
export const GUARDIAN_FILES: Record<string, string> = Object.fromEntries(
  GUARDIANS.flatMap((g) => MOTIONS.map((m) => [`pet-${m}-${g.id}`, `/media/guardians/pet-${m}-${g.id}.webp`])),
);
