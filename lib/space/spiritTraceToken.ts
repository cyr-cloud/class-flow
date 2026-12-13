import { createHmac, randomUUID } from "node:crypto";
import { spaceId } from "./oxToken";
import { FANTASY, nearExit as nearFantasyExit, nearFantasyDoor, nearSpiritWorkshop } from "./fantasy";
import { MEDIEVAL, nearExit as nearMedievalExit } from "./medieval";
import { OFFICE, nearExit as nearOfficeExit } from "./office";
import { nearNpc, npcsOf } from "./npcs";
import { FOUNTAIN, VILLAGE, doorAt, gateAt } from "./world";
import type { Spirit } from "./spiritBlessing";

const MAPS = { village: VILLAGE, office: OFFICE, medieval: MEDIEVAL, fantasy: FANTASY };
type Place = keyof typeof MAPS;
type TracePosition = { place: Place; x: number; y: number };

export function tracePosition(body: Record<string, unknown>): TracePosition | null {
  const { x, y, place } = body;
  if (typeof place !== "string" || !Object.hasOwn(MAPS, place)
    || typeof x !== "number" || typeof y !== "number" || !Number.isInteger(x) || !Number.isInteger(y)) return null;
  const point = { x, y, place: place as Place };
  if (!MAPS[point.place].walkable(point) || nearNpc(point, 75, npcsOf(place))) return null;
  if (place === "village" && (doorAt(point) || gateAt(point) || Math.hypot(x - FOUNTAIN.x, y - FOUNTAIN.y) < 150)) return null;
  if (place === "medieval" && (nearMedievalExit(point) || nearFantasyDoor(point))) return null;
  if (place === "office" && nearOfficeExit(point)) return null;
  if (place === "fantasy" && (nearFantasyExit(point) || nearSpiritWorkshop(point))) return null;
  return point;
}

export function signTracePosition(secret: string, userId: string, element: Spirit, point: TracePosition): string {
  const data = Buffer.from(JSON.stringify({
    ...point, account: spaceId(secret, userId), element, id: randomUUID(), exp: Date.now() + 10_000,
  })).toString("base64url");
  return `${data}.${createHmac("sha256", secret).update(`space:trace:${data}`).digest("base64url")}`;
}
