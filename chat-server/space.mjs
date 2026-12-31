// 같이 공부하기 마을 (GAME-31). 위치·말·집중은 메모리에만 있고 저장하지 않는다.
// 한 마을에 100명. 꽉 차면 SPACE_ROOMS를 늘려 마을을 더 연다(2026-12-01 사용자 결정).
import { CATCH, SPOTS, STAY, appearAt, callCode, callOf, chainCode, drift, slotOf } from './bot.mjs';
import { NEAR, SPOT, createScreen, verifyLucky, verifyVideo } from './screen.mjs';
import { hasBadWord } from './badwords.mjs';
import { createHide, HIDE } from './hide.mjs';
import { createDraw } from './draw.mjs';
import { mayStay, verifyHousePass, verifyHousePolicy } from './house.mjs';
import { CALL_MAX, CALL_TICKET_MS, callOn, callView, callZones, openCallSession, tidyCalls } from './call.mjs';
import { SHARE_VIEWERS, lockedOut, mayRelay, okSignal, tidyLocks, tidyShares } from './team.mjs';
import { createSpiritTraces, insideSpring, observeTracePosition, readTraceTicket } from './spirit-trace.mjs';
import { newStrike, strikeFoe, strikeHit, strikeResult } from './strike.mjs';
import { newTeamStrike, openTeamStrikeGo, teamStrikeHit, teamStrikeOn, teamStrikeResult, teamStrikeSide } from './teamStrike.mjs';
import { askQuestion, endTeamQuiz, newTeamQuiz, pickAnswer, revealQuestion, teamQuizView } from './teamQuiz.mjs';
import { createHmac, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
/** 내 옆으로 부르기(GAME-158): 다시 부를 수 있는 간격·답을 기다리는 시간(ms) */
const SUMMON_GAP = 10000, SUMMON_TTL = 60000;
/** 판타지 작전본부 구역(lib/space/fantasy.ts FANTASY_ZONES의 guild와 같은 값) */
const HQ = { left: 3100, right: 5280, top: 1300, bottom: 2400 };
// 판타지 동굴 입구(lib/space/fantasy.ts CAVE_ENTRANCE · nearCaveEntrance와 같은 값). 동굴 부르기(GAME-228)
const CAVE = { x: 760, y: 2960 };
const nearCave = (p) => p.place === 'fantasy' && Math.abs(p.x - CAVE.x) <= 120 && p.y >= CAVE.y + 8 && p.y <= CAVE.y + 140;

// 화면(lib/space/world.ts)과 같은 값이어야 한다.
export const AREA = { left: 70, right: 5330, top: 150, bottom: 3540 };
export const START = { x: 2700, y: 2109 };
export const SPEED = 300;
export const RUN = 510;
export const ROOM_SIZE = 100;
export const MAX_TEXT = 100;
export const TOPICS = 8;
/** 의뢰판 「이동하기」 자리(lib/space/questSpots.ts와 같은 값) */
export const QUEST_SPOTS = {
  vquiz: { place: 'village', x: 2919, y: 2179 },
  photo: { place: 'village', x: 1569, y: 743 },
  focus: { place: 'village', x: 4577, y: 874 },
  train: { place: 'medieval', x: 4200, y: 760 },
  oquiz: { place: 'office', x: 2875, y: 1380 },
  mquiz: { place: 'medieval', x: 2380, y: 1530 },
  forest: { place: 'fantasy', x: 3330, y: 1840 },
};
/** 「내 집으로 가기」 자리(GAME-211): 집 문 앞. lib/space/houses.ts houseDoor()와 같은 값 */
export const HOUSE_DOORS = {
  m1: { place: 'medieval', x: 360, y: 2360 },
  m2: { place: 'medieval', x: 5060, y: 2760 },
  m3: { place: 'medieval', x: 600, y: 3320 },
  f1: { place: 'fantasy', x: 820, y: 2290 },
  f2: { place: 'fantasy', x: 4800, y: 880 },
  m4: { place: 'medieval', x: 1605, y: 2215 },
  f3: { place: 'fantasy', x: 3745, y: 2935 },
};
/** 집 안(GAME-212, 2026-12-17 사용자 「안으로 들어갈수있게 해줘야지, 등급 올라갈수록 안에 방이 넓어지도록」). 집마다 장소 하나(`house:집 번호`).
 *  방은 등급마다 넓이가 다르지만 서버는 등급을 모르니 가장 넓은 방(5등급) 넓이로만 막고, 벽은 화면이 막는다. 화면(lib/space/houses.ts ROOM_*)과 같은 값 */
export const HOUSE_ROOM = { area: { left: 0, right: 2400, top: 0, bottom: 1800 }, start: { x: 1200, y: 1540 } };
/** 집 안 장소면 그 집 번호, 아니면 null */
export const houseOf = (place) => (typeof place === 'string' && place.startsWith('house:') && Object.hasOwn(HOUSE_DOORS, place.slice(6)) ? place.slice(6) : null);
/** 말하지 않는 곳(도서관 앞, 자습관 앞) */
export const QUIET = [{ left: 321, right: 1736, top: 150, bottom: 1440 }, { left: 3664, right: 5079, top: 150, bottom: 1440 }];
export const isQuiet = (p) => QUIET.some((q) => p.x >= q.left && p.x <= q.right && p.y >= q.top && p.y <= q.bottom);
/** 오피스(GAME-73). 같은 마을 방 안의 다른 장소: 같은 장소 사람끼리만 보이고 말이 들린다. 화면(lib/space/office.ts)과 같은 값 */
export const OFFICE_AREA = { left: 123, right: 5256, top: 1037, bottom: 3489 };
export const OFFICE_DOOR = { x: 2700, y: 788 };
export const OFFICE_START = { x: 826, y: 3059 };
export const OFFICE_EXIT = { x: 818, y: 3448 };
export const OFFICE_OUTSIDE = { x: 2700, y: 893 };
export const DOOR_NEAR = 80;
/** 자리 뺏기(2026-12-03 사용자 「자리에 누가 앉아있어도 뺏을수 있도록」): 같은 자리(30 안)에 앉은 사람을 옆으로 세운다. 막 앉은 사람·막 뺏은 사람은 5초 동안 못 뺏는다 */
export const SEAT_SAME = 30;
/** 스튜디오 PD 책상 ON AIR 의자(lib/space/creator.ts ONAIR_SEAT와 같은 값) · 알림 간격 */
export const ONAIR_SEAT = { x: 2700, y: 1593 };
const ONAIR_GAP = 10 * 60_000;
const ONAIR_MAX = 30;
const onAirAt = new Map();
export const STEAL_WAIT = 5000;
export const STEAL_SIDE = 55;
/** 오피스 팀플 구역: 같은 구역 사람끼리만 말이 간다(앱 lib/space/office.ts와 같은 값) */
export const OFFICE_ZONES = [{ id: 'meet', name: '회의실', left: 4289, right: 5291, top: 984, bottom: 1644 }, { id: 'team1', name: '1팀', left: 375, right: 1625, top: 1160, bottom: 1600 }, { id: 'team2', name: '2팀', left: 1625, right: 2875, top: 1160, bottom: 1600 }, { id: 'team3', name: '3팀', left: 2875, right: 4125, top: 1160, bottom: 1600 }, { id: 'team4', name: '4팀', left: 375, right: 1625, top: 1600, bottom: 2080 }, { id: 'team5', name: '5팀', left: 1625, right: 2875, top: 1600, bottom: 2080 }, { id: 'team6', name: '6팀', left: 2875, right: 4125, top: 1600, bottom: 2080 }, { id: 'team7', name: '7팀', left: 375, right: 1625, top: 2080, bottom: 2560 }, { id: 'team8', name: '8팀', left: 1625, right: 2875, top: 2080, bottom: 2560 }, { id: 'team9', name: '9팀', left: 2875, right: 4125, top: 2080, bottom: 2560 }, { id: 'team10', name: '10팀', left: 1625, right: 2875, top: 2560, bottom: 3040 }, { id: 'team11', name: '11팀', left: 2875, right: 4125, top: 2560, bottom: 3040 }, { id: 'lounge', name: '라운지', left: 4200, right: 5280, top: 1780, bottom: 3489 }];
/** 대표 자리: 여기 앉아(sit) 말하면 오피스 모두에게 간다(앱 OFFICE_BOSS_SEAT와 같은 값) */
export const OFFICE_BOSS_SEAT = { x: 2350, y: 1130 };
/** 점심 룰렛(2026-12-03 「보드 대신 룰렛으로 … 오늘 점심 메뉴 랜덤 추첨기로」): 서버는 번호만 뽑는다. 메뉴 이름은 lib/space/lunch.ts(개수는 시험으로 맞춘다) */
export const OFFICE_LUNCH = { x: 2950, y: 1170 };
export const LUNCH_COUNT = 37;
export const LUNCH_NEAR = 260;
export const LUNCH_WAIT = 10000;
/** OX 퀴즈존(GAME-84, 2026-12-03 사용자 「왕좌에 앉았을 때부터 5분간 왕」「왕이 카테고리를 고르고 왕도 참여」「틀린 사람은 1분간 유령, 다음 라운드가 시작되면 풀림」).
 * 서버는 왕·누가 O/X 어디 섰는지만 서명해 준다. 문제·정답·발자국은 사이트 DB(ox_open·ox_answer)가 정한다. 앱 lib/space/ox.ts와 같은 값 */
export const THRONE_SEAT = { x: 2700, y: 2922 };
export const KING_MS = 5 * 60 * 1000;
export const OX_ZONES = { O: { left: 1830, right: 2700, top: 3020, bottom: 3500 }, X: { left: 2700, right: 3570, top: 3020, bottom: 3500 } };
export const OX_TOPICS = ['ai-basic', 'marketing', 'python'];
export const OX_MAX_SECONDS = 20;
export const GHOST_MS = 60 * 1000;
export const OX_ASK_WAIT = 15000; // 왕이 문제를 받아 오기까지
export const OX_REVEAL_WAIT = 15000; // 시간이 끝나고 정답이 오기까지
export const oxSide = (p) => (p.place === 'medieval' ? Object.keys(OX_ZONES).find((k) => p.x >= OX_ZONES[k].left && p.x <= OX_ZONES[k].right && p.y >= OX_ZONES[k].top && p.y <= OX_ZONES[k].bottom) ?? '' : '');
const atThrone = (p) => p.place === 'medieval' && p.sit && Math.hypot(p.x - THRONE_SEAT.x, p.y - THRONE_SEAT.y) < 12;
const atBossSeat = (p) => p.place === 'office' && p.sit && Math.hypot(p.x - OFFICE_BOSS_SEAT.x, p.y - OFFICE_BOSS_SEAT.y) < 12;
const PUNCH_NEAR = 160; // 치기가 닿는 거리(캐릭터 약 1.3명 너비)
// 비행 드래곤을 타고 나는 사람(GAME-141)은 화면에서 이만큼 위(탄 사람 몸 가운데: 안장 높이 약 220 + 둥실 77)에 있다. 치기 거리는 이 공중 자리로 잰다
// (2026-12-09 「권투는 위에서 나가는데 밑에서 맞음」)
export const FLY_LIFT = 290;
const airY = (p) => p.y - (p.fly && (!p.walk || WINGS.has(p.wing)) ? FLY_LIFT : 0);
// 치기 거리(GAME-199): 보이는 몸끼리의 거리와 땅(그림자)끼리의 거리 중 가까운 쪽. 땅에 선 사람이 나는 사람의 그림자 밑에서 쳐도, 떠 있는 몸 옆에서 쳐도 닿는다
const reach = (a, b) => Math.min(Math.hypot(b.x - a.x, airY(b) - airY(a)), Math.hypot(b.x - a.x, b.y - a.y));
const TEAM_IDS = new Set(OFFICE_ZONES.filter((z) => z.id.startsWith('team')).map((z) => z.id));
export const zoneOf = (p) => (p.place === 'office' ? OFFICE_ZONES.find((z) => p.x >= z.left && p.x < z.right && p.y >= z.top && p.y < z.bottom)?.id ?? 'hall' : null);
/** 지금 만들어 둔 공간과 그 짝 컬렉션 이름(앱 lib/characters/model.ts COLLECTIONS의 space와 같아야 한다) */
export const SPACE_COLLECTION = { office: '오피스', medieval: '중세 왕국', fantasy: '판타지 모험대' };
/** 중세 왕국(GAME-81, 2026-12-03). 야외 왕국 지도 5400×3600. 마을 맨 아래 가운데 문 ↔ 왕국 위쪽 성문. 화면(lib/space/medieval.ts)과 같은 값 */
export const MEDIEVAL_AREA = { left: 120, right: 5280, top: 420, bottom: 3500 };
export const MEDIEVAL_DOOR = { x: 2674, y: 3500 };
export const MEDIEVAL_START = { x: 2700, y: 620 };
export const MEDIEVAL_EXIT = { x: 2700, y: 450 };
export const MEDIEVAL_OUTSIDE = { x: 2674, y: 3360 };
/** 판타지 모험대(2026-12-06). 마을이 아니라 중세 왕국 아래 가운데 나무 아치 ↔ 판타지 오른쪽 가운데 아치. 화면(lib/space/fantasy.ts)과 같은 값.
 *  door·outside는 바깥 존(중세 왕국) 좌표. 테스트가 끝날 때까지 관리자만(앱 COLLECTIONS에 space를 아직 넣지 않아 spaces에 안 들어온다) */
export const FANTASY_AREA = { left: 160, right: 5280, top: 300, bottom: 3480 };
// 2026-12-07 사용자 「판타지모험대 가는길을 중세왕국존 왼쪽에, 판타지모험대에서 오른쪽에서 나오니까」: 왼쪽 끝 길로 옮김
export const FANTASY_DOOR = { x: 260, y: 1470 };
export const FANTASY_START = { x: 5000, y: 1880 };
export const FANTASY_EXIT = { x: 5200, y: 1880 };
export const FANTASY_OUTSIDE = { x: 460, y: 1490 };
/** 크리에이터 스튜디오(GAME-215, 2026-12-17). 마을 오른쪽 길 ↔ 스튜디오 남서쪽 꽃 아치. 화면(lib/space/creator.ts)과 같은 값.
 *  테스트 중이라 SPACE_COLLECTION에 넣지 않는다 → spaces에 들어오지 않아 관리자만 들어간다(mayEnter) */
export const CREATOR_AREA = { left: 170, right: 5230, top: 320, bottom: 3400 };
export const CREATOR_DOOR = { x: 5240, y: 1890 };
export const CREATOR_START = { x: 330, y: 1660 };
export const CREATOR_EXIT = { x: 200, y: 1650 };
export const CREATOR_OUTSIDE = { x: 5060, y: 1890 };
/** 골목 마을(GAME-269, 2026-12-23). 마을이 아니라 크리에이터 스튜디오 오른쪽 끝 ↔ 골목 왼쪽 입구 아치. 화면(lib/space/golmok.ts)과 같은 값.
 *  door·outside는 바깥 존(스튜디오) 좌표. 테스트 중이라 SPACE_COLLECTION에 넣지 않는다 → 관리자만 들어간다(mayEnter) */
export const GOLMOK_AREA = { left: 120, right: 5280, top: 815, bottom: 3480 };
export const GOLMOK_DOOR = { x: 5190, y: 2550 };
export const GOLMOK_START = { x: 660, y: 2540 };
export const GOLMOK_EXIT = { x: 170, y: 2540 };
export const GOLMOK_OUTSIDE = { x: 5020, y: 2550 };
/** 우주 연구소(GAME-350, 2027-01-01). 골목 마을 아랫골목 오른쪽 끝 ↔ 우주 도착 게이트. 화면(lib/space/cosmos.ts)과 같은 값.
 *  만드는 중이라 SPACE_COLLECTION에 넣지 않는다 → 관리자만 들어간다(mayEnter) */
export const COSMOS_AREA = { left: 230, right: 5170, top: 1020, bottom: 3300 };
export const COSMOS_DOOR = { x: 5190, y: 2480 };
export const COSMOS_START = { x: 900, y: 2230 };
export const COSMOS_EXIT = { x: 620, y: 2130 };
export const COSMOS_OUTSIDE = { x: 5010, y: 2480 };
/** 넘어가는 경계선(2026-12-07 사용자 「존을 선 넘으면 입장가능하게」): 문 앞 작은 원 대신 이 띠 안 어디서든 넘어간다.
 *  doorBand는 바깥 장소 쪽(들어가기), exitBand는 그 존 안(나가기). 화면(lib/space/world·office·medieval·fantasy)과 같은 값 */
export const GATE_BANDS = {
  office: { doorBand: { left: 2430, right: 2970, top: 0, bottom: 813 }, exitBand: { left: 300, right: 1400, top: 3420, bottom: 3600 } },
  medieval: { doorBand: { left: 2474, right: 2874, top: 3490, bottom: 3600 }, // 아치 문 폭만(2026-12-12 「문 너비로 좁혀」)
     exitBand: { left: 2520, right: 2880, top: 0, bottom: 470 } }, // 성벽 문 폭만(2026-12-17 「문으로만」)
  // 스튜디오: 마을 오른쪽 끝 돌 아치 폭으로 들어가고(GAME-241), 남서쪽 꽃 아치 폭으로 나간다
  creator: { doorBand: { left: 5190, right: 5400, top: 1680, bottom: 2100 }, exitBand: { left: 170, right: 260, top: 1570, bottom: 1730 } },
  // 골목 마을: 스튜디오 오른쪽 끝 띠로 들어가고, 골목 입구 아치 폭으로 나간다
  golmok: { doorBand: { left: 5150, right: 5230, top: 2430, bottom: 2670 }, exitBand: { left: 120, right: 230, top: 2420, bottom: 2670 } },
  cosmos: { doorBand: { left: 5140, right: 5280, top: 2380, bottom: 2580 }, exitBand: { left: 500, right: 740, top: 2060, bottom: 2170 } },
};
/** 띠 안인지. 서버 자리는 화면보다 조금 늦으니 slack만큼 넉넉히 본다 */
const inBand = (p, r, slack = 0) => p.x >= r.left - slack && p.x <= r.right + slack && p.y >= r.top - slack && p.y <= r.bottom + slack;
/** 존마다 넓이·바깥(parent) 쪽 문·도착 자리·나가는 문·나가면 서는 바깥 자리. parent가 없으면 마을 */
const ZONE = {
  office: { area: OFFICE_AREA, door: OFFICE_DOOR, start: OFFICE_START, exit: OFFICE_EXIT, outside: OFFICE_OUTSIDE },
  medieval: { area: MEDIEVAL_AREA, door: MEDIEVAL_DOOR, start: MEDIEVAL_START, exit: MEDIEVAL_EXIT, outside: MEDIEVAL_OUTSIDE },
  fantasy: { area: FANTASY_AREA, door: FANTASY_DOOR, start: FANTASY_START, exit: FANTASY_EXIT, outside: FANTASY_OUTSIDE, parent: 'medieval' },
  creator: { area: CREATOR_AREA, door: CREATOR_DOOR, start: CREATOR_START, exit: CREATOR_EXIT, outside: CREATOR_OUTSIDE },
  golmok: { area: GOLMOK_AREA, door: GOLMOK_DOOR, start: GOLMOK_START, exit: GOLMOK_EXIT, outside: GOLMOK_OUTSIDE, parent: 'creator' },
  cosmos: { area: COSMOS_AREA, door: COSMOS_DOOR, start: COSMOS_START, exit: COSMOS_EXIT, outside: COSMOS_OUTSIDE, parent: 'golmok' },
};
/** 안내 글에 쓰는 존 이름(테스트 중인 존 포함) */
const ZONE_NAME = { ...SPACE_COLLECTION, creator: '크리에이터 스튜디오', golmok: '골목 마을', cosmos: '우주 연구소' };
/** 그 존의 바깥 장소(나가면 가는 곳) */
export const parentOf = (place) => (houseOf(place) ? HOUSE_DOORS[houseOf(place)].place : ZONE[place]?.parent ?? 'village');
/** 그 장소의 넓이(집 안은 가장 넓은 방) */
const areaAt = (place) => ZONE[place]?.area ?? (houseOf(place) ? HOUSE_ROOM.area : AREA);
const areaOf = (p) => areaAt(p.place);

// 날개 다섯 종(lib/space/wingList.ts와 같다). 날개를 단 사람은 비행 드래곤처럼 날 수 있다
const WINGS = new Set(['sun-feather', 'firefly', 'petal', 'crescent', 'maple']);
/** 날 수 있는지: 비행 드래곤(pet 끝 4) 또는 날개 */
// 얼굴 꾸미기 한 칸(GAME-244). 값의 범위는 앱(decodeDeco)이 다시 본다
const DECO_PART = '[a-z0-9-]{1,24}:-?\\d{1,3}:-?\\d{1,3}:\\d{1,3}:-?\\d{1,3}';
const DECO_RE = new RegExp(`^${DECO_PART}(,${DECO_PART}){0,7}$`);
/** 야시장이 열린 시간인가: 금 · 토 · 일 18~24시 한국 시간(화면 lib/space/golmok.ts nightMarketOn · DB night_market_now와 같다) */
export const marketOn = (t) => { const k = new Date(t + 9 * 3600000); return [0, 5, 6].includes(k.getUTCDay()) && k.getUTCHours() >= 18; };
/** 야시장 가기로 내리는 자리: 옷 노점(분홍) 앞 길 */
export const MARKET_SPOT = { x: 1444, y: 3290 };
const canFly = (p) => /4$/.test(p.pet ?? '') || WINGS.has(p.wing);
export function verifySpaceTicket(ticket, secret) {
  if (typeof ticket !== 'string' || ticket.length > 2048) throw Error('입장 인증이 필요해요.');
  const [data, signature, extra] = ticket.split('.');
  const expected = createHmac('sha256', secret).update(`space:${data || ''}`).digest('base64url');
  if (extra || !signature || signature.length !== expected.length || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) throw Error('입장 인증이 올바르지 않아요.');
  const a = JSON.parse(Buffer.from(data, 'base64url').toString());
  if (!/^[a-f0-9]{64}$/.test(a.id) || typeof a.name !== 'string' || !a.name.trim() || a.name.length > 20 || !Number.isInteger(a.char) || a.char < 1 || a.char > 117 ||
    !/^[a-z0-9]{0,20}$/.test(a.costume) || (a.spaces !== undefined && (!Array.isArray(a.spaces) || a.spaces.length > 20 || !a.spaces.every((s) => typeof s === 'string' && /^[a-z]{1,20}$/.test(s)))) || typeof a.admin !== 'boolean' || (a.lv !== undefined && (!Number.isInteger(a.lv) || a.lv < 1 || a.lv > 999)) || (a.n !== undefined && (!Number.isInteger(a.n) || a.n < 0 || a.n > 999)) || (a.pet !== undefined && !/^[a-z]{1,12}[0-4]?$/.test(a.pet)) || (a.wing !== undefined && !WINGS.has(a.wing)) || !Number.isFinite(a.exp) || a.exp <= Date.now()) throw Error('입장 인증이 만료됐어요. 다시 들어와 주세요.');
  // 칭호 열쇠(GAME-213). 예전 입장권에는 없다
  if (a.title !== undefined && (typeof a.title !== 'string' || !/^[a-z0-9]{1,16}$/.test(a.title))) throw Error('입장 인증이 올바르지 않아요.');
  // 사는 집의 가장 높은 등급(GAME-211 이름표 집 표시). 집이 없거나 예전 입장권이면 없다
  if (a.home !== undefined && (!Number.isInteger(a.home) || a.home < 1 || a.home > 5)) throw Error('입장 인증이 올바르지 않아요.');
  a.spaces ??= []; // 예전 입장권에는 없다 → 마을만
  a.pet ??= ''; // 데리고 다니는 드래곤(GAME-82)과 단계(GAME-83, 'mars3' 성인). 예전 입장권에는 없다
  // 내 팀(풀 수 없는 값)과 팀장 여부(GAME-190). 예전 입장권에는 없다
  if ((a.team !== undefined && !/^[a-f0-9]{16}$/.test(a.team)) || (a.lead !== undefined && typeof a.lead !== 'boolean')) throw Error('입장 인증이 올바르지 않아요.');
  // 내 팀 이름(CLS-105b, 강사 화면 팀 채팅 머리표 [2팀]). 사이트가 DB에서 읽어 서명해 넣는다. 예전 입장권에는 없다
  if (a.tname !== undefined && (typeof a.tname !== 'string' || a.tname.length > 30 || /[\u0000-\u001f\u007f]/.test(a.tname))) throw Error('입장 인증이 올바르지 않아요.');
  // 과정 표시(CLS-105c): crs = 내가 수강생인 과정, ops = 내가 운영진(주강사 · 보조강사 · 운영매니저)인 과정. 사이트가 DB my_course_tags()를 풀 수 없는 값으로 바꿔 서명해 넣는다
  for (const k of ['crs', 'ops']) if (a[k] !== undefined && (!Array.isArray(a[k]) || a[k].length > 30 || !a[k].every((x) => typeof x === 'string' && /^[a-f0-9]{16}$/.test(x)))) throw Error('입장 인증이 올바르지 않아요.');
  a.wing ??= ''; // 단 날개(2026-12-14 학생 공개). 예전 입장권에는 없다
  // 얼굴 꾸미기(GAME-244, lib/space/decoList.ts encodeDeco): `id:x:y:s:r`를 쉼표로 8개까지. 예전 입장권에는 없다
  if (a.deco !== undefined && (typeof a.deco !== 'string' || a.deco.length > 400 || (a.deco !== '' && !DECO_RE.test(a.deco)))) throw Error('입장 인증이 올바르지 않아요.');
  a.deco ??= '';
  return a;
}

/** 보이지 않는 글자를 뺀 말 */
const tidy = (text) => typeof text === 'string' ? text.replace(/[\u0000-\u001f\u007f​-‏‪-‮⁦-⁩]/g, ' ').trim() : '';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** lv·n: 레벨과 모은 캐릭터 수(입장 때 앱이 넣는다, 예전 입장권에는 없다). 사람 메뉴에 보인다 */
/** moves 묶음에 싣는 보는 방향 번호(0 옆 · 1 앞 · 2 뒤). 예전 앱은 다섯째 칸까지만 읽어 그대로 돈다 */
const FACES = ['side', 'front', 'back'];
// 받은 정령의 가호(GAME-166h): 캐릭터 옆 표시용. 효과는 사이트 DB가 정하고 여기서는 보여 주기만 한다
const SPIRITS = new Set(['wood', 'fire', 'earth', 'metal', 'water']);
export function readBuffs(list, t) {
  if (!Array.isArray(list) || list.length > 5) return null;
  const out = [];
  for (const b of list) {
    if (!b || !SPIRITS.has(b.e) || typeof b.from !== 'string' || !Number.isFinite(b.left)) return null;
    const left = Math.min(3_600_000, Math.round(b.left));
    if (left > 0 && !out.some((x) => x.e === b.e)) out.push({ e: b.e, from: b.from.trim().slice(0, 20) || '이름 없음', until: t + left });
  }
  return out;
}
const buffView = (p, t = Date.now()) => (p.buffs ?? []).filter((b) => b.until > t).map((b) => ({ e: b.e, from: b.from, left: b.until - t }));
/** 희귀 캐릭터의 스킬(GAME-333): 가장 가까운 한 사람에게만. 누구인지 여기서 정해야 모두의 화면이 같다 */
const SKILL_ONE = new Set([9, 10, 11, 12, 13, 25, 26, 27, 28, 29, 41, 42, 43, 44, 45, 57, 58, 59, 60, 61, 73, 74, 75, 76, 77, 89, 90, 91, 92, 93, 110, 111, 112, 113, 114]), SKILL_ONE_NEAR = 200;
/** 전설 전용 스킬(GAME-326): lib/space/skills.ts와 같은 값 */
const SKILL_CHARS = new Set([9, 10, 11, 12, 13, 14, 15, 16, 25, 26, 27, 28, 29, 30, 31, 32, 41, 42, 43, 44, 45, 46, 47, 48, 57, 58, 59, 60, 61, 62, 63, 64, 73, 74, 75, 76, 77, 78, 79, 80, 89, 90, 91, 92, 93, 94, 95, 96, 97, 101, 110, 111, 112, 113, 114, 115, 116, 117]), SKILL_REST = 1_000; // 기다림 없이 쓴다(2026-12-30 사용자 「초 제한 없애줘」). 1초는 누르고 있을 때 마을이 느려지지 않게 하는 것뿐
const view = (p) => ({ ...(p.onair ? { onair: p.onair } : {}), ...(p.spirit ? { spirit: p.spirit } : {}), ...(buffView(p).length ? { buffs: buffView(p) } : {}), pid: p.pid, name: p.name, ...(p.title ? { title: p.title } : {}), ...(p.home ? { home: p.home } : {}), char: p.char, costume: p.costume, pet: p.pet, ...(p.wing ? { wing: p.wing } : {}), lv: p.lv, n: p.n, x: Math.round(p.x), y: Math.round(p.y), left: p.left, go: p.go, focus: p.focus, sit: p.sit, place: p.place, ...(p.walk ? { walk: true } : {}), ...(p.fly ? { fly: true } : {}), ...(p.dance ? { dance: true } : {}), ...(p.face ? { face: p.face } : {}), ...(p.deco ? { deco: p.deco } : {}) });

export function attachSpace(io, { secret, rooms: maxRooms = 1, roomSize = ROOM_SIZE, now = Date.now, store = null }) {
  const space = io.of('/space');
  const spiritTraces = createSpiritTraces();
  function sendTraceQuota(player, t) {
    const quota = spiritTraces.quota(player.id, t);
    if (player.traceQuota?.remaining === quota.remaining && player.traceQuota.limit === quota.limit) return;
    player.traceQuota = quota;
    player.socket.emit('spirit:quota', quota);
  }
  const rooms = Array.from({ length: maxRooms }, (_, i) => ({ no: i + 1, key: `village-${i + 1}`, people: new Map(), dirty: new Set(), asks: new Map(), fights: new Map(), teamFights: new Map(), day: '', minutes: 0, teams: {}, calls: {}, locks: {}, lockTeams: {}, shares: {}, king: null, ox: null, ghosts: new Map(), tquiz: null }));
  // 숨바꼭질(GAME-189): 마을 방마다 한 판. 시작하면 참가자의 집중·앉기·춤을 푼다
  for (const room of rooms) room.hide = createHide({
    now,
    people: (zone) => [...room.people.values()].filter((p) => p.place === zone).map((p) => ({ pid: p.pid, name: p.name })),
    send: (event, payload) => {
      space.to(room.key).emit(event, payload);
      // 다른 존에서 참가해 마을로 온 사람에게 「원래 존으로 돌아가기」를 띄운다(2026-12-22 사용자 「원래 있던 존으로 돌려보내기」)
      if (event === 'hide:end') for (const p of [...room.people.values()]) hideOver(room, p);
    },
    away: (pid) => [...hideAway.values()].some((w) => w.room === room && w.pid === pid && w.until > now()),
    prepare: (pids) => {
      for (const p of room.people.values()) {
        if (!pids.includes(p.pid)) continue;
        endFocus(room, p);
        if (p.sit) { p.sit = false; space.to(room.key).emit('sit', { pid: p.pid, sit: false }); }
        if (p.dance) { p.dance = false; space.to(room.key).emit('dance', { pid: p.pid, dance: false }); }
      }
    },
  });
  /** 숨바꼭질이 끝났거나 참가를 취소했다. 그 존을 아직 안 연 손님은 바로 원래 있던 곳으로, 나머지는 돌아갈지 고른다 */
  function hideOver(room, p) {
    if (!p.hideFrom) return;
    if (p.hideGuest) hideHome(room, p); else p.socket.emit('hide:home', { place: p.hideFrom.place });
  }
  /** 숨바꼭질을 하러 오기 전에 있던 곳으로 돌려보낸다. 불려서 와 있던 손님 자격도 되돌린다. 갈 수 없게 됐으면 마을로 */
  function hideHome(room, p) {
    const from = p.hideFrom;
    p.hideFrom = null;
    delete p.hideGuest;
    if (from.guest !== undefined && (!from.market || marketOn(now()))) { p.guest = from.guest; if (from.market) p.market = true; }
    if (mayEnter(p, from.place)) { warp(room, p, from.place, from.x, from.y, 'hide'); return true; }
    warp(room, p, 'village', START.x + Math.random() * 360 - 180, START.y + Math.random() * 180 - 90, 'hide');
    return false;
  }
  const HIDE_STAY = '숨바꼭질이 끝날 때까지 다른 곳으로 갈 수 없어요.';
  const banned = new Map(); // 계정 → 다시 들어올 수 있는 때
  const luckyUsed = new Map(); // 전설 축하 표 → 끝나는 때(한 번만 쓰게, GAME-94)
  // 꼬마 AI: 마을마다 한 마리, 판마다 한 번. 누가 잡으면 모든 마을에서 사라진다
  let botSlot = -1, botDone = false, active = null, lastCall = -1; // active: 지금 나와 있는 것 { kind, n }. 잡힐 때까지 남는다(2026-12-02 사용자 요청)
  // 서버를 다시 켜도 안 잡힌 꼬마 AI는 그대로 남게 기억해 둔다
  // 이번 판(slot)이 이미 나왔는지도 같이 기억한다: 안 그러면 잡힌 뒤 서버를 다시 켤 때 같은 판 꼬마 AI가 또 나온다
  // (2026-12-09 17:21 잡힘 → 17:23 서버 배포로 다시 켬 → 또 나옴. 사용자 「30분동안 AI봇이 세마리 나왔다는데」)
  const keepBot = () => { store?.remember?.('bot', { ...(active ?? {}), slot: botSlot, done: botDone }).catch((e) => console.error('bot save', e.message)); };
  let botReady = !store?.recall; // 기억을 다 읽기 전에는 새로 내보내지 않는다(읽기가 늦으면 같은 판이 또 나온다)
  store?.recall?.('bot').then((v) => {
    if (v && Number.isInteger(v.slot) && v.done && v.slot === slotOf(now()) && (botSlot === -1 || botSlot === v.slot)) { botSlot = v.slot; botDone = true; }
    if (!active && v && (v.kind === 'slot' || v.kind === 'call') && Number.isInteger(v.n)) { active = { kind: v.kind, n: v.n }; if (v.kind === 'call') lastCall = Math.max(lastCall, v.n); botSlot = slotOf(now()); botDone = true; } }).catch((e) => console.error('bot load', e.message)).finally(() => { botReady = true; });
  const bots = new Map(); // 마을 → 자리. 하루 한 번 제한은 없다(2026-12-02 사용자 요청)
  const botView = (room) => { const b = bots.get(room.key); return b ? { x: Math.round(b.x), y: Math.round(b.y), left: b.left } : null; };
  // 다음 꼬마 AI가 나오기까지 남은 시간(ms). 마을 위에 작은 카운트다운으로 보인다(2026-12-02 사용자 요청)
  const botIn = (t = now()) => { const k = slotOf(t), from = appearAt(secret, k); return Math.max(0, (t < from && !(botSlot === k && botDone) ? from : appearAt(secret, k + 1)) - t); };
  function botGone(by = null) {
    active = null;
    keepBot();
    for (const r of rooms) if (bots.delete(r.key)) space.to(r.key).emit('bot', { gone: true, by: by?.pid ?? null, name: by?.name ?? null, next: botIn() });
  }
  function botTick(t) {
    if (!botReady) return;
    const k = slotOf(t), from = appearAt(secret, k);
    if (k !== botSlot) { botSlot = k; botDone = t > from + STAY; }
    if (!active && !botDone && t >= from && t <= from + STAY) { active = { kind: 'slot', n: k }; botDone = true; keepBot(); }
    if (!active) return;
    for (const r of rooms) {
      let b = bots.get(r.key);
      if (!b) {
        const [x, y] = SPOTS[Math.floor(Math.random() * SPOTS.length)];
        b = { x, y, left: false, speed: 210, dir: 0 };
        bots.set(r.key, b);
        space.to(r.key).emit('bot', { ...botView(r), start: true });
      } else if (r.people.size) {
        drift(b, [...r.people.values()].filter((p) => p.place === 'village'), 0.1, AREA, QUIET);
        space.to(r.key).emit('bot', botView(r));
      }
    }
  }

  // 대결 중인 두 사람(GAME-34). 머리 위 표시에만 쓴다. 승부는 사이트 DB가 정한다
  const fightView = (f) => ({ a: f.a, b: f.b });
  function endFight(room, id, win = null) {
    const f = room.fights.get(id);
    if (!f) return;
    room.fights.delete(id);
    space.to(room.key).emit('fight', { ...fightView(f), on: false, win });
  }
  // 타격 대결(GAME-103)이 끝나면 서명한 결과를 두 사람에게 준다. 한 사람이 나갔어도 남은 사람에게 준다(나가서 지는 걸 피하지 못한다)
  function finishStrike(room, id) {
    const f = room.fights.get(id);
    if (!f?.strike || f.sent) return;
    f.sent = true;
    const { win, body } = strikeResult(f, id, now());
    const token = oxSign('strike', body);
    for (const p of room.people.values()) if (p.pid === f.a || p.pid === f.b) p.socket.emit('strike:end', { id, hits: f.hits, token });
    endFight(room, id, win);
  }

  // 팀 타격 대결(GAME-206, teamStrike.mjs): 끝나면 이 방에서 센 결과에 서명해 방에 있는 참가자에게 준다
  function finishTeamStrike(room, id) {
    const f = room.teamFights.get(id);
    if (!f || f.sent) return;
    f.sent = true;
    const token = oxSign('teamstrike', teamStrikeResult(f, room.no, now()));
    for (const p of room.people.values()) if (teamStrikeSide(f, p.id) >= 0) p.socket.emit('teamstrike:end', { id, hits: f.hits, token });
    setTimeout(() => room.teamFights.delete(id), 30000);
  }

  const december = () => new Date(now() + 9 * 3600 * 1000).getUTCMonth() === 11;
  for (const r of rooms) r.screen = createScreen({ now, december, send: (v) => space.to(r.key).emit('screen', v), save: (v) => { store?.remember?.(`screen:${r.key}`, v).catch((e) => console.error('screen save', e.message)); } });
  for (const r of rooms) store?.recall?.(`screen:${r.key}`).then((v) => { if (v) r.screen.restore(v); }).catch((e) => console.error('screen load', e.message));

  // OX 퀴즈존(GAME-84): 서명·왕·라운드·유령
  const oxSign = (kind, body) => { const data = Buffer.from(JSON.stringify(body)).toString('base64url'); return `${data}.${createHmac('sha256', secret).update(`space:${kind}:${data}`).digest('base64url')}`; };
  const oxOk = (text, sig) => {
    if (typeof sig !== 'string' || sig.length > 100) return false;
    const want = Buffer.from(createHmac('sha256', secret).update(text).digest('base64url')), got = Buffer.from(sig);
    return got.length === want.length && timingSafeEqual(got, want);
  };
  // 그림으로 말해요(GAME-253): 방마다 한 판. 꼴등 얼굴 낙서는 계정마다 6시간. 서버를 다시 켜도 남게 저장소에도 적는다
  // (2026-12-29 사용자 「조고구마 6시간 안된거같은데 왜 얼굴낙서 없어졌지?」)
  const doodles = new Map(); // 계정 id → { strokes, until }
  let doodleSave = Promise.resolve();
  const keepDoodles = () => {
    if (!store?.remember) return;
    for (const [id, d] of doodles) if (d.until <= now()) doodles.delete(id);
    const value = [...doodles].map(([id, d]) => ({ id, ...d }));
    doodleSave = doodleSave.then(() => store.remember('doodles', value)).catch((e) => console.error('doodle save', e.message)); // 순서대로 적는다
  };
  store?.recall?.('doodles').then((list) => {
    for (const d of Array.isArray(list) ? list : []) {
      if (typeof d?.id !== 'string' || !Array.isArray(d.strokes) || !(d.until > now()) || doodles.has(d.id)) continue;
      doodles.set(d.id, { strokes: d.strokes, until: d.until });
      // 읽는 사이에 먼저 들어온 사람에게도 보이게
      for (const r of rooms) for (const p of r.people.values()) if (p.id === d.id) space.to(r.key).emit('doodle', { pid: p.pid, strokes: d.strokes, until: d.until });
    }
  }).catch((e) => console.error('doodle load', e.message));
  // 6시간이 지난 낙서는 아무도 없을 때도 저장소에서 지운다
  setInterval(() => { if ([...doodles.values()].some((d) => d.until <= now())) keepDoodles(); }, 10 * 60_000).unref();
  const doodleOf = (p) => { const d = doodles.get(p.id); if (!d) return null; if (d.until <= now()) { doodles.delete(p.id); keepDoodles(); return null; } return d; };
  const byPid = (room, pid) => [...room.people.values()].find((p) => p.pid === pid);
  for (const room of rooms) room.draw = createDraw({
    now,
    people: () => [...room.people.values()].map((p) => ({ pid: p.pid, name: p.name })),
    send: (event, payload) => space.to(room.key).emit(event, payload),
    sendTo: (pid, event, payload) => byPid(room, pid)?.socket.emit(event, payload),
    pickTicket: (pid, game, round) => oxSign('drawpick', { id: byPid(room, pid)?.id, game, round, exp: now() + 60000 }),
    // 다른 정답이나 뜻이 딸린 제시어는 그것까지 서명한다(lib/space/drawToken.ts signDrawWord와 같다)
    wordOk: (game, round, word, sig, also = [], mean = '') => oxOk(also.length || mean ? `space:draww2:${game}:${round}:${JSON.stringify([word, also, mean])}` : `space:draww:${game}:${round}:${word}`, sig),
    rewardTicket: (pid, game, rank) => oxSign('drawrank', { id: byPid(room, pid)?.id, game, rank, exp: now() + 600000 }),
    doodled: (pid, strokes, until, players) => {
      const who = (x) => byPid(room, x) ?? [...drawAway.values()].find((w) => w.room === room && w.pid === x), p = who(pid);
      if (!p) return;
      // 앞 꼴등이 이 판에 참가했으면 그 낙서는 지운다. 참가하지 않은 사람의 낙서는 6시간까지 그대로 둔다
      // (2026-12-29 사용자 「같은 사람이 다른 판에 참여했을때만 지워지게 해야할듯, 그 사람이 참여하지 않은 판이 열리면 그땐 지워지면 안되지」)
      for (const other of players) {
        const q = other !== pid && who(other);
        if (q && doodles.delete(q.id)) space.to(room.key).emit('doodle', { pid: other, strokes: [], until: 0 });
      }
      if (strokes.length) doodles.set(p.id, { strokes, until }); else doodles.delete(p.id);
      keepDoodles();
      space.to(room.key).emit('doodle', { pid, strokes, until });
    },
    badWord: (t) => hasBadWord(t),
  });
  /** 지금 왕(5분 안, 중세 왕국에 있는 사람만) */
  const kingView = (room) => {
    const k = room.king, t = now();
    if (!k || k.until <= t) return null;
    const p = [...room.people.values()].find((x) => x.pid === k.pid);
    return p && p.place === 'medieval' ? { pid: k.pid, left: k.until - t } : null;
  };
  const ghostView = (room) => { const t = now(); return [...room.ghosts].filter(([, u]) => u > t).map(([pid, u]) => ({ pid, left: u - t })); };
  /** 조별 퀴즈(GAME-284): 사람마다 「내가 고른 것」이 달라 한 명씩 보낸다 */
  const tellTeamQuiz = (room) => { for (const p of room.people.values()) p.socket.emit('tquiz', teamQuizView(room.tquiz, p.id)); };
  const oxView = (room) => (room.ox?.phase === 'play' ? { round: room.ox.round, category: room.ox.category, statement: room.ox.statement, left: Math.max(0, room.ox.endsAt - now()), king: room.ox.king } : null);
  function setKing(room, p) {
    p.crownedAt = p.satAt;
    room.king = { pid: p.pid, until: now() + KING_MS };
    space.to(room.key).emit('king', kingView(room));
  }
  /** 시간이 끝나면 중세 왕국 사람마다 선 곳(O·X·밖)을 서명해 보낸다. 그 사람 앱이 사이트에 내고 정답을 받아 온다 */
  function oxJudge(room) {
    const ox = room.ox;
    if (!ox || ox.phase !== 'play') return;
    ox.phase = 'judge';
    const t = now();
    for (const p of room.people.values()) {
      if (p.place !== 'medieval') continue;
      const side = oxSide(p);
      if (side) ox.sides.set(p.pid, side);
      p.socket.emit('ox:judge', { round: ox.round, side, token: oxSign('oxside', { id: p.id, round: ox.round, side, exp: t + 120000 }) });
    }
    ox.timer = setTimeout(() => oxFinish(room, null), OX_REVEAL_WAIT);
  }
  /** 정답이 오면 틀린 쪽에 선 사람을 1분 유령으로. 정답이 안 오면 그냥 끝 */
  function oxFinish(room, answer) {
    const ox = room.ox;
    if (!ox) return;
    clearTimeout(ox.timer);
    room.ox = null;
    const t = now();
    if (answer) for (const [pid, side] of ox.sides) if (side !== answer) room.ghosts.set(pid, t + GHOST_MS);
    space.to(room.key).emit('ox:done', { round: ox.round, answer, ghosts: ghostView(room) });
  }

  const roomOf = (id) => rooms.find((r) => r.people.has(id));
  const free = () => rooms.find((r) => r.people.size < roomSize);
  // 숨바꼭질 중에 접속이 끊긴 사람을 잠깐 기억한다(GAME-197). 20초 안에 돌아오면 같은 번호·같은 자리로 판에 그대로 남는다
  const drawAway = new Map(); // 그림으로 말해요 중에 끊긴 사람: 계정 id → { room, pid, id }. 그 판이 끝날 때까지 남는다
  const HIDE_AWAY_MS = 20000;
  const hideAway = new Map(); // 계정 id → { room, pid, x, y, until }
  const today = () => new Date(now() + 9 * 3600 * 1000).toISOString().slice(0, 10);

  function stats(room) {
    if (room.day !== today()) { room.day = today(); room.minutes = 0; }
    const list = [...room.people.values()];
    const t = now();
    const running = list.reduce((sum, p) => sum + (p.focus ? Math.min(p.focus.minutes * 60000, t - p.since) / 60000 : 0), 0);
    return { people: list.length, focusing: list.filter((p) => p.focus).length, minutes: Math.floor(room.minutes + running) };
  }
  const tellStats = (room) => space.to(room.key).emit('stats', stats(room));

  function endFocus(room, p) {
    if (!p.focus) return;
    stats(room); // 날짜가 바뀌었으면 먼저 0으로
    const minutes = Math.min(p.focus.minutes, (now() - p.since) / 60000);
    if (minutes >= 1) room.minutes += minutes;
    p.focus = null;
    space.to(room.key).emit('focus', { pid: p.pid, focus: null });
    tellStats(room);
  }
  // 순간 이동(GAME-73 사람 목록 「이 사람에게 가기」·관리자 「모두 모으기」): 집중·앉기를 끝내고 장소와 자리를 옮겨 방 모두에게 알린다
  /** 오피스 팀 구역에 있는 사람들(잠그기·화면 공유용) */
  const teamZone = (p) => { const z = zoneOf(p); return z && TEAM_IDS.has(z) ? z : null; };
  const teamPeople = (room) => [...room.people.values()].map((p) => ({ pid: p.pid, zone: teamZone(p) })).filter((p) => p.zone);
  /** 팀 통화가 바뀌면 그 구역 사람에게는 목록을, 방 모두에게는 사람 수만 알린다.
   *  나간 사람(gone)의 연결은 남은 한 사람이 서명표로 닫게 해서, 화면을 고친 사람이 나간 뒤에도 몰래 듣지 못하게 한다 */
  function callTell(room, zone, gone = []) {
    const list = callView(room.calls, zone);
    for (const p of room.people.values()) if (teamZone(p) === zone) p.socket.emit('calls', { zone, list });
    space.to(room.key).emit('callzones', callZones(room.calls));
    const left = gone.length ? [...room.people.values()].find((p) => room.calls[zone]?.[p.pid]) : null;
    if (left) left.socket.emit('call:gone', gone.flatMap((g) => [g.push, g.pull]).filter(Boolean).map((session) => oxSign('callgone', { session, exp: now() + 60000 })));
  }
  /** 아무도 없는 잠금은 풀고, 구역을 떠난 사람의 공유는 끝낸다 */
  function tidyTeam(room) {
    const people = teamPeople(room);
    const freed = tidyLocks(room.locks, people);
    for (const zone of freed) delete room.lockTeams[zone];
    if (freed.length) space.to(room.key).emit('locks', room.locks);
    if (tidyShares(room.shares, people).length) space.to(room.key).emit('shares', room.shares);
    const gone = tidyCalls(room.calls, people);
    for (const zone of new Set(gone.map((g) => g.zone))) callTell(room, zone, gone.filter((g) => g.zone === zone));
  }
  /** 팀장이 잠근 팀 방이면 같은 팀원을 드나들 수 있는 사람에 넣는다(GAME-190, 2026-12-15 사용자 「팀장이 … 잠그면 해당 팀원들은 전부다 드나들수 있게」) */
  function admit(room, zone, p) {
    const allow = zone ? room.locks[zone] : null;
    if (!allow || allow.includes(p.pid) || !p.team || room.lockTeams[zone] !== p.team) return;
    allow.push(p.pid);
    space.to(room.key).emit('locks', room.locks);
  }
  /** 들어오거나 팀이 바뀐 사람을 자기 팀장이 잠근 방들에 넣는다. 화면도 이 목록으로 잠긴 방을 막아서, 걸어가기 전에 들어 있어야 한다 */
  const admitAll = (room, p) => { for (const zone of Object.keys(room.lockTeams)) admit(room, zone, p); };
  function warp(room, p, place, x, y, why, extra) {
    endFocus(room, p);
    if (p.sit) { p.sit = false; space.to(room.key).emit('sit', { pid: p.pid, sit: false }); }
    if (p.dance) { p.dance = false; space.to(room.key).emit('dance', { pid: p.pid, dance: false }); }
    const area = areaAt(place);
    Object.assign(p, { place, x: clamp(x, area.left, area.right), y: clamp(y, area.top, area.bottom), go: false, reach: 0, at: now() });
    keepGuest(p);
    p.tracePositions = [];
    observeTracePosition(p, now());
    room.dirty.delete(p);
    space.to(room.key).emit('where', { ...view(p), why, ...extra });
    tidyTeam(room);
  }
  /** 그 장소에 들어갈 수 있는 사람인가(마을은 누구나, 오피스는 컬렉션을 연 사람·관리자) */
  const mayEnter = (p, place) => { const at = houseOf(place) ? parentOf(place) : place; return opened(p, at) || (p.guest !== undefined && p.guest === at); }; // 집 안은 그 집이 있는 존에 갈 수 있으면 된다
  /** 자기 컬렉션으로 연 존인가(불려서 온 손님 자리는 빼고) */
  const opened = (p, zone) => zone === 'village' || p.admin === true || (p.spaces ?? []).includes(zone);
  // 불려서 들어가기(GAME-247, 2026-12-22 사용자 「존에 입장 못했을때 같이 게임을 못하는 경우가 생겨서 소외감이 드는거 같더라고」
  //  「이미 존이 열린 사람이 부르기 했을때는 올수있게 해줄까?」 → 질문지 「존 전체, 나가면 끝」).
  // 그 존을 연 사람이 부르면 아직 안 열린 사람도 손님(guest)으로 그 존 전체를 다닌다. 그 존을 벗어나면 손님 자격이 끝난다.
  const canHost = (host, zone) => zone !== 'village' && opened(host, zone);
  const mayCome = (you, host, zone) => mayEnter(you, zone) || canHost(host, zone);
  /** 손님 자격은 그 존(과 그 존의 집) 안에 있는 동안만 */
  const keepGuest = (p) => { if (p.guest !== undefined && (houseOf(p.place) ? parentOf(p.place) : p.place) !== p.guest) { delete p.guest; delete p.market; delete p.hideGuest; } };
  function leave(room, p) {
    endFocus(room, p);
    if (room.hide.has(p.pid) && p.place === room.hide.zone()) hideAway.set(p.id, { room, pid: p.pid, place: p.place, x: p.x, y: p.y, from: p.hideFrom, guest: p.guest, market: p.market, hideGuest: p.hideGuest, until: now() + HIDE_AWAY_MS });
    else room.hide.drop(p.pid);
    // 그림으로 말해요: 접속이 잠깐 끊긴 것이면 자리를 남겨 두고 돌아오면 이어서 한다(2026-12-30 사용자 「왜 자꾸 그림그리기 게임하다가 중간에 나가져?」)
    if (room.draw.has(p.pid) && room.draw.view()?.phase !== 'gather') drawAway.set(p.id, { room, pid: p.pid, id: p.id });
    else room.draw.drop(p.pid);
    room.people.delete(p.id);
    if (drawAway.has(p.id)) room.draw.away(p.pid);
    room.screen.leave(p.id);
    for (const [id, f] of room.fights) if ((f.a === p.pid || f.b === p.pid) && !f.strike) endFight(room, id);
    room.dirty.delete(p);
    space.to(room.key).emit('leave', p.pid);
    tidyTeam(room);
    tellStats(room);
  }

  space.use((socket, next) => {
    try {
      const a = verifySpaceTicket(socket.handshake.auth?.ticket, secret);
      if ((banned.get(a.id) ?? 0) > now()) throw Error('잠시 들어올 수 없어요. 나중에 다시 와 주세요.');
      if (!roomOf(a.id) && !free()) throw Error('마을이 가득 찼어요. 잠시 뒤 다시 와 주세요.');
      socket.data.actor = a;
      next();
    } catch (e) { next(Error(e instanceof Error ? e.message : '들어오지 못했어요.')); }
  });

  space.on('connection', (socket) => {
    const a = socket.data.actor;
    // 같은 계정이 다른 탭에서 들어오면 먼저 있던 쪽을 내보낸다
    const before = roomOf(a.id);
    if (before) {
      const old = before.people.get(a.id);
      leave(before, old);
      old.socket.emit('bye', '다른 창에서 들어와서 여기는 나갔어요.');
      old.socket.disconnect(true);
    }
    const away = hideAway.get(a.id);
    hideAway.delete(a.id);
    const rejoin = away && away.until > now() && away.room.hide.has(away.pid) && away.room.people.size < roomSize ? away : null;
    if (away && !rejoin) away.room.hide.drop(away.pid);
    const drew = drawAway.get(a.id);
    drawAway.delete(a.id);
    const redraw = drew && drew.room.draw.has(drew.pid) && drew.room.people.size < roomSize && (!rejoin || rejoin.room === drew.room) ? drew : null;
    if (drew && !redraw) drew.room.draw.drop(drew.pid);
    const room = rejoin ? rejoin.room : redraw ? redraw.room : free();
    if (!room) { socket.emit('bye', '마을이 가득 찼어요. 잠시 뒤 다시 와 주세요.'); socket.disconnect(true); return; }
    const me = {
      socket, id: a.id, pid: randomBytes(6).toString('hex'), name: a.name.trim(), char: a.char, costume: a.costume, pet: a.pet, wing: a.wing, deco: a.deco, spaces: a.spaces, admin: a.admin, title: a.title, home: a.home, lv: a.lv, n: a.n, team: a.team, tname: a.tname, crs: a.crs ?? [], ops: a.ops ?? [], lead: a.lead === true,
      x: START.x + Math.random() * 360 - 180, y: START.y + Math.random() * 180 - 90, place: 'village', left: false, go: false, sit: false, focus: null, since: 0,
      at: now(), budget: 20, budgetAt: now(), says: [], cheers: [], changes: [], asks: [], gifts: [],
    };
    if (redraw) me.pid = redraw.pid;
    // 새로 고침해도 같은 장소로(2026-12-02 사용자 「새로 고침하면 마을로 가네, 똑같은 존 유지」). 들어갈 수 있는 장소일 때만, 그 장소 입구에서 시작
    const back = socket.handshake.auth?.place;
    if (rejoin) Object.assign(me, { pid: rejoin.pid, place: rejoin.place, x: rejoin.x, y: rejoin.y, hideFrom: rejoin.from ?? null, ...(rejoin.guest !== undefined && { guest: rejoin.guest }), ...(rejoin.market && { market: true }), ...(rejoin.hideGuest && { hideGuest: true }) });
    else if (typeof back === 'string' && Object.hasOwn(ZONE, back) && mayEnter(me, back)) {
      const spot = ZONE[back].start;
      Object.assign(me, { place: back, x: spot.x + Math.random() * 60 - 30, y: spot.y + Math.random() * 30 - 15 });
    }
    room.people.set(a.id, me);
    socket.join(room.key);
    admitAll(room, me);
    room.screen.tick();
    const expiry = setTimeout(() => socket.disconnect(true), Math.min(a.exp - now(), 2147483647));
    me.traceQuota = spiritTraces.quota(me.id, now());
    socket.emit('welcome', { spiritQuota: me.traceQuota, me: me.pid, admin: a.admin, room: room.no, people: [...room.people.values()].map(view), stats: stats(room), bot: botView(room), botIn: botView(room) ? null : botIn(), fights: [...room.fights.values()].map(fightView), screen: room.screen.view(), teams: room.teams, locks: room.locks, shares: room.shares, callZones: callZones(room.calls), king: kingView(room), ox: oxView(room), hide: room.hide.view(), ghosts: ghostView(room), tquiz: teamQuizView(room.tquiz, me.id), spiritTraces: spiritTraces.snapshot(room.key, now()) });
    socket.to(room.key).emit('join', view(me));
    // 얼굴 낙서(GAME-253): 들어온 사람의 낙서는 모두에게, 방에 있던 사람들의 낙서는 들어온 사람에게
    { const d = doodleOf(me); if (d) space.to(room.key).emit('doodle', { pid: me.pid, strokes: d.strokes, until: d.until }); }
    for (const p of room.people.values()) { const d = p !== me && doodleOf(p); if (d) socket.emit('doodle', { pid: p.pid, strokes: d.strokes, until: d.until }); }
    if (room.draw.view()) socket.emit('draw', room.draw.view());
    if (redraw) setTimeout(() => { if (room.people.get(a.id) === me) room.draw.resume(me.pid); }, 800); // 화면이 소식을 들을 준비를 한 뒤에
    tellStats(room);

    // 1초에 20번까지
    const allowed = () => {
      const t = now();
      me.budget = Math.min(40, me.budget + ((t - me.budgetAt) / 1000) * 20);
      me.budgetAt = t;
      return me.budget >= 1 && --me.budget >= 0;
    };
    socket.on('move', (m) => {
      if (!allowed() || !m || !Number.isFinite(m.x) || !Number.isFinite(m.y)) return;
      // 숨바꼭질(GAME-189): 숨는 시간의 술래는 제자리
      if (room.hide.frozen(me.pid)) { socket.emit('place', { x: me.x, y: me.y }); return; }
      const t = now(), dx = m.x - me.x, dy = m.y - me.y, far = Math.hypot(dx, dy);
      // 순간 이동을 막는다: 걸을 수 있는 거리까지만 움직인다.
      // 걸음 값은 통에 모아 쓴다. 메시지가 망에서 몰려 도착해도(사이 시간이 0에 가까워도) 뒤로 당기지 않게(2026-12-02 회원 신고)
      // 1.4 = 용 타기(×1.2) × 불의 가호(×1.1, GAME-166h)에 망 흔들림 여유
      me.reach = Math.min(RUN * 1.4 * 1.5 + 40, (me.reach ?? RUN * 0.6) + RUN * 1.4 * Math.max(0, (t - me.at) / 1000));
      const k = far > me.reach ? me.reach / far : 1;
      me.reach -= far * k;
      me.at = t;
      const area = areaOf(me), was = teamZone(me);
      const nx = clamp(me.x + dx * k, area.left, area.right), ny = clamp(me.y + dy * k, area.top, area.bottom);
      // 잠긴 팀 구역에는 잠글 때 안에 있던 사람만 들어간다(밖에서 들어오려 하면 제자리)
      const into = me.place === 'office' ? teamZone({ place: 'office', x: nx, y: ny }) : null;
      if (into && into !== was) admit(room, into, me);
      if (into && into !== was && lockedOut(room.locks, into, me.pid)) { socket.emit('place', { x: me.x, y: me.y }); return; }
      me.x = nx;
      me.y = ny;
      observeTracePosition(me, t);
      if (teamZone(me) !== was) tidyTeam(room);
      me.left = m.left === true;
      me.go = m.go === true;
      // 보는 방향(앞·옆·뒤)도 함께 받아 남에게 그대로 전한다. 남의 화면이 움직인 자리로 짐작하면 짧게 돌아선 뒷모습이 안 전해졌다(2026-12-11 사용자 「다른 사람 화면에선 앞모습 보이고 내 화면에선 뒷모습」)
      if (m.face === 'front' || m.face === 'side' || m.face === 'back') me.face = m.face;
      room.dirty.add(me);
      if (me.go) { endFocus(room, me); stand(); }
      // 앉은 채로 자리까지 마저 다가가다(앱은 앉기를 누르면 가까운 의자로 붙이며 바로 앉는다. 서버는 걸음만큼씩 옮긴다)
      // 남이 앉은 자리에 닿으면 앉기와 같게 한다. 한 의자에 둘이 겹쳐 앉지 않게(2026-12-03 사용자 「중복으로 앉아지는거」)
      else if (me.sit && takeSeat(t)) { endFocus(room, me); stand(); }
      // 앉은 채로 왕좌까지 다가가 닿으면 그때 왕이 된다. 한 번 앉은 동안에는 한 번만(5분이 지나면 일어났다 다시 앉아야 한다)
      else if (me.sit && me.crownedAt !== me.satAt && atThrone(me)) setKing(room, me);
      // 조금 모자란 것은 다음 걸음에 따라잡으니 되돌리지 않는다. 크게 벗어났을 때만 제자리로
      if (far - far * k > 80) socket.emit('place', { x: me.x, y: me.y });
    });
    // 정령의 샘(GAME-166k·l): 샘 구역에서 E를 누르면 1시간 동안 동시에 둘 수 있는 표식이 10개
    socket.on('spirit:spring', (ack) => {
      if (typeof ack !== 'function') return;
      if (!allowed()) return ack({ ok: false, error: '잠시 뒤 다시 시도해 주세요.' });
      // 날고 있어도 받는다(2026-12-18 사용자 「왜 안받아져」 → 「날고 있어도 받기」)
      if (!insideSpring(me)) return ack({ ok: false, error: '정령의 샘 가까이에서 받아 주세요.' });
      const t = now();
      spiritTraces.spring(me.id, t);
      sendTraceQuota(me, t);
      ack({ ok: true, ...spiritTraces.quota(me.id, t) });
    });
    socket.on('spirit:plant', (ticket, ack) => {
      if (typeof ack !== 'function') return;
      if (!allowed()) return ack({ ok: false, error: '잠시 뒤 다시 시도해 주세요.' });
      const t = now();
      const signed = readTraceTicket(ticket, secret, me.id, t);
      if (!signed) return ack({ ok: false, error: '표식 정보를 다시 확인해 주세요.' });
      const { added, removed, removedElsewhere, updated, reactions, ...result } = spiritTraces.plant(room.key, me, signed, t);
      if (added) {
        for (const id of removedElsewhere ?? []) space.emit('spirit:trace-removed', id);
        space.to(room.key).emit('spirit:traces', { added, removed });
      }
      if (!added) for (const id of removed ?? []) space.to(room.key).emit('spirit:trace-removed', id);
      for (const trace of updated ?? []) space.to(room.key).emit('spirit:traces', { added: trace, removed: [] });
      if (result.ok) sendTraceQuota(me, t);
      if (reactions?.length) {
        (result.ok ? space.to(room.key) : socket).emit('spirit:reaction', reactions);
        if (result.ok) result.message = [
          result.absorbed && '새 기운이 기존 표식에 흡수됐어요.',
          reactions.some((r) => r.kind === 'control') && '상극으로 상대 표식을 지웠어요.',
          reactions.some((r) => r.kind === 'generate' && r.bonus > 0) && '상생으로 표식 시간이 늘었어요.',
          reactions.some((r) => r.kind === 'generate' && r.bonus === 0) && '상생: 최대 수명 10분에 도달했어요.',
        ].filter(Boolean).join(' ');
      }
      // The planter also receives authoritative state in the acknowledgement.
      // Reconcile even if a transient reconnect missed an incremental broadcast.
      ack(result.ok ? { ...result, traces: spiritTraces.snapshot(room.key, now()) } : result);
    });
    // 스튜디오 PD 책상 ON AIR 의자에 앉은 사람이 「방송 알리기」(2026-12-22 「전체 존에 on air 알림 한번」「자기가 보내고 싶은 어필멘트도 하나」).
    // 한마디(0~30자, 욕설 거름)를 머리 위 말풍선에 걸고, 이 마을의 모든 존에 한 줄 알린다. 알림은 한 계정 10분에 한 번
    socket.on('onair', (text, ack) => {
      const done = typeof ack === 'function' ? ack : () => {};
      if (!allowed()) return done({ ok: false, error: '잠시 뒤 다시 해 주세요.' });
      if (!me.sit || me.place !== 'creator' || Math.hypot(me.x - ONAIR_SEAT.x, me.y - ONAIR_SEAT.y) >= 20) return done({ ok: false, error: 'PD 책상 의자에 앉아서 알릴 수 있어요.' });
      const clean = tidy(text);
      if (clean.length > ONAIR_MAX) return done({ ok: false, error: `한마디는 ${ONAIR_MAX}자까지예요.` });
      if (clean && hasBadWord(clean)) return done({ ok: false, error: '고운 말로 써 주세요.' });
      const t = now();
      if (t - (onAirAt.get(me.id) ?? -1e12) < ONAIR_GAP) return done({ ok: false, error: `방송 알림은 10분에 한 번이에요. ${Math.ceil((ONAIR_GAP - (t - onAirAt.get(me.id))) / 60_000)}분 뒤에 다시 알려 주세요.` });
      onAirAt.set(me.id, t);
      me.onair = clean || null;
      space.to(room.key).emit('onair:msg', { pid: me.pid, text: clean });
      space.to(room.key).emit('onair', { name: me.name, text: clean });
      done({ ok: true });
    });
    socket.on('say', (text, ack) => {
      if (typeof ack !== 'function') return;
      if (!allowed()) return ack({ ok: false, error: '잠시 뒤 다시 말해 주세요.' });
      if (me.focus) return ack({ ok: false, error: '집중 중에는 말하지 않아요.' });
      if (me.place === 'village' && isQuiet(me)) return ack({ ok: false, error: '여기는 조용히 공부하는 곳이에요. 광장에서 이야기해 주세요.' });
      const clean = tidy(text);
      if (!clean || clean.length > MAX_TEXT) return ack({ ok: false, error: `1~${MAX_TEXT}자로 말해 주세요.` });
      const t = now();
      me.says = me.says.filter((s) => t - s < 8000);
      if (me.says.length >= 5) return ack({ ok: false, error: '조금 천천히 말해 주세요.' });
      me.says.push(t);
      if (me.place === 'office') {
        // 팀 구역·회의실처럼 칸막이 구역 안에서 한 말은 그 구역 사람에게만 보낸다. 다른 구역에는 아예 가지 않는다.
        // 복도(어느 구역에도 속하지 않은 곳)에서 한 말은 오피스 전체에 들린다(2026-12-03 사용자 「복도일땐 해당 존의 사람들이 다 봐야지」).
        // 대표 자리에 앉아서 한 말은 오피스 전체 공지(zone 'boss')
        if (atBossSeat(me)) {
          for (const p of room.people.values()) if (p.place === 'office') p.socket.emit('say', { pid: me.pid, text: clean, place: me.place, zone: 'boss' });
          return ack({ ok: true });
        }
        // 팀 구역(1팀~11팀) 안에서 한 말도 이제 오피스 전체에 간다. 팀끼리만 할 말은 채팅창 드롭다운 「팀」(say:team)으로 보낸다
        // (CLS-105, 2026-12-24 사용자 「팀구역마다 채팅할수있게 하면 너무 불편한거같아서」). 라운지도 전체로, 회의실만 그 안에서만 들린다
        // (2026-12-24 사용자 「라운지도 그냥 전체 채팅으로 돌려줘, 회의실만 안에서만 들리게」)
        const zone = zoneOf(me) === 'meet' ? 'meet' : 'hall';
        for (const p of room.people.values()) if (p.place === 'office' && (zone === 'hall' || zoneOf(p) === zone)) p.socket.emit('say', { pid: me.pid, text: clean, place: me.place, zone });
      } else space.to(room.key).emit('say', { pid: me.pid, text: clean, place: me.place });
      ack({ ok: true });
    });
    // 팀 채팅(CLS-105, 채팅창 드롭다운 「팀」): 입장권에 든 내 팀(사이트 DB가 정한 값, 풀 수 없음)이 같은 사람에게만 보낸다.
    // 강사(입장권 admin, 서명된 값)는 모든 팀의 팀 말을 받고, 어느 팀 말인지 team(팀 이름)이 붙는다(CLS-105b, 2026-12-24 사용자 「강사도 보게」).
    // 과정 운영진(입장권 ops)은 말한 학생이 수강하는 과정(입장권 crs)의 운영진일 때만 같이 받는다(CLS-105c, 「운영자도 보게」). 다른 과정 운영진은 못 받는다.
    // 이 마을(방) 안이면 어느 장소에 있든 받는다. 팀 구역에 들어가지 않아도 된다. 다른 사람에게는 아예 보내지 않는다(화면에서 숨기는 게 아니다).
    // 귓속말처럼 소리 내지 않는 말이라 조용한 곳에서도 된다. 집중 중에는 안 된다. 보통 말과 같은 빠르기 제한
    socket.on('say:team', (text, ack) => {
      if (typeof ack !== 'function') return;
      if (!allowed()) return ack({ ok: false, error: '잠시 뒤 다시 말해 주세요.' });
      if (!me.team) return ack({ ok: false, error: '아직 팀이 없어요. 팀에 들어가면 팀 채팅을 쓸 수 있어요.' });
      if (me.focus) return ack({ ok: false, error: '집중 중에는 말하지 않아요.' });
      const clean = tidy(text);
      if (!clean || clean.length > MAX_TEXT) return ack({ ok: false, error: `1~${MAX_TEXT}자로 말해 주세요.` });
      const t = now();
      me.says = me.says.filter((s) => t - s < 8000);
      if (me.says.length >= 5) return ack({ ok: false, error: '조금 천천히 말해 주세요.' });
      me.says.push(t);
      const line = { pid: me.pid, name: me.name, text: clean, place: me.place };
      for (const p of room.people.values()) {
        if (p.team === me.team) p.socket.emit('say:team', line);
        else if (p.admin === true || (me.crs.length && p.ops.some((c) => me.crs.includes(c)))) p.socket.emit('say:team', { ...line, team: me.tname || '팀' });
      }
      ack({ ok: true });
    });
    // 귓속말(2026-12-02 사용자 요청): 그 사람에게만 보낸다. 서버에 남기지 않고 말풍선도 띄우지 않는다.
    // 조용한 곳에서도 된다(소리 내지 않는 말). 집중 중인 사람끼리는 안 된다. 보통 말과 같은 빠르기 제한
    socket.on('whisper', (m, ack) => {
      if (typeof ack !== 'function') return;
      if (!allowed() || !m || typeof m.to !== 'string' || m.to === me.pid) return ack({ ok: false, error: '보내지 못했어요.' });
      if (me.focus) return ack({ ok: false, error: '집중 중에는 말하지 않아요.' });
      const you = [...room.people.values()].find((p) => p.pid === m.to);
      if (!you) return ack({ ok: false, error: '상대가 마을에서 나갔어요.' });
      if (you.focus) return ack({ ok: false, error: '집중하고 있는 사람이에요. 끝나면 보내 주세요.' });
      const clean = tidy(m.text);
      if (!clean || clean.length > MAX_TEXT) return ack({ ok: false, error: `1~${MAX_TEXT}자로 말해 주세요.` });
      const t = now();
      me.says = me.says.filter((s) => t - s < 8000);
      if (me.says.length >= 5) return ack({ ok: false, error: '조금 천천히 말해 주세요.' });
      me.says.push(t);
      you.socket.emit('whisper', { from: me.pid, name: me.name, text: clean });
      ack({ ok: true });
    });
    // 그냥 앉기(집중하지 않아도). 걸으면 일어난다
    function stand() { if (me.sit) { me.sit = false; space.to(room.key).emit('sit', { pid: me.pid, sit: false }); } if (me.onair) { me.onair = null; space.to(room.key).emit('onair:msg', { pid: me.pid, text: '' }); } stopDance(); }
    // 춤(GAME-161, 마을 7번 「춤은 7번 단축키로 하면 되겠다」): 제자리에서 춘다. 걷거나 앉거나 다른 곳으로 가면 멈춘다
    function stopDance() { if (me.dance) { me.dance = false; space.to(room.key).emit('dance', { pid: me.pid, dance: false }); } }
    socket.on('spirit:buffs', (list, spirit) => {
      if (!allowed()) return;
      if (spirit !== undefined && spirit !== null && !SPIRITS.has(spirit)) return;
      const buffs = readBuffs(list, now());
      if (!buffs) return;
      me.buffs = buffs;
      // 표시 전용. 실제 효과와 구매 권한은 사이트 DB에서 판정한다.
      if (spirit !== undefined) me.spirit = spirit;
      space.to(room.key).emit('spirit:buffs', { pid: me.pid, buffs: buffView(me, now()), spirit: me.spirit ?? null });
    });
    socket.on('dance', (on) => {
      if (!allowed()) return;
      const t = now();
      if (t - (me.danceAt ?? -1e9) < 300) return;
      me.danceAt = t;
      if (on !== true) return stopDance();
      if (me.dance || me.sit || me.focus || me.go) return;
      me.dance = true;
      space.to(room.key).emit('dance', { pid: me.pid, dance: true });
    });
    // 이미 누가 앉은 자리면 그 사람을 바로 옆에 세우고 내가 앉는다(대표 자리도 같다 — 공지는 그 자리에 앉은 사람이 한다).
    // 못 앉으면 그 까닭을 돌려준다
    function takeSeat(t) {
      const there = [...room.people.values()].find((p) => p !== me && p.sit && p.place === me.place && Math.hypot(p.x - me.x, p.y - me.y) < SEAT_SAME);
      if (!there) return null;
      if (t - (there.satAt ?? -1e9) < STEAL_WAIT) return `${there.name}님이 방금 앉은 자리예요. 조금 뒤에 다시 앉아 보세요.`;
      if (t - (me.stealAt ?? -1e9) < STEAL_WAIT) return '자리는 5초에 한 번만 가져갈 수 있어요.';
      me.stealAt = t;
      const side = there.x >= me.x ? 1 : -1;
      warp(room, there, there.place, me.x + side * STEAL_SIDE, there.y, 'bumped', { by: me.name });
      return null;
    }
    socket.on('sit', (on, ack) => {
      const done = typeof ack === 'function' ? ack : () => {};
      if (!allowed()) return done({ ok: false });
      if (on !== true) { stand(); return done({ ok: true }); }
      if (me.sit) return done({ ok: true });
      const t = now(), taken = takeSeat(t);
      if (taken) return done({ ok: false, error: taken });
      stopDance();
      me.satAt = t;
      me.sit = true;
      me.go = false;
      room.dirty.add(me);
      space.to(room.key).emit('sit', { pid: me.pid, sit: true });
      if (me.onair) { me.onair = null; space.to(room.key).emit('onair:msg', { pid: me.pid, text: '' }); }
      if (atThrone(me)) setKing(room, me);
      done({ ok: true });
    });
    // 집중: 무엇을(topic 번호), 몇 분. 걸으면 끝난다.
    socket.on('focus', (f) => {
      if (!allowed()) return;
      if (f === null) return endFocus(room, me);
      if (!f || !Number.isInteger(f.topic) || f.topic < 0 || f.topic >= TOPICS || ![25, 50].includes(f.minutes)) return;
      endFocus(room, me);
      me.since = now();
      me.go = false;
      me.focus = { topic: f.topic, minutes: f.minutes, since: me.since };
      room.dirty.add(me);
      space.to(room.key).emit('focus', { pid: me.pid, focus: me.focus });
      tellStats(room);
    });
    // 말 없는 응원
    // 축하(2026-12-03 사용자 「누군가 AI 봇을 잡았을 때 축하 보내기」)도 같은 길로, 한도도 같이 센다
    socket.on('cheer', (pid, kind) => {
      if (!allowed() || typeof pid !== 'string' || pid === me.pid) return;
      const t = now();
      me.cheers = me.cheers.filter((s) => t - s < 10000);
      if (me.cheers.length >= 5 || ![...room.people.values()].some((p) => p.pid === pid)) return;
      me.cheers.push(t);
      space.to(room.key).emit('cheer', { from: me.pid, to: pid, ...(kind === 'congrats' ? { kind: 'congrats' } : {}) });
    });
    // 퀴즈 대결(GAME-34) 알림만 전한다. 문제·채점·발자국은 사이트 DB가 정한다
    socket.on('duel', (m, ack) => {
      if (typeof ack !== 'function') return;
      if (!allowed() || !m || typeof m.to !== 'string' || m.to === me.pid || !['ask', 'yes', 'no', 'poor', 'end'].includes(m.what) || typeof m.id !== 'string' || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(m.id)) return ack({ ok: false, error: '신청하지 못했어요.' });
      const you = [...room.people.values()].find((p) => p.pid === m.to);
      if (!you) return ack({ ok: false, error: '상대가 마을에서 나갔어요.' });
      if (m.what === 'ask') {
        if (you.focus) return ack({ ok: false, error: '집중하고 있는 사람에게는 신청할 수 없어요.' });
        const t = now();
        me.asks = me.asks.filter((s) => t - s < 60000);
        if (me.asks.length >= 4) return ack({ ok: false, error: '조금 뒤에 다시 신청해 주세요.' });
        me.asks.push(t);
        room.asks.set(m.id, { from: me.pid, to: you.pid, at: t });
      }
      const asked = room.asks.get(m.id), f = room.fights.get(m.id);
      // 신청받은 사람이 받아들였을 때만 겨루는 표시를 켠다
      if (m.what === 'yes' && asked?.to === me.pid && asked.from === you.pid) {
        room.asks.delete(m.id);
        // 타격 대결(GAME-103): 마을 서버가 10초 동안 때린 수를 센다
        const f = m.strike === true ? newStrike({ a: you.pid, b: me.pid, aid: you.id, bid: me.id }, now()) : { a: you.pid, b: me.pid, until: now() + 45000 };
        room.fights.set(m.id, f);
        space.to(room.key).emit('fight', { a: you.pid, b: me.pid, on: true, ...(f.strike ? { strike: { start: f.start - now(), ms: f.end - f.start } } : {}) });
        if (f.strike) setTimeout(() => finishStrike(room, m.id), f.end - now() + 50);
      }
      if (m.what === 'no' || m.what === 'poor') room.asks.delete(m.id);
      if (m.what === 'end' && f && !f.strike && [f.a, f.b].includes(me.pid)) endFight(room, m.id, m.draw === true ? null : m.lost === true ? (f.a === me.pid ? f.b : f.a) : me.pid);
      you.socket.emit('duel', { from: me.pid, id: m.id, what: m.what });
      ack({ ok: true });
    });
    // 발자국 선물(GAME-57): 번호만 그 사람에게 전한다. 금액과 옮기기는 사이트 DB가 정한다
    socket.on('gift', (m, ack) => {
      if (typeof ack !== 'function') return;
      if (!allowed() || !m || typeof m.to !== 'string' || m.to === me.pid || typeof m.id !== 'string' || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(m.id)) return ack({ ok: false, error: '보내지 못했어요.' });
      const you = [...room.people.values()].find((p) => p.pid === m.to);
      if (!you) return ack({ ok: false, error: '상대가 마을에서 나갔어요.' });
      const t = now();
      me.gifts = me.gifts.filter((s) => t - s < 60000);
      if (me.gifts.length >= 12) return ack({ ok: false, error: '조금 뒤에 다시 보내 주세요.' });
      me.gifts.push(t);
      you.socket.emit('gift', { from: me.pid, name: me.name, id: m.id });
      ack({ ok: true });
    });
    // 정령의 가호 나눔(GAME-166h): 발자국 선물처럼 번호만 그 사람에게 전한다. 누가·몇 번은 사이트 DB가 정한다
    socket.on('spirit:share', (m, ack) => {
      if (typeof ack !== 'function') return;
      if (!allowed() || !m || typeof m.to !== 'string' || m.to === me.pid || typeof m.id !== 'string' || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(m.id)) return ack({ ok: false, error: '전하지 못했어요.' });
      const you = [...room.people.values()].find((p) => p.pid === m.to);
      if (!you) return ack({ ok: false, error: '상대가 마을에서 나갔어요.' });
      const t = now();
      me.gifts = me.gifts.filter((s) => t - s < 60000);
      if (me.gifts.length >= 12) return ack({ ok: false, error: '조금 뒤에 다시 해 주세요.' });
      me.gifts.push(t);
      you.socket.emit('spirit:share', { from: me.pid, name: me.name, id: m.id });
      ack({ ok: true });
    });
    // 전광판(GAME-60): 신청곡은 전광판 앞에서만, 사이트가 유튜브에 확인해 준 표로만
    const screenAck = (ack, why) => { if (typeof ack === 'function') ack(why ? { ok: false, error: why } : { ok: true }); };
    socket.on('screen:add', (ticket, ack) => {
      if (!allowed()) return screenAck(ack, '잠시 뒤 다시 해 주세요.');
      if (me.place !== 'village' || Math.hypot(me.x - SPOT.x, me.y - SPOT.y) > NEAR) return screenAck(ack, '발표 무대 전광판 앞에서 신청해 주세요.');
      let video;
      try { video = verifyVideo(ticket, secret, a.id, now()); } catch (e) { return screenAck(ack, e.message); }
      screenAck(ack, room.screen.add(a.id, me.name, video));
    });
    socket.on('screen:skip', (ack) => { if (allowed()) screenAck(ack, room.screen.skip(a.id, a.admin)); });
    socket.on('screen:back', (ack) => { if (allowed()) screenAck(ack, room.screen.back(a.id, a.admin)); });
    socket.on('screen:pass', (ack) => { if (allowed()) screenAck(ack, room.screen.pass(a.admin)); });
    socket.on('screen:remove', (n, ack) => { if (allowed()) screenAck(ack, room.screen.remove(a.id, a.admin, n)); });
    socket.on('screen:end', (n) => { if (allowed()) room.screen.end(a.id, n); });
    socket.on('screen:watch', (on) => { if (allowed()) room.screen.watch(a.id, on === true); });
    // 전설 캐릭터 축하(GAME-94): 사이트가 서명한 표 하나에 한 번만, 모든 마을에
    socket.on('lucky', (ticket) => {
      if (!allowed()) return;
      let l;
      try { l = verifyLucky(ticket, secret, a.id, now()); } catch { return; }
      const t = now();
      for (const [k, exp] of luckyUsed) if (exp <= t) luckyUsed.delete(k);
      if (luckyUsed.has(l.n)) return;
      luckyUsed.set(l.n, l.exp);
      for (const r of rooms) space.to(r.key).emit('lucky', { name: me.name, char: l.char });
    });
    // 관리자 공지: 모든 마을의 화면 가운데에 띄운다(집중 중이거나 조용한 곳이어도)
    socket.on('notice', (text, ack) => {
      if (typeof ack !== 'function') return;
      if (!a.admin) return ack({ ok: false, error: '관리자만 할 수 있어요.' });
      const clean = tidy(text);
      if (!allowed() || !clean || clean.length > MAX_TEXT) return ack({ ok: false, error: `1~${MAX_TEXT}자로 써 주세요.` });
      for (const r of rooms) space.to(r.key).emit('notice', { text: clean, name: me.name });
      ack({ ok: true });
    });
    // 관리자가 꼬마 AI 부르기. 잡히거나 돌아간 뒤에는 언제든 다시
    socket.on('bot:call', (ack) => {
      if (typeof ack !== 'function') return;
      if (!a.admin || !allowed()) return ack({ ok: false, error: '관리자만 할 수 있어요.' });
      const n = Math.max(lastCall + 1, callOf(now()));
      if (active) return ack({ ok: false, error: '꼬마 AI가 이미 나와 있어요.' });
      lastCall = n;
      active = { kind: 'call', n };
      keepBot();
      ack({ ok: true });
    });
    // 꼬마 AI 잡기: 가까이에 있어야 한다(하루 몇 번이든). 값은 잡은 사람에게만 준다
    // 숨바꼭질(GAME-189): 어느 존에서든 열고(모집 20초), 모집 중에 참가한다
    // 2026-12-30 사용자 「숨바꼭질 모집한 사람이 있는 존에서 시작하게 해주고, 그 존으로 다들 이동시킨다음」: 참가하면 그 존 입구로 옮긴다. 집 안에서 열면 그 집 문 앞에서 한다
    const toHideZone = (zone) => {
      if (me.place === zone) return;
      const inside = houseOf(me.place), door = inside && HOUSE_DOORS[inside].place === zone ? HOUSE_DOORS[inside] : null, spot = door ?? ZONE[zone]?.start ?? START, r = zone === 'village' && !door ? 180 : 40;
      me.hideFrom = { place: me.place, x: me.x, y: me.y, ...(me.guest !== undefined && { guest: me.guest }), ...(me.market && { market: true }) };
      const guest = !mayEnter(me, zone);
      if (guest) me.guest = zone;
      warp(room, me, zone, spot.x + (Math.random() * 2 - 1) * r, spot.y + (door ? 30 : 0) + (Math.random() - 0.5) * r, 'hide');
      if (guest) me.hideGuest = true;
    };
    socket.on('hide:open', (ack) => {
      if (typeof ack !== 'function') return;
      if (!allowed()) return ack({ ok: false, error: '열지 못했어요.' });
      const zone = houseOf(me.place) ? parentOf(me.place) : me.place;
      if (room.hide.view()) return ack({ ok: false, error: '이미 숨바꼭질이 열려 있어요.' });
      toHideZone(zone);
      const r = room.hide.open({ pid: me.pid, name: me.name, zone });
      if (!r.ok) hideOver(room, me);
      ack(r);
    });
    socket.on('hide:join', (ack) => {
      if (typeof ack !== 'function') return;
      if (!allowed()) return ack({ ok: false, error: '참가하지 못했어요.' });
      const v = room.hide.view();
      if (!v || v.phase !== 'gather') return ack({ ok: false, error: '지금은 참가할 수 없어요. 다음 판을 기다려 주세요.' });
      if (v.players.includes(me.pid)) return ack({ ok: true });
      if (v.players.length >= HIDE.MAX) return ack({ ok: false, error: `한 판에 ${HIDE.MAX}명까지 할 수 있어요.` });
      const host = [...room.people.values()].find((p) => p.pid === v.host);
      // 모집한 사람이 연 존이면 아직 안 연 사람도 이번 판 동안만 손님으로 들어온다
      if (!mayEnter(me, v.zone) && !(host && canHost(host, v.zone))) return ack({ ok: false, error: `아직 ${ZONE_NAME[v.zone]} 존에 갈 수 없어요.` });
      toHideZone(v.zone);
      ack(room.hide.join({ pid: me.pid, name: me.name }));
    });
    // 그림으로 말해요(GAME-253): 어느 존에서든 열고 참가한다
    const drawAck = (ack, r) => { if (typeof ack === 'function') ack(r); };
    socket.on('draw:open', (ack) => { if (!allowed()) return drawAck(ack, { ok: false, error: '열지 못했어요.' }); drawAck(ack, room.draw.open({ pid: me.pid, name: me.name })); });
    socket.on('draw:join', (ack) => { if (!allowed()) return drawAck(ack, { ok: false, error: '참가하지 못했어요.' }); drawAck(ack, room.draw.join({ pid: me.pid, name: me.name })); });
    socket.on('draw:leave', (ack) => drawAck(ack, room.draw.leave(me.pid)));
    socket.on('draw:choose', (m, ack) => drawAck(ack, room.draw.choose(me.pid, m?.word, m?.sig, m?.also, m?.mean)));
    socket.on('draw:pass', (ack) => drawAck(ack, allowed() ? room.draw.pass(me.pid) : { ok: false, error: '패스하지 못했어요.' }));
    socket.on('draw:line', (s) => { const line = allowed() && room.draw.stroke(me.pid, s); if (line) socket.to(room.key).emit('draw:line', line); });
    socket.on('draw:clear', () => { if (room.draw.clear(me.pid)) space.to(room.key).emit('draw:clear'); });
    socket.on('draw:erase', (ids) => { const gone = allowed() ? room.draw.erase(me.pid, ids) : []; if (gone.length) socket.to(room.key).emit('draw:erased', gone); });
    socket.on('draw:move', (m) => { const moved = allowed() && room.draw.move(me.pid, m?.ids, m?.dx, m?.dy); if (moved) socket.to(room.key).emit('draw:moved', moved); });
    socket.on('draw:restore', (ids) => { const back = allowed() ? room.draw.restore(me.pid, ids) : []; if (back.length) socket.to(room.key).emit('draw:restored', back); });
    socket.on('draw:edit', (m) => { const v = allowed() && room.draw.edit(me.pid, m); if (v) socket.to(room.key).emit('draw:edited', v); });
    socket.on('draw:sync', (ack) => drawAck(ack, { strokes: room.draw.strokes() }));
    socket.on('draw:guess', (text, ack) => {
      const t = now();
      if (t - (me.guessAt ?? 0) < 600) return drawAck(ack, { ok: false, error: '조금 천천히 적어 주세요.' });
      me.guessAt = t;
      const r = room.draw.guess(me.pid, text);
      if (r.ok && !r.right) {
        if (r.close) socket.emit('draw:say', { pid: me.pid, name: me.name, text: r.text, close: true });
        else space.to(room.key).emit('draw:say', { pid: me.pid, name: me.name, text: r.text });
      }
      drawAck(ack, r.ok ? { ok: true, right: !!r.right } : { ok: false, error: r.error });
    });
    // 판이 끝난 뒤 원래 있던 존으로 돌아가기(그 존에 다시 갈 수 있어야 한다)
    socket.on('hide:back', (ack) => {
      if (typeof ack !== 'function') return;
      if (!allowed() || !me.hideFrom || room.hide.has(me.pid)) return ack({ ok: false, error: '돌아가지 못했어요.' });
      ack(hideHome(room, me) ? { ok: true } : { ok: false, error: '그 존에는 다시 갈 수 없어서 마을로 왔어요.' });
    });
    // 모집 중 참가 취소
    socket.on('hide:leave', (ack) => {
      if (typeof ack !== 'function') return;
      const r = room.hide.leave(me.pid);
      if (r.ok) hideOver(room, me);
      ack(r);
    });
    socket.on('catch', (ack) => {
      if (typeof ack !== 'function') return;
      const b = bots.get(room.key), it = active;
      if (!allowed() || !b || !it) return ack({ ok: false, error: '꼬마 AI가 이미 돌아갔어요.' });
      if (me.place !== 'village' || Math.hypot(b.x - me.x, b.y - me.y) > CATCH) return ack({ ok: false, error: '조금 더 가까이 가야 해요!' });
      botGone(me);
      ack({ ok: true, code: it.kind === 'slot' ? chainCode(secret, it.n) : callCode(secret, it.n) });
    });
    // 장소 옮기기(GAME-73): 오피스 건물 문 앞에서 들어가고, 오피스 입구에서 마을로 나간다. 문에서 멀면 안 된다
    // 집 안에 들어갈 때는 사이트가 집 출입(GAME-222)을 확인하고 서명한 들어가기 표를 함께 보낸다: emit('enter', to, pass, ack). 다른 곳은 emit('enter', to, ack)
    socket.on('enter', (to, passOrAck, maybeAck) => {
      const ack = typeof passOrAck === 'function' ? passOrAck : maybeAck, pass = typeof passOrAck === 'function' ? null : passOrAck;
      if (typeof ack !== 'function') return;
      const hin = houseOf(to), hout = houseOf(me.place);
      if (!allowed() || (to !== 'village' && !Object.hasOwn(ZONE, to) && !hin) || to === me.place) return ack({ ok: false, error: '들어가지 못했어요.' });
      // 숨바꼭질에 참가한 동안에는 다른 존으로 못 간다(GAME-196)
      if (room.hide.has(me.pid)) return ack({ ok: false, error: HIDE_STAY });
      // 집 안(GAME-212): 들어갈 때는 그 집이 있는 존의 문 앞에서, 나갈 때는 어디서든 그 집 문 앞으로(집이 비워지면 화면이 바로 내보낸다)
      if (hin || hout) {
        const d = HOUSE_DOORS[hin ?? hout];
        if (hin ? hout || me.place !== d.place || Math.hypot(me.x - d.x, me.y - d.y) > 260 : to !== d.place) return ack({ ok: false, error: hin ? '집 문 앞에서 들어가 주세요.' : '나가지 못했어요.' });
        if (hin) { try { verifyHousePass(pass, secret, me.id, hin, now()); } catch { return ack({ ok: false, error: '이 집에 들어갈 수 없어요. 새로 고침한 뒤 다시 해 주세요.' }); } }
        endFocus(room, me);
        stand();
        const at = hin ? HOUSE_ROOM.start : { x: d.x, y: d.y + 30 };
        Object.assign(me, { place: to, x: at.x + Math.random() * 40 - 20, y: at.y + Math.random() * 20 - 10, go: false, reach: 0, at: now() });
        keepGuest(me);
        me.tracePositions = [];
        room.dirty.delete(me);
        space.to(room.key).emit('where', view(me));
        tidyTeam(room);
        return ack({ ok: true });
      }
      // 들어갈 때는 바깥 장소(마을, 판타지는 중세 왕국)의 그 존 문, 나갈 때는 지금 존의 나가는 문
      // 야시장 손님이 골목 입구로 나가면(스튜디오를 안 연 사람) 마을로
      if (me.market && me.place === 'golmok' && to === parentOf('golmok') && !mayEnter(me, to)) { warp(room, me, 'village', START.x + (Math.random() - 0.5) * 120, START.y + Math.random() * 40, 'market-out'); return ack({ ok: true }); }
      const from = ZONE[me.place];
      const out = me.place !== 'village' && to === parentOf(me.place);
      const door = out ? from?.exit : ZONE[to]?.door;
      if (!door || (!out && me.place !== parentOf(to))) return ack({ ok: false, error: '들어가지 못했어요.' });
      const band = out ? GATE_BANDS[me.place]?.exitBand : GATE_BANDS[to]?.doorBand;
      if (Math.hypot(me.x - door.x, me.y - door.y) > DOOR_NEAR + 40 && !(band && inBand(me, band, 40))) return ack({ ok: false, error: '문 앞에서 들어가 주세요.' });
      // 짝인 컬렉션이 열린 사람만 들어간다(나가는 건 언제나)
      if (!out && !mayEnter(me, to)) return ack({ ok: false, error: `아직 ${ZONE_NAME[to]} 존에 갈 수 없어요. ${ZONE_NAME[to]} 캐릭터를 하나라도 모으거나 앞 컬렉션 기본 캐릭터를 모두 모으면 열려요.` });
      endFocus(room, me);
      stand();
      const spot = out ? from.outside : ZONE[to].start;
      Object.assign(me, { place: to, x: spot.x + Math.random() * 60 - 30, y: spot.y + Math.random() * 30 - 15, go: false, reach: 0, at: now() });
      keepGuest(me);
      room.dirty.delete(me);
      space.to(room.key).emit('where', view(me));
      tidyTeam(room);
      ack({ ok: true });
    });
    // 존 바로 가기(2026-12-03 사용자 「위쪽 마을을 누르면 바로 다른 존으로 이동」): 문까지 걷지 않고 그 존 시작점으로. 권한은 문과 같고 3초에 한 번
    socket.on('jump', (to, ack) => {
      if (typeof ack !== 'function') return;
      if (!allowed() || (to !== 'village' && !Object.hasOwn(ZONE, to)) || to === me.place) return ack({ ok: false, error: '가지 못했어요.' });
      if (room.hide.has(me.pid)) return ack({ ok: false, error: HIDE_STAY });
      // 그 컬렉션 캐릭터가 하나라도 있어야 갈 수 있다(2026-12-03 사용자 「없는 사람은 아직 해당 존에 갈 수 없어요」)
      if (!mayEnter(me, to)) return ack({ ok: false, error: `아직 ${ZONE_NAME[to]} 존에 갈 수 없어요. ${ZONE_NAME[to]} 캐릭터를 하나라도 모으거나 앞 컬렉션 기본 캐릭터를 모두 모으면 열려요.` });
      const t = now();
      if (t - (me.jumpAt ?? -1e9) < 3000) return ack({ ok: false, error: '조금 뒤에 다시 눌러 주세요.' });
      me.jumpAt = t;
      const spot = ZONE[to]?.start ?? START;
      const r = to === 'village' ? 180 : 30;
      warp(room, me, to, spot.x + Math.random() * r * 2 - r, spot.y + Math.random() * r - r / 2, 'jump');
      ack({ ok: true });
    });
    // 의뢰판 「이동하기」(GAME-109): 정해 둔 자리로만. 그 장소에 들어갈 수 있어야 하고 3초에 한 번(jump와 같은 시계)
    socket.on('questgo', (key, ack) => {
      if (typeof ack !== 'function') return;
      const spot = typeof key === 'string' && Object.hasOwn(QUEST_SPOTS, key) ? QUEST_SPOTS[key] : null;
      if (!allowed() || !spot) return ack({ ok: false, error: '가지 못했어요.' });
      if (room.hide.has(me.pid)) return ack({ ok: false, error: HIDE_STAY });
      if (!mayEnter(me, spot.place)) return ack({ ok: false, error: `아직 ${ZONE_NAME[spot.place]} 존에 갈 수 없어요.` });
      const t = now();
      if (t - (me.jumpAt ?? -1e9) < 3000) return ack({ ok: false, error: '조금 뒤에 다시 눌러 주세요.' });
      me.jumpAt = t;
      warp(room, me, spot.place, spot.x + Math.random() * 40 - 20, spot.y + Math.random() * 20 - 10, 'quest');
      ack({ ok: true });
    });
    // 「내 집으로 가기」(GAME-211): 집 문 앞으로만. 그 존에 들어갈 수 있어야 하고 3초에 한 번(jump와 같은 시계).
    // 집주인인지 · 2등급인지는 여기서 보지 않는다(마을 서버는 집 DB를 읽지 않는다). 버튼은 화면이 주인에게만 보여 주고, 문 앞은 누구나 걸어갈 수 있는 자리다
    // 집 출입을 바꿨다(GAME-222): 집주인이 사이트에서 받은 출입 표를 보내면, 더는 못 들어올 사람을 그 집 문 앞으로 내보낸다
    socket.on('house:policy', (ticket, ack) => {
      if (typeof ack !== 'function') return;
      let pol;
      try { pol = verifyHousePolicy(ticket, secret, me.id, now()); } catch { return ack({ ok: false, error: '출입 설정을 알리지 못했어요.' }); }
      const d = HOUSE_DOORS[pol.house];
      if (!allowed() || !d) return ack({ ok: false, error: '출입 설정을 알리지 못했어요.' });
      let out = 0;
      for (const p of room.people.values()) {
        if (houseOf(p.place) !== pol.house || mayStay(pol, p)) continue;
        warp(room, p, d.place, d.x + Math.random() * 40 - 20, d.y + 30 + Math.random() * 20 - 10, 'house');
        p.socket.emit('house:out', pol.mode === 'me' ? '집주인이 혼자 있고 싶어 해요. 집 문 앞으로 나왔어요.' : '초대받은 사람만 있을 수 있는 집이 되었어요. 집 문 앞으로 나왔어요.');
        out++;
      }
      ack({ ok: true, out });
    });
    socket.on('housego', (id, ack) => {
      if (typeof ack !== 'function') return;
      const spot = typeof id === 'string' && Object.hasOwn(HOUSE_DOORS, id) ? HOUSE_DOORS[id] : null;
      if (!allowed() || !spot) return ack({ ok: false, error: '가지 못했어요.' });
      if (room.hide.has(me.pid)) return ack({ ok: false, error: HIDE_STAY });
      if (!mayEnter(me, spot.place)) return ack({ ok: false, error: `아직 ${ZONE_NAME[spot.place]} 존에 갈 수 없어요.` });
      const t = now();
      if (t - (me.jumpAt ?? -1e9) < 3000) return ack({ ok: false, error: '조금 뒤에 다시 눌러 주세요.' });
      me.jumpAt = t;
      warp(room, me, spot.place, spot.x + Math.random() * 40 - 20, spot.y + Math.random() * 20 - 10, 'house');
      ack({ ok: true });
    });
    // 이 사람에게 가기: 같은 방 사람 옆으로 순간 이동. 다른 장소면 그 장소에 들어갈 수 있어야 한다. 3초에 한 번
    socket.on('goto', (pid, ack) => {
      if (typeof ack !== 'function') return;
      if (!allowed() || typeof pid !== 'string') return ack({ ok: false, error: '가지 못했어요.' });
      const you = [...room.people.values()].find((p) => p.pid === pid);
      if (!you || you === me) return ack({ ok: false, error: '그 사람이 지금 마을에 없어요.' });
      // 집 안(GAME-222): 집주인이 출입을 정하므로 순간 이동으로는 못 들어간다. 집 문 앞에서 들어가야 한다
      if (houseOf(you.place)) return ack({ ok: false, error: '그 사람은 집 안에 있어요. 집 문 앞에서 들어가 주세요.' });
      const t = now();
      if (t - (me.gotoAt ?? -1e9) < 3000) return ack({ ok: false, error: '조금 뒤에 다시 눌러 주세요.' });
      if (!mayEnter(me, you.place)) return ack({ ok: false, error: `${ZONE_NAME[you.place] ?? '그 장소'} 컬렉션을 열면 갈 수 있어요.` });
      if (room.hide.playing(you.pid) || room.hide.has(me.pid)) return ack({ ok: false, error: '숨바꼭질 중에는 갈 수 없어요.' });
      admit(room, teamZone(you), me);
      if (lockedOut(room.locks, teamZone(you), me.pid)) return ack({ ok: false, error: '그 사람은 잠긴 팀 방에 있어요.' });
      me.gotoAt = t;
      const side = Math.random() < 0.5 ? -1 : 1;
      warp(room, me, you.place, you.x + side * (50 + Math.random() * 20), you.y + 12, 'goto');
      ack({ ok: true });
    });
    // 내 옆으로 부르기(GAME-158 · 2026-12-11 사용자 「반대로 해당 캐릭터 내가 있는곳으로 부르기 도 만들어줘, 대신 상대가 수락해야 오는걸로」).
    // 부른 사람 → 'summon' → 상대 화면에 카드 → 'summon:answer'로 수락하면 그때 장소 권한을 다시 보고 부른 사람 옆으로 옮긴다. 1분 안에 답해야 한다. 10초에 한 번
    socket.on('summon', (pid, ack) => {
      if (typeof ack !== 'function') return;
      if (!allowed() || typeof pid !== 'string') return ack({ ok: false, error: '부르지 못했어요.' });
      const you = [...room.people.values()].find((p) => p.pid === pid);
      if (!you || you === me) return ack({ ok: false, error: '그 사람이 지금 마을에 없어요.' });
      if (houseOf(me.place)) return ack({ ok: false, error: '집 안으로는 부를 수 없어요. 집 문 앞에서 들어오게 해 주세요.' }); // 집 출입(GAME-222)
      const t = now();
      if (t - (me.summonAt ?? -1e9) < SUMMON_GAP) return ack({ ok: false, error: '조금 뒤에 다시 불러 주세요.' });
      if (!mayCome(you, me, me.place)) return ack({ ok: false, error: `그 사람은 아직 ${ZONE_NAME[me.place] ?? '이 장소'} 컬렉션이 없어서 올 수 없어요.` });
      admit(room, teamZone(me), you);
      if (lockedOut(room.locks, teamZone(me), you.pid)) return ack({ ok: false, error: '잠긴 팀 방에는 부를 수 없어요.' });
      me.summonAt = t;
      you.summons = { ...(you.summons ?? {}), [me.pid]: t };
      you.socket.emit('summon', { from: me.pid, name: me.name });
      ack({ ok: true });
    });
    // 작전본부 팀 호출(GAME-167 · 2026-12-14 사용자 「작전본부 의자에 앉으면 앉은 사람이 같은 팀원들 전부다 호출할수 있도록」).
    // 마을 팀은 DB에 있어 화면이 팀원 pid를 골라 보낸다. 판타지 작전본부 의자에 앉은 사람만, 30초에 한 번, 9명까지.
    // 받는 쪽은 「내 옆으로 부르기」와 같은 카드로 수락해야 온다(summon:answer 그대로).
    socket.on('summon:team', (pids, ack) => {
      if (typeof ack !== 'function') return;
      if (!allowed() || !Array.isArray(pids) || pids.length < 1 || pids.length > 9 || !pids.every((p) => typeof p === 'string')) return ack({ ok: false, error: '부르지 못했어요.' });
      if (me.place !== 'fantasy' || !me.sit || me.x < HQ.left || me.x > HQ.right || me.y < HQ.top || me.y > HQ.bottom) return ack({ ok: false, error: '작전본부 의자에 앉아서 불러 주세요.' });
      const t = now();
      if (t - (me.teamCallAt ?? -1e9) < 30000) return ack({ ok: false, error: '30초 뒤에 다시 부를 수 있어요.' });
      let sent = 0;
      for (const you of room.people.values()) {
        if (you === me || !pids.includes(you.pid) || !mayCome(you, me, 'fantasy')) continue;
        you.summons = { ...(you.summons ?? {}), [me.pid]: t };
        you.socket.emit('summon', { from: me.pid, name: me.name, team: true });
        sent++;
      }
      if (!sent) return ack({ ok: false, error: '지금 부를 수 있는 팀원이 마을에 없어요.' });
      me.teamCallAt = t;
      ack({ ok: true, sent });
    });
    // 팀 텔레파시 시작 알림(GAME-291 · 2026-12-24 사용자 「팀텔레파시나 이런거 전부다 모르고 넘어갈수없게」): 같은 팀(입장권의 내 팀)이면 어느 존에 있든 알린다.
    // 판은 사이트 DB가 돌린다. 받은 화면이 DB에서 정말 시작했는지 확인하고 창을 연다. 10초에 한 번
    socket.on('telepathy:call', () => {
      const t = now();
      if (!allowed() || !me.team || t - (me.telepathyAt ?? -1e9) < 10000) return;
      me.telepathyAt = t;
      for (const p of room.people.values()) if (p !== me && p.team === me.team) p.socket.emit('telepathy:call', { pid: me.pid, name: me.name });
    });
    // 동굴 보스 팀원 부르기(GAME-228 · 2026-12-18 사용자 「다른 존에 있는 접속중 팀원들한테 모두 초대 보내서 할수있음 좋겠어, 모두다 앞에 오지않더라도 초대 창 뜨게」).
    // 동굴 입구 앞(동굴 창을 연 사람)만, 화면이 DB 팀원 이름을 보낸다. 어느 존에 있든 같은 마을 방의 팀원에게 카드가 뜨고,
    // 수락하면 동굴 입구 앞으로 옮긴다(where why=summon, cave=true → 화면이 동굴에 들어간다). 30초에 한 번, 9명까지
    socket.on('summon:cave', (names, ack) => {
      if (typeof ack !== 'function') return;
      if (!allowed() || !Array.isArray(names) || names.length < 1 || names.length > 9 || !names.every((n) => typeof n === 'string' && n.length <= 40)) return ack({ ok: false, error: '부르지 못했어요.' });
      if (!nearCave(me)) return ack({ ok: false, error: '동굴 입구 앞에서 불러 주세요.' });
      const t = now();
      if (t - (me.caveCallAt ?? -1e9) < 30000) return ack({ ok: false, error: '30초 뒤에 다시 부를 수 있어요.' });
      let sent = 0;
      for (const you of room.people.values()) {
        if (you === me || !names.includes(you.name) || nearCave(you) || !mayCome(you, me, 'fantasy')) continue;
        you.summons = { ...(you.summons ?? {}), [me.pid]: t };
        you.caveCalls = { ...(you.caveCalls ?? {}), [me.pid]: t };
        you.socket.emit('summon', { from: me.pid, name: me.name, cave: true });
        sent++;
      }
      if (!sent) return ack({ ok: false, error: '지금 부를 수 있는 팀원이 마을에 없어요.' });
      me.caveCallAt = t;
      ack({ ok: true, sent });
    });
    // 손님 표(GAME-281, 2026-12-24 사용자 「초대받은 사람이 열리지 않은 존 왔을때 문제도 풀수있게」): 지금 손님으로 와 있는 존을 서명해 준다.
    // 화면이 사이트(/api/space/guest)에 내면 그 존의 퀴즈 · 가게 · 미션이 잠깐 열린다
    socket.on('guest:pass', (ack) => {
      if (typeof ack !== 'function') return;
      if (!allowed() || me.guest === undefined || me.market || me.hideGuest || opened(me, me.guest)) return ack({ ok: false }); // 야시장 손님은 구경과 물건 사기만(가게 문제 · 방탈출은 골목을 연 사람과 초대받은 사람만)
      ack({ ok: true, zone: me.guest, ticket: oxSign('guest', { id: me.id, zone: me.guest, exp: now() + 60000 }) });
    });
    // 야시장 가기(GAME-308, 2026-12-29 질문지 「야시장 시간엔 모두」): 열린 동안 누구나 골목 노점 앞으로. 골목을 안 연 사람은 야시장 손님이라 자정에 마을로 돌아온다
    socket.on('market:go', (ack) => {
      if (typeof ack !== 'function') return;
      if (!allowed()) return ack({ ok: false, error: '조금 뒤에 다시 눌러 주세요.' });
      if (!marketOn(now())) return ack({ ok: false, error: '야시장은 금, 토, 일 저녁 6시부터 자정까지 열려요.' });
      if (room.hide.has(me.pid)) return ack({ ok: false, error: HIDE_STAY });
      if (now() - (me.marketAt ?? -1e9) < 3000) return ack({ ok: false, error: '조금 뒤에 다시 눌러 주세요.' });
      me.marketAt = now();
      if (!mayEnter(me, 'golmok')) { me.guest = 'golmok'; me.market = true; }
      warp(room, me, 'golmok', MARKET_SPOT.x + (Math.random() - 0.5) * 260, MARKET_SPOT.y + Math.random() * 60, 'market');
      ack({ ok: true });
    });
    socket.on('summon:answer', (m, ack) => {
      if (typeof ack !== 'function') return;
      if (!allowed() || !m || typeof m.from !== 'string' || typeof m.yes !== 'boolean') return ack({ ok: false, error: '답하지 못했어요.' });
      const at = me.summons?.[m.from];
      const cave = me.caveCalls?.[m.from] === at && at !== undefined;
      if (me.summons) delete me.summons[m.from];
      if (me.caveCalls) delete me.caveCalls[m.from];
      if (at === undefined || now() - at > SUMMON_TTL) return ack({ ok: false, error: '부른 지 오래되어 사라졌어요.' });
      const host = [...room.people.values()].find((p) => p.pid === m.from);
      if (!host) return ack({ ok: false, error: '부른 사람이 마을을 나갔어요.' });
      if (!m.yes) { host.socket.emit('summon:reply', { pid: me.pid, name: me.name, yes: false }); return ack({ ok: true }); }
      if (room.hide.has(me.pid) || room.hide.playing(host.pid)) return ack({ ok: false, error: '숨바꼭질이 끝난 뒤에 갈 수 있어요.' });
      if (cave) { // 동굴 부르기(GAME-228): 부른 사람 옆이 아니라 동굴 입구 앞으로
        if (!mayCome(me, host, 'fantasy')) return ack({ ok: false, error: '판타지 모험대 컬렉션을 열면 갈 수 있어요.' });
        if (!mayEnter(me, 'fantasy')) me.guest = 'fantasy';
        warp(room, me, 'fantasy', CAVE.x + (Math.random() - 0.5) * 120, CAVE.y + 50 + Math.random() * 40, 'summon', { by: host.name, cave: true });
        host.socket.emit('summon:reply', { pid: me.pid, name: me.name, yes: true });
        return ack({ ok: true });
      }
      if (houseOf(host.place)) return ack({ ok: false, error: '부른 사람이 집 안에 있어요. 집 문 앞에서 들어가 주세요.' }); // 부른 뒤 집에 들어갔을 때(GAME-222)
      if (!mayCome(me, host, host.place)) return ack({ ok: false, error: `${ZONE_NAME[host.place] ?? '그 장소'} 컬렉션을 열면 갈 수 있어요.` });
      admit(room, teamZone(host), me);
      if (lockedOut(room.locks, teamZone(host), me.pid)) return ack({ ok: false, error: '부른 사람이 잠긴 팀 방에 있어요.' });
      const side = Math.random() < 0.5 ? -1 : 1;
      if (host.place === 'golmok') delete me.market; // 초대를 받으면 야시장이 끝나도 남는다
      if (!mayEnter(me, host.place)) me.guest = host.place; // 옮기기 바로 앞에서만 손님 자격을 준다(막혀서 못 가면 문으로 걸어 들어가지 못하게)
      warp(room, me, host.place, host.x + side * (50 + Math.random() * 20), host.y + 12, 'summon', { by: host.name });
      host.socket.emit('summon:reply', { pid: me.pid, name: me.name, yes: true });
      ack({ ok: true });
    });
    // 관리자 모두 모으기: 방 사람 모두를 관리자 옆으로. 그 장소에 못 들어가는 사람은 들어가는 문 앞(마을)으로. 방마다 30초에 한 번
    socket.on('gather', (ack) => {
      if (typeof ack !== 'function') return;
      if (!a.admin || !allowed()) return ack({ ok: false, error: '관리자만 할 수 있어요.' });
      const t = now();
      if (t - (room.gatherAt ?? -1e9) < 30000) return ack({ ok: false, error: '30초 뒤에 다시 모을 수 있어요.' });
      room.gatherAt = t;
      let moved = 0, door = 0;
      for (const p of room.people.values()) {
        if (p === me || room.hide.has(p.pid)) continue; // 숨바꼭질 중인 사람은 그대로 둔다
        moved++;
        const ring = (moved % 12) / 12 * Math.PI * 2, r = 70 + Math.floor(moved / 12) * 45;
        if (mayEnter(p, me.place)) warp(room, p, me.place, me.x + Math.cos(ring) * r, me.y + Math.sin(ring) * r * 0.6, 'gather');
        else { door++; const up = parentOf(me.place), out = mayEnter(p, up) ? ZONE[me.place].outside : ZONE[up]?.outside ?? ZONE[me.place].outside; warp(room, p, mayEnter(p, up) ? up : 'village', out.x + Math.cos(ring) * r, out.y + 40 + Math.abs(Math.sin(ring)) * r * 0.5, 'gather'); }
      }
      ack({ ok: true, moved, door });
    });
    // 감정 표현(번호)
    // 팀 구역 잠그기(team.mjs): 그 구역 안에 있는 사람만 잠그고 푼다. 잠글 때 안에 있던 사람만 드나든다
    socket.on('team:lock', (on, ack) => {
      if (typeof ack !== 'function') return;
      const zone = teamZone(me);
      if (!allowed() || !zone) return ack({ ok: false, error: '팀 구역 안에서 잠글 수 있어요.' });
      // 팀장이 잠그면 그 팀 팀원은 나중에 와도 드나든다. 팀장이 아니면 예전처럼 지금 안에 있는 사람만
      const team = on === true && me.lead === true && me.team ? me.team : null;
      if (on === true) {
        const inside = teamPeople(room).filter((p) => p.zone === zone).map((p) => p.pid);
        const mates = team ? [...room.people.values()].filter((p) => p.team === team && !inside.includes(p.pid)).map((p) => p.pid) : [];
        room.locks[zone] = [...inside, ...mates];
        if (team) room.lockTeams[zone] = team; else delete room.lockTeams[zone];
      }
      else if (on === false) { delete room.locks[zone]; delete room.lockTeams[zone]; }
      else return ack({ ok: false, error: '바꾸지 못했어요.' });
      space.to(room.key).emit('locks', room.locks, { zone, by: me.name, on, ...(team ? { team: true } : {}) });
      ack({ ok: true });
    });
    // 팀 통화(GAME-357): 지금 그 구역에 있는 사람에게만 2분짜리 표를 준다. 사이트는 이 표가 있어야 중계에 붙여 준다
    socket.on('call:ticket', (ack) => {
      if (typeof ack !== 'function') return;
      const zone = teamZone(me);
      if (!allowed() || !zone) return ack({ ok: false, error: '팀 구역 안에서 통화할 수 있어요.' });
      const m = room.calls[zone] ?? {};
      if (!m[me.pid] && Object.keys(m).length >= CALL_MAX) return ack({ ok: false, error: `한 팀에서 ${CALL_MAX}명까지 통화할 수 있어요.` });
      ack({ ok: true, zone, list: callView(room.calls, zone), token: oxSign('call', { pid: me.pid, room: room.no, zone, exp: now() + CALL_TICKET_MS }) });
    });
    socket.on('call:set', (m, ack) => {
      if (typeof ack !== 'function') return;
      const zone = teamZone(me);
      if (!allowed() || !zone || !m) return ack({ ok: false, error: '팀 구역 안에서 통화할 수 있어요.' });
      const who = { pid: me.pid, room: room.no, zone }, on = callOn(m), push = m.push ? openCallSession(secret, m.push, who, now()) : '', pull = m.pull ? openCallSession(secret, m.pull, who, now()) : '';
      // 연결은 무엇을 켜거나 받을 때 만든다. 켠 것이 있는데 보내는 연결이 없으면 거절
      if (push === null || pull === null || (!push && (on.mic || on.cam || on.screen))) return ack({ ok: false, error: '통화에 들어가지 못했어요. 다시 눌러 주세요.' });
      const c = (room.calls[zone] ??= {});
      if (!c[me.pid] && Object.keys(c).length >= CALL_MAX) return ack({ ok: false, error: `한 팀에서 ${CALL_MAX}명까지 통화할 수 있어요.` });
      c[me.pid] = { push, pull, ...on };
      callTell(room, zone);
      ack({ ok: true });
    });
    socket.on('call:leave', () => {
      const zone = Object.keys(room.calls).find((z) => room.calls[z][me.pid]);
      if (!zone) return;
      const g = room.calls[zone][me.pid];
      delete room.calls[zone][me.pid];
      if (!Object.keys(room.calls[zone]).length) delete room.calls[zone];
      callTell(room, zone, [g]);
    });
    // 팀 화면 공유: 한 구역에 한 명. 신호(rtc)는 같은 구역 사람 사이에서만 건넨다
    socket.on('share:start', (ack) => {
      if (typeof ack !== 'function') return;
      const zone = teamZone(me);
      if (!allowed() || !zone) return ack({ ok: false, error: '팀 구역 안에서 공유할 수 있어요.' });
      if (room.shares[zone] && room.shares[zone] !== me.pid) return ack({ ok: false, error: '이 구역에서 이미 다른 사람이 화면을 공유하고 있어요.' });
      room.shares[zone] = me.pid;
      space.to(room.key).emit('shares', room.shares);
      ack({ ok: true, max: SHARE_VIEWERS });
    });
    socket.on('share:stop', () => {
      const zone = Object.keys(room.shares).find((z) => room.shares[z] === me.pid);
      if (!zone) return;
      delete room.shares[zone];
      space.to(room.key).emit('shares', room.shares);
    });
    socket.on('rtc', (m) => {
      if (!allowed() || !m || typeof m.to !== 'string' || !okSignal(m.data)) return;
      const you = [...room.people.values()].find((p) => p.pid === m.to);
      if (!you || !mayRelay(room.shares, { pid: me.pid, zone: teamZone(me) }, { pid: you.pid, zone: teamZone(you) })) return;
      you.socket.emit('rtc', { from: me.pid, data: m.data });
    });
    // 오피스 팀 이름(2026-12-02 「누구나 바꿀 수 있게」 → 2026-12-07 그 팀 구역 안 사람만): 12자까지, 5초에 한 번.
    // 이 방(마을 n번)에만 기억하고 모두에게 누가 바꿨는지 알린다. 빈 이름은 원래 이름으로 되돌린다
    socket.on('team:name', (m, ack) => {
      if (typeof ack !== 'function') return;
      if (!allowed() || me.place !== 'office' || !m || !TEAM_IDS.has(m.id)) return ack({ ok: false, error: '바꾸지 못했어요.' });
      // 2026-12-07 사용자 「오피스 팀 안에 있는 사람만 팀 이름 바꿀수 있게」
      if (teamZone(me) !== m.id) return ack({ ok: false, error: '그 팀 구역 안에 들어가서 바꿔 주세요.' });
      const t = now();
      if (t - (me.teamAt ?? -1e9) < 5000) return ack({ ok: false, error: '조금 뒤에 다시 바꿔 주세요.' });
      const name = tidy(m.name).replace(/\s+/g, ' ');
      if (name.length > 12) return ack({ ok: false, error: '팀 이름은 12자까지예요.' });
      if (hasBadWord(name)) return ack({ ok: false, error: '쓸 수 없는 말이 들어 있어요.' });
      me.teamAt = t;
      if (name) room.teams[m.id] = name; else delete room.teams[m.id];
      space.to(room.key).emit('teams', { teams: room.teams, id: m.id, by: me.name, name });
      ack({ ok: true });
    });
    // OX 퀴즈존(GAME-84): 왕이 분야를 고르면 라운드 번호를 서명해 준다 → 왕의 앱이 사이트(DB ox_open)에서 문제를 받아 'ox:ask'로 알린다
    socket.on('ox:start', (category, ack) => {
      if (typeof ack !== 'function') return;
      if (!allowed() || !OX_TOPICS.includes(category)) return ack({ ok: false, error: '잘못된 요청이에요.' });
      const t = now(), k = kingView(room);
      if (!k || k.pid !== me.pid) return ack({ ok: false, error: '왕좌에 앉은 왕만 문제를 낼 수 있어요.' });
      if (room.ox && (room.ox.phase !== 'pending' || t - room.ox.at < OX_ASK_WAIT)) return ack({ ok: false, error: '지금 라운드가 끝난 뒤 다음 문제를 내 주세요.' });
      const round = randomUUID();
      room.ox = { round, phase: 'pending', category, at: t, king: me.pid, sides: new Map() };
      ack({ ok: true, round, token: oxSign('oxking', { id: me.id, round, category, exp: t + OX_ASK_WAIT }) });
    });
    // 사이트가 서명한 문제만 받는다(왕이 문제 글을 바꿔 보낼 수 없다). 새 라운드가 시작되면 유령이 모두 풀린다
    socket.on('ox:ask', (m, ack) => {
      const done = typeof ack === 'function' ? ack : () => {};
      const ox = room.ox, t = now();
      if (!allowed() || !m || !ox || ox.phase !== 'pending' || ox.king !== me.pid || m.round !== ox.round || t - ox.at > OX_ASK_WAIT) return done({ ok: false, error: '라운드를 시작하지 못했어요.' });
      const seconds = Number(m.seconds);
      if (typeof m.statement !== 'string' || m.statement.length > 200 || !Number.isInteger(seconds) || seconds < 1 || seconds > OX_MAX_SECONDS || !oxOk(`space:oxq:${ox.round}:${seconds}:${m.statement}`, m.sig)) return done({ ok: false, error: '문제를 확인하지 못했어요.' });
      Object.assign(ox, { phase: 'play', statement: m.statement, endsAt: t + seconds * 1000 });
      room.ghosts.clear();
      space.to(room.key).emit('ox', oxView(room));
      ox.timer = setTimeout(() => oxJudge(room), seconds * 1000);
      done({ ok: true });
    });
    // 사이트가 서명한 정답(누구의 앱이든 먼저 온 것 하나)
    socket.on('ox:reveal', (m) => {
      const ox = room.ox;
      if (!allowed() || !m || !ox || ox.phase !== 'judge' || m.round !== ox.round || !['O', 'X'].includes(m.answer) || !oxOk(`space:oxa:${ox.round}:${m.answer}`, m.sig)) return;
      oxFinish(room, m.answer);
    });
    // 오피스 조별 퀴즈(GAME-284): 대표 자리에 앉은 관리자(강사)만 판을 열고 문항을 낸다. 정답은 서버만 들고 있다가 공개할 때 보낸다.
    // 학생은 고른 번호만 보낸다. 조는 서 있는 팀 구역이 정하고(앱이 보낸 조보다 앞선다), 복도에 있으면 고른 조
    const quizHost = () => me.admin && atBossSeat(me);
    socket.on('tquiz:start', (m, ack) => {
      const done = typeof ack === 'function' ? ack : () => {};
      if (!allowed() || !quizHost()) return done({ ok: false, error: '대표 자리에 앉은 강사만 열 수 있어요.' });
      room.tquiz = Object.assign(newTeamQuiz({ host: me.id, teams: [...TEAM_IDS], bonus: m?.bonus !== false }), { hostPid: me.pid });
      tellTeamQuiz(room);
      done({ ok: true });
    });
    socket.on('tquiz:ask', (q, ack) => {
      const done = typeof ack === 'function' ? ack : () => {};
      const g = room.tquiz;
      if (!allowed() || !quizHost()) return done({ ok: false, error: '대표 자리에 앉은 강사만 낼 수 있어요.' });
      if (!g) return done({ ok: false, error: '먼저 퀴즈를 시작해 주세요.' });
      if ([q?.question, ...(Array.isArray(q?.choices) ? q.choices : [])].some((v) => typeof v === 'string' && hasBadWord(v))) return done({ ok: false, error: '쓸 수 없는 말이 들어 있어요.' });
      Object.assign(g, { host: me.id, hostPid: me.pid });
      const r = askQuestion(g, q, now());
      if (r.ok) tellTeamQuiz(room);
      done(r);
    });
    socket.on('tquiz:bonus', (on, ack) => {
      const done = typeof ack === 'function' ? ack : () => {};
      if (!allowed() || !me.admin || !room.tquiz) return done({ ok: false });
      room.tquiz.bonus = on === true;
      tellTeamQuiz(room);
      done({ ok: true });
    });
    socket.on('tquiz:reveal', (ack) => {
      const done = typeof ack === 'function' ? ack : () => {};
      if (!allowed() || !me.admin || me.place !== 'office' || !room.tquiz) return done({ ok: false, error: '공개할 수 없어요.' });
      const r = revealQuestion(room.tquiz);
      if (r.ok) tellTeamQuiz(room);
      done(r.ok ? { ok: true } : r);
    });
    socket.on('tquiz:end', (ack) => {
      const done = typeof ack === 'function' ? ack : () => {};
      if (!allowed() || !me.admin || me.place !== 'office' || !room.tquiz) return done({ ok: false, error: '끝낼 판이 없어요.' });
      endTeamQuiz(room.tquiz);
      tellTeamQuiz(room);
      done({ ok: true });
    });
    socket.on('tquiz:close', (ack) => {
      const done = typeof ack === 'function' ? ack : () => {};
      if (!allowed() || !me.admin) return done({ ok: false });
      room.tquiz = null;
      tellTeamQuiz(room);
      done({ ok: true });
    });
    socket.on('tquiz:pick', (m, ack) => {
      const done = typeof ack === 'function' ? ack : () => {};
      if (!allowed() || !m || me.place !== 'office' || !room.tquiz) return done({ ok: false, error: '오피스 안에서만 고를 수 있어요.' });
      const team = teamZone(me) ?? (typeof m.team === 'string' ? m.team : '');
      const r = pickAnswer(room.tquiz, me.id, team, m.choice, now());
      if (r.ok) tellTeamQuiz(room);
      done(r.ok ? { ok: true, team } : r);
    });
    // 점심 룰렛: 룰렛 앞에서만, 한 사람이 10초에 한 번. 뽑힌 번호는 오피스 안 모두에게 보낸다
    socket.on('lunch', (ack) => {
      if (typeof ack !== 'function') return;
      if (!allowed() || me.place !== 'office' || Math.hypot(me.x - OFFICE_LUNCH.x, me.y - OFFICE_LUNCH.y) > LUNCH_NEAR) return ack({ ok: false, error: '룰렛 앞에서 돌려 주세요.' });
      const t = now();
      if (t - (me.lunchAt ?? -1e9) < LUNCH_WAIT) return ack({ ok: false, error: `${Math.ceil((LUNCH_WAIT - (t - me.lunchAt)) / 1000)}초 뒤에 다시 돌릴 수 있어요.` });
      me.lunchAt = t;
      const n = randomInt(LUNCH_COUNT);
      for (const p of room.people.values()) if (p.place === 'office') p.socket.emit('lunch', { pid: me.pid, n });
      ack({ ok: true, n });
    });
    // 치기(2026-12-03 사용자 「zep 찌르기처럼 권투 글러브 나오면서 치기, 상대가 흔들리게 6번으로」): 같은 장소 가장 가까운 사람(PUNCH_NEAR 안, 집중 중 빼고)에게. 없으면 허공. 0.15초에 한 번, 10초에 40번까지
    // (2026-12-03 사용자 「1~5는 연속키가 잘 먹히는데 6은 연속으로 누르면 버퍼링」: 0.8초·10초 6번이라 연타가 씹혔다)
    // 전설 전용 스킬(GAME-326): 보이는 효과만 전한다. 발자국 · 점수에는 아무 일도 없다. 캐릭터 번호는 서명된 입장권의 것만 믿는다
    socket.on('skill', (ack) => {
      if (typeof ack !== 'function' || !allowed()) return;
      if (!SKILL_CHARS.has(me.char)) return ack({ ok: false, error: '전설과 희귀 캐릭터의 스킬이에요.' });
      if (me.focus) return ack({ ok: false, error: '집중이 끝난 뒤에 쓸 수 있어요.' });
      if (room.hide.has(me.pid)) return ack({ ok: false, error: '숨바꼭질이 끝난 뒤에 쓸 수 있어요.' });
      if (now() - (me.skillAt ?? -1e12) < SKILL_REST) return ack({ ok: false });
      let to;
      if (SKILL_ONE.has(me.char)) {
        let best = SKILL_ONE_NEAR;
        // 집중하는 사람과 숨바꼭질하는 사람에게는 걸지 않는다(숨은 자리가 드러나지 않게)
        for (const p of room.people.values()) {
          if (p === me || p.pid === me.pid || p.place !== me.place || p.focus || room.hide.has(p.pid)) continue;
          const d = Math.hypot(p.x - me.x, p.y - me.y);
          if (d <= best) { best = d; to = p.pid; }
        }
        if (!to) return ack({ ok: false, error: '한 사람에게 쓰는 스킬이에요. 조금 더 가까이 가 보세요.' });
      }
      me.skillAt = now();
      ack({ ok: true });
      space.to(room.key).emit('skill', { pid: me.pid, char: me.char, n: Math.floor(Math.random() * 1000), ...(to && { to }) }); // n: 걸린 사람이 하는 말이 모두의 화면에서 같게
    });
    socket.on('punch', () => {
      if (!allowed()) return;
      const t = now();
      me.punches = (me.punches ?? []).filter((s) => t - s < 10000);
      if (me.punches.length >= 40 || t - (me.punches.at(-1) ?? -1e9) < 150) return;
      me.punches.push(t);
      let to = null, best = PUNCH_NEAR;
      // 타격 대결 중이면 닿는 거리 안의 상대를 먼저 친다
      const fight = [...room.fights.entries()].find(([, f]) => strikeFoe(f, me.pid, t));
      const foe = fight && [...room.people.values()].find((p) => p.pid === strikeFoe(fight[1], me.pid, t));
      // 팀 타격 대결 중이면 닿는 거리 안의 상대 팀 참가자 가운데 가장 가까운 사람을 먼저 친다
      const teamFight = [...room.teamFights.values()].find((f) => teamStrikeOn(f, me.id, t));
      let teamFoe = null;
      if (teamFight) {
        const mine = teamStrikeSide(teamFight, me.id);
        let near = PUNCH_NEAR;
        for (const p of room.people.values()) {
          const side = teamStrikeSide(teamFight, p.id);
          if (side < 0 || side === mine || p.place !== me.place || p.focus) continue;
          const d = reach(me, p);
          if (d <= near) { near = d; teamFoe = p; }
        }
      }
      if (foe && foe.place === me.place && !foe.focus && reach(me, foe) <= PUNCH_NEAR) to = foe;
      else if (teamFoe) to = teamFoe;
      else for (const p of room.people.values()) {
        if (p === me || p.pid === me.pid || p.place !== me.place || p.focus) continue;
        const d = reach(me, p);
        if (d <= best) { best = d; to = p; }
      }
      // 숨바꼭질(GAME-189): 찾는 중인 술래는 닿는 거리 안의 숨은 사람을 먼저 치고, 맞으면 들킨다
      if (room.hide.seeking(me.pid)) {
        let near = PUNCH_NEAR, hit = null;
        for (const p of room.people.values()) {
          if (p.place !== me.place || !room.hide.hidden(p.pid)) continue;
          const d = reach(me, p);
          if (d <= near) { near = d; hit = p; }
        }
        if (hit) to = hit;
      }
      space.to(room.key).emit('punch', { from: me.pid, to: to?.pid ?? null });
      if (to && room.hide.seeking(me.pid)) room.hide.found(to.pid);
      if (fight && strikeHit(fight[1], me.pid, to?.pid, t)) {
        const [id, f] = fight;
        for (const p of room.people.values()) if (p.pid === f.a || p.pid === f.b) p.socket.emit('strike', { id, hits: f.hits });
      }
      if (teamFight && to && teamStrikeHit(teamFight, me.id, to.id, t)) {
        for (const p of room.people.values()) if (teamStrikeSide(teamFight, p.id) >= 0) p.socket.emit('teamstrike', { id: teamFight.id, hits: teamFight.hits });
      }
    });
    // 팀 타격 대결 시작(GAME-206): 참가자가 사이트가 서명한 시작표를 가져온다. 같은 판은 한 번만 연다
    socket.on('teamstrike:go', (token, ack) => {
      if (typeof ack !== 'function') return;
      if (!allowed()) return ack({ ok: false });
      const t = now(), go = openTeamStrikeGo(secret, token, t);
      if (!go || (!go.a.includes(me.id) && !go.b.includes(me.id))) return ack({ ok: false, error: '대결 정보를 확인하지 못했어요.' });
      if (!room.teamFights.has(go.duel)) {
        if (room.teamFights.size >= 30) return ack({ ok: false, error: '지금은 대결을 열 수 없어요.' });
        const f = newTeamStrike(go);
        room.teamFights.set(go.duel, f);
        setTimeout(() => finishTeamStrike(room, go.duel), Math.max(0, f.end - t) + 50);
      }
      const f = room.teamFights.get(go.duel);
      ack({ ok: true, hits: f.hits });
    });
    // 드래곤 누르면 펄쩍(2026-12-09 사용자 「용 클릭할 때 점프하는 거 … 남들 눈에도 보이게 해줘」). 누구의 드래곤이든 같은 방 모두에게
    socket.on('pethop', (pid) => {
      if (!allowed() || typeof pid !== 'string') return;
      const t = now();
      me.hops = (me.hops ?? []).filter((s) => t - s < 10000);
      if (me.hops.length >= 8 || ![...room.people.values()].some((p) => p.pid === pid)) return;
      me.hops.push(t);
      space.to(room.key).emit('pethop', { from: me.pid, pid });
    });
    // 성인 드래곤 타기·내리기(2026-12-09 사용자 「드래곤 타기/내리기 버튼 … 성인 드래곤일때만」). walk=true면 내려서 옆에 둔다. 모두에게 같게 보이게 방에 알린다
    socket.on('ride', (on) => {
      if (!allowed() || typeof on !== 'boolean') return;
      const t = now();
      me.rides = (me.rides ?? []).filter((s) => t - s < 10000);
      // 10초에 30번(2026-12-10 Z 연타로 6번 넘으면 말없이 버려져 멈춘 것처럼 보였다). 화면은 연타를 0.4초마다 하나만 보낸다
      if (me.rides.length >= 30 || me.walk === !on) return;
      me.rides.push(t);
      me.walk = !on;
      if (me.walk) me.fly = false; // 내리면 날기도 끝
      space.to(room.key).emit('ride', { pid: me.pid, walk: me.walk });
    });
    // 비행 드래곤 타고 날기·내려앉기(GAME-141 「날아다닐수있게」). 장애물 무시는 각자 화면이 하고, 서버는 모두에게 같게 보이게 알리기만 한다.
    // 단계는 입장권의 pet 끝 숫자(4 비행)로 본다. 내려서 걷는 중이면 날 수 없다
    socket.on('fly', (on) => {
      // 날개(2026-12-14)는 탈 것이 없어 내린 상태(walk)와 상관없이 난다
      if (!allowed() || typeof on !== 'boolean' || !canFly(me) || (me.walk && !WINGS.has(me.wing)) || !!me.fly === on) return;
      const t = now();
      me.flies = (me.flies ?? []).filter((s) => t - s < 10000);
      if (me.flies.length >= 30) return;
      me.flies.push(t);
      me.fly = on;
      space.to(room.key).emit('fly', { pid: me.pid, fly: on });
    });
    socket.on('react', (n) => { if (allowed() && Number.isInteger(n) && n >= 0 && n < 5) space.to(room.key).emit('react', { pid: me.pid, n }); });
    // 내 모습 바꾸기: 사이트가 새로 준 입장권의 닉네임·캐릭터·의상만 쓴다. 남의 입장권이나 지금 것보다 오래된 입장권은 안 받는다
    let fresh = a.exp;
    socket.on('profile', (ticket, ack) => {
      if (typeof ack !== 'function') return;
      if (!allowed()) return ack({ ok: false, error: '잠시 뒤 다시 바꿔 주세요.' });
      const t = now();
      me.changes = me.changes.filter((s) => t - s < 60000);
      if (me.changes.length >= 10) return ack({ ok: false, error: '조금 뒤에 다시 바꿔 주세요.' });
      let n;
      try { n = verifySpaceTicket(ticket, secret); } catch (e) { return ack({ ok: false, error: e.message }); }
      if (n.id !== a.id || n.exp < fresh) return ack({ ok: false, error: '입장 인증이 올바르지 않아요.' });
      me.changes.push(t);
      fresh = n.exp;
      Object.assign(me, { name: n.name.trim(), char: n.char, costume: n.costume, pet: n.pet, wing: n.wing, deco: n.deco, title: n.title, home: n.home, spaces: n.spaces, lv: n.lv, n: n.n, team: n.team, tname: n.tname, crs: n.crs ?? [], ops: n.ops ?? [], lead: n.lead === true });
      admitAll(room, me);
      if (me.fly && !canFly(me)) { me.fly = false; space.to(room.key).emit('fly', { pid: me.pid, fly: false }); } // 다른 드래곤으로 바꾸거나 날개를 벗으면 내려앉는다
      space.to(room.key).emit('profile', { pid: me.pid, name: me.name, ...(me.title ? { title: me.title } : {}), ...(me.home ? { home: me.home } : {}), char: me.char, costume: me.costume, pet: me.pet, ...(me.wing ? { wing: me.wing } : {}), ...(me.deco ? { deco: me.deco } : {}), lv: me.lv, n: me.n });
      ack({ ok: true });
    });
    // 관리자: 내보내기(10분 동안 다시 못 들어옴)
    socket.on('kick', (pid, ack) => {
      const target = a.admin && [...room.people.values()].find((p) => p.pid === pid && p !== me);
      if (typeof ack === 'function') ack({ ok: !!target });
      if (!target) return;
      banned.set(target.id, now() + 10 * 60 * 1000);
      target.socket.emit('bye', '관리자가 마을에서 내보냈어요.');
      target.socket.disconnect(true);
    });
    const cameAt = now();
    socket.on('disconnect', (why) => {
      clearTimeout(expiry);
      // 게임 중에 왜 끊겼는지(2026-12-30 「자꾸 나가지네」). 누구인지는 남기지 않는다
      if (room.draw.has(me.pid)) console.log(`draw away: ${why}, ${room.draw.view()?.phase}, ${Math.round((now() - cameAt) / 1000)}s, ${/Mobi|Android|iPad/.test(socket.handshake.headers['user-agent'] ?? '') ? 'mobile' : 'desktop'}`);
      if (room.people.get(a.id) === me) leave(room, me);
    });
  });

  // 움직인 사람만 0.1초마다 묶어서 보낸다. 집중이 끝난 사람도 여기서 정리한다.
  let turn = 0;
  const tick = setInterval(() => {
    const t = now();
    botTick(t);
    for (const room of rooms) {
      if (room.dirty.size) space.to(room.key).emit('moves', [...room.dirty].map((p) => [p.pid, Math.round(p.x), Math.round(p.y), p.left ? 1 : 0, p.go ? 1 : 0, FACES.indexOf(p.face ?? 'side')]));
      room.dirty.clear();
    }
    if (turn % 5 === 0) for (const room of rooms) {
      // 숨바꼭질: 그 존을 떠난 참가자는 빠지고, 시간이 되면 다음 단계로
      for (const p of room.people.values()) if (room.hide.has(p.pid) && p.place !== room.hide.zone()) room.hide.drop(p.pid);
      for (const [id, w] of hideAway) if (w.room === room && w.until <= t) { hideAway.delete(id); room.hide.drop(w.pid); }
      room.hide.tick(t);
      room.draw.tick(t);
      for (const [id, w] of drawAway) if (w.room === room && !room.draw.has(w.pid)) drawAway.delete(id);
    }
    if (++turn % 10 === 0) {
      if (!marketOn(t)) for (const room of rooms) for (const p of [...room.people.values()]) if (p.market) warp(room, p, 'village', START.x + (Math.random() - 0.5) * 160, START.y + Math.random() * 60, 'market-end'); // 야시장이 끝났다
      for (const room of rooms) for (const player of room.people.values()) sendTraceQuota(player, t);
    }
    if (turn % 100 === 0) {
      for (const room of rooms) if (room.people.size) room.screen.tick();
      for (const room of rooms) {
        for (const [id, a] of room.asks) if (t - a.at > 60000) room.asks.delete(id);
        for (const [id, f] of room.fights) if (t > f.until) endFight(room, id);
      }
      for (const room of rooms) {
        for (const p of room.people.values()) if (p.focus && t - p.since >= p.focus.minutes * 60000) endFocus(room, p);
        if (room.people.size) tellStats(room);
      }
      spiritTraces.prune(t);
      for (const [id, until] of banned) if (until <= t) banned.delete(id);
    }
  }, 100);
  tick.unref();
  return { rooms, close: () => clearInterval(tick) };
}
