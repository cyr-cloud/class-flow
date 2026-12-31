import { createHmac, randomUUID } from "node:crypto";
import { spaceId } from "./oxToken.ts";
import { CREATOR, nearExit as nearCreatorExit } from "./creator.ts";
import { FANTASY, nearExit as nearFantasyExit, nearFantasyDoor, nearSpiritWorkshop } from "./fantasy.ts";
import { COSMOS, nearCosmosDoor, nearCosmosExit } from "./cosmos.ts";
import { GOLMOK, nearGolmokDoor, nearGolmokExit } from "./golmok.ts";
import { MEDIEVAL, nearExit as nearMedievalExit } from "./medieval.ts";
import { OFFICE, nearExit as nearOfficeExit } from "./office.ts";
import { nearNpc, npcsOf } from "./npcs.ts";
import { FOUNTAIN, VILLAGE, doorAt, gateAt } from "./world.ts";
import type { Spirit } from "./spiritBlessing";

// 2026-12-22 「여기는 왜 표식 안심어져?」 — 크리에이터 스튜디오도 넣음(마을 서버 spirit-trace.mjs PLACES와 같이)
// 2026-12-29 「여기도 표식 안심어지네」 — 골목 마을도 넣음. 존을 새로 만들면 두 곳에 함께 넣는다(tests/spirit-trace-place.test.mjs가 확인)
const MAPS = { village: VILLAGE, office: OFFICE, medieval: MEDIEVAL, fantasy: FANTASY, creator: CREATOR, golmok: GOLMOK, cosmos: COSMOS };
type Place = keyof typeof MAPS;
type TracePosition = { place: Place; x: number; y: number };

export function tracePosition(body: Record<string, unknown>): TracePosition | null {
  const { x, y, place } = body;
  if (typeof place !== "string" || !Object.hasOwn(MAPS, place)
    || typeof x !== "number" || typeof y !== "number" || !Number.isInteger(x) || !Number.isInteger(y)) return null;
  const point = { x, y, place: place as Place };
  if (!MAPS[point.place].walkable(point) || (place !== "golmok" && nearNpc(point, 75, npcsOf(place)))) return null; // 골목 고양이는 돌아다녀서 자리로 막지 않는다
  if (place === "village" && (doorAt(point) || gateAt(point) || Math.hypot(x - FOUNTAIN.x, y - FOUNTAIN.y) < 150)) return null;
  if (place === "medieval" && (nearMedievalExit(point) || nearFantasyDoor(point))) return null;
  if (place === "office" && nearOfficeExit(point)) return null;
  if (place === "fantasy" && (nearFantasyExit(point) || nearSpiritWorkshop(point))) return null;
  if (place === "creator" && nearCreatorExit(point)) return null;
  if (place === "golmok" && (nearGolmokExit(point) || nearGolmokDoor(point) || nearCosmosDoor(point))) return null;
  if (place === "cosmos" && nearCosmosExit(point)) return null;
  return point;
}

export function signTracePosition(secret: string, userId: string, element: Spirit, point: TracePosition): string {
  const data = Buffer.from(JSON.stringify({
    ...point, account: spaceId(secret, userId), element, id: randomUUID(), exp: Date.now() + 10_000,
  })).toString("base64url");
  return `${data}.${createHmac("sha256", secret).update(`space:trace:${data}`).digest("base64url")}`;
}
