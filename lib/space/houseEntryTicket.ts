import { createHash, createHmac } from 'node:crypto';
import type { EntryMode } from './houseEntry';

// 집 출입(GAME-222) 서명: 마을 서버(chat-server/house.mjs)가 이 표만 믿는다. 서버 전용(화면에서 가져오지 않는다)
const spaceId = (secret: string, userId: string) => createHash('sha256').update(`${secret}:space:${userId}`).digest('hex');
const teamTag = (secret: string, teamId: string) => createHash('sha256').update(`${secret}:team:${teamId}`).digest('hex').slice(0, 16);
const sign = (secret: string, kind: string, d: unknown) => {
  const data = Buffer.from(JSON.stringify(d)).toString('base64url');
  return `${data}.${createHmac('sha256', secret).update(`${kind}:${data}`).digest('base64url')}`;
};

/** 들어가기 표: DB가 이 사람이 이 집에 들어가도 된다고 했을 때만 낸다. 2분 */
export const housePass = (secret: string, userId: string, house: string) =>
  sign(secret, 'hpass', { id: spaceId(secret, userId), house, exp: Date.now() + 120_000 });

/** 출입 표: 집주인에게만. 마을 서버가 안에 있는 사람 가운데 못 있을 사람을 내보낸다. 팀 이름표는 입장권과 같은 방식 */
export const housePolicy = (secret: string, p: { ownerId: string; house: string; mode: EntryMode; invites: string[]; team: string | null }) =>
  sign(secret, 'hpol', { owner: spaceId(secret, p.ownerId), house: p.house, mode: p.mode, allow: p.invites.slice(0, 30).map((u) => spaceId(secret, u)),
    team: p.team ? teamTag(secret, p.team) : '', exp: Date.now() + 120_000 });
