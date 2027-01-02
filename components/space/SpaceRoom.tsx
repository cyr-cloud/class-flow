"use client";
import { track } from "@/lib/analytics";

// 같이 공부하기 마을 (GAME-31). 캐릭터를 고르고 들어가 방향키로 걷고, 말풍선으로 이야기하고, 앉아서 집중한다.

import Link from "next/link";
import { Fragment, useCallback, useEffect, useRef, useState, useSyncExternalStore, useMemo } from "react";
import { HouseView } from "./HouseView";
import { ROOM_DOOR, ROOM_EDGE, ROOM_TRIM, ROOM_WALL, ROOM_WORLD, nearRoomDoor, roomArt, roomFloor, roomHouse, roomMap, roomPlace, type RoomPlace } from "@/lib/space/houseRoom";
import { HOUSES, HOUSE_GO_FROM, dwellers, atDoor, doorSpot, HOUSE_KINDS, RENT_LAST_MS, RENT_WARN_MS, houseAt, houseHint, nearHouseOf, houseBlock, houseTitle, type House, type HouseBoard, type HouseGrade, type HouseState, type YardPet } from "@/lib/space/houses";
import HouseDialog, { HouseDueChip, HouseNotice, houseCall } from "./HouseDialog";
import { rememberVillageExit, villageExitHref } from "@/lib/space/villageExit";
import { levelOf } from "@/lib/footprints/level";
import { titleOf } from "@/lib/space/titles";
import { footprintsShared } from "@/lib/footprints/shared";
import { io, type Socket } from "socket.io-client";
import { isAway, put, stepGlows, watchAway } from "@/lib/space/calm";
import { APPLY_STAND, MONTH_FILES, VILLAGE_ART, CHRISTMAS, DOORS, GIFT_BOXES, GROUND, MAILBOX, FOUNTAIN, GALLERY, QUEST_BOARD as TODAY_BOARD, VILLAGE, BOARD_AT, KIOSK_AT, REACH, RIDE_BOOST, doorAt, gateAt, nearGiftBox, type Door as VillageDoor, type GameMap, MAX_TEXT, REACTIONS, RUN, SPEED, TOPICS, WORLD, placeOf, type Spot } from "@/lib/space/world";
import { OFFICE, OFFICE_WORLD, OFFICE_ZONES, atBossSeat, nearCourseBoard, nearDesk, nearExit, nearGate, nearLunch, OFFICE_COURSE_BOARD, zoneOf } from "@/lib/space/office";
import { CREATOR, CREATOR_STANDS, STAND_PROPS, CREATOR_EXIT, CREATOR_WORLD, CREATOR_ZONES, STAGE_DEPTH, STAGE_FLOOR, creatorStandAt, czoneOf, onAirSeat, nearExit as nearStudioExit, stageLights, type CreatorStand } from "@/lib/space/creator";
import { MEDIEVAL, MEDIEVAL_WORLD, MEDIEVAL_ZONES, atThrone, mzoneOf, nearExit as nearKingdomExit } from "@/lib/space/medieval";
import { FANTASY, FANTASY_BRIDGE, FANTASY_DOOR, FANTASY_WORLD, FANTASY_ZONES, atGuildSeat, atHqSeat, CAMPFIRE_LOOKS, campfireLevel, campfireSitters, fantasyBridgeLift, fantasyBridgeTarget, fzoneOf, CAVE_ENTRANCE, nearCaveEntrance, nearSpring, nearExit as nearForestExit, nearFantasyDoor, nearQuestBoard, nearSpiritWorkshop, QUEST_BOARD as GUILD_BOARD } from "@/lib/space/fantasy";
import { LUNCH } from "@/lib/space/lunch";
import { OfficeDecor } from "./OfficeDecor";
import { ZoneSong } from "@/components/music/ZoneSong";
import { COSMOS, COSMOS_DOOR, COSMOS_EXIT, COSMOS_SPOTS, COSMOS_WORLD, cosmosArt, cosmosZoneOf, nearCosmosDoor, nearCosmosExit, nearCosmosStop } from "@/lib/space/cosmos";
import { drift, FEELS, lean, type Drift } from "@/lib/space/drift";
import { HALL_AT, nearHall, type Lights } from "@/lib/space/golmokHall";
import { GOLMOK_SHOPS, golmokShopAt, type GolmokShopId, GOLMOK, golmokArt, GOLMOK_DOOR, GOLMOK_WORLD, golmokKind, gzoneOf, nearGolmokDoor, GOLMOK_EXIT, nearGolmokExit, nearNightStall, nearRank, NIGHT_HOURS, NIGHT_STALLS, STALL_GOODS, type NightStallId, nightMarketDay, nightMarketNext, nightMarketOn } from "@/lib/space/golmok";
import { CREATOR_SONG, FANTASY_SONG, GOLMOK_NIGHT_SONG, GOLMOK_SONG, MAIN_SONG, MEDIEVAL_SONG, OFFICE_SONG } from "@/lib/music/songs";
import { QUIZ_TOPICS } from "@/lib/quiz/topics";
import { ALL_NPCS, GUIDE, QUESTS, npcsOf, STEPS, TALK_DISTANCE, nearNpc, nextStep, type Npc, type Step } from "@/lib/space/npcs";
import type { Look } from "@/lib/space/store";
import { useLastSession } from "@/lib/lastSession";
import LessonDialog from "./LessonDialog";
import DuelDialog, { DuelInvite, duelPost, type StrikeLive } from "./DuelDialog";
import SummonInvite from "./SummonInvite";
import type { DuelNotice } from "@/lib/duel/model";
import VisitStamp from "./VisitStamp";
import InviteDialog from "./InviteDialog";
import { footprintsChanged } from "@/lib/footprints/changed";
import { PROFILE_CHANGED } from "@/lib/characters/mine";
import { isTouch, useTouch } from "./touch";
import LinkDialog from "./LinkDialog";
import LibraryDialog from "./LibraryDialog";
import XmasBoxDialog from "./XmasBoxDialog";
import BoardDialog, { type BoardData } from "./BoardDialog";
import ShopDialog from "./ShopDialog";
import { splitLinks } from "@/lib/space/links";
import { webpStrip, type Strip } from "@/lib/space/webpStrip";
import { pickDaytime, type Daytime } from "@/lib/space/daytime";
import Billboard, { ScreenPlayer, readMusic, saveMusic } from "./Billboard";
import ScreenDialog from "./ScreenDialog";
import { NEAR, SPOT, type ScreenState } from "@/lib/space/screen";
import GiftDialog, { giftPost } from "./GiftDialog";
import MailDialog from "./MailDialog";
import FortuneDialog from "./FortuneDialog";
import PhotoDialog from "./PhotoDialog";
import CameraDialog from "./CameraDialog";
import { captureVillage } from "@/lib/space/capture";
import LunchDialog from "./LunchDialog";
import CourseBoardDialog from "./CourseBoardDialog";
import courseBoardStyles from "./CourseBoard.module.css";
import ZoneIntroDialog, { hasIntro, shouldShowIntro } from "./ZoneIntroDialog";
import VotePopup, { shouldShowVote } from "./VotePopup";
import QuestDialog from "./QuestDialog";
import SpiritBlessingBadge from "./SpiritBlessingBadge";
import { SpiritTraceFeedback, SpiritTraceMarker, type LiveTraceReaction, type TraceReaction } from "./SpiritTraceFeedback";
import dynamic from "next/dynamic";
import { useVillageTeam } from "@/lib/space/villageTeam";
import { lineTag, scopeNote, scopeOptions, scopePlaceholder, whisperCandidates, NO_TEAM, type ChatScope, type ScopePick } from "@/lib/space/chatScope";
import { useChatWidth } from "./useChatWidth";
import { teamDuelRequest, teamDuelRival, type TeamDuelRival, type TeamStrikeLive } from "@/lib/space/teamDuel";
import { caveRequest, type CaveState } from "@/lib/space/caveBoss";
import { activeStar, moveBoost, toStar, SPIRIT_BRIEF, SPIRIT_NAMES, spiritImage, spiritOffer, takeShare, type Spirit, type SpiritOffer } from "@/lib/space/spiritBlessing";
import SpiritShareDialog from "./SpiritShareDialog";
import { QUEST_BOARD_LINK, QUEST_SPOTS } from "@/lib/space/questSpots";
import MiniMap from "./MiniMap";
import QuizDialog from "./QuizDialog";
import LookDialog from "./LookDialog";
import DecorPanel from "./DecorPanel";
import PetCallPicker from "./PetCallPicker";
import EntryPanel from "./EntryPanel";
import entryStyles from "./Entry.module.css";
import { entryRefusal, readHouseEntry } from "@/lib/space/houseEntry";
import RoomFurniture from "./RoomFurniture";
import decorStyles from "./Decor.module.css";
import { furnitureOf, skinSrc } from "@/lib/space/furniture";
import { furnitureBlock, furnitureSeats, readRoomDecor, restingOn, splitHit, type RoomDecor } from "@/lib/space/roomDecor";
import { modelDecor } from "@/lib/space/modelHouse";
import TeamCall from "./TeamCall";
import { CATS, EAT_MS, followingCat, HEARTS, holdCat, startEat } from "@/lib/space/cats";
import { nearKid } from "@/lib/space/kids";
import { ZOOM, bakeScale, bakedTransform, checkBake, resetBake, clampZoom, isAppleTouch, fitZoom, readZoom, saveZoom, shouldRebake, viewScale, wheelZoom } from "@/lib/space/zoom";
import { lookKey } from "@/lib/characters/model";
import { ADULT_STAGE, FLY_CANVAS, FLY_SCALE, FLY_STEPS, FLY_BODY, FLY_TALL, FLY_SEAT, FLY_STAGE, RIDE_STEPS, flyFile, nearFeed, nearNest, parsePetTag, petImage, petName, PET_MOTIONS, puffScale, petWidth, RIDE_SEAT, RIDE_WIDTH, rideFile, rideHalf } from "@/lib/space/pets";
import NestDialog from "./NestDialog";
import { accountStatus } from "@/lib/auth/statusStore";
import HeaderBell from "@/components/notices/HeaderBell";
import { NOTICES_CHANGED } from "@/components/notices/Letter";
import { personal, stallNotice } from "@/lib/notices/model";
import { isVehicle, nightGoodsOpen, vehicleOf } from "@/lib/space/vehicles";
import { GUARDIAN_LUCKY, guardianCrest, guardianOf, isGuardian } from "@/lib/space/guardians";
import FeedDialog from "./FeedDialog";
import RaceDialog from "./RaceDialog";
import RaceWatch from "./RaceWatch";
import GatherNames from "./GatherNames";
import { useBackGuard } from "./useBackGuard";
import { askStall } from "./stallClient";
import { stallDay, stallFull, stallNext, stallPrice, type StallBoard } from "@/lib/space/stallModel";
import { WideGround, WideSky, type Wide } from "./WideFx";
import BigCall from "./BigCall";
import { leftLabel, type TodayKey, type TodayProgress } from "@/lib/space/todayProgress";
import { GUIDE as ZONE_GUIDE, type GuidePlace } from "@/lib/space/guide";
import GolmokToys from "./GolmokToys";
import { GOLMOK_TOYS, nearToy, type GolmokToy } from "@/lib/space/golmokToys";
import CaseFiles, { CaseNotebook, loadCases, type CaseCard, type CaseLater } from "./CaseFiles";
import GuideDialog from "./GuideDialog";
import { nearRace } from "@/lib/space/race";
import { setRaceOpener } from "@/lib/space/raceNotice";
import { joinPayload } from "@/lib/space/petTest";
import OxPanel, { type OxMine, type OxRound } from "./OxPanel";
import { TeamQuizHost, TeamQuizPopup, type TeamQuizCall } from "./TeamQuizPanel";
import { TeamQuizBoard } from "./TeamQuizBoard";
import { OfficeCall, OfficePanel, OfficeWall, useOfficePlay } from "@/components/play/Office";
import type { TeamQuizWire } from "@/lib/space/teamQuiz";
import teamQuizStyles from "./TeamQuiz.module.css";
import { OX_ZONES } from "@/lib/space/ox";
import type { QuizTopic } from "@/lib/quiz/topics";
import TrainDialog from "./TrainDialog";
import { nearTrain } from "@/lib/space/trainRules";
import { clearFocusNow, writeFocusNow } from "@/lib/space/focusNow";
import styles from "./SpaceRoom.module.css";

interface Focus { topic: number; minutes: number; since: number }
interface Person { pid: string; name: string; /** 사는 집의 가장 높은 등급 1~5(GAME-211). 없으면 안 온다 */ home?: number; char: number; costume: string; x: number; y: number; left: boolean; go: boolean; /** 보는 방향(마을 서버가 보내 줄 때만) */ face?: Face; focus: Focus | null; sit?: boolean; place?: Where; /** 레벨과 모은 캐릭터 수(예전 입장권이면 없다) */ lv?: number; n?: number; /** 데리고 다니는 아기 드래곤(GAME-82), 없으면 '' */ pet?: string; /** 성인 드래곤에서 내렸는지(GAME-136). 없으면 탄 상태 */ walk?: boolean; /** 비행 드래곤을 타고 나는 중(GAME-141). 날개를 단 사람은 날개로 나는 중 */ fly?: boolean; /** 단 날개(2026-12-14 학생 공개). 없으면 날개 없음 */ wing?: WingId; /** 춤추는 중(GAME-161, 7번) */ dance?: boolean; /** 받은 정령의 가호(GAME-166h). 서버는 left(ms), 여기서는 끝나는 시각으로 바꿔 둔다 */ buffs?: Buff[]; /** 칭호 열쇠(GAME-213) */ title?: string }
interface Person { /** ON AIR 의자에서 건 한마디(2026-12-22) */ onair?: string; spirit?: Spirit | null; /** 얼굴 꾸미기(GAME-244) `id:x:y:s:r,…`. 없으면 안 온다 */ deco?: string }
interface Buff { e: Spirit; from: string; until: number }
const toBuffs = (list: unknown): Buff[] | undefined => Array.isArray(list)
  ? list.flatMap((b: { e?: unknown; from?: unknown; left?: unknown }) => typeof b?.e === "string" && typeof b.from === "string" && typeof b.left === "number" ? [{ e: b.e as Spirit, from: b.from, until: Date.now() + b.left }] : [])
  : undefined;
/** 아직 남은 받은 가호. 화면은 30초마다(minute) 다시 그린다 */
const liveBuffs = (p: Person) => (p.buffs ?? []).filter((b) => b.until > Date.now());
/** 같은 마을 방 안의 장소(GAME-73). 같은 장소 사람만 보이고 말이 들린다 */
type Where = "village" | "office" | "medieval" | "fantasy" | "creator" | "golmok" | "cosmos" | RoomPlace;
/** 나가면 가는 곳: 판타지 모험대는 중세 왕국 안에서 들어온다 */
/** 자석 신발을 켰는지 기억하는 칸(우주 연구소) */
const MAGNET = "classflow-magnet";
const parentOf = (w: Where): Where => roomHouse(w)?.zone ?? (w === "fantasy" ? "medieval" : w === "golmok" ? "creator" : w === "cosmos" ? "golmok" : "village");
import { isWing, wingImage, type WingId } from "@/lib/space/wingList";

const WingShopPreview = dynamic(() => import("./WingShopPreview"));
const SpiritWorkshopDialog = dynamic(() => import("./SpiritWorkshopDialog"));
const GuardianDialog = dynamic(() => import("./GuardianDialog"));

const VillageTeamDialog = dynamic(() => import("./VillageTeamDialog"));
const TeamInvitePopup = dynamic(() => import("./TeamInvitePopup"));
import VillageTeamCard from "./VillageTeamCard";
import TodayPanel, { todayZones } from "./TodayPanel";
import { panelsFold } from "@/lib/space/panelsFold";
import { phoneView } from "@/lib/space/phoneView";
import { simpleView } from "@/lib/space/simpleView";
import { TitleGotHost, announceNewTitles } from "@/components/TitleGotDialog";
import { skipTelepathy, telepathyPop, telepathyRequest, type TelepathySkip, type TelepathyState } from "@/lib/space/telepathy";
import { clearLine, findPath } from "@/lib/space/path";
import RoomSplitWalls from "./RoomSplitWalls";
import { PersonDeco } from "./DecoLayer";
import { PersonDoodle, type Stroke } from "./Doodle";
import DrawGame, { type DrawView } from "./DrawGame";
const CaveBossDialog = dynamic(() => import("./CaveBossDialog"));
const TelepathyDialog = dynamic(() => import("./TelepathyDialog"));
const TeamDuelDialog = dynamic(() => import("./TeamDuelDialog"));
const StudioDialog = dynamic(() => import("./StudioDialog"));
import { BODY_FX, CAST_MS, charmed, sayOf, CHARM_MS, echoOf, EYES_OF, nearOf, SKILLS, wearsFx } from "@/lib/space/skills";
import { sheepOn } from "@/lib/space/sheep";
const Barkers = dynamic(() => import("./Barkers"), { ssr: false });
const SheepFlock = dynamic(() => import("./SheepFlock"), { ssr: false });
/** 붉은 양이 나오는 달인지. 켜 둔 채 새해가 되어도 30초 안에 나타난다 */
const watchSheep = (tell: () => void) => { const t = setInterval(tell, 30_000); return () => clearInterval(t); };
import { playMove } from "./skillMoves";
import { Bend, RoseTrail, SkillOver, SkillUnder, type Fx } from "./SkillFx";
/** 남의 전설 스킬 효과 끄기(GAME-326). 이 기기에만 기억한다 */
const SKILL_OFF = "classflow-skill-off";
const DECO_CLASSES = { stand: styles.stand, front: styles.front, sit: styles.sitting, floor: styles.onFloor, ride: styles.rider, back: styles.backward, backStand: styles.backStand, walk: styles.walk };
/** 날개로 날 때(wingFlightPose)의 꾸미기 층. 서기 층만 쓴다 */
const WING_DECO_CLASSES = { stand: styles.wingFlightDeco, front: styles.wingFlightDeco, sit: styles.wingFlightDeco, floor: styles.wingFlightDeco, backStand: styles.wingFlightBackDeco };
const CardChannel = dynamic(() => import("./CardChannel"), { ssr: false });
const GolmokShop = dynamic(() => import("./GolmokShop"));
const NightMarketDialog = dynamic(() => import("./NightMarketDialog"));
const StallApplyDialog = dynamic(() => import("./StallApplyDialog")); const StallRankDialog = dynamic(() => import("./StallRankDialog"));
const StallDialog = dynamic(() => import("./StallDialog"));
/** 야시장 꾸미기 · 탈것 천막을 보일 사람인가: 학생에게 열기 전에는 관리자만 */
/** 학생 천막: 1번 빨강, 2번 노랑, 3번 보라(DB stall_items.slot) */
const STUDENT_STALLS: string[] = ["gm-stall-red", "gm-stall-yellow", "gm-stall-purple"];
const goodsOpen = () => nightGoodsOpen() || !!accountStatus.read()?.admin;
const RideTrails = dynamic(() => import("./RideTrails"), { ssr: false });
const Dusk = dynamic(() => import("./Dusk"), { ssr: false });
const GolmokCats = dynamic(() => import("./GolmokCats"), { ssr: false });
const GolmokKids = dynamic(() => import("./GolmokKids"), { ssr: false });
const LampLights = dynamic(() => import("./LampLights"), { ssr: false });
const GolmokHall = dynamic(() => import("./GolmokHall"), { ssr: false });
const NeonGlow = dynamic(() => import("./NeonGlow"), { ssr: false });
const StudioStaff = dynamic(() => import("./StudioStaff"), { ssr: false });
const GalleryWall = dynamic(() => import("./GalleryWall"), { ssr: false });
const ChannelBoard = dynamic(() => import("./ChannelBoard"), { ssr: false });
const OnAirBubble = dynamic(() => import("./OnAirBubble"), { ssr: false });
const OnAirNote = dynamic(() => import("./OnAirBubble").then((m) => m.OnAirNote), { ssr: false });
const ChannelDialog = dynamic(() => import("./ChannelPosts").then((m) => m.ChannelDialog), { ssr: false });
/** PD 책상 뒷그림(의자)을 사람보다 뒤로: 앉는 자리(책상 밑동에서 130 위)보다 조금 더 뒤 */
const PDDESK_BACK = 140;
const STAFF_PUNCH = "studio:punch";
const TeamDuelWatch = dynamic(() => import("./TeamDuelDialog").then((m) => m.TeamDuelWatch));

type Stand = "apply" | "rank" | "hall" | `toy-${GolmokToy}` | `night-${NightStallId}` | "spirit" | "spring" | "cave" | "board" | "shop" | "gallery" | "nest" | "feed" | "train" | "quest" | "screen" | "wings" | "guardian" | "race" | CreatorStand | GolmokShopId;
// 루루의 날개 상점 앞(문 아래)에 서면 E로 연다(2026-12-14 사용자 「루루의 날개 상점은 E키가 안 먹는 거 같은데」)
const WING_SHOP = FANTASY.props.find((p) => p.kind === "fshop");
const nearWingShop = (p: Spot) => !!WING_SHOP && Math.abs(p.x - WING_SHOP.x) <= 110 && p.y >= WING_SHOP.y + 8 && p.y <= WING_SHOP.y + 150;
// 오방신수 모시는 곳: 다리 건너 오른쪽 오두막 앞(2026-12-15 사용자 「신수 데려오는 곳을 다리 건너 집에 놔두는 게 나을 것 같은데」)
const GUARDIAN_HOUSE = FANTASY.props.find((p) => p.kind === "ghouse");
const nearGuardianHouse = (p: Spot) => !!GUARDIAN_HOUSE && Math.abs(p.x - GUARDIAN_HOUSE.x) <= 120 && p.y >= GUARDIAN_HOUSE.y + 8 && p.y <= GUARDIAN_HOUSE.y + 150;
const PET_LOOKS = PET_MOTIONS;
/** 마을 건물 문 + 오피스 안 나가는 문 */
type Door = VillageDoor | "out" | "fantasy" | "golmok" | "cosmos";
/** 팀 이름 배지(구역 왼쪽 위) 근처 — 여기 가까이 가면 「E 이름 바꾸기」 */
/** 펫 크기(옆에 있을 때 --pw, 탈 때 --rw)와, 안장 단 성인이면 앉은 그림을 안장 위로 옮길 거리(--rx·--ry).
 * 펫 그림(폭 pw, 밑이 사람 발밑 +12px, 가운데 정렬) 안의 안장 자리에, 앉은 그림 밑(+6px)이 앉은 그림 키의 1/8쯤 내려앉게 */
function petVars(pet: string | undefined, images: Record<string, string>): React.CSSProperties | undefined {
  const tag = parsePetTag(pet);
  if (!tag) return undefined;
  const seat = RIDE_SEAT[tag.id];
  const saddle = tag.stage >= ADULT_STAGE && seat && images[rideFile(tag.id)] && images[rideFile(tag.id, true)];
  const pw = petWidth(tag.id, tag.stage), rw = saddle ? seat.w : RIDE_WIDTH;
  // 날 때(GAME-141): 날 그림 칸이 탈 때보다 FLY_CANVAS배 넓다(높이는 같다). 안장 자리는 날 그림 기준
  const fs = tag.stage >= FLY_STAGE ? FLY_SEAT[tag.id] : undefined, fh = rw * FLY_TALL * FLY_SCALE, fw = Math.round(fh * FLY_CANVAS);
  const fly: Record<string, string> = fs ? { "--fw": `${fw}px`, "--fx": `${Math.round((fs.x - 0.5) * fw)}px`, "--fy": `${Math.round(6 - fh * (0.875 - fs.y))}px` } : {};
  // 걷기·날갯짓 장마다 안장이 옮겨 간 만큼 탄 캐릭터도 옮긴다(--s0x… 탈 때, --t0x… 날 때). CSS seatRide·seatFly가 장 넘김과 같이 넘긴다
  const steps: Record<string, string> = {};
  if (saddle) RIDE_STEPS[tag.id]?.forEach(([x, y], k) => { steps[`--s${k}x`] = `${Math.round(x * rw)}px`; steps[`--s${k}y`] = `${Math.round(y * rw)}px`; });
  if (fs) FLY_STEPS[tag.id]?.forEach(([x, y], k) => { steps[`--t${k}x`] = `${Math.round(x * fw)}px`; steps[`--t${k}y`] = `${Math.round(y * fh)}px`; });
  if (fs) FLY_BODY[tag.id]?.forEach(([x, y], k) => { steps[`--b${k}x`] = `${Math.round(x * fw)}px`; steps[`--b${k}y`] = `${Math.round(y * fh)}px`; });
  const gc = guardianOf(tag.id)?.color;
  return { ...fly, ...steps, ...(gc ? { "--gc": gc } : {}), "--pw": `${pw}px`, "--puff": puffScale(tag.id, tag.stage), ...(tag.stage >= ADULT_STAGE ? { "--rw": `${rw}px` } : {}), ...(saddle ? { "--rx": `${Math.round((seat.x - 0.5) * rw)}px`, "--ry": `${Math.round(6 - rw * (0.875 - seat.y))}px` } : {}) } as React.CSSProperties;
}
/** 비행 드래곤을 타고 나는 중인가(GAME-141). 화면에서는 드래곤째 떠 있다(CSS flyBob) */
const isFlying = (p: { pet?: string; walk?: boolean; fly?: boolean } | null | undefined) => !!p && !!p.fly && !p.walk && (parsePetTag(p.pet)?.stage ?? 0) >= FLY_STAGE;
/** 날개로 나는 중(2026-12-14 학생 공개): 날개를 달았고 마을 서버가 fly를 알렸을 때. 앉기·집중 중에는 땅 위 */
const wingFlying = (p: { wing?: string; fly?: boolean; sit?: boolean; focus?: unknown } | null | undefined) => !!p && !!p.fly && isWing(p.wing) && !p.sit && !p.focus;
/** 나는 사람의 말풍선·장갑 자리(땅 발밑 기준 px). CSS .tag[data-fly] translate(--fx, --fy - 57px)와 같은 계산 */
function flyOffset(p: { pet?: string; left?: boolean }): { x: number; y: number } {
  const tag = parsePetTag(p.pet), fs = tag && FLY_SEAT[tag.id];
  if (!tag || !fs) return { x: 0, y: 0 };
  const rw = RIDE_SEAT[tag.id]?.w ?? RIDE_WIDTH, fh = rw * FLY_TALL * FLY_SCALE, fw = Math.round(fh * FLY_CANVAS);
  const fx = Math.round((fs.x - 0.5) * fw);
  return { x: p.left ? -fx : fx, y: Math.round(6 - fh * (0.875 - fs.y)) - 57 };
}
/** 말풍선·장갑이 실제로 떠 있는 자리(땅 발밑 기준 px). CSS .tag의 data-wingfly · data-fly · data-ride translate와 같은 계산.
 * 예전에는 나는 사람만 셈해서, 탈것을 탄 사람이 치거나 맞으면 장갑이 안장 높이만큼 어긋났다(2026-12-17 사용자 「주먹이 엄청 위로가네」) */
function headOffset(p: { place?: string; x: number; y: number; pet?: string; left?: boolean; walk?: boolean; fly?: boolean; sit?: boolean; focus?: unknown; wing?: string }): { x: number; y: number } {
  if (wingFlying(p)) return { x: 0, y: -64 };
  if (p.sit || p.focus) return { x: 0, y: -(mapOf(p.place as Where | undefined).chairLift(p) ?? 0) };
  const tag = parsePetTag(p.pet);
  if (!tag || tag.stage < ADULT_STAGE || p.walk || p.sit || p.focus) return { x: 0, y: 0 };
  if (isFlying(p) && FLY_SEAT[tag.id]) return flyOffset(p);
  const seat = RIDE_SEAT[tag.id];
  if (!seat) return { x: 0, y: Math.round(RIDE_WIDTH * -0.34) + 20 };
  const rx = Math.round((seat.x - 0.5) * seat.w);
  return { x: p.left ? -rx : rx, y: Math.round(6 - seat.w * (0.875 - seat.y)) + 20 };
}
/** 카메라가 비출 자리를 땅 기준 사람 가운데(발밑 -60)에서 얼마나 옮길지. 타거나 날면 캐릭터가 안장 높이만큼 위에 있어서,
 * 땅을 비추면 확대했을 때 캐릭터·드래곤이 화면 위로 잘려 나갔다(2026-12-10 「날고있을때 확대하면 … 캐릭터가 안보임」).
 * 캐릭터(앉은 그림 가운데, 안장 자리 -55)를 비춘다. 날 때는 CSS flyBob 가운데(-77)만큼 더 올라가 있다 */
function riderLift(p: { pet?: string; left?: boolean; walk?: boolean; fly?: boolean; sit?: boolean; focus?: unknown } | undefined): { x: number; y: number } {
  const tag = parsePetTag(p?.pet);
  if (!p || !tag || tag.stage < ADULT_STAGE || p.walk || p.sit || p.focus) return { x: 0, y: 0 };
  if (isFlying(p)) { const o = flyOffset(p); return { x: o.x, y: o.y + 57 - 77 - 55 + 60 }; }
  const seat = RIDE_SEAT[tag.id];
  if (!seat) return { x: 0, y: 0 };
  const rx = Math.round((seat.x - 0.5) * seat.w), ry = Math.round(6 - seat.w * (0.875 - seat.y));
  return { x: p.left ? -rx : rx, y: ry - 55 + 60 };
}
/** 타기·내리기·날기 연타 사이 최소 간격(ms) */
const RIDE_GAP = 400;
const tagSpot = (z: { left: number; top: number }) => ({ x: z.left + 150, y: z.top + 150 });
const TAG_NEAR = 260;
/** 새로 고침해도 같은 장소로: 탭마다 기억(sessionStorage) */
const WHERE_KEY = "classflow-village-where";
const readWhere = () => { try { return sessionStorage.getItem(WHERE_KEY) ?? "village"; } catch { return "village"; } };
/** 새로 고치면 집 안이 아니라 그 집이 있는 존에서 시작한다(서버도 집 안으로는 다시 넣지 않는다) */
/** 마을에 선 사건 자리(골목 방탈출 · 사건 파일). 사람은 npc, 새로 단 문은 img */
type CaseHere = { id: string; name: string; left: number; label?: string; at: { zone: string; x: number; y: number; npc?: number; glow?: boolean; hide?: string; img?: string; w?: number } };
const caseLook = (l?: Look) => { const s = l?.stand ?? "", w = l?.walk ?? s; return { stand: s, walk: w, front: l?.front ?? w, back: l?.back ?? w }; };
const parentOfRoom = (w: string): string => roomHouse(w)?.zone ?? w;
/** 집 안이면 그 집이 있는 존(사진 · 안내처럼 존 단위로만 아는 곳에 넘긴다) */
const zoneOfWhere = (w: Where): Exclude<Where, RoomPlace> => roomHouse(w)?.zone ?? (w as Exclude<Where, RoomPlace>);
/** 사진관이 아는 존. 골목 마을은 아직 사진관 표에 없어 마을로 본다(GAME-269). 할 거리 · 오늘 할 일은 zoneOfWhere를 그대로 쓴다(GAME-275) */
const guideZone = (w: Where) => { const z = zoneOfWhere(w); return z === "golmok" || z === "cosmos" ? "village" : z; };
/** 할 거리가 있는 존. 우주 연구소는 아직 할 거리가 없어 마을 것을 보여 준다(GAME-350) */
const todoZone = (w: Where) => { const z = zoneOfWhere(w); return z === "cosmos" ? "village" : z; };
const saveWhere = (w: string) => { try { sessionStorage.setItem(WHERE_KEY, w); } catch { /* 기억 못 해도 마을에서 시작 */ } };
/** 위쪽 칩에서 바로 갈 수 있는 존(중세 왕국은 지도가 생기면 추가). 컬렉션 캐릭터가 하나도 없으면 서버가 「아직 … 존에 갈 수 없어요」 */
const ZONES: { id: Where; label: string; note: string }[] = [
  { id: "village", label: "🏘️ 마을", note: "중앙 광장으로" },
  { id: "office", label: "🏢 오피스", note: "오피스 캐릭터가 있는 사람" },
  { id: "medieval", label: "🏰 중세 왕국", note: "중세 왕국 캐릭터가 있는 사람" },
  // 판타지 모험대(2026-12-14 학생 공개): 중세 왕국 기본 캐릭터를 다 모았거나 판타지 캐릭터가 있는 사람
  { id: "fantasy", label: "🗺️ 판타지 모험대", note: "중세 왕국 기본 캐릭터를 다 모은 사람" },
  // 크리에이터 스튜디오(2026-12-22 학생 공개): 판타지 모험대 기본 캐릭터를 다 모았거나 크리에이터 캐릭터가 있는 사람
  { id: "creator", label: "🎬 크리에이터 스튜디오", note: "판타지 모험대 기본 캐릭터를 다 모은 사람" },
  // 골목 마을(GAME-269 · 279): 크리에이터 기본 캐릭터를 다 모았거나 골목 캐릭터가 있는 사람. 들어갈 수 있는 사람에게만 보인다(golmokOn)
  { id: "golmok", label: "🏮 골목 마을", note: "크리에이터 스튜디오 기본 캐릭터를 다 모은 사람" },
  // 우주 연구소(GAME-350): 만드는 중이라 관리자에게만 보인다(cosmosOn)
  { id: "cosmos", label: "🚀 우주 연구소", note: "만드는 중, 관리자만" },
];
/** 개발 서버에서만: 주소에 ?house=1~5를 붙이면 모든 집을 그 등급으로 미리 본다(GAME-211, 입주 기능이 붙기 전 확인용) */
const noSub = () => () => {};
const readPreview = () => (process.env.NODE_ENV === "production" ? 0 : Number(new URLSearchParams(window.location.search).get("house")) || 0);
/** 마당 칸의 표시 값(mars3 · cheongryong2) → 서 있는 그림과 폭. 그림이 아직 없으면 빈 칸 */
const yardPet = (tag: string | null, art: Record<string, string>): YardPet | null => {
  const t = parsePetTag(tag ?? undefined), src = t && petImage(art, "stand", t.id, Math.min(t.stage, ADULT_STAGE));
  return t && src ? { src, w: petWidth(t.id, t.stage) } : null;
};
const houseStateOf = (board: HouseBoard | null, id: string, art: Record<string, string>): HouseState | null => {
  const h = board?.houses.find((x) => x.id === id);
  return h ? { grade: h.grade, owner: dwellers(h), yard: [yardPet(h.yard[0], art), yardPet(h.yard[1], art)], greet: h.greet } : null;
};
/** 들어올 때 알릴 것이 있는가: 못 내서 비워진 집, 또는 마감 3일 안쪽인 내 집 */
const houseAlarm = (b: HouseBoard) => b.lost.length > 0 || b.houses.some((h) => h.mine && new Date(h.paidUntil).getTime() - new Date(b.now).getTime() < RENT_WARN_MS);
const housePreview = (g: number): HouseState | null => (g >= 1 && g <= 5 ? { grade: g as HouseGrade, owner: "유코" } : null);
/** 집 안 방 넓이를 정하는 등급(집 번호 → 등급). 집 현황을 받을 때마다 채운다. 걷는 계산이 매 화면 읽어서 화면 상태가 아니라 여기 둔다 */
const rooms = new Map<string, { grade: HouseGrade; owner: string }>();
const roomGradeOf = (w: string | undefined): HouseGrade => rooms.get(roomHouse(w)?.id ?? "")?.grade ?? 1;
const roomName = (w: string | undefined) => { const h = roomHouse(w), r = h && rooms.get(h.id); return r ? `${r.owner}의 집` : h ? "모델하우스" : "집 안"; };
const mapOf = (w: Where | undefined): GameMap => (roomHouse(w) ? roomMap(roomGradeOf(w)) : w === "office" ? OFFICE : w === "medieval" ? MEDIEVAL : w === "fantasy" ? FANTASY : w === "creator" ? CREATOR : w === "golmok" ? GOLMOK : w === "cosmos" ? COSMOS : VILLAGE);
const sizeOf = (w: Where) => (roomHouse(w) ? ROOM_WORLD : w === "office" ? OFFICE_WORLD : w === "medieval" ? MEDIEVAL_WORLD : w === "fantasy" ? FANTASY_WORLD : w === "creator" ? CREATOR_WORLD : w === "golmok" ? GOLMOK_WORLD : w === "cosmos" ? COSMOS_WORLD : WORLD);
/** 판타지 장소 이름(위치 표시·카드) */
const forestName = (p: Spot & { sit?: boolean }) => (p.sit && atGuildSeat(p) ? "본부장 자리" : fzoneOf(p)?.name ?? "숲길");
interface Stats { people: number; focusing: number; minutes: number }
type WireSpiritTrace = { id: string; element: Spirit; place: Where; x: number; y: number; left: number; boosted?: boolean; /** 상생으로 늘어난 분(1~5) — 표식 크기 */ boost?: number };
type SpiritTrace = Omit<WireSpiritTrace, "left"> & { expiresAt: number; appears: boolean };
type SpiritTraceUpdate = { added: WireSpiritTrace; removed: string[] };
type SpiritQuota = { remaining: number; limit: number };
type PlantResult = ({ ok: true; replaced?: boolean; message?: string; traces?: WireSpiritTrace[] } & SpiritQuota) | { ok: false; error: string };

/** 흙 표식 「바위 쉼터」의 돌판에 앉는 두 자리(GAME-166i). 표식이 사라지면 자리도 없어진다 */
const EARTH_SEAT_LIFT = 30;
function earthSeats(traces: SpiritTrace[], place: Where, now: number): Spot[] {
  return traces.filter((t) => t.element === "earth" && t.place === place && t.expiresAt > now)
    .flatMap((t) => [{ x: t.x - 36, y: t.y + 2 }, { x: t.x + 32, y: t.y + 2 }]);
}
function traceFromWire({ left, ...trace }: WireSpiritTrace): SpiritTrace {
  return { ...trace, expiresAt: Date.now() + left, appears: left > 299_000 };
}

/** 숨바꼭질(GAME-189) 한 판의 상태. until은 이 단계가 끝나는 때(내 시계) */
interface HideWire { /** 이번 판을 하는 존(모집한 사람이 있던 곳, 2026-12-30) */ zone?: string; phase: "gather" | "hiding" | "seek"; left: number; host: string; seeker: string | null; players: string[]; hiders: string[]; found: string[] }
type HideView = HideWire & { until: number };
interface Welcome { hide?: HideWire | null; spiritQuota?: SpiritQuota; spiritTraces?: WireSpiritTrace[]; me: string; admin: boolean; room: number; people: Person[]; stats: Stats; bot?: Spot & { left: boolean } | null; /** 다음 꼬마 AI까지 남은 ms */ botIn?: number | null; fights?: { a: string; b: string }[]; screen?: ScreenState; /** 오피스 팀 이름(바꾼 것만) */ teams?: Record<string, string>; /** 잠긴 팀 구역·화면 공유(2026-12-07) */ locks?: Record<string, string[]>; callZones?: Record<string, { n: number; screen: boolean }>; /** OX 퀴즈존(GAME-84) */ king?: OxKing | null; ox?: OxWire | null; ghosts?: { pid: string; left: number }[]; /** 오피스 조별 퀴즈(GAME-284) */ tquiz?: TeamQuizWire | null }
/** 마을 서버가 보내는 왕·라운드(남은 ms) */
type OxKing = { pid: string; left: number };
type OxWire = Omit<OxRound, "endsAt"> & { left: number };
interface Line { id: number; pid: string; name: string; text: string; /** 귓속말: 주고받은 상대(누르면 답장). out = 내가 보낸 것 */ whisper?: { pid: string; name: string; out?: boolean }; /** 팀 채팅(CLS-105): 우리 팀원에게만 간 말. 대화 기록 앞에 [팀] */ team?: boolean; /** 강사 화면: 어느 팀 말인지(CLS-105b). 머리표가 [2팀]처럼 된다 */ teamName?: string; /** 칸막이 구역 안에서만 간 말: 그 구역 이름(예: 3팀). 대화 기록 앞에 [3팀]으로 보인다(GAME-159) */ zone?: string }

/** 트리 불빛 자리(그림 기준 %)와 색 */
const BULBS: [number, number, string][] = [
  [50, 5, "#fff3b0"], [47, 18, "#ffd45e"], [56, 21, "#ff7a6b"], [42, 27, "#8fe3ff"], [58, 31, "#ffd45e"], [50, 34, "#ff9ad5"], [36, 38, "#ffd45e"], [64, 41, "#9dff9a"],
  [45, 45, "#fff3b0"], [57, 48, "#8fe3ff"], [30, 50, "#ff7a6b"], [70, 53, "#ffd45e"], [40, 57, "#9dff9a"], [52, 58, "#ff9ad5"], [63, 61, "#fff3b0"], [24, 63, "#ffd45e"], [77, 66, "#8fe3ff"],
  [34, 68, "#ff9ad5"], [47, 69, "#ffd45e"], [58, 71, "#ff7a6b"], [18, 73, "#9dff9a"], [84, 73, "#ffd45e"], [68, 74, "#fff3b0"], [28, 75, "#8fe3ff"],
];
const lookOf = (p: { char: number; costume: string }) => lookKey(p.char, p.costume);
const RAN = "classflow-village-ran";
const BLOCKED = "classflow-village-blocked";
function readBlocked(): Set<string> {
  try { const v: unknown = JSON.parse(localStorage.getItem(BLOCKED) ?? "[]"); return new Set(Array.isArray(v) ? v.filter((x) => typeof x === "string") : []); } catch { return new Set(); }
}
function saveBlocked(names: Set<string>) {
  try { localStorage.setItem(BLOCKED, JSON.stringify([...names].slice(-200))); } catch { /* 기억하지 못해도 이번에는 가려진다 */ }
}
const hours = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${m}분`);

/** 게시판·발자국 상점 그림 자리(E로 여는 곳) */
const STANDS = { board: { x: BOARD_AT.x, y: BOARD_AT.y + 20 }, shop: { x: KIOSK_AT.x, y: KIOSK_AT.y + 20 }, gallery: { x: GALLERY.x, y: GALLERY.y + 20 }, quest: { x: TODAY_BOARD.x, y: TODAY_BOARD.y + 20 } } as const;

/** 집중 시작·끝을 기록한다(명예의 전당 집중왕). 창을 닫는 중에도 가도록 keepalive */
function focusLog(what: "start" | "end", minutes?: number, onLucky?: (ticket: string) => void) {
  fetch("/api/space/focus", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: what, minutes }) })
    .then((r) => (r.ok && onLucky ? r.json() : null)).then((d: { lucky?: unknown } | null) => { if (typeof d?.lucky === "string") onLucky?.(d.lucky); }).catch(() => {});
}

/** 마을에 들어온 것을 한 번만 센다(STAT-01) */
let villageEntered = false;

/** 판타지 모험대에 떠다니는 반딧불(2026-12-07 사용자 「반딧불같이 반짝거리는 것들이 존에 떠다니도록」). 자리는 늘 같게(씨앗 고정) 존 전체에 흩는다 */
const FIREFLIES = (() => {
  let seed = 20261207;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  return Array.from({ length: 150 }, () => ({ x: Math.round(160 + rnd() * 5080), y: Math.round(300 + rnd() * 3180), dx: Math.round(rnd() * 160 - 80), dy: Math.round(rnd() * 120 - 90), drift: +(7 + rnd() * 8).toFixed(1), blink: +(1.6 + rnd() * 2.4).toFixed(1), delay: +(rnd() * 12).toFixed(1), size: +(0.7 + rnd() * 0.8).toFixed(2) }));
})();

export default function SpaceRoom({ firstLooks, village, steps }: { firstLooks: Record<string, Look>; village: Record<string, string>; steps: string[] | null }) {
  const [session, setSession] = useState<{ ticket: string; url: string } | null>(null);
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState("");
  const started = useRef(false);
  // 나갔다 다시 들어와도 이어지게 바깥에 둔다
  const [done, setDone] = useState(steps);

  const enter = useCallback(async () => {
    setBusy(true);
    setMessage("");
    try {
      const r = await fetch("/api/space/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(joinPayload()) });
      const data = await r.json();
      if (!r.ok) { setMessage(data.message); return; }
      setSession({ ticket: data.ticket, url: data.url });
      announceNewTitles(data.newTitles);
    } catch {
      setMessage("연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }, []);
  // 「나가기」가 갈 곳을 들어올 때 정해 둔다(GAME-201)
  useEffect(() => { rememberVillageExit(); }, []);
  // 프로필에 정해 둔 대표 캐릭터로 바로 들어간다
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void enter();
  }, [enter]);

  if (session) {
    // 새 칭호 창(GAME-224)은 로비 · 마을 두 갈래의 같은 자리에 두어 입장 직후 알림도 잃지 않는다
    return <><TitleGotHost /><Village {...session} firstLooks={firstLooks} village={village} done={done} onDone={(s) => setDone((d) => (d && !d.includes(s) ? [...d, s] : d))} onLeave={(why) => { setSession(null); setMessage(why); }} /></>;
  }
  return (
    <><TitleGotHost />
    <main className={styles.lobby}>
      <h1>같이 공부하기</h1>
      <p role={message ? "alert" : "status"}>{message || (busy ? "마을로 들어가는 중이에요…" : "마을에서 나왔어요. 말을 걸지 않아도 괜찮아요. 함께 앉아 있는 것만으로 충분해요.")}</p>
      {!busy && (
        <div className={styles.doors}>
          <button type="button" className={styles.enter} onClick={() => void enter()}>다시 들어가기</button>
          <Link href="/me/characters" className={styles.back}>내 캐릭터에서 대표 바꾸기</Link>
        </div>
      )}
    </main>
    </>
  );
}

/** 화면에 그리는 한 사람. 움직임은 React를 거치지 않고 DOM을 직접 옮긴다 */
interface Live extends Person { /** 우주에서 기운 정도(도) */ lean?: number; tx: number; ty: number; el: HTMLDivElement | null; tag: HTMLDivElement | null; face: Face; /** 보는 방향을 마을 서버에서 받았는지(받았으면 움직임으로 짐작하지 않는다) */ faceSent?: boolean; /** 지금 빠르기와 앞자리(달리면 먼지) */ v: number; px: number; py: number }
type Face = "side" | "front" | "back";
/** 위아래로 더 많이 움직이면 앞·뒤. 비슷하면 보던 쪽을 유지해 깜빡이지 않게 한다 */
/** 마을 서버 moves의 보는 방향 번호(0 옆 · 1 앞 · 2 뒤) */
const FACE_OF: Face[] = ["side", "front", "back"];

function facing(dx: number, dy: number, now: Face): Face {
  const x = Math.abs(dx), y = Math.abs(dy);
  if (y > x * 1.25) return dy < 0 ? "back" : "front";
  if (x > y * 1.25) return "side";
  return now === "side" ? now : dy < 0 ? "back" : "front";
}

/** 마을 밖으로: 클래스플로우 안에서 들어왔으면 그 화면, 즐겨찾기·주소 입력·새 탭이면 클래스플로우 첫 화면(GAME-201). 헤더가 없으니 이게 유일한 출구다 */
function leaveVillage() {
  window.location.assign(villageExitHref());
}

function Village({ ticket, url, firstLooks, village: openArt, done, onDone, onLeave }: {
  ticket: string; url: string; firstLooks: Record<string, Look>; village: Record<string, string>; done: string[] | null; onDone: (step: string) => void; onLeave: (why: string) => void;
}) {
  const [where, setWhere] = useState<Where>("village");
  // 골목 그림은 존을 연 사람에게만 미리 보낸다. 초대받아 온 손님은 들어온 뒤에 더한다(GAME-281)
  // 그달 장식 그림은 서버가 켜진 날이 아니라 보는 사람의 오늘로 정한다(달이 바뀌는 밤에도 맞게)
  const village = useMemo(() => ({ ...openArt, ...(where === "golmok" && !openArt.gmground ? golmokArt() : null), ...(where === "cosmos" ? cosmosArt() : null), ...MONTH_FILES, ...(where === "village" ? VILLAGE_ART : null) }), [where, openArt]);
  const [people, setPeople] = useState<Person[]>([]);
  const [looks, setLooks] = useState(firstLooks);
  const [meId, setMeId] = useState("");
  const [admin, setAdmin] = useState(false);
  const [studioOpen, setStudioOpen] = useState<CreatorStand | null>(null);
  const [gmShop, setGmShop] = useState<GolmokShopId | null>(null);
  const [kidNear, setKidNear] = useState<GolmokShopId | null>(null);
  /** AI 갤러리 벽 액자를 다시 읽을 때 올린다(갤러리 창을 닫을 때) */
  const [galleryVer, setGalleryVer] = useState(0);
  /** 스튜디오 방마다 오늘 푼 수(이름표 위 「? 1/3」 · 할 거리). 들어올 때 · 방 창을 닫을 때만 읽는다 */
  const [studioToday, setStudioToday] = useState<TodayProgress | null>(null);
  const [todayVer, setTodayVer] = useState(0);
  /** 초대 손님으로 문제가 열릴 때 올린다(GAME-281) → 남은 퀴즈 · 오늘 할 일을 다시 읽는다 */
  const [guestVer, setGuestVer] = useState(0);
  /** 판타지 모험대(2026-12-14 학생 공개): 그림을 받았으면 문과 칩을 보여 준다. 들어갈 수 있는지는 다른 존처럼 마을 서버가 정한다 */
  const fantasyOn = !!village.fground;
  /** 스튜디오 그림이 왔는지(2026-12-22 학생 공개) */
  const creatorOn = !!village.cground;
  const creatorOnRef = useRef(creatorOn);
  // 골목 마을(GAME-269): 그림은 관리자에게만 온다(store.ts). 그림이 있으면 존 메뉴 · 스튜디오 쪽 문이 보인다
  const golmokOn = !!village.gmground;
  const golmokRef = useRef(golmokOn);
  useEffect(() => { golmokRef.current = golmokOn; }, [golmokOn]);
  // 우주 연구소(GAME-350): 만드는 동안 관리자에게만 문과 존 메뉴가 보인다
  const cosmosOn = admin && golmokOn;
  const cosmosRef = useRef(cosmosOn);
  useEffect(() => { cosmosRef.current = cosmosOn; }, [cosmosOn]);
  /** 자석 신발: 켜면 우주에서도 걷는다. 움직임 줄이기를 켠 기기는 처음부터 켜져 있다 */
  const [magnet, setMagnet] = useState(false);
  const magnetRef = useRef(magnet);
  useEffect(() => { magnetRef.current = magnet; }, [magnet]);
  useEffect(() => { let on = false; try { on = (localStorage.getItem(MAGNET) ?? (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "1" : "0")) === "1"; } catch { /* 떠다니기로 */ } const id = setTimeout(() => setMagnet(on), 0); return () => clearTimeout(id); }, []);
  const slide = useRef<Drift>({ x: 0, y: 0, vx: 0, vy: 0 }), bumps = useRef(0);
  // 야시장 밤 모드: 금 · 토 · 일 저녁(한국 시간). 주소에 ?night=1 · ?night=0을 붙이면 미리 볼 수 있다(그림만 바뀐다). 1분마다 다시 본다
  const [gmNight, setGmNight] = useState(false);
  const [marketDay, setMarketDay] = useState(false); // 금, 토, 일: 입점 신청 자리에 야시장 팻말(GAME-338)
  const [rankOpen, setRankOpen] = useState(false); // 야시장 판매 랭킹(GAME-356)
  /** 골목 시장실(GAME-360)과 오늘 켜진 가로등. 골목에 들어올 때와 문제를 풀고 창을 닫을 때만 읽는다 */
  const [toy, setToy] = useState<GolmokToy | null>(null); // 골목의 시계탑, 뽑기, 벽화(GAME-362)
  const [hallOpen, setHallOpen] = useState(false), [lights, setLights] = useState<Lights | null>(null);
  const [applyOpen, setApplyOpen] = useState(false); // 빈 노점의 입점 신청 안내(GAME-309)
  const [nightOpen, setNightOpen] = useState<NightStallId | null>(null);
  /** 학생 천막(GAME-309). 아직 안 열렸으면 null: 빈 노점에 안내만 보인다. 골목에 들어오거나 밤이 될 때, 할 거리를 열 때만 읽는다 */
  const [stalls, setStalls] = useState<StallBoard | null>(null);
  const [stallOpen, setStallOpen] = useState<number | null>(null);
  const applyRef = useRef(false);
  /** 천막 앞 E: 요일과 시간에 따라 하는 일이 바뀌어서 늘 지금 것을 부른다 */
  const tentRef = useRef<() => void>(() => {});
  useEffect(() => {
    const read = () => { const q = new URLSearchParams(window.location.search).get("night"); setGmNight(q === "1" ? true : q === "0" ? false : nightMarketOn()); setMarketDay(nightMarketDay()); };
    read(); const t = window.setInterval(read, 60_000); return () => window.clearInterval(t);
  }, []);
  useEffect(() => { creatorOnRef.current = creatorOn; }, [creatorOn]);
  /** 누가 PD 의자에서 방송을 시작하면 모든 존에 한 줄(마을 서버 onair, 한 사람 10분에 한 번) */
  const [onAirNote, setOnAirNote] = useState<{ pid: string; name: string; text?: string } | null>(null);
  const onAirPid = useRef("");
  /** 다른 사람 채널 창(게시글 · 좋아요 · 댓글, GAME-262). 순위 · 전광판 · 프로필 카드 · ON AIR에서 openChannel(key)로 연다 */
  const [channelOf, setChannelOf] = useState<string | null>(null);
  useEffect(() => { const on = (e: Event) => { const k = (e as CustomEvent<string>).detail; if (typeof k === "string") setChannelOf(k); }; window.addEventListener("classflow:open-channel", on); return () => window.removeEventListener("classflow:open-channel", on); }, []);
  const fantasyRef = useRef(fantasyOn);
  useEffect(() => { fantasyRef.current = fantasyOn; }, [fantasyOn]);
  const [room, setRoom] = useState(1);
  const [stats, setStats] = useState<Stats>({ people: 1, focusing: 0, minutes: 0 });
  const [status, setStatus] = useState("마을에 들어가는 중…");
  const [place, setPlace] = useState("");
  const [teams, setTeams] = useState<Record<string, string>>({});
  // 오피스 팀 구역 잠그기·화면 공유(2026-12-07). 잠금 = 구역 id → 들어갈 수 있는 pid, 공유 = 구역 id → 공유하는 pid
  const [locks, setLocks] = useState<Record<string, string[]>>({});
  const locksRef = useRef<Record<string, string[]>>({});
  // 팀 통화(GAME-357): 구역마다 통화 중인 사람 수, 내 화면을 보여 주는 중인지
  const [callZones, setCallZones] = useState<Record<string, { n: number; screen: boolean }>>({}), [myScreen, setMyScreen] = useState(false);
  const [renaming, setRenaming] = useState<string | null>(null);
  const renameInput = useRef<HTMLInputElement | null>(null);
  /** E키로 열었으면 E를 뗀 뒤에 입력칸에 들어간다(누른 E가 칸에 적히지 않게, 2026-12-02 사용자 신고) */
  const renameByKey = useRef(false);
  useEffect(() => {
    if (!renaming) return;
    const focus = () => { renameInput.current?.focus(); renameInput.current?.select(); };
    if (!renameByKey.current) { focus(); return; }
    renameByKey.current = false;
    const up = (e: KeyboardEvent) => { if (e.code === "KeyE") { done(); focus(); } };
    const timer = window.setTimeout(() => { done(); focus(); }, 600);
    const done = () => { window.removeEventListener("keyup", up); window.clearTimeout(timer); };
    window.addEventListener("keyup", up);
    return done;
  }, [renaming]);
  // 지금 있는 장소와 들어가고 나갈 때 잠깐 어두워지는 화면
  const whereRef = useRef<Where>("village");
  /** 장소를 옮기는 중이면 가는 곳(귀여운 로딩 화면). 새 장소 그림이 자리 잡을 때까지 잠깐 더 덮어 둔다 */
  const [movingTo, setMovingTo] = useState<Where | null>(null);
  const arriveTimer = useRef(0);
  const arrive = useCallback((to: Where) => {
    setMovingTo(to);
    window.clearTimeout(arriveTimer.current);
    arriveTimer.current = window.setTimeout(() => setMovingTo(null), 900);
  }, []);
  useEffect(() => () => window.clearTimeout(arriveTimer.current), []);
  const [seat, setSeat] = useState(false);
  const [focusOpen, setFocusOpen] = useState(false);
  const [lookOpen, setLookOpen] = useState(false);
  const [lessonOpen, setLessonOpen] = useState(false);
  const [stampOpen, setStampOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false); // 친구 초대(GAL-17)
  const [listOpen, setListOpen] = useState(false);
  const [zonesOpen, setZonesOpen] = useState(false);
  // 위쪽 「🎮 게임」 메뉴(2026-12-15 사용자 「숨바꼭질 열기를 저렇게 대놓고 놓는거보다는 위에 게임 버튼 눌러서 거기서 드롭다운으로」)
  const [gamesOpen, setGamesOpen] = useState(false);
  useEffect(() => {
    if (!gamesOpen) return;
    const close = (e: PointerEvent) => { if (!(e.target as Element | null)?.closest?.("[data-games]")) setGamesOpen(false); };
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [gamesOpen]);
  // 존 목록 밖을 누르면 닫는다
  useEffect(() => {
    if (!zonesOpen) return;
    const close = (e: PointerEvent) => { if (!(e.target as Element | null)?.closest?.("[data-zones]")) setZonesOpen(false); };
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [zonesOpen]);
  /** 사람 목록에서 누른 사람(전신 카드) */
  const [card, setCard] = useState<string | null>(null);
  /** 목록을 연 동안 사람마다 지금 있는 곳(2초마다 실제 위치로 다시 센다) */
  const [spots, setSpots] = useState<Record<string, string>>({});
  const gotoName = useRef("");
  // 미니맵은 넓은 화면에서 처음부터 열려 있다
  const [mapOpen, setMapOpen] = useState(() => typeof window !== "undefined" && window.innerWidth > 640);
  // 미니맵을 누르면 큰 지도(2026-12-02 사용자 요청)
  const [bigMap, setBigMap] = useState(false);
  // 꼬마 AI(GAME-56). 자리는 DOM을 직접 옮긴다
  const [botOn, setBotOn] = useState(false);
  // 다음 꼬마 AI가 나오는 때(이 브라우저 시계 기준 ms)
  const [botAt, setBotAt] = useState<number | null>(null);
  // 전광판(GAME-60). 노래는 처음부터 흐르고 아래에서 끄거나 소리를 줄인다
  const [screen, setScreen] = useState<{ state: ScreenState; at: number } | null>(null);
  const [music, setMusicState] = useState(readMusic);
  // 마을에 들어오면 유코 강사 노래(도파민 클래스)가 먼저, 「다음」을 누른 사람만 전광판 신청곡으로(2026-12-02 사용자 요청)
  const [mainSong, setMainSong] = useState(true);
  const setMusic = (m: { on: boolean; volume: number }) => { setMusicState(m); saveMusic(m); };
  const screenSlot = useRef<HTMLDivElement>(null);
  const [screenOpen, setScreenOpen] = useState(false);
  const [nearScreen, setNearScreen] = useState(false);
  const screenRef = useRef(false);
  useEffect(() => { screenRef.current = nearScreen; }, [nearScreen]);
  // 화면 가운데 알림: 꼬마 AI를 잡은 사람 또는 관리자 공지
  const [news, setNews] = useState<{ kind: "bot" | "notice"; text: string; by?: string; pid?: string } | null>(null);
  const [congrats, setCongrats] = useState(false); // 이번 알림에 축하를 보냈는가
  const newsOff = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = useCallback((n: { kind: "bot" | "notice"; text: string; by?: string; pid?: string }) => {
    clearTimeout(newsOff.current);
    setNews(n);
    setCongrats(false);
    newsOff.current = setTimeout(() => setNews(null), n.kind === "bot" ? 5000 : 10000);
  }, []);
  const [shout, setShout] = useState(false);
  const chatForm = useRef<HTMLFormElement>(null);
  const [botWon, setBotWon] = useState<string | null>(null);
  const [nearMail, setNearMail] = useState(false);
  /** 문 앞에 선 분양 집(GAME-211, 2026-12-17 사용자 「E로도 입주하기 가능하게」). 누르는 것과 같은 창이 E로도 열린다 */
  const [nearHouse, setNearHouse] = useState<House | null>(null);
  // 건물 문 앞(공간이동). 들어설 때 한 번 저절로 열고, E나 단추로 다시 연다
  const [door, setDoor] = useState<Door | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  // 크리스마스 선물상자(GAME-65)
  const [nearBox, setNearBox] = useState(false);
  const [boxOpen, setBoxOpen] = useState(false);
  // 새해 붉은 양(GAME-335): 1월에만. 잡으면 새해 선물 창이 열린다(하루 한 번은 DB가 지킨다)
  const [sheepNear, setSheepNear] = useState<number | null>(null), [sheepGot, setSheepGot] = useState<number | null>(null), [sheepOpen, setSheepOpen] = useState(false);
  const sheepMonth = useSyncExternalStore(watchSheep, () => sheepOn(), () => false);
  const catchSheep = useCallback((id: number) => { keys.current.clear(); target.current = null; setSheepGot(id); setTimeout(() => { setSheepGot(null); setSheepOpen(true); }, 900); }, []);
  const sheepRef = useRef<(() => void) | null>(null);
  useEffect(() => { sheepRef.current = sheepNear !== null && sheepGot === null && !sheepOpen ? () => catchSheep(sheepNear) : null; }, [sheepNear, sheepGot, sheepOpen, catchSheep]);
  // 광장 게시판(GAME-71): 그림 위에 최신 공지·MVP를 적고, 누르면 창
  const [board, setBoard] = useState<BoardData | null>(null);
  const [boardOpen, setBoardOpen] = useState(false);
  // 광장 발자국 상점(GAME-72, 예전 이름 할인마트). 신상이 있으면 이름표에 「파격세일」
  const [shopOpen, setShopOpen] = useState(false);
  // 게시판·발자국 상점 앞에 서면 E로 연다(2026-12-02 사용자 요청)
  const [nearStand, setNearStand] = useState<Stand | null>(null);
  const standRef = useRef<Stand | null>(null);
  /** 팀 책상 앞 E: 내 화면 보여 주기와 끝내기(TeamCall이 채운다) */
  const shareAct = useRef<(() => void) | null>(null);
  // 중세 왕국 용 둥지(GAME-82): 앞에 서면 E로 드래곤 알 사기
  const [nestOpen, setNestOpen] = useState(false);
  const [questOpen, setQuestOpen] = useState(false);
  const [wingShopOpen, setWingShopOpen] = useState(false);
  const wingApiRef = useRef<((body: Record<string, unknown>) => Promise<unknown>) | null>(null);
  /** 내 날개 상점 정보(발자국 잔액·가진 날개). 상점을 열 때 읽는다 */
  const [wingShop, setWingShop] = useState<{ balance: number; owned: WingId[]; wearing: WingId | null; price: number; open: boolean } | null>(null);
  const [spiritOpen, setSpiritOpen] = useState(false);
  const [guardianOpen, setGuardianOpen] = useState(false);
  const [cave, setCave] = useState<{ initial: CaveState; visit: string } | null>(null);
  const caveEntering = useRef(false);
  const [blessing, setBlessing] = useState<SpiritOffer | null>(null);
  const spirit = blessing?.preview ?? blessing?.element;
  const [traceQuota, setTraceQuota] = useState<SpiritQuota | null>(null);
  const [tracesReady, setTracesReady] = useState(false);
  const [traces, setTraces] = useState<SpiritTrace[]>([]);
  const [traceReactions, setTraceReactions] = useState<LiveTraceReaction[]>([]);
  const [selectedTrace, setSelectedTrace] = useState<string | null>(null);
  const planting = useRef(false);
  // 정령의 샘에서 E(GAME-166k): 가호가 있고 아직 10회로 늘리지 않았을 때만 안내한다
  const springRef = useRef(false);
  useEffect(() => { springRef.current = !!spirit && !!traceQuota && traceQuota.limit < 10; }, [spirit, traceQuota]);
  const tracesRef = useRef<SpiritTrace[]>([]);
  useEffect(() => { tracesRef.current = traces; }, [traces]);
  const blessingRef = useRef<SpiritOffer | null>(null);
  const sendBuffs = useRef(() => {});
  useEffect(() => {
    blessingRef.current = blessing;
    sendBuffs.current = () => {
      const t = Date.now();
      socket.current?.emit("spirit:buffs", (blessingRef.current?.received ?? [])
        .map((r) => ({ e: r.element, from: r.from, left: Date.parse(r.expiresAt) - t })).filter((b) => b.left > 0), blessingRef.current?.element ?? null);
    };
    sendBuffs.current();
  }, [blessing]);
  // 가호 나눔(GAME-166h): 받으면 다시 읽는다
  const [spiritRead, setSpiritRead] = useState(0);
  const [sharing, setSharing] = useState<{ pid: string; name: string } | null>(null);
  useEffect(() => {
    // 받은 가호(GAME-166h)는 판타지가 열리지 않은 사람에게도 오므로 모두 읽는다
    let active = true;
    let read = 0;
    const refresh = () => {
      const request = ++read;
      void spiritOffer().then((offer) => {
        if (active && request === read) setBlessing((previous) => previous && previous.revision > offer.revision ? previous : offer);
      }).catch(() => {});
    };
    refresh();
    window.addEventListener("focus", refresh);
    return () => { active = false; window.removeEventListener("focus", refresh); };
  }, [spiritRead]);
  const [feedOpen, setFeedOpen] = useState(false);
  const [raceOpen, setRaceOpen] = useState(false);
  const [raceKick, setRaceKick] = useState(0);
  // 가운데 경마 결과 창(사이트 맨 바깥)의 「경마장 보기」가 마을에서는 경마장 창을 연다
  useEffect(() => { setRaceOpener(() => setRaceOpen(true)); return () => setRaceOpener(null); }, []);
  const [guideOpen, setGuideOpen] = useState(false);
  /** 골목 사건 파일(방탈출, GAME-270). 골목 마을에 들어갈 수 있는 사람만(2026-12-24, DB escape_open_for_me). 2026-12-23 사용자 「마을 위쪽에 두지말고 … npc가 처음에 미션을 주게」
   *  「이미 있는 존에서 단서를 찾게」 「나무 뒤에 숨겨진걸 E키」: 사건 인물과 빛나는 숨은 단서를 실제 존에 세우고, 가까이에서 E로 연다.
   *  상태는 들어올 때 한 번, 그 뒤로는 사건 창이 바뀔 때마다 받는다(주기 호출 없음) */
  const [caseSpot, setCaseSpot] = useState<string | null>(null);
  const [nearCase, setNearCase] = useState<string | null>(null);
  const nearCaseRef = useRef<string | null>(null);
  // 사건 파일(GAME-292): 의뢰인 · 용의자 · 새 문은 내 진행대로 나만 보인다. 해결하면 서버가 자리를 보내지 않아 사라진다
  const [cases, setCases] = useState<CaseCard[]>([]), [casesLater, setCasesLater] = useState<CaseLater[]>([]), [caseDone, setCaseDone] = useState(""), [notebook, setNotebook] = useState(false), [caseWay, setCaseWay] = useState<string | null>(null);
  const seeCase = useCallback((v: CaseCard) => { setCases((l) => l.map((c) => (c.id === v.id ? v : c))); if (v.solved) setCaseDone(v.id); }, []);
  const caseHere = useRef<CaseHere[]>([]);
  // OX 퀴즈존(GAME-84): 왕(5분)·지금 라운드·유령(1분)·내 결과. 남은 시간 글자는 1초마다 다시 그린다
  const [king, setKing] = useState<{ pid: string; until: number } | null>(null);
  const [ox, setOx] = useState<OxRound | null>(null);
  // 오피스 조별 퀴즈(GAME-284): 마을 서버가 사람마다 보내는 모습(정답은 공개 뒤에만)
  const [tquiz, setTquiz] = useState<TeamQuizWire | null>(null);
  const playCode = useOfficePlay(where === "office", true); // 오피스에 띄운 레크레이션(CLS-148)
  const [ghosts, setGhosts] = useState<Record<string, number>>({});
  const [oxMine, setOxMine] = useState<OxMine | null>(null);
  const [hide, setHide] = useState<HideView | null>(null);
  /** 숨바꼭질에서 방금 잡힌 사람 알림(GAME-196). 위쪽 막대에 가려지지 않게 가운데에 크게 띄운다 */
  const [hideNews, setHideNews] = useState<{ id: number; kind: "found" | "caught" | "other"; name: string } | null>(null);
  /** 모집 알림을 닫은 판(GAME-199). 판이 끝나면 다시 뜬다 */
  const [hideCallOff, setHideCallOff] = useState(false);
  /** 다른 존에서 숨바꼭질에 참가해 마을로 온 사람: 판이 끝나면 원래 존으로 돌아가기(2026-12-22) */
  const [hideHome, setHideHome] = useState<string | null>(null);
  /** 그림으로 말해요(GAME-253) 판과 받은 때 · 꼴등 얼굴 낙서(사람마다 6시간) */
  const [drawView, setDrawView] = useState<{ v: DrawView | null; at: number }>({ v: null, at: 0 });
  const [doodles, setDoodles] = useState<Record<string, { strokes: Stroke[]; until: number }>>({});
  useEffect(() => { if (!hideNews) return; const t = setTimeout(() => setHideNews(null), 3200); return () => clearTimeout(t); }, [hideNews]);
  const hideRef = useRef<HideView | null>(null);
  useEffect(() => { hideRef.current = hide; }, [hide]);
  const [nowMs, setNowMs] = useState(0);
  const hasTraces = traces.length > 0;
  const clockTicking = hasTraces || traceReactions.length > 0 || !!(king || ox || hide || Object.keys(ghosts).length);
  useEffect(() => {
    if (!clockTicking) return;
    const tick = () => {
      const now = Date.now();
      setNowMs(now);
      setTraceReactions((current) => current.some((reaction) => reaction.until <= now) ? current.filter((reaction) => reaction.until > now) : current);
      if (hasTraces) {
        setTraces((current) => current.some((trace) => trace.expiresAt <= now)
          ? current.filter((trace) => trace.expiresAt > now)
          : current);
      }
    };
    tick();
    const id = window.setInterval(tick, 500);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [clockTicking, hasTraces]);
  const [trainOpen, setTrainOpen] = useState(false);
  // 눌러서 잠깐 들어 올린 펫(내 화면에서만)
  const [heldPet, setHeldPet] = useState<string | null>(null);
  /** 드래곤을 잠깐 들어 올린다(누르면 펄쩍). 같은 방 사람이 눌러도 마을 서버 pethop으로 함께 뛴다 */
  const hopPet = useRef((pid: string) => { setHeldPet(pid); window.setTimeout(() => setHeldPet((h) => (h === pid ? null : h)), 1400); });
  useEffect(() => { standRef.current = nearStand; }, [nearStand]);
  const [onSale, setOnSale] = useState(false);
  useEffect(() => {
    fetch("/api/space/shop", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }).then((r) => (r.ok ? r.json() : null))
      .then((d) => setOnSale(!!d?.shop?.items?.some((i: { saleUntil: string | null }) => i.saleUntil))).catch(() => {});
  }, []);
  useEffect(() => {
    let alive = true;
    const load = () => fetch("/api/space/board", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }).then((r) => (r.ok ? r.json() : null)).then((d) => { if (alive && d?.board) setBoard(d.board); }).catch(() => {});
    load();
    const t = setInterval(() => { if (!document.hidden) load(); }, 120000);
    return () => { alive = false; clearInterval(t); };
  }, []);
  const boxRef = useRef(false);
  useEffect(() => { boxRef.current = nearBox; }, [nearBox]);
  const doorRef = useRef<Door | null>(null);
  /** 내가 다 자란 드래곤을 타고 있나(걸음 빠르기 RIDE_BOOST) */
  /** 용을 탔으면 부딪힘 판정 반폭(px), 안 탔으면 0 */
  const riding = useRef(0);
  /** 신수를 타고 있다(GAME-188): 물체를 통과한다 */
  const ghostRide = useRef(false);
  const flying = useRef(false);
  /** 누른 곳까지 돌아가는 꺾는 점들(path.ts). target이 바뀌면 다시 찾는다 */
  const route = useRef<{ for: Spot | null; pts: Spot[] | null; ok: (p: Spot) => boolean }>({ for: null, pts: null, ok: () => true });
  const openDoor = useRef<(d: Door) => void>(() => {});
  const [mailOpen, setMailOpen] = useState(false);
  // 소원 분수 · 오늘의 운세(GAME-98)
  const [fortuneOpen, setFortuneOpen] = useState(false);
  // 집 분양(GAME-211): 집 상태는 들어올 때와 60초마다 읽는다. 들어올 때 한 번, 마감이 가깝거나 집이 비워졌으면 알림창
  const [houseBoard, setHouseBoard] = useState<HouseBoard | null>(null);
  const houseBoardRef = useRef<HouseBoard | null>(null);
  useEffect(() => { houseBoardRef.current = houseBoard; }, [houseBoard]);
  // 집 안 꾸미기(GAME-212 2단계): 지금 있는 방의 가구 · 바닥 · 벽지. 다른 방 것이 남아 있으면 쓰지 않는다
  const [roomDecor, setRoomDecor] = useState<RoomDecor | null>(null);
  const [decorOpen, setDecorOpen] = useState(false);
  const [entryOpen, setEntryOpen] = useState(false); // 집 출입 설정(GAME-222)
  const [decorPick, setDecorPick] = useState<number | null>(null);
  // 친구 자리를 눌러 드래곤 · 신수 부르기(2026-12-22)
  const [petCall, setPetCall] = useState<number | null>(null);
  const [houseOpen, setHouseOpen] = useState<House | null>(null);
  const [houseNotice, setHouseNotice] = useState<HouseBoard | null>(null);
  useEffect(() => {
    let first = true, stop = false;
    const read = () => houseCall().then((b) => { if (stop) return; setHouseBoard(b); if (first && houseAlarm(b)) setHouseNotice(b); first = false; }).catch(() => { /* 집 정보가 없어도 마을은 열린다(빈 집으로 보인다) */ });
    read();
    const timer = setInterval(read, 60000);
    return () => { stop = true; clearInterval(timer); };
  }, []);
  // 집이 커지면 막히는 밑동도 넓어진다(1등급 크기는 지도에 이미 있다)
  useEffect(() => {
    rooms.clear();
    for (const h of houseBoard?.houses ?? []) rooms.set(h.id, { grade: h.grade, owner: dwellers(h) });
    for (const zone of ["medieval", "fantasy"] as const) {
      mapOf(zone).setExtraBlocks(HOUSES.flatMap((h) => { const g = h.zone === zone ? houseBoard?.houses.find((x) => x.id === h.id)?.grade ?? 1 : 1; return g > 1 ? [houseBlock(h, g)] : []; }));
    }
  }, [houseBoard]);
  // 마감 24시간 안쪽인 내 집(가장 급한 것): 화면 위에 남은 시간이 계속 보인다
  const houseDue = houseBoard?.houses.filter((h) => (h.mine || (h.mateMe && !h.mateEnds)) && new Date(h.paidUntil).getTime() - new Date(houseBoard.now).getTime() < RENT_LAST_MS).sort((a, b) => a.paidUntil.localeCompare(b.paidUntil))[0] ?? null;
  // 마을 사진관 · 사진 찍기(GAME-93): 찍은 사진은 미리보기 창에서 올리거나 저장
  const [photosOpen, setPhotosOpen] = useState(false);
  const [shot, setShot] = useState<Blob | null>(null);
  const [shotFromSet, setShotFromSet] = useState(false);
  const [shooting, setShooting] = useState(false);
  /** 오피스 점심 룰렛 앞인지, 룰렛 창이 열렸는지 */
  const [nearRoulette, setNearRoulette] = useState(false);
  const [lunchOpen, setLunchOpen] = useState(false);
  /** 지금 틀고 있는 존 소개 영상(ZoneIntroDialog). 영상이 나오는 동안 존 노래는 멈춘다 */
  const [introZone, setIntroZone] = useState<Where | null>(null);
  /** 의상 인기투표 창(GAME-110): 마을에 들어와 3초 뒤 한 번. 존 소개 영상이 떠 있으면 그 뒤에 */
  const [voteOpen, setVoteOpen] = useState(false);
  useEffect(() => { if (!shouldShowVote()) return; const t = window.setTimeout(() => setVoteOpen(true), 3000); return () => window.clearTimeout(t); }, []);
  const lunchRef = useRef(false);
  useEffect(() => { lunchRef.current = nearRoulette; }, [nearRoulette]);
  // 오피스 「내 과정」 게시판(GAME-285)
  const [nearCourseBoardOn, setNearCourseBoard] = useState(false);
  const [courseBoardOpen, setCourseBoardOpen] = useState(false);
  const courseBoardRef = useRef(false);
  useEffect(() => { courseBoardRef.current = nearCourseBoardOn; }, [nearCourseBoardOn]);
  const [linkAsk, setLinkAsk] = useState<{ href: string; host: string; by: string } | null>(null);
  // 귓속말 상대. 정해 두면 채팅칸에 쓴 말이 그 사람에게만 간다
  const [whisperTo, setWhisperTo] = useState<{ pid: string; name: string } | null>(null);
  // 채팅 보낼 범위 드롭다운(CLS-105): 전체 · 팀 · 귓속말. 귓속말 상대를 고르면(이름 누르기 · 사람 메뉴 포함) 저절로 귓속말이 된다
  const [chatScope, setChatScope] = useState<ChatScope>("all");
  const mailRef = useRef(false);
  const houseRef = useRef<House | null>(null);
  /** 팀 이름 배지 가까이 있으면 그 팀(E로 이름 바꾸기, 2026-12-02 사용자 「너무 티가 안 나」) */
  const [nearTag, setNearTag] = useState<string | null>(null);
  /** 오피스 출입 게이트 근처에 누가 있으면 유리문이 열린다 */
  const [gateOpen, setGateOpen] = useState(false);
  const tagRef = useRef<string | null>(null);
  useEffect(() => { tagRef.current = nearTag; }, [nearTag]);
  useEffect(() => { mailRef.current = nearMail; }, [nearMail]);
  useEffect(() => { houseRef.current = nearHouse; }, [nearHouse]);
  const touch = useTouch();
  const runTip = useRef({ ran: true, told: false, far: 0 });
  useEffect(() => { try { runTip.current.ran = localStorage.getItem(RAN) === "1"; } catch { runTip.current.ran = false; } }, []);
  const [nearBot, setNearBot] = useState(false);
  const nearBotRef = useRef(false), grabAt = useRef(0), grabRef = useRef(() => {}), rideRef = useRef(() => {}), againRef = useRef(() => {}), lastRide = useRef(-1e9);
  const bot = useRef<(Spot & { left: boolean; tx: number; ty: number }) | null>(null);
  const botEl = useRef<HTMLButtonElement>(null);
  // 퀴즈 대결(GAME-34): id가 없으면 신청 창, 있으면 수락한 대결
  const [duel, setDuel] = useState<{ with: string; name: string; id: string | null } | null>(null);
  const [invite, setInvite] = useState<{ from: string; name: string; id: string } | null>(null);
  // 받은 부르기(GAME-158): 한 번에 하나, 새로 오면 바꾼다
  const [summon, setSummon] = useState<{ from: string; name: string; at: number; cave?: boolean } | null>(null);
  // 동굴 부르기를 수락해 동굴 입구로 왔다(GAME-228) → 늘어날 때마다 동굴에 들어간다
  const [caveArrive, setCaveArrive] = useState(0);
  // 머리 위 표시: 겨루는 중 VS, 끝나면 잠깐 WIN·LOSE
  const [fights, setFights] = useState<Record<string, "vs" | "win" | "lose">>({});
  const [gift, setGift] = useState<{ pid: string; name: string } | null>(null);
  /** 닫을 때까지 남는 큰 알림(GAME-291): 공지 · 받은 선물 · 숨바꼭질 결과 · 조별 퀴즈 시작. 차례로 하나씩 보여 준다 */
  const [must, setMust] = useState<{ id: number; icon: string; title: string; text?: string; office?: boolean; market?: boolean; stall?: string }[]>([]);
  const playingRef = useRef(false);
  const [duelNotice, setDuelNotice] = useState<DuelNotice | null>(null);
  // 맞짱 타격 대결(GAME-103) 점수와 끝난 뒤 결과
  const [strike, setStrike] = useState<StrikeLive | null>(null);
  const duelOn = useRef(false);
  useEffect(() => { duelOn.current = !!duel; }, [duel]);
  // 내가 지금 고르거나 보내 둔 신청(GAME-122) — 둘이 동시에 신청하면 서로 거절하지 않고 한쪽 신청을 보여 준다
  const myAsk = useRef<{ to: string; id: string | null } | null>(null);
  const lastLesson = useLastSession();
  const [bubbles, setBubbles] = useState<Record<string, { text: string; id: number; whisper?: boolean }>>({});
  const [pops, setPops] = useState<{ id: number; pid: string; mark: string }[]>([]);
  // 치기(6번): 친 사람 자리에서 날아가는 글러브와 맞은 사람 흔들림(2026-12-03 사용자 요청)
  const [gloves, setGloves] = useState<{ id: number; from: string; dx: number; dy: number }[]>([]);
  const [hits, setHits] = useState<Record<string, number>>({});
  const [lines, setLines] = useState<Line[]>([]);
  // 대화창은 들어올 때마다 열려 있다(2026-12-01 사용자 요청)
  // 대화창은 닫힌 채로 시작하고, 누가 말하면(내 말 포함) 열린다(2026-12-14 사용자 「채팅창을 기본으론 닫아두고 채팅을 했을때만 자동으로 열어주면」)
  const [logOpen, setLogOpen] = useState(false);
  // 간단히 보기(GAME-249): 옆 판들을 숨기고 아래 판을 💬 하나로 접는다. 이 브라우저에 기억한다
  /** 휴대폰(GAME-344): 꼭 필요한 것만 보이고 나머지는 ☰ 메뉴에서 고른다. 그래서 「간단히 보기」는 쓰지 않는다 */
  const phone = useSyncExternalStore(phoneView.subscribe, phoneView.read, phoneView.server);
  const [more, setMore] = useState(false), [emotes, setEmotes] = useState(false), [songShown, setSongShown] = useState(false), [phonePanel, setPhonePanel] = useState<"team" | "today" | null>(null);
  const simple = useSyncExternalStore(simpleView.subscribe, simpleView.read, simpleView.server) && !phone;
  // 휴대폰 키보드가 올라오면 채팅 줄만 그 위로 올린다. 조이스틱은 움직이지 않는다
  useEffect(() => {
    const v = window.visualViewport, root = view.current;
    if (!phone || !v || !root) return;
    const fit = () => { const kb = window.innerHeight - v.height - v.offsetTop, on = v.scale < 1.05 && window.innerHeight - v.height > 80; root.style.setProperty("--kb", `${on ? Math.max(0, Math.round(kb)) : 0}px`); root.style.setProperty("--vt", `${on ? Math.round(v.offsetTop) : 0}px`); };
    fit(); v.addEventListener("resize", fit); v.addEventListener("scroll", fit);
    return () => { v.removeEventListener("resize", fit); v.removeEventListener("scroll", fit); root.style.removeProperty("--kb"); root.style.removeProperty("--vt"); };
  }, [phone]);
  const folded = useSyncExternalStore(panelsFold.subscribe, panelsFold.read, panelsFold.server);
  /** 간단히 보기에서 💬를 눌러 아래 판을 잠깐 다시 편 상태(기억하지 않는다) */
  const [dockOpen, setDockOpen] = useState(false);
  const logList = useRef<HTMLOListElement>(null);
  // 차단: 이 브라우저에 닉네임으로 기억한다(상대는 모른다)
  const [muted, setMuted] = useState<Set<string>>(readBlocked);
  const [menu, setMenu] = useState<string | null>(null);
  const [teamOpen, setTeamOpen] = useState(false);
  // 「나중에」를 누른 팀 초대 — 다시 가운데 창으로 띄우지 않는다(TeamInvitePopup)
  const [laterInvites, setLaterInvites] = useState<ReadonlySet<string>>(() => new Set());
  // 팀 퀴즈 대결 창(GAME-206)
  const [teamDuelOpen, setTeamDuelOpen] = useState(false);
  // 팀 타격 대결: 마을 서버가 세는 점수와 끝난 뒤 서명한 결과
  const [teamStrike, setTeamStrike] = useState<TeamStrikeLive | null>(null);
  // 내가 닫은 판(겨루는 동안 저절로 다시 뜨지 않게)
  const [teamDuelHidden, setTeamDuelHidden] = useState("");
  /** 프로필에서 팀 대결을 걸 때 골라 둔 상대 팀 표시, 그리고 프로필에 띄울 그 사람의 팀 */
  const [teamDuelTarget, setTeamDuelTarget] = useState("");
  const [rival, setRival] = useState<{ name: string; team: TeamDuelRival } | null>(null);
  // 내 레벨·경험치·발자국(GAME-182). 상단 바가 읽은 값을 같이 쓴다
  const wallet = useSyncExternalStore(footprintsShared.subscribe, footprintsShared.get, footprintsShared.server);
  const walletLevel = wallet ? levelOf(wallet.earned) : null;
  const [telepathy, setTelepathy] = useState<TelepathyState | null>(null);
  const telepathySkip = useRef<TelepathySkip | null>(null); // ✕로 닫은 판
  const villageTeam = useVillageTeam(!!meId);
  // 참가한 팀 대결이 시작되면 창(타격은 작은 점수판)을 저절로 띄운다. 내가 닫은 판은 다시 띄우지 않는다
  const teamDuelAuto = !!villageTeam.duel?.joined && villageTeam.duel.id !== teamDuelHidden
    && ["ready", "quiz", "reveal", "strike", "counting"].includes(villageTeam.duel.phase);
  // 한번 뜬 창은 판이 끝나도 남아 결과를 보여 준다
  // eslint-disable-next-line react-hooks/set-state-in-effect -- 참가한 대결이 시작될 때 한 번 연다
  useEffect(() => { if (teamDuelAuto) setTeamDuelOpen(true); }, [teamDuelAuto]);
  // 목록·카드·사람 메뉴를 연 동안 사람마다 있는 곳을 2초마다 다시 센다
  useEffect(() => {
    if (!listOpen && !card && !menu) return;
    const count = () => {
      const next: Record<string, string> = {};
      for (const p of live.current.values()) next[p.pid] = roomHouse(p.place) ? `🏠 ${roomName(p.place)}` : p.place === "office" ? `🏢 ${p.sit && atBossSeat(p) ? "대표 자리" : zoneOf(p)?.name ?? "복도"}` : p.place === "medieval" ? `🏰 ${p.sit && atThrone(p) ? "왕좌" : mzoneOf(p)?.name ?? "왕국 길"}` : p.place === "fantasy" ? `🗺️ ${forestName(p)}` : p.place === "creator" ? `🎬 ${czoneOf(p)?.name ?? "스튜디오 마당"}` : p.place === "golmok" ? `🏮 ${gzoneOf(p)?.name ?? "골목길"}` : p.place === "cosmos" ? `🚀 ${cosmosZoneOf(p)?.name ?? "우주 연구소"}` : `🌳 ${placeOf(p)}`;
      setSpots(next);
    };
    count();
    const id = window.setInterval(count, 2000);
    return () => window.clearInterval(id);
  }, [listOpen, card, menu]);
  const [draft, setDraft] = useState("");
  const [note, setNote] = useState("");
  const [minute, setMinute] = useState(0);
  // 시간대(GAME-75): 한국 시간에 따라 아침·낮·저녁·밤. 1분마다 다시 본다
  const [phase, setPhase] = useState<Daytime>("day");
  useEffect(() => {
    const tick = () => setPhase(pickDaytime(window.location.search));
    const first = setTimeout(tick, 0), t = setInterval(tick, 60000);
    return () => { clearTimeout(first); clearInterval(t); };
  }, []);
  const [close, setClose] = useState<string | null>(null);
  const [talk, setTalk] = useState<{ id: string; n: number } | null>(null);
  const talkOpen = !!talk;
  const [quizNpc, setQuizNpc] = useState<Npc | null>(null);
  const quizOpen = !!quizNpc;
  // 오늘 미션 진행: 존을 옮길 때 · 할 거리나 스튜디오 방 창을 닫을 때만 읽는다(주기적으로 부르지 않는다)
  useEffect(() => {
    let alive = true;
    fetch("/api/space/today").then((r) => (r.ok ? r.json() : null)).then((d: { today?: TodayProgress } | null) => { if (alive && d?.today) setStudioToday(d.today); }).catch(() => undefined);
    return () => { alive = false; };
  }, [where, todayVer, guestVer, talkOpen, quizOpen]); // 말 걸기 창 · 퀴즈 창을 열고 닫을 때도 새로 읽는다(2026-12-22 「다 풀었는데 5/6이야」: 퀴즈 창은 말 걸기 창을 닫은 뒤에 열려서 마지막 문제가 안 셌다)
  // 골목 가로등(GAME-360): 골목에 들어올 때와 가게 창, 길고양이 퀴즈 창을 닫을 때만 센다
  useEffect(() => {
    if (where !== "golmok" || quizOpen) return;
    let alive = true;
    fetch("/api/space/golmokhall", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: "see" }) }).then((r) => (r.ok ? r.json() : null)).then((d: { lights?: Lights } | null) => { if (alive && d?.lights) setLights(d.lights); }).catch(() => undefined);
    return () => { alive = false; };
  }, [where, todayVer, quizOpen]);
  // 오늘 아직 안 푼 강아지 머리 위에 말풍선을 띄운다. 자정이 지나면 다시 뜬다
  const [quizLeft, setQuizLeft] = useState<string[]>([]);
  const talkNpcId = talk?.id;
  useEffect(() => {
    if (quizNpc) return;
    let alive = true;
    const ask = () => {
      if (document.hidden) return;
      fetch("/api/space/quizleft", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (alive && Array.isArray(d?.left)) setQuizLeft(d.left); })
        .catch(() => { /* 다음에 다시 본다 */ });
    };
    ask();
    const t = setInterval(ask, 600000);
    // Refresh immediately at the Korean day boundary, even if the conversation remains open.
    const dayMs = 24 * 60 * 60 * 1000;
    let midnight: ReturnType<typeof setTimeout>;
    const scheduleMidnight = () => {
      const kstMs = Date.now() + 9 * 60 * 60 * 1000;
      midnight = setTimeout(() => { ask(); scheduleMidnight(); }, dayMs - kstMs % dayMs + 200);
    };
    scheduleMidnight();
    document.addEventListener("visibilitychange", ask);
    return () => { alive = false; clearInterval(t); clearTimeout(midnight); document.removeEventListener("visibilitychange", ask); };
  }, [quizNpc, talkNpcId, guestVer]);
  const [mutter, setMutter] = useState<{ id: string; text: string } | null>(null);
  const [party, setParty] = useState(false);
  // 골목 고양이 츄르(GAME-302): 가진 개수와 고양이마다 준 횟수. 골목에 들어올 때와 퀴즈를 마칠 때 읽는다
  const [churu, setChuru] = useState<{ have: number; given: Record<string, number> } | null>(null);
  const [fed, setFed] = useState<string | null>(null);
  const [giving, setGiving] = useState(false);
  const thanksOff = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => thanksOff.current.forEach(clearTimeout), []);
  useEffect(() => {
    if (where !== "golmok" || quizOpen) return;
    let alive = true;
    fetch("/api/space/churu", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: "mine" }) })
      .then((r) => (r.ok ? r.json() : null)).then((d) => { if (alive && d?.churu) setChuru(d.churu); }).catch(() => undefined);
    return () => { alive = false; };
  }, [where, quizOpen, guestVer]);
  const linesOf = (npc: Npc) => { const c = (churu?.given[npc.id] ?? 0) >= HEARTS ? CATS.find((x) => x.id === npc.id) : null; return c ? [c.secret, ...npc.talk] : npc.talk; };
  const [replay, setReplay] = useState<Step[] | null>(null);

  const socket = useRef<Socket | null>(null);
  /** 전광판 노래를 켜 두었는지(다시 붙을 때 서버에 다시 알린다) */
  const watchingRef = useRef(false);
  const getSocket = useCallback(() => socket.current, []);
  // 초대 손님도 문제 풀기(GAME-281, 2026-12-24 사용자 「초대받은 사람이 열리지 않은 존 왔을때 문제도 풀수있게」):
  // 마을 서버에서 손님 표를 받아 사이트에 내면 그 존의 문제가 15분 열린다. 존에 있는 동안 10분마다 다시 낸다. 손님이 아니면 표가 안 온다
  useEffect(() => {
    if (where !== "fantasy" && where !== "creator" && where !== "golmok") return;
    let alive = true;
    const open = async (first: boolean) => {
      try {
        const r = await socket.current?.timeout(6000).emitWithAck("guest:pass") as { ok: boolean; ticket?: string } | undefined;
        if (!alive || !r?.ok || !r.ticket) return;
        const res = await fetch("/api/space/guest", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ticket: r.ticket }) });
        if (alive && res.ok && first) setGuestVer((n) => n + 1);
      } catch { /* 예전 마을 서버이거나 끊김: 문제만 안 열린다 */ }
    };
    void open(true);
    const t = setInterval(() => void open(false), 600000);
    return () => { alive = false; clearInterval(t); };
  }, [where]);
  const live = useRef(new Map<string, Live>());
  const me = useRef("");
  const view = useRef<HTMLDivElement>(null);
  // 위쪽 막대가 두 줄로 접히면 작은 지도·의뢰 카드와 겹친다(GAME-195, 2026-12-15 사용자 「왜 지도랑 겹쳐있지」). 막대 높이를 재서 그 아래로 내린다
  const topBar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const bar = topBar.current, root = view.current;
    if (!bar || !root || typeof ResizeObserver === "undefined") return;
    const fit = () => root.style.setProperty("--bar-h", `${Math.round(bar.offsetHeight)}px`);
    const ro = new ResizeObserver(fit);
    ro.observe(bar); fit();
    return () => ro.disconnect();
  }, []);
  const world = useRef<HTMLDivElement>(null);
  const sceneMoves = useRef(false);
  // 화면 밖 장식은 쉬게 하고, 그림자 반짝임은 띄엄띄엄 바꾼다(GAME-349)
  useEffect(() => {
    if (!view.current || !world.current) return;
    const a = watchAway(view.current, world.current), b = stepGlows(view.current, () => sceneMoves.current);
    return () => { a(); b(); };
  }, []);
  const keys = useRef(new Set<string>());
  const stick = useRef<Spot | null>(null);
  /** 앉으려는 자리. 걸으면 지운다 */
  const seatGoal = useRef<(Spot & { tries: number }) | null>(null);
  // 바라는 크기와 지금 그리는 크기. 부드럽게 따라간다
  // pinch: 두 손가락이 닿아 있는 중, at: 마지막으로 배율을 바꾼 때
  /** 지금 존 전체가 보이는 배율(가장 많이 줄인 값) */
  // 화면 크기는 바뀔 때만 잰다. 매 화면마다 물으면 그때마다 브라우저가 전체를 다시 계산한다(GAME-349)
  const boxSize = useRef<{ width: number; height: number } | null>(null);
  const roomOf = useRef(() => { const b = view.current; return b ? (boxSize.current ??= { width: b.clientWidth, height: b.clientHeight }) : null; });
  useEffect(() => {
    if (!view.current || typeof ResizeObserver === "undefined") return;
    const o = new ResizeObserver(() => { boxSize.current = null; }); o.observe(view.current);
    return () => o.disconnect();
  }, []);
  const lowest = useRef(() => { const b = roomOf.current(); return b ? fitZoom(b, sizeOf(whereRef.current)) : ZOOM.min; });
  const zoom = useRef({ want: 1, now: 1, pinch: false, at: 0, lx: 0, ly: 0, /** 아이폰: 판을 줄여 둔 크기 */ bake: 0, /** 아이폰인지(처음 그릴 때 한 번 잰다) */ apple: null as boolean | null, /** 판을 바꾼 뒤 자리를 재야 하는지 */ check: false, /** 사진 찍는 중 */ plain: false, /** 지금 화면에 보이는 자리와 배율 */ x: 0, y: 0, z: 1 });
  const dock = useRef<HTMLDivElement>(null);
  const target = useRef<Spot | null>(null);
  const sentAt = useRef(0);
  const counter = useRef(0);
  const tellBig = useCallback((m: { icon: string; title: string; text?: string; office?: boolean; market?: boolean; stall?: string }) => setMust((l) => [...l.slice(-9), { ...m, id: ++counter.current }]), []);
  const asked = useRef(new Set(Object.keys(firstLooks)));
  const leaveRef = useRef(onLeave);
  const input = useRef<HTMLInputElement>(null);
  const mutedRef = useRef(muted);
  const walked = useRef(0);
  const goal = useRef<string | null>(null);
  const finishRef = useRef<(step: Step | "skip") => void>(() => {});
  // 내가 집중 중인지(창을 닫거나 마을을 떠나면 그때까지만 센다)
  const focusOn = useRef(false);
  useEffect(() => {
    const stop = () => { if (focusOn.current) { focusOn.current = false; focusLog("end"); clearFocusNow("village"); } };
    window.addEventListener("pagehide", stop);
    return () => { window.removeEventListener("pagehide", stop); stop(); };
  }, []);
  const meetRef = useRef<(npc: Npc) => void>(() => {});
  useEffect(() => { leaveRef.current = onLeave; mutedRef.current = muted; });

  // 처음 보는 모습의 그림 주소를 받아 온다
  const need = useCallback((list: Person[]) => {
    const keysToAsk = [...new Set(list.map(lookOf))].filter((k) => !asked.current.has(k));
    if (!keysToAsk.length) return;
    keysToAsk.forEach((k) => asked.current.add(k));
    fetch("/api/space/looks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ keys: keysToAsk }) })
      .then((r) => r.json())
      .then((d) => { if (d.looks) setLooks((old) => ({ ...old, ...d.looks })); })
      .catch(() => keysToAsk.forEach((k) => asked.current.delete(k)));
  }, []);

  /** 머리 위 말풍선. 귓속말은 주고받는 두 사람 화면에만 뜬다(서버가 두 사람에게만 보낸다) */
  const bubble = useCallback((pid: string, text: string, id: number, whisper = false) => {
    setBubbles((b) => ({ ...b, [pid]: { text, id, whisper } }));
    setTimeout(() => setBubbles((b) => { if (b[pid]?.id !== id) return b; const next = { ...b }; delete next[pid]; return next; }), 5000 + text.length * 60);
  }, []);
  const say = useCallback((pid: string, text: string, zone?: string) => {
    const id = ++counter.current;
    const name = live.current.get(pid)?.name ?? "";
    bubble(pid, text, id);
    setLines((l) => [...l.slice(-49), { id, pid, name, text, zone }]);
  }, [bubble]);
  const pop = useCallback((pid: string, mark: string) => {
    const id = ++counter.current;
    setPops((p) => [...p.slice(-30), { id, pid, mark }]);
    setTimeout(() => setPops((p) => p.filter((x) => x.id !== id)), 2200);
  }, []);
  // 전설 전용 스킬(GAME-326): 지금 보이는 효과와 땅에 남은 장미
  const [skillFx, setSkillFx] = useState<Fx[]>([]), [roses, setRoses] = useState<{ id: number; x: number; y: number }[]>([]), [skillOff, setSkillOff] = useState(false);
  /** 지금 행차 중인 왕(레오). 이때 한 말은 가까운 사람이 따라 한다 */
  /** 스킬 동작을 하는 중인 사람 */
  const [casts, setCasts] = useState<Record<string, { id: number; left: boolean }>>({});
  const roseTimers = useRef(new Map<string, ReturnType<typeof setInterval>>());
  const kings = useRef(new Map<string, { until: number; reach: number }>());
  const skillOffRef = useRef(false), hidingRef = useRef<readonly string[]>([]);
  useEffect(() => { try { skillOffRef.current = localStorage.getItem(SKILL_OFF) === "1"; } catch { /* 켠 채로 둔다 */ } setSkillOff(skillOffRef.current); }, []);
  const addFx = useCallback((list: Omit<Fx, "id">[], ms: number) => {
    if (!list.length) return;
    const made = list.map((v) => ({ ...v, id: ++counter.current })), ids = new Set(made.map((v) => v.id));
    // 기다림 없이 이어 쓰면 같은 사람에게 걸린 같은 효과는 새것으로 바꾼다(겹쳐 쌓이지 않게)
    const again = new Set(list.map((v) => `${v.pid} ${v.kind} ${v.from}`));
    setSkillFx((v) => [...v.filter((x) => !again.has(`${x.pid} ${x.kind} ${x.from}`)).slice(-40), ...made]);
    // 광대 코처럼 함께 도는 소품이 그려진 다음에 움직인다
    setTimeout(() => { for (const v of list) if (!v.from) playMove(live.current.get(v.pid)?.el, v.kind, v.order ?? 0, styles as { body: string; rider: string }); }, 40);
    setTimeout(() => setSkillFx((v) => v.filter((x) => !ids.has(x.id))), ms);
  }, []);
  /** 같은 존에 있고 효과를 받아도 되는 사람. 집중 중이거나 숨바꼭질을 하는 사람은 뺀다(숨은 자리가 드러나지 않게) */
  const skillCrowd = useCallback(() => [...live.current.values()].filter((p) => (p.place ?? "village") === whereRef.current && !p.focus && !hidingRef.current.includes(p.pid)), []);
  /** 유니크 스킬(GAME-332): 땅과 화면 전체. 이미 펼쳐져 있으면 그대로 두어 번쩍임이 이어지지 않게 한다 */
  const [wides, setWides] = useState<Wide[]>([]);
  const showSkill = useCallback((pid: string, seed = 0, to?: string) => {
    const p = live.current.get(pid), skill = p && SKILLS[p.char];
    if (!p || !skill || (p.place ?? "village") !== whereRef.current || (skillOffRef.current && pid !== me.current)) return;
    const foe = to ? live.current.get(to) : undefined, left = foe ? foe.x < p.x : p.left; // 한 사람에게 쓸 때는 그 사람을 본다
    addFx([{ pid, kind: skill.kind, from: true, left }], skill.self ?? skill.ms);
    const cast = { id: ++counter.current, left };
    setCasts((v) => ({ ...v, [pid]: cast }));
    setTimeout(() => setCasts((v) => { if (v[pid]?.id !== cast.id) return v; const n = { ...v }; delete n[pid]; return n; }), skill.cast ?? CAST_MS);
    if (skill.wide) {
      const id = ++counter.current;
      setWides((v) => (v.some((x) => x.pid === pid) ? v : [...v, { id, pid, kind: skill.kind, x: p.x, y: p.y }]));
      setTimeout(() => setWides((v) => v.filter((x) => x.id !== id)), skill.ms);
    }
    const reach = skill.near, delay = skill.delay ?? 0;
    // 가까운 사람에게 거는 것도 화면 효과일 뿐이다. 그 사람의 자리, 말, 점수는 그대로
    if (reach) setTimeout(() => {
      const near = skill.one ? skillCrowd().filter((q) => q.pid === to) : nearOf(p, skillCrowd(), reach, skill.max);
      addFx(near.map((q, order) => ({ pid: q.pid, kind: skill.kind, from: false, order, left: q.x > p.x, say: sayOf(skill.kind, q.pid, q.name, seed) })), skill.ms - delay);
      if (skill.kind === "blade") for (const q of near) { const id = ++counter.current; setHits((v) => ({ ...v, [q.pid]: id })); setTimeout(() => setHits((v) => { if (v[q.pid] !== id) return v; const n = { ...v }; delete n[q.pid]; return n; }), 650); }
      if (skill.kind === "royal") kings.current.set(pid, { until: Date.now() + skill.ms, reach });
    }, delay);
    if (skill.kind !== "roses") return;
    let last = { x: Infinity, y: 0 };
    const drop = () => {
      const q = live.current.get(pid);
      if (!q || Math.hypot(q.x - last.x, q.y - last.y) < 42) return;
      last = { x: q.x, y: q.y };
      const id = ++counter.current, rose = { id, x: q.x + (id % 3 - 1) * 14, y: q.y };
      setRoses((v) => [...v.slice(-60), rose]);
      setTimeout(() => setRoses((v) => v.filter((x) => x.id !== id)), 5000);
    };
    drop();
    const old = roseTimers.current.get(pid);
    if (old) clearInterval(old);
    const timer = setInterval(drop, 160);
    roseTimers.current.set(pid, timer);
    setTimeout(() => clearInterval(timer), skill.ms);
  }, [addFx, skillCrowd]);
  const showSkillRef = useRef(showSkill);
  /** 왕의 말을 따라 하기: 말풍선만 띄우고 대화 기록에는 남기지 않는다 */
  const echoKing = useCallback((pid: string, text: string) => {
    const k = kings.current.get(pid), p = live.current.get(pid);
    if (!k || !p || (skillOffRef.current && pid !== me.current)) return;
    if (k.until < Date.now()) { kings.current.delete(pid); return; }
    nearOf(p, skillCrowd(), k.reach).forEach((q, i) => setTimeout(() => bubble(q.pid, echoOf(text), ++counter.current), 700 + i * 180));
  }, [bubble, skillCrowd]);
  const echoKingRef = useRef(echoKing);
  // 구미호(도화)는 다가가기만 해도 상대의 눈이 하트가 된다
  useEffect(() => {
    const last = new Map<string, number>();
    const timer = setInterval(() => {
      if (skillOffRef.current || document.hidden) return;
      const crowd = skillCrowd(), foxes = crowd.filter((p) => SKILLS[p.char]?.kind === "charm");
      if (foxes.length) addFx(charmed(foxes, crowd, last, Date.now()).map((pid) => ({ pid, kind: "charm" as const, from: false })), CHARM_MS);
    }, 700);
    return () => clearInterval(timer);
  }, [addFx, skillCrowd]);
  const tell = useCallback((text: string) => {
    setNote(text);
    const id = ++counter.current;
    noteId.current = id;
    setTimeout(() => { if (noteId.current === id) setNote(""); }, 3200);
  }, []);
  const popTelepathy = useCallback((state: TelepathyState, name?: string) => {
    const how = telepathyPop(state, telepathySkip.current, Date.now());
    if (how === "open") { keys.current.clear(); target.current = null; setTelepathy(state); }
    if (how === "tell") { telepathySkip.current = { ...telepathySkip.current!, id: state.game!.id }; tell(`🔮 ${name ? `${name}님이` : "팀원이"} 텔레파시를 시작했어요. 하고 싶으면 작전본부에서 「팀 텔레파시」를 눌러 주세요.`); }
  }, [tell]);
  const noteId = useRef(0);
  async function inviteVillageTeam(name: string) {
    setMenu(null);
    try {
      await villageTeam.change({ action: "invite", target: name });
      tell(`${name}님에게 팀 초대를 보냈어요.`);
    } catch (failure) {
      tell(failure instanceof Error ? failure.message : "팀 초대를 보내지 못했어요.");
    }
  }
  const plantSpirit = useCallback(async () => {
    const player = live.current.get(me.current);
    const connection = socket.current;
    if (!tracesReady || !spirit || !player || !connection?.connected || planting.current) return;
    // 날 때도 발밑 땅에 심는다(2026-12-14 사용자 「날때도 표식 심는거」). 서버 chat-server/spirit-trace.mjs와 같은 조건
    if ((player.sit && !player.fly) || player.focus) {
      tell("일어나서 표식을 심어 주세요.");
      return;
    }
    const x = Math.round(player.x), y = Math.round(player.y);
    connection.emit("move", { x, y, left: player.left, go: player.go, face: player.face });
    planting.current = true;
    try {
      const response = await fetch("/api/space/spirit", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ do: "trace", place: whereRef.current, x, y }),
      });
      const { token, message } = await response.json();
      if (!response.ok || typeof token !== "string") throw Error(message ?? "표식을 심지 못했어요.");
      const reply = await new Promise<PlantResult>((resolve, reject) => {
        connection.timeout(6500).emit("spirit:plant", token, (error: Error | null, result: PlantResult) => {
          if (error) reject(Error("마을에서 표식 응답을 받지 못했어요."));
          else resolve(result);
        });
      });
      if (reply.ok) {
        if (reply.traces) setTraces(reply.traces.map(traceFromWire));
        setTraceQuota({ remaining: reply.remaining, limit: reply.limit });
        tell(reply.message ?? (reply.replaced ? "가장 오래된 표식을 새 표식으로 바꿨어요." : "표식을 심었어요."));
      } else tell(reply.error);
    } catch (error) {
      tell(error instanceof Error ? error.message : "표식을 심지 못했어요.");
    } finally {
      planting.current = false;
    }
  }, [spirit, tell, tracesReady]);

  // 처음 온 사람 안내: 다음 할 일 하나만 보여 준다. 다시 보기는 저장하지 않는다
  const current: Step | null = replay ? (STEPS.find((s) => !replay.includes(s)) ?? null) : done ? nextStep(done) : null;
  const finish = (step: Step | "skip") => {
    if (step === "skip" ? !current : step !== current) return;
    if (replay) setReplay(step === "skip" || step === "avatar" ? null : [...replay, step]);
    else {
      onDone(step);
      // 단계별 지표(STAT-01): 다시 보기는 세지 않는다
      if (step !== "skip") { track("guide_step", { step: STEPS.indexOf(step) + 1 }); if (step === "avatar") track("guide_done"); }
      fetch("/api/space/step", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ step }), keepalive: true }).catch(() => { /* 다음에 다시 안내한다 */ });
    }
    if (step === "skip") return;
    if (step === "avatar") { setParty(true); setTimeout(() => setParty(false), 5000); } else tell(`잘했어요! 「${QUESTS[step].title}」 완료 ✓`);
  };
  const meet = (npc: Npc) => {
    setMenu(null);
    if (talk?.id === npc.id) { setTalk(talk.n + 1 < linesOf(npc).length ? { id: npc.id, n: talk.n + 1 } : null); return; }
    if (npc.id === GUIDE) finish("talk");
    setTalk({ id: npc.id, n: 0 });
  };
  useEffect(() => { finishRef.current = finish; meetRef.current = meet; });

  useEffect(() => {
    // 지금 장소를 탭에 기억해 새로 고침·다시 연결 때 같은 장소로 들어간다(들어갈 수 있는지는 서버가 본다)
    const s = io(`${url}/space`, { auth: (cb) => cb({ ticket, place: readWhere() }), transports: ["websocket"], reconnectionDelayMax: 5000 });
    socket.current = s;
    const all = live.current;
    const blocked = (pid: string) => mutedRef.current.has(all.get(pid)?.name ?? "");
    const sync = () => setPeople([...all.values()].map(({ pid, name, char, costume, x, y, left, go, focus, sit, place, lv, n, pet, wing, walk, fly, dance, buffs, spirit, title, deco }) => ({ pid, name, char, costume, x, y, left, go, focus, sit, place, lv, n, pet, wing, walk, fly, dance, buffs, spirit, title, deco })));
    let tquizOn = false, amAdmin = false;
    const kingOf = (k: OxKing | null) => setKing(k ? { pid: k.pid, until: Date.now() + k.left } : null);
    const oxOf = (o: OxWire | null) => setOx(o ? { round: o.round, category: o.category, statement: o.statement, king: o.king, endsAt: Date.now() + o.left } : null);
    const hideOf = (h: HideWire | null) => { if (!h) setHideCallOff(false); setHide(h ? { ...h, until: Date.now() + h.left } : null); };
    const ghostsOf = (list: { pid: string; left: number }[]) => setGhosts(Object.fromEntries(list.map((g) => [g.pid, Date.now() + g.left])));
    const add = (p: Person) => all.set(p.pid, { ...p, buffs: toBuffs(p.buffs), tx: p.x, ty: p.y, el: null, tag: null, face: p.face ?? "side", faceSent: !!p.face, v: 0, px: p.x, py: p.y });
    s.on("welcome", (w: Welcome) => {
      // 다시 붙거나 서버가 다시 켜지면 서버는 누가 노래를 켰는지 잊는다. 켜 둔 채면 다시 알린다(2026-12-11 「학생이 다음곡 안넘어간대」)
      if (watchingRef.current) s.emit("screen:watch", true);
      if (!villageEntered) { villageEntered = true; track("village_enter"); } // STAT-01: 다시 붙을 때는 세지 않는다
      all.clear();
      w.people.forEach(add);
      sendBuffs.current();
      setTraceQuota(w.spiritQuota ?? null);
      setTracesReady(Array.isArray(w.spiritTraces));
      setTraces((w.spiritTraces ?? []).map(traceFromWire));
      setTraceReactions([]);
      setSelectedTrace(null);
      me.current = w.me;
      const mineW = w.people.find((p) => p.pid === w.me)?.place ?? "village";
      whereRef.current = mineW;
      setWhere(mineW);
      saveWhere(parentOfRoom(mineW));
      setBotAt(typeof w.botIn === "number" ? Date.now() + w.botIn : null);
      setMeId(w.me);
      setAdmin(w.admin);
      setRoom(w.room);
      setTeams(w.teams ?? {});
      locksRef.current = w.locks ?? {};
      setLocks(locksRef.current);
      setCallZones(w.callZones ?? {});
      setStats(w.stats);
      setStatus("");
      bot.current = w.bot ? { ...w.bot, tx: w.bot.x, ty: w.bot.y } : null;
      setBotOn(!!w.bot);
      if (w.screen) setScreen({ state: w.screen, at: performance.now() });
      setFights(Object.fromEntries((w.fights ?? []).flatMap((f) => [[f.a, "vs" as const], [f.b, "vs" as const]])));
      kingOf(w.king ?? null); oxOf(w.ox ?? null); ghostsOf(w.ghosts ?? []); hideOf(w.hide ?? null); tquizOn = !!w.tquiz; amAdmin = !!w.admin; setTquiz(w.tquiz ?? null);
      need(w.people);
      sync();
    });
    s.on("spirit:quota", setTraceQuota);
    s.on("spirit:reaction", (reactions: TraceReaction[]) => {
      const now = Date.now();
      setTraceReactions((current) => [...current.filter((reaction) => reaction.until > now), ...reactions.map((reaction, i) => ({ ...reaction, key: `${reaction.id}:${now}:${i}`, until: now + 3500 }))].slice(-40));
    });
    s.on("spirit:trace-removed", (id: string) => setTraces((current) => current.filter((trace) => trace.id !== id)));
    s.on("spirit:traces", ({ added, removed }: SpiritTraceUpdate) => {
      setTraces((current) => [...current.filter((trace) => trace.expiresAt > Date.now() && trace.id !== added.id && !removed.includes(trace.id)), traceFromWire(added)]);
    });
    s.on("join", (p: Person) => { add(p); need([p]); sync(); });
    // OX 퀴즈존(GAME-84)
    s.on("king", kingOf);
    s.on("tquiz", (v: TeamQuizWire | null) => {
      // 강사님이 조별 퀴즈를 열면 어느 존에 있든 알린다(낸 관리자 빼고)
      if (v && !tquizOn && !amAdmin) tellBig({ icon: "🏢", title: "조별 퀴즈가 시작돼요!", text: "오피스의 우리 조 자리에 앉아 문제를 기다려 주세요.", office: whereRef.current !== "office" });
      if (!v || v.phase === "done") setMust((l) => l.filter((m) => m.icon !== "🏢"));
      tquizOn = !!v;
      setTquiz(v ?? null);
    });
    // 숨바꼭질(GAME-189)
    s.on("hide", hideOf);
    s.on("hide:found", ({ pid, name }: { pid: string; name: string }) => {
      pop(pid, "🔎");
      // 화면 가운데 큰 효과(GAME-199, 2026-12-16 사용자 「찾았어요가 엄청 크게 화면 중간에」「발견한거랑 발견당한거 효과를 좀 크게」)
      setHideNews({ id: ++counter.current, kind: pid === me.current ? "caught" : hideRef.current?.seeker === me.current ? "found" : "other", name });
      setLines((l) => [...l.slice(-49), { id: ++counter.current, pid: "notice", name: "🙈 숨바꼭질", text: `🔎 ${name}님이 잡혔어요!` }]);
    });
    s.on("hide:end", ({ win, why, seeker, survivors }: { win: "seeker" | "hiders" | null; why: string; seeker: string | null; survivors: string[] }) => {
      const text = win === "seeker" ? `🙈 숨바꼭질 끝! 술래 ${seeker ?? ""}님이 모두 찾았어요.` : win === "hiders" ? `🙈 숨바꼭질 끝! 끝까지 숨은 사람: ${survivors.join(", ")}` : why === "few" ? "🙈 숨바꼭질은 3명부터 할 수 있어요." : "🙈 숨바꼭질이 끝났어요.";
      // 같이 한 사람에게는 결과를 큰 창으로, 구경한 사람에게는 짧은 안내로
      if (hideRef.current?.players.includes(me.current)) tellBig({ icon: "🙈", title: win === "seeker" ? "술래 승리!" : win === "hiders" ? "숨은 사람 승리!" : "숨바꼭질 끝", text: text.replace(/^🙈 (숨바꼭질 끝! )?/, "") });
      else tell(text);
      setLines((l) => [...l.slice(-49), { id: ++counter.current, pid: "notice", name: "🙈 숨바꼭질", text }]);
    });
    s.on("hide:home", ({ place }: { place: string }) => setHideHome(place));
    // 방송 알림 띠(차단한 사람 것은 그리지 않는다, 2026-12-22 「차단하면 안보이게」): 방송한 사람이 앉아 있는 동안 둔다(일어나거나 나가면 서버가 빈 onair:msg를 보낸다). onair:msg가 onair보다 먼저 온다
    s.on("onair", ({ name, text }: { name: string; text?: string }) => { if (!creatorOnRef.current) return; setOnAirNote({ pid: onAirPid.current, name, text }); });
    s.on("onair:msg", ({ pid, text }: { pid: string; text: string }) => { if (text) onAirPid.current = pid; else setOnAirNote((n) => (n && n.pid === pid ? null : n)); const p = all.get(pid); if (p) { p.onair = text || undefined; sync(); } });
    s.on("draw", (v: DrawView | null) => setDrawView({ v, at: Date.now() }));
    s.on("doodle", ({ pid, strokes, until }: { pid: string; strokes: Stroke[]; until: number }) => setDoodles((m) => ({ ...m, [pid]: { strokes, until: Date.now() + Math.max(0, until - Date.now()) } })));
    s.on("ox", (o: OxWire | null) => { oxOf(o); if (o) { setGhosts({}); setOxMine(null); } });
    // 시간이 끝나면 내 자리 표를 사이트에 내고 정답을 받아 온다. 받은 정답(사이트 서명)은 마을 서버에 알려 유령을 정하게 한다
    s.on("ox:judge", ({ round, side, token }: { round: string; side: "O" | "X" | ""; token: string }) => {
      fetch("/api/space/ox", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: "answer", token }) })
        .then(async (r) => ({ ok: r.ok, d: await r.json().catch(() => null) }))
        .then(({ ok, d }) => {
          if (!ok || (d?.answer !== "O" && d?.answer !== "X")) { setOxMine({ error: typeof d?.message === "string" ? d.message : "정답을 가져오지 못했어요." }); return; }
          setOxMine({ ...d, side });
          if (d.paid) footprintsChanged();
          s.emit("ox:reveal", { round, answer: d.answer, sig: d.sig });
        })
        .catch(() => setOxMine({ error: "정답을 가져오지 못했어요." }));
    });
    s.on("ox:done", ({ ghosts: list }: { ghosts: { pid: string; left: number }[] }) => { setOx(null); ghostsOf(list ?? []); });
    s.on("leave", (pid: string) => { all.delete(pid); sync(); });
    // 장소를 옮긴 사람(GAME-73). 나라면 화면을 그 장소로 바꾼다
    s.on("where", (v: Person & { why?: "goto" | "gather" | "jump" | "market" | "market-end" | "market-out" | "bumped" | "quest" | "summon" | "house" | "hide"; by?: string; cave?: boolean }) => {
      const p = all.get(v.pid);
      if (!p) return;
      Object.assign(p, { place: v.place, x: v.x, y: v.y, tx: v.x, ty: v.y, px: v.x, py: v.y, go: false, sit: false, focus: null, face: "front" as Face });
      if (v.pid === me.current) {
        keys.current.clear(); target.current = null; seatGoal.current = null; goal.current = null;
        const to = v.place ?? "village";
        const from = whereRef.current;
        if (whereRef.current !== to) {
          arrive(to);
          // 존 소개 영상: 로딩 화면이 걷힌 뒤 띄운다(ZoneIntroDialog)
          // 숨바꼭질로 옮겨 온 때는 소개영상이 게임을 가리지 않게 띄우지 않는다. 다음에 들어올 때 보여 준다
          if (v.why !== "hide" && shouldShowIntro(to)) window.setTimeout(() => { if (whereRef.current === to) setIntroZone(to); }, 1000);
        }
        whereRef.current = to; doorRef.current = null; setDoor(null); setWhere(to); saveWhere(parentOfRoom(to));
        setTalk(null); setMenu(null);
        tell(v.why === "bumped" ? `💺 ${v.by ?? "누군가"}님이 자리를 가져갔어요` : v.why === "gather" ? "📣 관리자가 불렀어요! 관리자 옆으로 왔어요" : v.why === "goto" ? `👣 ${gotoName.current || "그 사람"}님 옆으로 왔어요` : v.why === "summon" ? `📣 ${v.by ?? "부른 사람"}님 옆으로 왔어요` : v.why === "market" ? "🏮 야시장에 왔어요! 불 켜진 천막 앞에서 E를 눌러 구경해 보세요" : v.why === "market-end" ? "🌙 야시장이 끝나서 마을로 돌아왔어요. 다음 주말에 또 만나요!" : v.why === "market-out" ? "🏡 마을로 돌아왔어요" : v.why === "hide" ? "🙈 숨바꼭질 하던 곳으로 자리를 옮겼어요" : v.why === "quest" ? "📜 의뢰 장소로 왔어요" : v.why === "house" ? "🏠 집에 왔어요" : to === "office" ? "🏢 오피스에 출근했어요! 빈 책상에 앉아 집중해 보세요" : to === "medieval" ? (from === "fantasy" ? "🏰 중세 왕국으로 돌아왔어요" : "🏰 중세 왕국에 왔어요! 고양이들이 Python 퀴즈를 내요") : to === "fantasy" ? "🗺️ 판타지 모험대 숲에 왔어요! 의뢰판에서 오늘의 의뢰를 확인해 보세요" : to === "golmok" ? "🏮 골목 마을에 왔어요! 가게 문 앞에서 E를 눌러 도와주세요" : to === "creator" && from === "golmok" ? "🎬 스튜디오로 돌아왔어요" : "🌳 마을로 나왔어요");
        if (v.why === "summon" && v.cave) setCaveArrive((n) => n + 1);
      }
      sync();
    });
    s.on("stats", setStats);
    s.on("profile", ({ pid, name, char, costume, lv, n, pet, wing, title, home, deco }: Pick<Person, "pid" | "name" | "char" | "costume" | "lv" | "n" | "pet" | "wing" | "title" | "home" | "deco">) => {
      const p = all.get(pid);
      if (!p) return;
      Object.assign(p, { name, char, costume, lv, n, pet, wing: isWing(wing) ? wing : undefined, title, home, deco });
      need([p]);
      sync();
    });
    s.on("moves", (list: [string, number, number, number, number, number?][]) => {
      for (const [pid, x, y, left, go, face] of list) {
        const p = all.get(pid);
        if (!p || pid === me.current) continue;
        p.tx = x; p.ty = y; p.left = left === 1; p.go = go === 1;
        // 마을 서버가 보는 방향을 보내 주면 그대로 쓴다(움직인 자리로 짐작하지 않는다)
        if (face !== undefined && FACE_OF[face]) { p.face = FACE_OF[face]; p.faceSent = true; }
      }
    });
    s.on("place", ({ x, y }: Spot) => {
      const p = all.get(me.current), want = seatGoal.current;
      if (!p) return;
      // 앉을 자리까지 한 번에 못 가면(서버가 걸음 거리만큼만 옮긴다) 닿을 때까지 이어서 보낸다
      if (want && !p.go && want.tries-- > 0) {
        setTimeout(() => { if (seatGoal.current === want && !p.go) s.emit("move", { x: want.x, y: want.y, left: p.left, go: false }); }, 140);
        return;
      }
      seatGoal.current = null;
      Object.assign(p, { x, y, tx: x, ty: y });
    });
    s.on("sit", ({ pid, sit }: { pid: string; sit: boolean }) => { const p = all.get(pid); if (p) { p.sit = sit; sync(); } });
    s.on("ride", ({ pid, walk }: { pid: string; walk: boolean }) => { const p = all.get(pid); if (p) { p.walk = walk; if (walk) p.fly = false; sync(); } });
    s.on("fly", ({ pid, fly }: { pid: string; fly: boolean }) => { const p = all.get(pid); if (p) { p.fly = fly; sync(); } });
    s.on("dance", ({ pid, dance }: { pid: string; dance: boolean }) => { const p = all.get(pid); if (p) { p.dance = dance; sync(); } });
    s.on("spirit:buffs", ({ pid, buffs, spirit }: { pid: string; buffs: unknown; spirit?: Spirit | null }) => { const p = all.get(pid); if (p) { p.buffs = toBuffs(buffs); if (spirit !== undefined) p.spirit = spirit; sync(); } });
    s.on("focus", ({ pid, focus }: { pid: string; focus: Focus | null }) => {
      const p = all.get(pid);
      if (!p) return;
      if (pid === me.current && p.focus && !focus) tell("집중을 마쳤어요. 수고했어요! 🎉");
      // 명예의 전당 집중왕(2026-12-04): 시작·끝을 사이트 DB에 알린다. 시간은 DB 시계로 잰다
      if (pid === me.current && focus && p.focus?.since !== focus.since) { focusOn.current = true; focusLog("start", focus.minutes); track("focus_start", { plan: focus.minutes }); if (focus.minutes === 25 || focus.minutes === 50) writeFocusNow({ since: Date.now(), minutes: focus.minutes, from: "village" }); }
      if (pid === me.current && !focus && p.focus) { focusOn.current = false; focusLog("end", undefined, (ticket) => s.emit("lucky", ticket)); clearFocusNow("village"); track("focus_end", { mins: Math.max(0, Math.round((Date.now() - p.focus.since) / 60000)), plan: p.focus.minutes }); }
      if (pid === me.current && focus) finishRef.current("focus");
      // 남은 시간은 내 시계로 센다(서버 시계와 어긋나도 맞게)
      p.focus = focus && { ...focus, since: pid === me.current || Date.now() - focus.since > 5000 ? focus.since : Date.now() };
      sync();
    });
    // 다른 장소의 말은 들리지 않는다(GAME-73)
    // 오피스 팀 이름이 바뀌면 모두에게(오피스 안 사람에게는 누가 바꿨는지 알림)
    // 점심 룰렛: 누가 돌리면 오피스 사람 모두에게 그 사람 말풍선으로 결과를 띄운다(돌린 사람은 바퀴가 멈춘 뒤 창에서 본다)
    s.on("lunch", ({ pid, n }: { pid: string; n: number }) => {
      const m = LUNCH[n];
      if (!m || whereRef.current !== "office") return;
      setTimeout(() => say(pid, `🎡 오늘 점심 추천: ${m.icon} ${m.name}!`), pid === me.current ? 3200 : 0);
    });
    s.on("locks", (next: Record<string, string[]>, info?: { zone: string; by: string; on: boolean; team?: boolean }) => {
      locksRef.current = next ?? {};
      setLocks(locksRef.current);
      const z = info && OFFICE_ZONES.find((x) => x.id === info.zone);
      if (z && info && whereRef.current === "office") {
        const text = info.on ? `${info.by}님이 ${z.name} 방을 잠갔어요. ${info.team ? "지금 안에 있는 사람과 팀장의 팀원만" : "지금 안에 있는 사람만"} 드나들 수 있어요.` : `${info.by}님이 ${z.name} 방을 열었어요.`;
        tell(text);
        setLines((l) => [...l.slice(-49), { id: ++counter.current, pid: "notice", name: "🔒 팀 방", text }]);
      }
    });
    s.on("callzones", (next: Record<string, { n: number; screen: boolean }>) => setCallZones(next ?? {}));
    s.on("teams", ({ teams: next, id, by, name }: { teams: Record<string, string>; id: string; by: string; name: string }) => {
      setTeams(next ?? {});
      const z = OFFICE_ZONES.find((x) => x.id === id);
      if (z && whereRef.current === "office") {
        const text = name ? `${by}님이 ${z.name} 이름을 「${name}」(으)로 바꿨어요.` : `${by}님이 ${z.name} 이름을 원래대로 되돌렸어요.`;
        tell(text);
        // 누가 바꿨는지 대화창에도 남긴다
        setLines((l) => [...l.slice(-49), { id: ++counter.current, pid: "notice", name: "✏️ 팀 이름", text }]);
      }
    });
    // 대표 자리 공지는 📢를 붙인다
    s.on("say", ({ pid, text, place, zone }: { pid: string; text: string; place?: Where; zone?: string }) => {
      if (blocked(pid) || (place ?? "village") !== whereRef.current) return;
      if (!mutedRef.current.has(all.get(pid)?.name ?? "")) setLogOpen(true);
      // 회의실 안에서 한 말은 그 구역 사람에게만 갔으니(CLS-105부터 팀 구역 · 라운지는 오피스 전체) 대화 기록에 [3팀]처럼 구역 이름을 붙인다(GAME-159, 보낸 사람 화면 포함).
      // 복도(hall)는 오피스 전체라 붙이지 않는다. 머리 위 말풍선은 같은 구역 사람에게만 뜨니 그대로 둔다
      echoKingRef.current(pid, text);
      if (zone !== "boss") { say(pid, text, zone && zone !== "hall" ? OFFICE_ZONES.find((z) => z.id === zone)?.name : undefined); return; }
      // 대표 자리 공지: 말풍선에 더해 화면 가운데 공지로도 띄운다(말한 사람 화면 포함, 2026-12-03 사용자 「한가운데 공지는 안 돼」)
      say(pid, `📢 ${text}`);
      show({ kind: "notice", text, by: `🏢 ${all.get(pid)?.name ?? "대표"}` });
    });
    // 귓속말: 대화창과 보낸 사람 머리 위(내 화면에만). 차단한 사람 것은 버린다
    s.on("whisper", ({ from, name, text }: { from: string; name: string; text: string }) => {
      if (blocked(from) || typeof text !== "string") return;
      const id = ++counter.current;
      bubble(from, text, id, true);
      setLines((l) => [...l.slice(-49), { id, pid: from, name: `🤫 ${name}`, text, whisper: { pid: from, name } }]);
      setLogOpen(true);
      tell(`🤫 ${name}님의 귓속말`);
    });
    // 팀 채팅(CLS-105): 서버가 우리 팀원에게만 보낸다. 다른 장소에 있는 팀원 말도 대화창에 남기고, 같은 장소면 머리 위에도 띄운다
    // 강사(관리자)는 모든 팀의 팀 말을 받는다. 서버가 어느 팀인지(team)를 붙여 준다(CLS-105b)
    s.on("say:team", ({ pid, name, text, place, team }: { pid: string; name: string; text: string; place?: Where; team?: string }) => {
      if (blocked(pid) || typeof text !== "string") return;
      const id = ++counter.current;
      if ((place ?? "village") === whereRef.current) bubble(pid, text, id);
      setLines((l) => [...l.slice(-49), { id, pid, name: typeof name === "string" ? name : live.current.get(pid)?.name ?? "팀원", text, team: true, ...(typeof team === "string" && team ? { teamName: team.slice(0, 30) } : {}) }]);
      if (!mutedRef.current.has(name)) setLogOpen(true);
    });
    s.on("react", ({ pid, n }: { pid: string; n: number }) => { if (REACTIONS[n] && !blocked(pid)) pop(pid, REACTIONS[n]); });
    s.on("skill", ({ pid, n, to }: { pid: string; n?: number; to?: string }) => { if (!blocked(pid)) showSkillRef.current(pid, n, to); });
    s.on("punch", ({ from, to }: { from: string; to: string | null }) => {
      if (blocked(from)) return;
      const a = live.current.get(from), b = to ? live.current.get(to) : null;
      if (!a) return;
      // 스튜디오에서는 친 자리 가까이 뛰던 스태프가 잠깐 멈춘다. 모두가 같은 신호를 받아 같은 스태프가 멈춘다(GAME-235)
      if (whereRef.current === "creator") window.dispatchEvent(new CustomEvent(STAFF_PUNCH, { detail: { x: a.x + (a.left ? -70 : 70), y: a.y } }));
      const id = ++counter.current;
      // 나는 사람에게는 위로 날아간다(2026-12-09 「권투 날렸을때 위로 날라오게, 흔들리게」). 던진 사람이 날고 있으면 장갑도 거기서 출발한다
      // 장갑은 던진 사람 말풍선 자리에서 나가 맞는 사람 말풍선 자리로 간다(나는 사람은 둘 다 공중. 2026-12-09 「권투는 위에서 나가는데 밑에서 맞음」)
      const oa = headOffset(a), ob = b ? headOffset(b) : { x: 0, y: 0 };
      const dx = b ? b.x + ob.x - a.x - oa.x : a.left ? -110 : 110, dy = b ? b.y + ob.y - a.y - oa.y : 0;
      setGloves((v) => [...v.slice(-20), { id, from, dx, dy }]);
      setTimeout(() => setGloves((v) => v.filter((g) => g.id !== id)), 700);
      if (!to) return;
      setTimeout(() => {
        setHits((v) => ({ ...v, [to]: id }));
        setTimeout(() => setHits((v) => { if (v[to] !== id) return v; const n = { ...v }; delete n[to]; return n; }), 650);
        if (to === me.current) tell(`🥊 ${all.get(from)?.name ?? "누군가"}님이 툭 쳤어요!`);
      }, 220);
    });
    // 남이 누른 드래곤도 펄쩍(2026-12-09). 내가 누른 것은 이미 뛰었다
    s.on("pethop", ({ from, pid }: { from: string; pid: string }) => { if (from !== me.current && !blocked(from)) hopPet.current(pid); });
    s.on("cheer", ({ from, to, kind }: { from: string; to: string; kind?: "congrats" }) => {
      if (blocked(from)) return;
      const congrats = kind === "congrats";
      pop(to, congrats ? "🎉" : "📣");
      if (to === me.current) tell(congrats ? `🎉 ${all.get(from)?.name ?? "누군가"}님이 축하해 줬어요!` : `${all.get(from)?.name ?? "누군가"}님이 응원해 줬어요 📣`);
    });
    s.on("bot", (b: { x: number; y: number; left: boolean; start?: boolean; gone?: boolean; by?: string | null; name?: string | null; next?: number }) => {
      if (b.gone) {
        bot.current = null;
        setBotAt(typeof b.next === "number" ? Date.now() + b.next : null);
        setBotOn(false);
        // 누가 잡으면 모두의 화면 가운데에 알린다(집중 중인 사람 빼고)
        if (all.get(me.current)?.focus) return;
        // 잡은 사람이 같은 방에 있고 내가 아니면 축하를 보낼 수 있다
        if (b.name) show({ kind: "bot", text: b.name, pid: b.by && b.by !== me.current && all.has(b.by) ? b.by : undefined }); else tell("꼬마 AI가 돌아갔어요. 다음에 또 만나요!");
        return;
      }
      if (bot.current) Object.assign(bot.current, { tx: b.x, ty: b.y, left: b.left });
      else { bot.current = { x: b.x, y: b.y, tx: b.x, ty: b.y, left: b.left }; setBotOn(true); }
    });
    // 선물상자에서 전설 캐릭터가 나오면 모든 마을에 축하(GAME-94). 표는 사이트가 서명하고 마을 서버가 확인한다
    s.on("lucky", ({ name, char }: { name: string; char: string }) => {
      if (typeof name !== "string" || typeof char !== "string") return;
      // 오방신수 각성 ★3도 같은 표로 온다(GAME-188). char가 "guardian:<id>"면 신수 축하
      const g = char.startsWith(GUARDIAN_LUCKY) ? guardianOf(char.slice(GUARDIAN_LUCKY.length)) : undefined;
      if (char.startsWith(GUARDIAN_LUCKY) && !g) return;
      const by = g ? "🐉 오방신수" : "🎁 선물상자";
      const text = g ? `🐉 ${name}님의 ${g.name}${/[룡작]$/.test(g.name) ? "이" : "가"} 각성 ★★★에 올랐어요! 가호의 문양이 깨어났어요.` : `🎉 ${name}님이 선물상자에서 전설 캐릭터 「${char}」를 뽑았어요!`;
      show({ kind: "notice", text, by });
      setLines((l) => [...l.slice(-49), { id: ++counter.current, pid: "notice", name: by, text }]);
    });
    s.on("notice", ({ text, name }: { text: string; name: string }) => {
      tellBig({ icon: "📢", title: text, text: `${name}님의 공지` });
      const id = ++counter.current;
      setLines((l) => [...l.slice(-49), { id, pid: "notice", name: `📢 ${name}`, text }]);
    });
    s.on("screen", (state: ScreenState) => setScreen({ state, at: performance.now() }));
    s.on("gift", ({ name, id }: { name: string; id: string }) => {
      giftPost<{ amount?: number }>({ do: "take", id }).then((g) => {
        if (!g.amount || mutedRef.current.has(name)) return;
        tellBig({ icon: "🎁", title: `${name}님이 발자국 ${g.amount}개를 선물했어요!` });
        pop(me.current, "🐾");
      }).catch(() => { /* 사라진 선물 */ });
    });
    s.on("spirit:share", ({ name, id }: { name: string; id: string }) => {
      takeShare(id).then((r) => {
        if (!r.ok || !r.element || mutedRef.current.has(name)) return;
        tellBig({ icon: "✨", title: `${name}님이 ${SPIRIT_NAMES[r.element]}의 가호를 나눠줬어요!`, text: "1시간 동안 효과가 있어요." });
        pop(me.current, "✨");
        setSpiritRead((n) => n + 1);
      }).catch(() => { /* 사라진 나눔 */ });
    });
    s.on("fight", ({ a, b, on, win }: { a: string; b: string; on: boolean; win?: string | null }) => {
      const clear = (mark?: "win" | "lose") => setFights((v) => { const n = { ...v }; for (const p of [a, b]) if (!mark || n[p] !== "vs") delete n[p]; return n; });
      if (on) setFights((v) => ({ ...v, [a]: "vs", [b]: "vs" }));
      else if (!win) clear();
      else {
        setFights((v) => ({ ...v, [win]: "win", [win === a ? b : a]: "lose" }));
        // 그사이 새 대결을 시작했으면 VS는 남긴다
        setTimeout(() => clear("win"), 6000);
      }
    });
    s.on("strike", ({ id, hits }: { id: string; hits: Record<string, number> }) => setStrike({ id, hits }));
    s.on("teamstrike", ({ id, hits }: { id: string; hits: [number, number] }) => setTeamStrike({ id, hits }));
    // 끝나면 서명한 결과를 사이트에 넘겨 정산하게 한다(창을 닫아 둔 참가자도 넘긴다. 같은 방 결과는 한 번만 받는다)
    s.on("teamstrike:end", ({ id, hits, token }: { id: string; hits: [number, number]; token: string }) => {
      setTeamStrike({ id, hits, token });
      void teamDuelRequest({ do: "strike", token }).catch(() => {});
    });
    s.on("strike:end", ({ id, hits, token }: { id: string; hits: Record<string, number>; token: string }) => setStrike({ id, hits, token }));
    // 내 옆으로 부르기(GAME-158): 받은 부르기는 카드로, 내가 부른 사람의 답은 안내로
    // 집주인이 출입을 좁혀 집 문 앞으로 나왔다(GAME-222)
    s.on("house:out", (text: string) => { if (typeof text === "string") tell(`🚪 ${text}`); });
    s.on("summon", ({ from, name, cave }: { from: string; name: string; cave?: boolean }) => {
      const who = all.get(from);
      if (mutedRef.current.has(who?.name ?? name)) return;
      // 동굴 부르기(GAME-228)는 다른 존에서 오므로 부른 사람이 내 화면 목록에 없을 수 있다
      if (!who && !cave) return;
      keys.current.clear(); target.current = null; // 큰 창이 뜨는 동안 계속 걷지 않게
      setSummon({ from, name: who?.name || name, at: Date.now(), cave: !!cave });
    });
    // 팀원이 텔레파시를 시작했다(GAME-291): 어느 존에 있든 창을 연다. 모이는 시간이 15초라 물어보지 않고 바로 연다
    s.on("telepathy:call", ({ name }: { name: string }) => {
      if (mutedRef.current.has(name)) return;
      if (playingRef.current || all.get(me.current)?.focus) { tell(`🔮 ${name}님이 팀 텔레파시를 시작했어요`); return; }
      telepathyRequest("state").then((state) => popTelepathy(state, name)).catch(() => {});
    });
    s.on("summon:reply", ({ name, yes }: { name: string; yes: boolean }) => tell(yes ? `📣 ${name}님이 왔어요` : `${name}님이 지금은 못 온대요`));
    s.on("duel", (n: DuelNotice) => {
      const who = all.get(n.from);
      if (n.what !== "ask") { if (n.what === "yes" && myAsk.current?.id === n.id) myAsk.current = null; setDuelNotice(n); setInvite((v) => (v?.id === n.id ? null : v)); return; }
      // 차단한 사람의 신청은 안 보이고, 겨루는 중에는 바로 거절한다
      if (!who || mutedRef.current.has(who.name)) return;
      // GAME-122 · 2026-12-08 사용자 「동시에 신청할때도 확인」 — 같은 사람에게 고르는 중이었거나,
      // 둘 다 보냈으면 번호가 작은 신청 하나만 남긴다(양쪽이 같은 규칙이라 한쪽 창만 뜬다)
      const mine = myAsk.current;
      if (duelOn.current && mine?.to === n.from && (!mine.id || n.id < mine.id)) {
        if (mine.id) { const id = mine.id; void duelPost({ do: "close", id }).catch(() => {}); s.emit("duel", { to: n.from, id, what: "no" }, () => {}); }
        myAsk.current = null;
        setDuel(null);
      } else if (duelOn.current) { s.emit("duel", { to: n.from, id: n.id, what: "no" }, () => {}); return; }
      setInvite({ from: n.from, name: who.name, id: n.id });
    });
    s.on("bye", (why: string) => { s.disconnect(); leaveRef.current(why); });
    s.on("disconnect", (why) => { if (why !== "io client disconnect") setStatus("연결이 끊겼어요. 다시 잇는 중…"); });
    s.on("connect_error", (e) => { if (!s.active) leaveRef.current(e.message); else setStatus("연결하지 못했어요. 다시 잇는 중…"); });
    return () => { s.disconnect(); socket.current = null; };
  }, [ticket, url, need, say, bubble, pop, tell, show, arrive, tellBig, popTelepathy]);

  // 걷기와 카메라
  useEffect(() => {
    let frame = 0, last = performance.now(), still = true, sinceCheck = 0;
    // 아무것도 움직이지 않으면 루프를 쉬엄쉬엄 돌린다(GAME-349). 누르거나 키를 치면 바로 깨어난다
    let rest = 0, calm = 0, camWas = "", moved = false;
    const wake = () => { calm = 0; if (rest) { clearTimeout(rest); rest = 0; frame = requestAnimationFrame(loop); } };
    const send = (p: Live) => { sentAt.current = performance.now(); socket.current?.emit("move", { x: Math.round(p.x), y: Math.round(p.y), left: p.left, go: p.go, face: p.face }); };
    const loop = (t: number) => {
      if (calm > 20) rest = window.setTimeout(() => { rest = 0; frame = requestAnimationFrame(loop); }, 90); else frame = requestAnimationFrame(loop);
      moved = keys.current.size > 0 || !!stick.current || !!target.current || slide.current.vx !== 0 || slide.current.vy !== 0;
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      const mine = live.current.get(me.current);
      if (mine) {
        const k = keys.current;
        let dx = (k.has("right") ? 1 : 0) - (k.has("left") ? 1 : 0), dy = (k.has("down") ? 1 : 0) - (k.has("up") ? 1 : 0);
        if (stick.current) { dx = stick.current.x; dy = stick.current.y; }
        if (dx || dy) target.current = null;
        else if (target.current) {
          // 막힌 곳은 돌아서 누른 곳까지 간다(2026-12-20 학생 요청 「돌아서라도 찍은 좌표에 가야」). 날 때 · 신수를 타면 곧장 간다
          if (route.current.for !== target.current) {
            const m = mapOf(whereRef.current), half = riding.current;
            const ok = (p: Spot) => m.walkable(p) && (!half || !m.solidAt(p, half));
            route.current = { for: target.current, ok, pts: flying.current || ghostRide.current ? null : findPath(mine, target.current, ok, m.area) };
          }
          const pts = route.current.pts;
          // 꺾는 점은 다음 점이 곧게 보일 때만 지나간 것으로 친다(모서리 4px 앞에서 꺾다 집 모서리에 걸리던 것, 2026-12-20 운영 확인)
          while (pts && pts.length > 1 && Math.hypot(pts[0].x - mine.x, pts[0].y - mine.y) < 8 && (Math.hypot(pts[0].x - mine.x, pts[0].y - mine.y) < 1.5 || clearLine(mine, pts[1], route.current.ok))) pts.shift();
          const aim = pts?.[0] ?? target.current;
          dx = aim.x - mine.x;
          dy = aim.y - mine.y;
          if ((!pts || pts.length <= 1) && Math.hypot(dx, dy) < 8) { target.current = null; dx = dy = 0; }
        }
        const size = Math.hypot(dx, dy);
        mine.go = size > 0.15;
        // 우주 연구소(GAME-350): 걷지 않고 떠다닌다. 최고 속도는 걷기와 같고 시작과 멈춤만 미끄러진다
        const space = whereRef.current === "cosmos" && !magnetRef.current;
        if (!space) { slide.current.vx = 0; slide.current.vy = 0; }
        const gliding = () => slide.current.vx !== 0 || slide.current.vy !== 0;
        const speedNow = () => (k.has("run") || (stick.current && size > 0.9) ? RUN : SPEED) 
            // 불의 가호는 날 때도 빠르게(2026-12-18 사용자 「날때도 빠르게 해야지」). 마을 서버 이동 한도 ×1.4가 용 ×1.2 × 불 ×1.1을 이미 덮는다
            // 신수 ★로 10 · 15 · 20%(GAME-303)
            * moveBoost(riding.current || wingFlyRef.current ? RIDE_BOOST : 1, activeStar(blessingRef.current, "fire", Date.now()));
        if (space) {
          const f = slide.current, map = mapOf(whereRef.current), a = map.area, half = riding.current, through = flying.current || ghostRide.current;
          // 순간 이동했거나 앉아 있으면 미끄러지던 것을 멈춘다
          if (Math.hypot(f.x - mine.x, f.y - mine.y) > 40 || ((mine.sit || mine.focus) && !mine.go)) { f.vx = 0; f.vy = 0; }
          f.x = mine.x; f.y = mine.y;
          const inside = (x: number, y: number) => x >= a.left && x <= a.right && y >= a.top && y <= a.bottom;
          const fits = (x: number, y: number) => map.walkable({ x, y }) && (!half || !map.solidAt({ x, y }, half));
          const free = through || !fits(f.x, f.y) ? inside : fits;
          const top = speedNow(), v = target.current ? Math.min(top, Math.max(60, size * 4.2)) : top; // 누른 곳 가까이에서는 저절로 느려진다
          const { hit } = drift(f, mine.go ? { x: dx / size * v, y: dy / size * v } : { x: 0, y: 0 }, dt, FEELS.mid, free, nearCosmosStop(mine));
          bumps.current = hit && target.current ? bumps.current + 1 : 0;
          if (bumps.current > 12) { target.current = null; bumps.current = 0; }
          mine.x = mine.tx = f.x; mine.y = mine.ty = f.y;
        }
        if (mine.go) {
          seatGoal.current = null;
          // 휴대폰은 조이스틱을 끝까지 밀면 달린다
          const speed = speedNow();
          // 날 때(GAME-141 「날게 되면 장애물 상관없이 다 지나다닐수있게」)는 장애물·물을 무시하고 구역 안에서만 움직인다
          const map = mapOf(whereRef.current), mx = (dx / size) * speed * dt, my = (dy / size) * speed * dt;
          // 신수를 타면(GAME-188 「요소랑 부딪힐 때마다 반투명해지면서 다 통과」) 날 때처럼 물체를 지나간다. 물·구역 끝은 땅처럼 막는다
          const to = { x: mine.x + mx, y: mine.y + my };
          let next = space ? { x: mine.x, y: mine.y } : flying.current || (ghostRide.current && (map.walkable(to) || map.solidAt(to, 18)))
            ? { x: Math.max(map.area.left, Math.min(map.area.right, mine.x + mx)), y: Math.max(map.area.top, Math.min(map.area.bottom, mine.y + my)) }
            : map.stepTo(mine, mx, my, riding.current);
          // 잠긴 팀 방(2026-12-07): 잠글 때 안에 없던 사람은 문턱에서 멈춘다(벽처럼 옆으로는 미끄러진다)
          if (whereRef.current === "office") {
            const shut = (q: Spot) => { const z = zoneOf(q), was = zoneOf(mine); const allow = z && z.id !== was?.id ? locksRef.current[z.id] : null; return !!allow && !allow.includes(me.current); };
            if (shut(next)) next = !shut({ x: next.x, y: mine.y }) ? { x: next.x, y: mine.y } : !shut({ x: mine.x, y: next.y }) ? { x: mine.x, y: next.y } : { x: mine.x, y: mine.y };
          }
          if (!space && Math.hypot(next.x - mine.x, next.y - mine.y) < 0.2) { target.current = null; mine.go = false; }
          mine.x = mine.tx = next.x;
          mine.y = mine.ty = next.y;
          walked.current += speed * dt;
          // 걷기만 하면 달리는 법을 알려 준다. 들어올 때마다 한 번, 달려 본 사람에게는 더 안 알린다
          if (speed >= RUN) { if (!runTip.current.ran) { runTip.current.ran = true; try { localStorage.setItem(RAN, "1"); } catch { /* 이번에만 */ } } }
          else if (!runTip.current.ran && !runTip.current.told && (runTip.current.far += speed * dt) > 700) {
            runTip.current.told = true;
            tell(isTouch() ? "조이스틱을 끝까지 밀면 달려요! 🏃" : "Shift를 누르고 움직이면 달려요! 🏃");
          }
          if (walked.current > 500) { walked.current = -1e9; finishRef.current("walk"); }
          if (Math.abs(dx) > 0.1 * size) mine.left = dx < 0;
          mine.face = facing(dx, dy, mine.face);
        }
        const going = mine.go || gliding();
        if ((going && t - sentAt.current > 95) || (!going && !still)) send(mine);
        still = !going;
        // 문은 매 화면마다 본다: 걸어서 문에 들어오면(멈췄든 지나가든) 바로 들어간다. 이미 서 있던 자리면 E로 들어간다
        const gate: Door | null = mine.focus || whereRef.current !== "village" ? null : gateAt(mine); // 오피스·중세 경계선을 넘으면(2026-12-07)
        const d: Door | null = mine.focus ? null : roomHouse(whereRef.current) ? (nearRoomDoor(mine) ? "out" : null) : whereRef.current === "village" ? gate ?? doorAt(mine) : whereRef.current === "medieval" && fantasyRef.current && nearFantasyDoor(mine) ? "fantasy" : whereRef.current === "creator" && golmokRef.current && nearGolmokDoor(mine) ? "golmok" : whereRef.current === "golmok" && cosmosRef.current && nearCosmosDoor(mine) ? "cosmos" : (whereRef.current === "medieval" ? nearKingdomExit(mine) : whereRef.current === "fantasy" ? nearForestExit(mine) : whereRef.current === "creator" ? nearStudioExit(mine) : whereRef.current === "golmok" ? nearGolmokExit(mine) : whereRef.current === "cosmos" ? nearCosmosExit(mine) : nearExit(mine)) ? "out" : null;
        // 저절로 들어가지 않는다. E나 화면의 버튼을 눌러야만 이동한다(GAME-344, 2026-12-31 사용자 「앞에 가면 이동말고 E키 누를때만」)
        if (d !== doorRef.current) { doorRef.current = d; setDoor(d); }
        if (t - sinceCheck > 250) {
          sinceCheck = t;
          const inVillage = whereRef.current === "village";
          setPlace(inVillage ? placeOf(mine) : roomHouse(whereRef.current) ? roomName(whereRef.current) : whereRef.current === "golmok" ? `골목 마을 ${gzoneOf(mine)?.name ?? "골목길"}` : whereRef.current === "cosmos" ? `우주 연구소 ${cosmosZoneOf(mine)?.name ?? ""}` : whereRef.current === "creator" ? `크리에이터 스튜디오 ${czoneOf(mine)?.name ?? "마당"}` : whereRef.current === "fantasy" ? `판타지 모험대 ${forestName(mine)}` : whereRef.current === "medieval" ? `중세 왕국 ${mine.sit && atThrone(mine) ? "왕좌" : mzoneOf(mine)?.name ?? "왕국 길"}` : mine.sit && atBossSeat(mine) ? "오피스 대표 자리" : `오피스 ${zoneOf(mine)?.name ?? "복도"}`);
          setSeat(!mine.focus && !mine.sit && !!mapOf(whereRef.current).nearSeat(mine));
          setNearMail(inVillage && Math.hypot(mine.x - MAILBOX.x, mine.y - MAILBOX.y) < REACH);
          { const c = mine.focus ? null : caseHere.current.find((q) => Math.hypot(mine.x - q.at.x, mine.y - q.at.y) < (q.at.npc || q.at.img ? REACH : 105))?.id ?? null;
            if (c !== nearCaseRef.current) { nearCaseRef.current = c; setNearCase(c); } }
          setNearHouse(mine.focus ? null : nearHouseOf(whereRef.current, mine));
          {
            const zone = whereRef.current, board = houseBoardRef.current;
            const h = mine.focus || mine.sit ? null : HOUSES.find((x) => x.zone === zone && atDoor(x, board?.houses.find((y) => y.id === x.id)?.grade ?? 1, mine)) ?? null;
            doorWas.current = h?.id ?? null;
          }
          setNearRoulette(whereRef.current === "office" && !mine.focus && nearLunch(mine));
          setNearCourseBoard(whereRef.current === "office" && !mine.focus && nearCourseBoard(mine));
          setNearBox(inVillage && !mine.focus && nearGiftBox(mine));
          setNearStand(mine.focus ? null : whereRef.current === "creator" ? creatorStandAt(mine) : whereRef.current === "golmok" ? ((nearNightStall(mine) === "clothes" || (nearNightStall(mine) && goodsOpen())) ? `night-${nearNightStall(mine)!}` as const : (nearRank(mine) ? "rank" as const : nearHall(mine) ? "hall" as const : nearToy(mine) ? `toy-${nearToy(mine)!}` as const : null) ?? golmokShopAt(mine) ?? nearKid(mine)?.id ?? null) : whereRef.current === "fantasy" ? (nearSpiritWorkshop(mine) ? "spirit" : nearWingShop(mine) ? "wings" : nearGuardianHouse(mine) ? "guardian" : nearQuestBoard(mine) ? "quest" : !flying.current && !mine.sit && nearCaveEntrance(mine) ? "cave" : springRef.current && nearSpring(mine) ? "spring" : null) : whereRef.current === "office" ? (zoneOf(mine)?.id.startsWith("team") && nearDesk(mine) ? "screen" : null) : whereRef.current === "medieval" ? (nearNest(mine) ? "nest" : nearFeed(mine) ? "feed" : nearRace(mine) ? "race" : nearTrain(mine) ? "train" : null) : !inVillage ? null : applyRef.current && Math.hypot(mine.x - APPLY_STAND.x, mine.y - APPLY_STAND.y) < REACH ? "apply" : (Object.keys(STANDS) as ("board" | "shop" | "gallery" | "quest")[]).find((k) => Math.hypot(mine.x - STANDS[k].x, mine.y - STANDS[k].y) < REACH) ?? null);
          setNearScreen(inVillage && Math.hypot(mine.x - SPOT.x, mine.y - SPOT.y) < NEAR - 20);
          setGateOpen(!inVillage && [...live.current.values()].some((q) => q.place === "office" && nearGate(q)));
          setNearTag(whereRef.current !== "office" || mine.focus || nearLunch(mine) ? null : OFFICE_ZONES.find((z) => z.id.startsWith("team") && mine.x >= z.left && mine.x < z.right && mine.y >= z.top && mine.y < z.bottom && Math.hypot(mine.x - tagSpot(z).x, mine.y - tagSpot(z).y) < TAG_NEAR)?.id ?? null);
          setKidNear(whereRef.current === "golmok" && !mine.focus ? nearKid(mine)?.id ?? null : null);
          const all = npcsOf(whereRef.current), pal = whereRef.current === "golmok" ? followingCat() : null, here = pal ? all.filter((n) => n.id !== pal) : all, npc = nearNpc(mine, undefined, here); // 나를 따라다니는 고양이는 늘 곁에 있어서 E 안내를 가리지 않게 뺀다(누르면 말을 건다)
          setClose(npc?.id ?? null);
          // 강아지를 눌러 걸어왔으면 도착했을 때 말을 건다
          if (npc && npc.id === goal.current) { goal.current = null; target.current = null; meetRef.current(npc); }
          setTalk((now) => (now && nearNpc(mine, 300, now.id === pal ? all.filter((n) => n.id === pal) : here)?.id !== now.id ? null : now));
        }
        const box = view.current, map = world.current;
        if (box && map) {
          const zm = zoom.current;
          // 작은 존(집)으로 옮기면 그 존에 맞는 만큼만 줄인다
          const size = roomOf.current()!;
          zm.want = Math.max(zm.want, lowest.current());
          zm.now = Math.abs(zm.want - zm.now) < 0.002 ? zm.want : zm.now + (zm.want - zm.now) * Math.min(1, dt * 12);
          const z = viewScale(size.width) * zm.now;
          // 전광판 앞에서는 조금 위를 비춰 전광판이 다 보이게 한다
          const up = whereRef.current !== "village" ? 0 : (size.width < 640 ? 70 : 150) * Math.max(0, Math.min(1, (NEAR - Math.hypot(mine.x - SPOT.x, mine.y - SPOT.y)) / 320));
          const full = sizeOf(whereRef.current);
          // 타거나 날면 캐릭터 쪽을 비춘다. 타기·날기·내리기를 바꿀 때 화면이 툭 튀지 않게 천천히 옮긴다
          const lift = riderLift(mine), ease = Math.min(1, dt * 8);
          zm.lx += (lift.x - zm.lx) * ease; zm.ly += (lift.y - zm.ly) * ease;
          // 축소해도 전광판은 유튜브가 정한 크기보다 작아지지 않게 한다
          const fit = String(Math.max(1, Math.min(2.2, 1 / z)));
          if (map.style.getPropertyValue("--fit") !== fit) map.style.setProperty("--fit", fit);
          const cam = (v: number, full: number, seen: number) => (full * z <= seen ? (full * z - seen) / 2 : Math.max(0, Math.min(full * z - seen, v * z - seen / 2)));
          const mx = -cam(mine.x + zm.lx, full.width, size.width), my = -cam(mine.y - 60 - up + zm.ly, full.height, size.height);
          zm.apple ??= isAppleTouch();
          zm.x = mx; zm.y = my; zm.z = z;
          const small = zm.apple && !zm.plain; // 사진을 찍는 동안에는 판을 원래 크기로 둔다
          if (small) { const b = bakeScale(zm.bake, z, shouldRebake(zm, t)); if (b !== zm.bake || !map.style.zoom) { zm.bake = b; map.style.zoom = String(b); zm.check = true; } }
          else if (map.style.zoom) { map.style.zoom = ""; zm.bake = 0; resetBake(); }
          const camNow = small ? bakedTransform(mx, my, z, zm.bake) : `translate3d(${mx.toFixed(2)}px, ${my.toFixed(2)}px, 0) scale(${z})`;
          if (camNow !== camWas || !map.style.transform) { camWas = camNow; map.style.transform = camNow; moved = true; }
          if (small && zm.check) {
            const ok = checkBake(map.getBoundingClientRect(), { left: box.getBoundingClientRect().left + mx, width: full.width * z }, zm.bake);
            if (ok !== "wait") zm.check = false;
            if (ok === false) zm.apple = false;
          }
          // will-change 판은 처음 배율로 구운 그림을 늘려 보여 준다. 걷는 중에 확대하면 흐려지므로,
          // 확대가 멈추면 한 프레임 꺼서 새 배율로 다시 굽게 한다. 두 손가락으로 줄이는 중에는 굽지 않는다(휴대폰 깜빡임)
          if (!zm.apple && shouldRebake(zm, t) && map.dataset.z !== String(z)) {
            map.dataset.z = String(z);
            map.style.willChange = "auto";
            requestAnimationFrame(() => { map.style.willChange = ""; });
          }
        }
      }
      const ai = bot.current;
      const close2 = !!ai && !!mine && whereRef.current === "village" && Math.hypot(ai.x - mine.x, ai.y - mine.y) < 170;
      if (close2 !== nearBotRef.current) { nearBotRef.current = close2; setNearBot(close2); }
      if (ai && botEl.current) {
        const f = Math.min(1, dt * 9);
        ai.x += (ai.tx - ai.x) * f;
        ai.y += (ai.ty - ai.y) * f;
        if (Math.hypot(ai.tx - ai.x, ai.ty - ai.y) > 0.3) moved = true;
        botEl.current.style.transform = zoom.current.apple ? `translate(${ai.x}px, ${ai.y}px)` : `translate3d(${ai.x}px, ${ai.y}px, 0)`;
        // 떠다니므로 나무와 지붕 위에 보인다
        botEl.current.style.zIndex = "90000";
        put(botEl.current, "left", String(ai.left));
      }
      const cam = zoom.current, seen = roomOf.current();
      for (const p of live.current.values()) {
        if (p !== mine) {
          const f = Math.min(1, dt * 11);
          // 남의 방향은 움직인 쪽으로 안다
          if (!p.faceSent && p.go && Math.hypot(p.tx - p.x, p.ty - p.y) > 6) p.face = facing(p.tx - p.x, p.ty - p.y, p.face);
          p.x += (p.tx - p.x) * f;
          p.y += (p.ty - p.y) * f;
        }
        if (!p.el) continue;
        // 화면에서 멀리 있는 사람은 숨기고 자리도 적지 않는다(GAME-349). 스킬은 멀리까지 번지므로 쓰는 동안은 그대로 둔다
        const away = p !== mine && !!seen && !!cam.z && !p.el.dataset.fx && !p.el.dataset.cast && isAway(p, cam, seen);
        if (p.el.hasAttribute("data-away") !== away) { p.el.toggleAttribute("data-away", away); p.tag?.toggleAttribute("data-away", away); }
        if (away) { p.px = p.x; p.py = p.y; continue; }
        // 날고 있으면(드래곤·날개) 바위·건물 같은 물체보다 위에 그린다(2026-12-14 폭포 바위 위를 날 때 몸이 가려졌다). 다리 높이도 안 탄다
        const aloft = isFlying(p) || wingFlying(p) || (p.pid === me.current && flying.current);
        const bridgeLift = p.place === "fantasy" && !p.fly && !aloft ? fantasyBridgeLift(p) : 0;
        // 아이폰은 3D로 옮기는 것마다, 또 그 위에 겹친 소품마다 겹이 따로 생긴다. 판 하나에 같이 그리게 2D로 옮긴다
        const px = +p.x.toFixed(2), py = +(p.y - bridgeLift).toFixed(2), at = zoom.current.apple ? `translate(${px}px, ${py}px)` : `translate3d(${px}px, ${py}px, 0px)`;
        if (p.el.style.transform !== at) { p.el.style.transform = at; moved = true; }
        if (p.tag && p.tag.style.transform !== at) p.tag.style.transform = at;
        const depth = String(aloft ? 80000 + Math.round(p.y) : bridgeLift ? FANTASY_BRIDGE.y + 1 : Math.round(p.y));
        if (p.el.style.zIndex !== depth) p.el.style.zIndex = depth;
        // 신수를 타고 물체에 겹치면 반투명(GAME-188). 남의 신수도 각자 화면이 같은 지도로 잰다
        const gt = p.walk ? null : parsePetTag(p.pet);
        put(p.el, "through", String(!!gt && isGuardian(gt.id) && !p.sit && !p.focus && mapOf(p.place).solidAt(p, rideHalf(gt.id))));
        put(p.el, "go", String(p.go));
        // 우주에서는 서 있는 그림으로 둥둥 떠 있고, 가는 쪽으로 몸이 기운다(GAME-350)
        const floats = p.place === "cosmos" && !(p === mine && magnetRef.current) && !p.sit && !p.focus && !aloft;
        put(p.el, "float", String(floats)); if (p.tag) put(p.tag, "float", String(floats));
        if (floats) { p.lean = (p.lean ?? 0) + (lean((p.x - p.px) / Math.max(dt, 0.004), SPEED) - (p.lean ?? 0)) * Math.min(1, dt * 7); const v = `${p.lean.toFixed(1)}deg`; if (p.el.style.getPropertyValue("--lean") !== v) p.el.style.setProperty("--lean", v); }
        p.v += (Math.min(900, Math.hypot(p.x - p.px, p.y - p.py) / Math.max(dt, 0.004)) - p.v) * Math.min(1, dt * 9);
        p.px = p.x;
        p.py = p.y;
        put(p.el, "run", String(p.go && p.v > 390));
        const lift = p.focus || p.sit ? mapOf(p.place).chairLift(p)
          ?? (earthSeats(tracesRef.current, p.place ?? "village", Date.now()).some((s) => Math.abs(s.x - p.x) < 6 && Math.abs(s.y - p.y) < 6) ? EARTH_SEAT_LIFT : null) : null;
        put(p.el, "chair", String(lift !== null));
        { const v = `${-(lift ?? 0)}px`; if (p.el.style.getPropertyValue("--lift") !== v) p.el.style.setProperty("--lift", v); }
        // 침대에 누우면 얼굴만 베개 위로 옮기고(0.75배, 기준점은 얼굴 가운데 50%·30%), 몸은 침대가 이불 띠로 덮는다
        const lie = p.focus || p.sit ? mapOf(p.place).lieAt(p) : null;
        put(p.el, "lie", String(!!lie));
        if (lie) { p.el.style.setProperty("--lx", `${lie.x - p.x}px`); p.el.style.setProperty("--ly", `${lie.y - p.y + 81}px`); }
        // 높은 의자(통나무 벤치 72px)에 앉으면 말풍선이 얼굴을 가렸다(2026-12-17 사용자 「말풍선이 왜 여기서 나와」). 이름표 쪽 말풍선도 같이 올린다
        { const v = lie ? `${lie.y - p.y + 90}px` : `${-(lift ?? 0)}px`; if (p.tag && p.tag.style.getPropertyValue("--lift") !== v) p.tag.style.setProperty("--lift", v); }
        put(p.el, "left", String(p.left));
        put(p.el, "face", p.face);
        put(p.el, "rest", String(!!(p.focus || p.sit)));
        // 용을 탄 사람의 말풍선은 안장 위 머리 쪽으로(2026-12-09 사용자 「용타니까 말풍선 위치가 이상해」)
        if (p.tag) { put(p.tag, "left", String(p.left)); put(p.tag, "rest", String(!!(p.focus || p.sit))); }
      }
      calm = moved ? 0 : calm + 1;
      sceneMoves.current = calm < 20;
    };
    frame = requestAnimationFrame(loop);
    const wakers = ["keydown", "pointerdown", "pointermove", "wheel", "touchstart"] as const;
    for (const k of wakers) window.addEventListener(k, wake, { capture: true, passive: true });
    const hide = () => { if (document.hidden) { keys.current.clear(); stick.current = null; target.current = null; const p = live.current.get(me.current); if (p?.go) { p.go = false; send(p); } } };
    document.addEventListener("visibilitychange", hide);
    return () => { cancelAnimationFrame(frame); clearTimeout(rest); for (const k of wakers) window.removeEventListener(k, wake, { capture: true }); document.removeEventListener("visibilitychange", hide); };
  }, [tell]);

  // 확대·축소: 스크롤, 두 손가락. 창이나 대화 목록 위에서는 그것만 움직인다
  // 휴대폰에서 아래 판(채팅·버튼)의 높이를 재어 조이스틱·앉기 버튼을 그 위에 둔다. 판 높이는 대화창을 열고 닫거나
  // 버튼이 줄바꿈되면 달라져서 고정값으로는 겹쳤다(2026-12-09 사용자 휴대폰 캡처)
  useEffect(() => {
    const box = view.current, d = dock.current;
    if (!box || !d) return;
    const put = () => box.style.setProperty("--dock", `${Math.max(0, Math.round(box.getBoundingClientRect().bottom - d.getBoundingClientRect().top))}px`);
    put();
    const ro = new ResizeObserver(put);
    ro.observe(d);
    ro.observe(box);
    return () => ro.disconnect();
  }, []);
  // iOS는 지도 밖(위 칩·아래 판)에서 두 손가락을 벌리면 페이지 전체를 확대해 버린다. 그러면 오른쪽 버튼이 잘리고
  // 위 메뉴가 화면 밖으로 밀린다(2026-12-09 「모바일 비율이 안 맞아」). 마을에서는 페이지 확대를 막고 지도 확대만 쓴다
  useEffect(() => {
    const stop = (e: Event) => e.preventDefault();
    const two = (e: TouchEvent) => { if (e.touches.length > 1) e.preventDefault(); };
    document.addEventListener("gesturestart", stop);
    document.addEventListener("gesturechange", stop);
    document.addEventListener("touchmove", two, { passive: false });
    return () => { document.removeEventListener("gesturestart", stop); document.removeEventListener("gesturechange", stop); document.removeEventListener("touchmove", two); };
  }, []);
  useEffect(() => {
    const box = view.current;
    if (!box) return;
    zoom.current.want = zoom.current.now = readZoom();
    let later: ReturnType<typeof setTimeout>;
    const set = (z: number) => { zoom.current.want = z; zoom.current.at = performance.now(); clearTimeout(later); later = setTimeout(() => saveZoom(z), 400); };
    const onMap = (t: EventTarget | null) => t === box || (t instanceof Node && !!world.current?.contains(t));
    const wheel = (e: WheelEvent) => { if (!onMap(e.target)) return; e.preventDefault(); set(wheelZoom(zoom.current.want, e.deltaY, e.deltaMode, lowest.current())); };
    const fingers = new Map<number, Spot>();
    let from: { gap: number; zoom: number } | null = null;
    const gap = () => { const [a, b] = [...fingers.values()]; return Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)); };
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "touch" || !onMap(e.target)) return;
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (fingers.size === 2) { target.current = null; zoom.current.pinch = true; from = { gap: gap(), zoom: zoom.current.want }; }
    };
    const move = (e: PointerEvent) => {
      if (!fingers.has(e.pointerId)) return;
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (from && fingers.size === 2) set(clampZoom(from.zoom * gap() / from.gap, lowest.current()));
    };
    const up = (e: PointerEvent) => { fingers.delete(e.pointerId); if (fingers.size < 2 && from) { from = null; zoom.current.pinch = false; zoom.current.at = performance.now(); } };
    box.addEventListener("wheel", wheel, { passive: false });
    box.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      clearTimeout(later);
      box.removeEventListener("wheel", wheel);
      box.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, []);
  function zoomBy(step: number) {
    const z = step === 0 ? 1 : clampZoom(zoom.current.want + step, lowest.current());
    zoom.current.want = z;
    zoom.current.at = performance.now();
    saveZoom(z);
  }

  // 집중 남은 시간 글자를 30초마다 새로 그린다
  useEffect(() => { const t = setInterval(() => setMinute((m) => m + 1), 30000); return () => clearInterval(t); }, []);

  const sit = useCallback(() => {
    const mine = live.current.get(me.current);
    if (!mine) return;
    // 가장 가까운 자리에 앉는다. 누가 앉아 있으면 서버가 그 사람을 옆으로 세운다(2026-12-03 사용자 「자리에 누가 앉아있어도 뺏을수 있도록」)
    const chair = mapOf(whereRef.current).nearSeat(mine);
    // 흙 표식 돌판(GAME-166i): 의자보다 가까우면 거기 앉는다. 남이 앉은 자리는 건너뛴다
    const sitters = [...live.current.values()].filter((p) => p.pid !== me.current && (p.sit || p.focus));
    const stone = earthSeats(tracesRef.current, whereRef.current, Date.now())
      .filter((s) => !sitters.some((p) => Math.hypot(p.x - s.x, p.y - s.y) < 30))
      .map((s) => ({ s, d: Math.hypot(s.x - mine.x, s.y - mine.y) })).filter((v) => v.d < 110).sort((a, b) => a.d - b.d)[0];
    const spot = stone && (!chair || stone.d < Math.hypot(chair.x - mine.x, chair.y - mine.y)) ? stone.s : chair;
    if (spot) {
      target.current = null;
      Object.assign(mine, { x: spot.x, y: spot.y, tx: spot.x, ty: spot.y, go: false });
      seatGoal.current = { x: spot.x, y: spot.y, tries: 8 };
      socket.current?.emit("move", { x: spot.x, y: spot.y, left: mine.left, go: false });
    }
    // 먼저 그냥 앉는다. 집중은 앉은 뒤에 고른다(2026-12-02 사용자 의견)
    socket.current?.emit("sit", true, (r?: { ok: boolean; error?: string }) => { if (r && !r.ok && r.error) tell(r.error); });
  }, [tell]);
  const stand = useCallback(() => socket.current?.emit("sit", false), []);
  const react = useCallback((n: number) => { if (!socket.current) return; socket.current.emit("react", n); finishRef.current("react"); }, []);
  const castSkill = useCallback(() => {
    if (!SKILLS[live.current.get(me.current)?.char ?? 0]) return;
    socket.current?.emit("skill", (v: { ok: boolean; error?: string }) => { if (!v?.ok && v?.error) tell(v.error); });
  }, [tell]);
  const punch = useCallback(() => { socket.current?.emit("punch"); }, []);
  // 춤(GAME-161): 7번으로 켜고 끈다. 서버가 모두에게 알려 같이 보인다
  const dance = useCallback(() => { const p = live.current.get(me.current); socket.current?.emit("dance", !p?.dance); }, []);

  const openSpiritWorkshop = useCallback(() => {
    // 창이 열리는 곳은 멀리서 눌러도 열린다(GAME-344)
    if (whereRef.current === "fantasy") setSpiritOpen(true);
  }, []);
  const enterCave = useCallback(async () => {
    const canEnter = () => {
      const player = live.current.get(me.current);
      return whereRef.current === "fantasy" && player && !player.focus && !player.sit
        && !flying.current && nearCaveEntrance(player);
    };
    if (!canEnter()) {
      const player = live.current.get(me.current);
      if (whereRef.current === "fantasy" && player && !player.focus && !player.sit && !flying.current) { keys.current.clear(); goal.current = null; target.current = { x: CAVE_ENTRANCE.x, y: CAVE_ENTRANCE.y + 60 }; }
      return tell("동굴 입구 앞에서 들어갈 수 있어요.");
    }
    if (caveEntering.current) return;
    caveEntering.current = true;
    const visit = crypto.randomUUID();
    try {
      const initial = await caveRequest({ action: "enter", visit });
      if (canEnter()) setCave({ initial, visit });
      else void caveRequest({ action: "leave", visit }).catch(() => {});
    } catch (failure) {
      tell(failure instanceof Error ? failure.message : "동굴에 들어가지 못했어요.");
    } finally {
      caveEntering.current = false;
    }
  }, [tell]);
  useEffect(() => {
    if (!caveArrive) return;
    const t = window.setTimeout(() => void enterCave(), 700);
    return () => window.clearTimeout(t);
  }, [caveArrive, enterCave]);
  useEffect(() => {
    if (where === "fantasy" || !cave) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 서버가 다른 존으로 보냈으면 열린 동굴을 닫는다
    setCave(null);
    void caveRequest({ action: "leave", visit: cave.visit }).catch(() => {});
  }, [where, cave]);
  const askSpring = useCallback(() => {
    socket.current?.timeout(6000).emit("spirit:spring", (failed: Error | null, r?: { ok: boolean; error?: string } & Partial<SpiritQuota>) => {
      if (failed || !r) return tell("연결하지 못했어요. 잠시 뒤 다시 해 주세요.");
      if (!r.ok) return tell(r.error ?? "샘의 기운을 받지 못했어요.");
      if (r.limit !== undefined && r.remaining !== undefined) setTraceQuota({ limit: r.limit, remaining: r.remaining });
      tell("💧 정령의 샘의 기운을 받았어요. 1시간 동안 표식을 10개까지 둘 수 있어요.");
    });
  }, [tell]);
  const openStand = useCallback((k: Stand) => { if (k.startsWith("night-")) setNightOpen(k.slice(6) as NightStallId); else if (k === "spirit") openSpiritWorkshop(); else if (k === "spring") askSpring(); else if (k === "cave") void enterCave(); else if (k === "apply") tentRef.current(); else if (k === "rank") setRankOpen(true); else if (k === "hall") setHallOpen(true); else if (k.startsWith("toy-")) setToy(k.slice(4) as GolmokToy); else if (k === "board") setBoardOpen(true); else if (k === "gallery") setPhotosOpen(true); else if (k === "nest") setNestOpen(true); else if (k === "feed") setFeedOpen(true); else if (k === "race") setRaceOpen(true); else if (k === "train") setTrainOpen(true); else if (k === "quest") setQuestOpen(true); else if (k === "screen") shareAct.current?.(); else if (k === "wings") openWingShop(); else if (k === "guardian") setGuardianOpen(true); else if (k in GOLMOK_SHOPS) setGmShop(k as GolmokShopId); else if (k in CREATOR_STANDS) setStudioOpen(k as CreatorStand); else setShopOpen(true); }, [openSpiritWorkshop, askSpring, enterCave]);

  // 가까이 지나가면 강아지가 혼잣말을 한다
  useEffect(() => {
    let off: ReturnType<typeof setTimeout>;
    const t = setInterval(() => {
      const mine = live.current.get(me.current);
      const npc = mine && nearNpc(mine, 460, npcsOf(whereRef.current));
      if (!npc) return;
      setMutter({ id: npc.id, text: npc.idle[Math.floor(Math.random() * npc.idle.length)] });
      clearTimeout(off);
      off = setTimeout(() => setMutter(null), 4200);
    }, 9000);
    return () => { clearInterval(t); clearTimeout(off); };
  }, []);

  useEffect(() => {
    const NAMES: Record<string, string> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", KeyW: "up", KeyS: "down", KeyA: "left", KeyD: "right", ShiftLeft: "run", ShiftRight: "run" };
    const typing = (e: KeyboardEvent) => e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || !!document.querySelector("dialog[open], [data-keys-off]") /* 그림으로 말해요 창: 답 칸이 사라진 순간 친 글자(ㄷ = E)가 마을로 새어 훈련장이 열렸다(2026-12-30 사용자 「훈련장으로 나가진다는데」) */ || "casefile" in document.body.dataset /* 사건을 푸는 동안 방향키 · 숫자 · Z가 마을에 새지 않게 */;
    const down = (e: KeyboardEvent) => {
      if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      const name = NAMES[e.code];
      if (name === "run") { keys.current.add(name); return; }
      if (name) { e.preventDefault(); keys.current.add(name); goal.current = null; setMenu(null); return; }
      // 꼬마 AI가 가까우면 E·스페이스로 잡는다
      if ((e.code === "KeyE" || e.code === "Space") && nearBotRef.current) { e.preventDefault(); grabRef.current(); return; }
      if (e.code === "KeyE" && sheepRef.current && !live.current.get(me.current)?.focus) { e.preventDefault(); if (!e.repeat) sheepRef.current(); return; }
      if (e.code === "KeyE" && nearCaseRef.current) { e.preventDefault(); if (!e.repeat) { keys.current.clear(); target.current = null; setCaseSpot(nearCaseRef.current); } return; }
      if (e.code === "KeyE" && boxRef.current) { e.preventDefault(); if (!e.repeat) { keys.current.clear(); target.current = null; setBoxOpen(true); } return; }
      if (e.code === "KeyE" && standRef.current && !nearNpc(live.current.get(me.current) ?? { x: 0, y: 0 }, undefined, npcsOf(whereRef.current))) { e.preventDefault(); if (!e.repeat) { keys.current.clear(); target.current = null; openStand(standRef.current); } return; }
      if (e.code === "KeyE" && screenRef.current && !doorRef.current && !nearNpc(live.current.get(me.current) ?? { x: 0, y: 0 }, undefined, npcsOf(whereRef.current))) { e.preventDefault(); if (!e.repeat) { keys.current.clear(); target.current = null; setScreenOpen(true); } return; }
      if (e.code === "KeyE" && doorRef.current) { e.preventDefault(); if (!e.repeat) openDoor.current(doorRef.current); return; }
      if (e.code === "KeyE" && courseBoardRef.current && !nearNpc(live.current.get(me.current) ?? { x: 0, y: 0 }, undefined, npcsOf(whereRef.current))) { e.preventDefault(); if (!e.repeat) { keys.current.clear(); target.current = null; setCourseBoardOpen(true); } return; }
      if (e.code === "KeyE" && lunchRef.current && !nearNpc(live.current.get(me.current) ?? { x: 0, y: 0 }, undefined, npcsOf(whereRef.current))) { e.preventDefault(); if (!e.repeat) { keys.current.clear(); target.current = null; setLunchOpen(true); } return; }
      if (e.code === "KeyE" && houseRef.current && !nearNpc(live.current.get(me.current) ?? { x: 0, y: 0 }, undefined, npcsOf(whereRef.current))) { e.preventDefault(); if (!e.repeat) { keys.current.clear(); target.current = null; openHouse.current(houseRef.current); } return; }
      if (e.code === "KeyE" && mailRef.current && !nearNpc(live.current.get(me.current) ?? { x: 0, y: 0 }, undefined, npcsOf(whereRef.current))) { e.preventDefault(); if (!e.repeat) { keys.current.clear(); target.current = null; setMailOpen(true); } return; }
      if (e.code === "KeyE") {
        const p = live.current.get(me.current), npc = p && nearNpc(p, undefined, npcsOf(whereRef.current));
        if (npc && !e.repeat) { e.preventDefault(); meetRef.current(npc); return; }
        // 말 걸 사람이 없고 팀 이름 배지 가까이면 이름 바꾸기 창
        if (tagRef.current) { e.preventDefault(); if (!e.repeat) { keys.current.clear(); target.current = null; renameByKey.current = true; setRenaming(tagRef.current); } }
        return;
      }
      // ESC: 대화·팀 이름 창·사람 카드·사람 목록을 닫는다(2026-12-02 사용자 「ESC 누르면 닫히게」)
      if (e.code === "Escape") { clearTimeout(newsOff.current); setNews(null); setBotWon(null); setTalk(null); setRenaming(null); setCard(null); setListOpen(false); setZonesOpen(false); setMenu(null); return; }
      // 지도 안 버튼(내 캐릭터·사람·강아지)은 눌러도 포커스가 남는다. 그대로 두면 스페이스가 앉기 대신 그 버튼을 다시 눌러
      // 내 캐릭터 창이 열렸다(2026-12-02 사용자 신고). 지도 안 버튼이면 포커스를 풀고 게임 키로 쓴다. 화면 위 버튼(메뉴 등)은 그대로
      // 화면 위 버튼(메뉴·타기 등)에 포커스가 남아 있어도 스페이스·Z·숫자키는 게임 키로 쓴다. 그대로 두면 스페이스가
      // 마지막에 누른 버튼을 다시 눌렀다(2026-12-09 사용자 신고). 화면 위 버튼에서는 Enter만 그 버튼 몫으로 남긴다
      if (e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement || e.target instanceof HTMLSelectElement) {
        if (!world.current?.contains(e.target) && e.code === "Enter") return;
        e.target.blur();
      }
      if (e.code === "KeyZ") { e.preventDefault(); if (!e.repeat) rideRef.current(); return; }
      if (e.code === "KeyX") { e.preventDefault(); if (!e.repeat) againRef.current(); return; }
      if (e.code === "Enter") { e.preventDefault(); input.current?.focus(); }
      if (e.code === "Space") { e.preventDefault(); if (!e.repeat) { const p = live.current.get(me.current); if (p?.sit) stand(); else if (!p?.focus) sit(); } }
      if (/^Digit[1-5]$/.test(e.code) && !e.repeat) react(Number(e.code.slice(5)) - 1);
      if (e.code === "Digit6" && !e.repeat) punch();
      if (e.code === "Digit7" && !e.repeat) dance();
      if (e.code === "Digit8" && !e.repeat) castSkill();
      if (e.code === "KeyC" && !e.repeat) void plantSpirit();
    };
    const up = (e: KeyboardEvent) => { const name = NAMES[e.code]; if (name) keys.current.delete(name); };
    const blur = () => keys.current.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", blur); };
  }, [sit, react, stand, punch, dance, openStand, plantSpirit]);

  function walkTo(e: React.PointerEvent) {
    if (e.button !== 0 || (e.target as HTMLElement).closest("button")) return;
    // 땅을 눌렀을 때만 걷는다. 채팅 칸·위쪽 표시·창을 누르면 움직이지 않는다(2026-12-01)
    if (e.target !== view.current && !world.current?.contains(e.target as Node)) return;
    setMenu(null);
    goal.current = null;
    input.current?.blur();
    const b = view.current?.getBoundingClientRect(), { x, y, z } = zoom.current;
    if (!b) return;
    const point = { x: (e.clientX - b.left - x) / z, y: (e.clientY - b.top - y) / z };
    target.current = whereRef.current === "fantasy" && !flying.current ? fantasyBridgeTarget(point) : point;
  }
  // 사건 상태는 골목 마을을 연 사람만(DB escape_open_for_me), 들어올 때 한 번 받는다. 관리자만 받던 것을 2026-12-24 야시장 점검에서 고침
  const caseTick = `${creatorOn}${fantasyOn}${golmokOn}${caseDone}`; // 존이 새로 열리거나 사건을 풀면 목록도 다시 받는다(다음 사건이 나타난다)
  useEffect(() => { let on = true; loadCases().then((l) => { if (on) { setCases(l.cases); setCasesLater(l.later); } }).catch(() => {}); return () => { on = false; }; }, [caseTick]);
  const spotsHere = useMemo<CaseHere[]>(() => [...cases.flatMap((c) => c.spots.filter((p) => p.zone === where).map((p) => ({ id: `${c.id}:${p.id}`, name: p.name, left: p.hot ? 1 : 0, label: p.label, at: { zone: p.zone, x: p.x, y: p.y, npc: p.char, img: p.img, w: p.w } })))], [cases, where]);
  // 새로 단 문은 지나갈 수 없게 막는다(오피스에는 집이 없어 다른 막힌 칸과 겹치지 않는다)
  useEffect(() => { const m = mapOf(where), d = where === "office" ? spotsHere.filter((q) => q.at.img) : []; if (!d.length) return; m.setExtraBlocks(d.map((q) => ({ left: q.at.x - (q.at.w ?? 190) / 2, right: q.at.x + (q.at.w ?? 190) / 2, top: q.at.y - 50, bottom: q.at.y }))); return () => m.setExtraBlocks([]); }, [spotsHere, where]);
  useEffect(() => {
    caseHere.current = spotsHere;
    const keys = spotsHere.flatMap((q) => (q.at.npc ? [`${q.at.npc}j`, String(q.at.npc)] : [])).filter((k) => !asked.current.has(k));
    if (!keys.length) return;
    keys.forEach((k) => asked.current.add(k));
    fetch("/api/space/looks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ keys }) })
      .then((r) => r.json()).then((d) => { if (d.looks) setLooks((old) => ({ ...old, ...d.looks })); }).catch(() => keys.forEach((k) => asked.current.delete(k)));
  }, [spotsHere]);
  /** 사건 인물 · 빛나는 것을 누르면: 가까우면 바로 열고, 멀면 그 앞으로 걸어간다 */
  function goCase(id: string) {
    const p = live.current.get(me.current), q = spotsHere.find((x) => x.id === id);
    if (!p || !q) return;
    if (Math.hypot(q.at.x - p.x, q.at.y - p.y) < 130) { keys.current.clear(); target.current = null; setCaseSpot(id); return; }
    target.current = { x: q.at.x, y: q.at.y + (q.at.npc ? 44 : q.at.img ? 14 : 0) };
  }
  // 지도 핀: 맡기 전에는 의뢰인, 맡은 뒤에는 지금 할 일이 있는 자리
  const casePins = useMemo(() => cases.flatMap((c) => c.spots.filter((p) => p.zone === where && (c.taken ? c.todo.some((t) => t.spot === p.id) : true)).map((p) => ({ id: `${c.id}:${p.id}`, x: p.x, y: p.y, label: p.name }))), [cases, where]);
  // 사건 수첩의 「찾아가기」: 다른 존이면 옮긴 뒤 그 자리로 걷는다
  const goCaseRef = useRef(goCase); useEffect(() => { goCaseRef.current = goCase; });
  const caseWayHere = !!caseWay && spotsHere.some((q) => q.id === caseWay);
  useEffect(() => { if (!caseWay) return; const t = setTimeout(() => { if (caseWayHere) goCaseRef.current(caseWay); setCaseWay(null); }, caseWayHere ? 700 : 15000); return () => clearTimeout(t); }, [caseWay, caseWayHere]); // 존을 못 옮기면 15초 뒤 잊는다
  async function giveChuru(id: string) {
    const cat = CATS.find((c) => c.id === id);
    if (!cat || giving) return;
    setGiving(true);
    try {
      const r = await fetch("/api/space/churu", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: "give", cat: id }) }).catch(() => null), d = await r?.json().catch(() => null);
      if (!r?.ok || !d?.churu) { tell(d?.message ?? "연결하지 못했어요. 잠시 뒤 다시 해 주세요."); return; }
      setChuru(d.churu);
      setTalk(null); setMutter(null); setFed(id); startEat(id);
      const full = d.churu.given[id] === HEARTS;
      thanksOff.current.forEach(clearTimeout);
      thanksOff.current = [
        setTimeout(() => { setFed(null); setMutter({ id, text: cat.thanks }); if (full) tell(`💛 ${cat.name}와 단짝이 됐어요! 말을 걸면 비밀 이야기를 들려줘요.`); }, EAT_MS),
        setTimeout(() => setMutter((m) => (m?.id === id ? null : m)), EAT_MS + 4200),
      ];
    } finally { setGiving(false); }
  }
  function visit(npc: Npc) {
    if (whereRef.current === "golmok") holdCat(npc.id); // 돌아다니던 고양이가 내가 갈 때까지 기다린다
    const p = live.current.get(me.current);
    if (!p) return;
    if (Math.hypot(npc.x - p.x, npc.y - p.y) < TALK_DISTANCE) { meet(npc); return; }
    goal.current = npc.id;
    target.current = { x: npc.x, y: npc.y + 40 };
  }
  useEffect(() => { openDoor.current = (d) => { keys.current.clear(); target.current = null; if (d === "library") setLibraryOpen(true); else if (d === "office" || d === "creator" || d === "medieval" || d === "fantasy" || d === "golmok" || d === "cosmos" || d === "out") void move(d === "out" ? parentOf(whereRef.current) : d); else setLessonOpen(true); }; });
  // 집 문 앞 E(GAME-212): 사는 사람이 있는 집은 안으로 들어가고, 빈 집은 입주 창을 연다. 집 창(월세 · 등급 · 인사말)은 집 그림을 눌러 연다
  useEffect(() => { openHouse.current = (h) => { if (rooms.has(h.id)) void move(roomPlace(h)); else setHouseOpen(h); }; });
  // 문 앞 칸 · 문 누르기(GAME-225): 빈 집도 모델하우스로 들어가 구경한다(사용자 「누구나 들어갈수있도록」). 입주 창은 E · 집 그림 · 안의 「입주하기」로 연다
  useEffect(() => { enterHouse.current = (h) => { void move(roomPlace(h)); }; });
  // 집이 비워지면(월세를 못 냈거나 주인이 나감) 안에 있던 사람은 문 앞으로 나온다
  useEffect(() => {
    const h = roomHouse(where);
    if (!h || !houseBoard) { livedHere.current = null; return; }
    // 모델하우스(빈 집) 구경은 그대로 둔다. 들어와 있던 동안 살던 집이 비워진 순간에만 내보낸다(GAME-225)
    if (houseBoard.houses.some((x) => x.id === h.id)) { livedHere.current = where; return; }
    if (livedHere.current === where && evicted.current !== where) { evicted.current = where; tell("🏚️ 집이 비워져서 밖으로 나왔어요."); void move(h.zone); }
  });
  /** 오피스 들어가기·나가기(GAME-73): 잠깐 어두워졌다가 서버가 옮겨 주면 그 장소가 보인다 */
  const moving = useRef(false);
  const openHouse = useRef<(h: House) => void>(() => {});
  const enterHouse = useRef<(h: House) => void>(() => {});
  // 집 문 앞 칸에 서 있는지. 저절로 들어가지는 않는다(GAME-344)
  const doorWas = useRef<string | null>("?");
  // 문을 누르면 문 앞 칸까지 걸어간다. 문 앞에서 E나 문을 한 번 더 누르면 들어간다
  function enterByDoor(h: House) {
    const s = doorSpot(h, houseBoard?.houses.find((x) => x.id === h.id)?.grade ?? 1);
    if (doorWas.current === h.id) { enterHouse.current(h); return; }
    target.current = { x: s.x, y: s.y };
    tell("문 앞에서 문을 한 번 더 누르면 들어가요.");
  }
  /** 건물, 존 문의 그림과 이름표를 눌렀을 때(GAME-344): 창이 열리는 문은 바로 열고, 이동하는 문은 문 앞까지 걸어간다. 문 앞이면 들어간다 */
  function goDoor(d: Door) {
    if (d === "library" || d === "live" || doorRef.current === d) { openDoor.current(d); return; }
    const s = d === "fantasy" ? FANTASY_DOOR : d === "golmok" ? GOLMOK_DOOR : d === "cosmos" ? COSMOS_DOOR : d === "out" ? (whereRef.current === "creator" ? CREATOR_EXIT : whereRef.current === "golmok" ? GOLMOK_EXIT : whereRef.current === "cosmos" ? COSMOS_EXIT : null) : DOORS[d];
    if (!s) return;
    keys.current.clear(); goal.current = null; target.current = { x: s.x, y: s.y };
    tell(touch ? "문 앞에 가면 들어가기 버튼이 나와요." : "문 앞에서 E를 누르면 들어가요.");
  }
  const evicted = useRef("");
  const livedHere = useRef<string | null>(null);
  async function move(to: Where) {
    // 숨바꼭질에 참가한 동안에는 다른 존으로 못 간다(GAME-196, 2026-12-16 사용자 「숨바꼭질 시간 동안에는 다른 존으로 이동못하게」)
    if (hideRef.current?.players.includes(me.current)) { tell("🙈 숨바꼭질이 끝날 때까지 다른 곳으로 갈 수 없어요."); return; }
    const s = socket.current;
    if (!s || moving.current || whereRef.current === to) return;
    const from = whereRef.current;
    if ((to === "fantasy" && !roomHouse(from)) || (from === "fantasy" && !roomHouse(to))) { // 집 안을 드나드는 것은 숲 아치와 상관없다
      const person = live.current.get(me.current);
      if (!person || !(to === "fantasy" ? nearFantasyDoor(person) : nearForestExit(person))) {
        tell("문 앞에서 이동해 주세요.");
        return;
      }
    }
    moving.current = true;
    setMovingTo(to);
    window.clearTimeout(arriveTimer.current);
    try {
      // 집 안(GAME-222): 사이트가 집 출입을 확인하고 준 들어가기 표를 함께 낸다. 못 들어가면 여기서 멈춘다
      const into = roomHouse(to);
      let pass: string | null = null;
      if (into) {
        const res = await fetch("/api/space/houseentry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ house: into.id }) }).catch(() => null);
        const d = await res?.json().catch(() => null);
        const e = readHouseEntry(d?.entry);
        if (!res?.ok || !e?.ok || typeof d?.pass !== "string") { setMovingTo(null); tell(res?.ok ? entryRefusal(e) : typeof d?.message === "string" ? d.message : "집 출입을 확인하지 못했어요."); return; }
        pass = d.pass;
      }
      await new Promise((r) => setTimeout(r, 350));
      const fail = () => ({ ok: false, error: "연결하지 못했어요. 잠시 뒤 다시 해 주세요." });
      const r: { ok: boolean; error?: string } = await (pass ? s.timeout(6000).emitWithAck("enter", to, pass) : s.timeout(6000).emitWithAck("enter", to)).catch(fail);
      if (!r.ok) { setMovingTo(null); tell(r.error ?? "들어가지 못했어요."); }
    } finally { moving.current = false; }
  }
  /** 입장권을 새로 받아 마을 모습(데리고 다니는 드래곤·단계)을 바로 바꾼다 */
  // OX 퀴즈존(GAME-84): 왕이 분야를 고르면 마을 서버에서 라운드 표를 받고 → 사이트 DB가 문제를 뽑아 서명 → 마을 서버가 모두에게 낸다
  // 조별 퀴즈(GAME-284): 마을 서버에 보내고 답을 기다린다
  const callTeamQuiz: TeamQuizCall = async (event, payload) => {
    const s = socket.current;
    if (!s) return { ok: false, error: "연결이 끊겼어요." };
    const r = await (payload === undefined ? s.timeout(5000).emitWithAck(event) : s.timeout(5000).emitWithAck(event, payload)).catch(() => null) as { ok: boolean; error?: string; team?: string } | null;
    return r ?? { ok: false, error: "응답이 없어요. 잠시 뒤 다시 해 주세요." };
  };
  async function askOx(topic: QuizTopic): Promise<string | null> {
    const s = socket.current;
    if (!s) return "연결이 끊겼어요.";
    const start = await s.timeout(5000).emitWithAck("ox:start", topic).catch(() => null) as { ok: boolean; round?: string; token?: string; error?: string } | null;
    if (!start?.ok) return start?.error ?? "응답이 없어요. 잠시 뒤 다시 해 주세요.";
    const r = await fetch("/api/space/ox", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: "open", token: start.token }) }).catch(() => null);
    const d = await r?.json().catch(() => null);
    if (!r?.ok) return typeof d?.message === "string" ? d.message : "문제를 가져오지 못했어요.";
    const asked = await s.timeout(5000).emitWithAck("ox:ask", { round: d.round, statement: d.statement, seconds: d.seconds, sig: d.sig }).catch(() => null) as { ok: boolean; error?: string } | null;
    return asked?.ok ? null : asked?.error ?? "문제를 내지 못했어요.";
  }
  /** 새 입장권으로 모습·레벨을 다시 알린다. done이 비면 조용히(레벨업 때) */
  async function rejoin(done: string) {
    const r = await fetch("/api/space/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(joinPayload()) }).catch(() => null);
    const d = await r?.json().catch(() => null);
    announceNewTitles(d?.newTitles);
    if (typeof d?.ticket === "string") await applyLook(d.ticket, done).catch((e: Error) => { if (done) tell(e.message); });
  }
  // 레벨이 오르면(헤더가 PROFILE_CHANGED를 알린다) 다른 사람 화면에도 새 레벨이 보이게 입장권을 새로 낸다
  // (2026-12-14 사용자 「조고구마님은 렙 52인데 왜 51로 보이지 나한테」 — 레벨은 들어올 때 입장권에만 담겼다)
  const rejoinRef = useRef(rejoin);
  useEffect(() => { rejoinRef.current = rejoin; });
  useEffect(() => {
    const changed = () => { if (socket.current) void rejoinRef.current(""); };
    window.addEventListener(PROFILE_CHANGED, changed);
    return () => window.removeEventListener(PROFILE_CHANGED, changed);
  }, []);
  // 내 집 등급이 바뀌면(입주 · 올리기 · 나가기 · 퇴거) 이름표의 집 표시가 다른 사람에게도 바로 바뀌게 입장권을 새로 낸다(GAME-211)
  const roomId = roomHouse(where)?.id ?? null;
  const decor = roomDecor && roomDecor.house === roomId ? roomDecor : null, decorOn = decorOpen && !!decor?.mine;
  // 방에 들어오면 가구를 받는다. 남의 집에서는 30초마다 다시 받아 집주인이 바꾼 것을 따라간다(내 집은 내가 바꿀 때마다 받는다)
  useEffect(() => {
    if (!roomId) return;
    let alive = true;
    const load = () => fetch("/api/space/furniture", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ room: roomId }) })
      .then((r) => (r.ok ? r.json() : null)).then((d) => { const v = readRoomDecor(d?.room) ?? (d && d.room === null ? modelDecor(roomId) : null); if (alive && v) setRoomDecor((cur) => (cur?.house === roomId && cur.mine ? cur : v)); }).catch(() => {});
    void load();
    const t = window.setInterval(() => { if (!document.hidden) void load(); }, 30_000);
    return () => { alive = false; window.clearInterval(t); };
  }, [roomId]);
  // 바닥 가구는 걸을 때 막힌다(깔개 · 벽 장식은 아니다). 방 지도는 등급마다 하나라 나갈 때 비운다
  useEffect(() => {
    if (!roomId || !decor) return;
    const m = mapOf(where);
    m.setExtraBlocks(decor.items.flatMap((i) => furnitureBlock(i, decor.items) ?? []));
    // 소파 · 의자에 앉고 침대에 눕는다(2026-12-18 사용자 「침대랑 소파에 앉기·눕기 연결해줘」)
    m.setExtraSeats(furnitureSeats(decor.items));
    return () => { m.setExtraBlocks([]); m.setExtraSeats([]); };
  }, [roomId, decor, where, houseBoard]);
  // 등급을 올려 방이 나뉘면(2026-12-21 사용자 「보유로 돌려놓기」) 새 사이 벽에 걸린 가구는 집주인이 들어올 때 치워 보유로 돌린다
  const wallSwept = useRef("");
  useEffect(() => {
    if (!decor?.mine || decor.model) return;
    const hit = decor.items.filter((i) => { const f = furnitureOf(i.item); return !!f && !restingOn(i, decor.items) && !!splitHit(f, decor.grade, i.x, i.y); });
    const key = `${decor.house}:${decor.grade}:${hit.map((i) => i.id).join(",")}`;
    if (!hit.length || wallSwept.current === key) return;
    wallSwept.current = key;
    void (async () => {
      let last: RoomDecor | null = null;
      for (const i of hit) {
        const d = await fetch("/api/space/furniture", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: "remove", house: decor.house, id: i.id }) }).then((r) => r.json()).catch(() => null);
        last = readRoomDecor(d?.room) ?? last;
      }
      if (last) setRoomDecor(last);
      tell(`🧱 방이 나뉘면서 벽에 걸린 가구 ${hit.length}개를 보관함에 넣었어요. 꾸미기에서 다시 놓을 수 있어요.`);
    })();
  }, [decor, tell]);
  /** 끌어 옮긴 가구: 화면에 먼저 옮기고 저장한다. 저장이 안 되면 서버가 준 자리로 돌아간다 */
  // 여러 개를 한 번에(상판 가구 + 그 위 물건). 차례로 보내고 마지막 응답의 방으로 맞춘다
  const moveFurniture = (moves: { id: number; x: number; y: number }[]) => {
    if (!decor || !moves.length) return;
    const house = decor.house, by = new Map(moves.map((m) => [m.id, m]));
    setRoomDecor({ ...decor, items: decor.items.map((i) => (by.has(i.id) ? { ...i, x: by.get(i.id)!.x, y: by.get(i.id)!.y } : i)) });
    void (async () => {
      let last: RoomDecor | null = null;
      try {
        for (const { id, x, y } of moves) {
          const r = await fetch("/api/space/furniture", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: "move", house, id, x, y }) });
          const d = await r.json().catch(() => null);
          const v = readRoomDecor(d?.room);
          if (v) last = v; else if (!r.ok) { tell(typeof d?.message === "string" ? d.message : "옮기지 못했어요."); break; }
        }
      } catch { tell("옮기지 못했어요. 잠시 뒤 다시 해 주세요."); }
      setRoomDecor(last ?? decor);
    })();
  };
  const myHome = houseBoard ? Math.max(0, ...houseBoard.houses.filter((h) => h.mine).map((h) => h.grade)) : null;
  const homeSeen = useRef<number | null>(null);
  useEffect(() => {
    if (myHome === null) return;
    const was = homeSeen.current;
    homeSeen.current = myHome;
    if (was !== null && was !== myHome && socket.current) void rejoinRef.current("");
  }, [myHome]);
  /** 지금 보이는 마을 화면을 찍는다(GAME-93). 찍는 동안 잠깐 걷기를 멈춘다 */
  async function shoot() {
    if (shooting || !view.current || !world.current) return;
    keys.current.clear(); target.current = null;
    setShooting(true); zoom.current.plain = true;
    try { if (zoom.current.apple) await new Promise((r) => setTimeout(r, 120)); setShot(await captureVillage(view.current, world.current, styles.trail)); }
    catch (e) { tell(e instanceof Error && e.message.includes("오래") ? e.message : "사진을 찍지 못했어요. 잠시 뒤 다시 해 주세요."); }
    finally { zoom.current.plain = false; setShooting(false); }
  }
  /** 눌러서 여는 그림: 우편함 · 트리 밑 선물 · 도서관 · 라이브 강의실 */
  function propOpen(p: { kind: string; x: number; y: number }): { title: string; go: () => void } | null {
    if (p.kind === "mailbox") return { title: "우편함 열기", go: () => setMailOpen(true) };
    if (p.kind === "fountain") return { title: "소원 분수 오늘의 운세 보기", go: () => setFortuneOpen(true) };
    if (p.kind === "gallery") return { title: "마을 사진관 보기", go: () => setPhotosOpen(true) };
    if (p.kind === "board" && p.x === BOARD_AT.x && p.y === BOARD_AT.y) return { title: "마을 게시판 보기", go: () => setBoardOpen(true) };
    if (p.kind === "kiosk" && p.x === KIOSK_AT.x && p.y === KIOSK_AT.y) return { title: "발자국 상점 들어가기", go: () => setShopOpen(true) };
    if (p.kind === "gifts" && CHRISTMAS && GIFT_BOXES.some((g) => g.x === p.x && g.y === p.y)) return { title: "오늘의 선물상자 열기", go: () => setBoxOpen(true) };
    if (p.kind === "library") return { title: "책장 열기", go: () => goDoor("library") };
    if (p.kind === "liveroom") return { title: "라이브 강의실 들어가기", go: () => goDoor("live") };
    if (p.kind === "office") return { title: "오피스 들어가기", go: () => goDoor("office") };
    if (p.kind === "marchgate") return { title: "중세 왕국 가기", go: () => goDoor("medieval") };
    if (p.kind === "cave") return { title: "동굴 들어가기", go: () => void enterCave() };
    // 상점을 열 때 잔액·가진 날개·값을 읽는다. 안 읽으면 값과 사기 버튼이 안 나왔다(2026-12-14 사용자 「날개는 가격이 안나온다는데」)
    if (p.kind === "fshop") return { title: "루루의 날개 상점", go: () => { setWingShopOpen(true); void wingApiRef.current?.({}).catch((e: Error) => tell(e.message)); } };
    if (p.kind === "alchemy") return { title: "정령 공방", go: openSpiritWorkshop };
    // 오방신수의 집도 그림을 누르면 열린다(2026-12-16 사용자 「오방신수 집은 왜 클릭이 안되냐는데」)
    if (p.kind === "ghouse") return { title: "오방신수의 집: 신수 모시기", go: () => setGuardianOpen(true) };
    if (p.kind === "qboard" || p.kind === "questboard") return { title: "오늘의 의뢰판 보기", go: () => setQuestOpen(true) };
    if (p.kind === "nest") return { title: "용 둥지: 드래곤 알 사기", go: () => setNestOpen(true) };
    if (p.kind === "stall") return { title: "시장 노점: 펫 영양제 사기", go: () => setFeedOpen(true) };
    // 경마장도 그림을 누르면 열린다(2026-12-16 사용자 「경마장 지금 안눌리는게 맞아?」)
    if (p.kind === "racecourse") return { title: "드래곤 경마장: 발자국 걸기", go: () => setRaceOpen(true) };
    // 이름표가 있는 물건은 그림도 똑같이 눌린다(GAME-344)
    if (p.kind === "arch" && p.x > DOORS.creator.x - 60) return { title: "크리에이터 스튜디오 가기", go: () => goDoor("creator") };
    if (p.kind === "stage") return { title: "전광판 신청곡 보기", go: () => setScreenOpen(true) };
    if (p.kind === "cr-archl" || p.kind === "gm-archl") return { title: p.kind === "cr-archl" ? "마을로 나가기" : "크리에이터 스튜디오로 나가기", go: () => goDoor("out") };
    if (STAND_PROPS[p.kind]) { const k = STAND_PROPS[p.kind]; return { title: CREATOR_STANDS[k].label, go: () => setStudioOpen(k) }; }
    if (p.kind === "gm-office") return { title: "로아의 시장실 들어가기", go: () => setHallOpen(true) };
    const toyHere = (Object.keys(GOLMOK_TOYS) as GolmokToy[]).find((k) => GOLMOK_TOYS[k].kind === p.kind); if (toyHere) return { title: GOLMOK_TOYS[toyHere].label, go: () => setToy(toyHere) };
    if (p.kind === "gm-rank") return { title: "야시장 판매 랭킹 보기", go: () => setRankOpen(true) };
    if (p.kind.startsWith("gm-stall") && goodsOpen()) {
      const id = (Object.keys(NIGHT_STALLS) as NightStallId[]).find((k) => NIGHT_STALLS[k].kind === p.kind), shop = id ? null : stalls?.stalls.find((q) => q.slot === (STUDENT_STALLS as readonly string[]).indexOf(p.kind) + 1);
      return id ? { title: NIGHT_STALLS[id].label, go: () => setNightOpen(id) } : shop ? { title: shop.brand, go: () => setStallOpen(shop.id) } : { title: "야시장 입점 신청", go: () => setApplyOpen(true) };
    }
    if (p.kind.startsWith("gm-") && Object.hasOwn(GOLMOK_SHOPS, p.kind.slice(3))) { const k = p.kind.slice(3) as GolmokShopId; return { title: GOLMOK_SHOPS[k].label, go: () => setGmShop(k) }; }
    if (p.kind === "rack" || p.kind === "dummy") return { title: "훈련장: 파이썬 훈련", go: () => setTrainOpen(true) };
    return null;
  }
  function speak(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) { input.current?.blur(); return; }
    if (admin && /^\/(꼬마\s*ai|봇)$/i.test(text)) { setDraft(""); callBot(); return; }
    // 관리자: 보낼 범위에서 「📢 공지」를 고르거나 「/공지 내용」으로 쓰면 모두의 화면 가운데에 뜬다
    const notice = admin && (shout ? text : /^\/공지\s+([\s\S]+)/.exec(text)?.[1]);
    if (notice) {
      socket.current?.emit("notice", notice, (r: { ok: boolean; error?: string }) => { if (r.ok) { setDraft(""); setShout(false); } else tell(r.error ?? "알리지 못했어요."); });
      return;
    }
    if (whisperTo) {
      const to = whisperTo;
      socket.current?.emit("whisper", { to: to.pid, text }, (r: { ok: boolean; error?: string }) => {
        if (!r.ok) { tell(r.error ?? "보내지 못했어요."); if (r.error?.includes("나갔")) setWhisperTo(null); return; }
        setDraft("");
        const id = ++counter.current;
        bubble(me.current, text, id, true);
        setLines((l) => [...l.slice(-49), { id, pid: me.current, name: "🤫 나", text, whisper: { ...to, out: true } }]);
      });
      return;
    }
    if (chatMode === "whisper") { tell("귓속말 받을 사람을 먼저 골라 주세요."); return; }
    if (chatMode === "team") {
      if (!hasTeam) { tell(NO_TEAM); return; }
      // 예전 마을 서버에는 say:team이 없어 답이 오지 않는다. 기다리지 않고 알려 준다
      socket.current?.timeout(5000).emit("say:team", text, (err: Error | null, r?: { ok: boolean; error?: string }) => {
        if (err || !r) { tell("팀 채팅을 보내지 못했어요. 잠시 뒤 다시 해 주세요."); return; }
        if (r.ok) setDraft(""); else tell(r.error ?? "보내지 못했어요.");
      });
      return;
    }
    socket.current?.emit("say", text, (r: { ok: boolean; error?: string }) => { if (r.ok) setDraft(""); else tell(r.error ?? "보내지 못했어요."); });
  }
  function callBot() {
    socket.current?.emit("bot:call", (r: { ok: boolean; error?: string }) => { if (!r.ok) tell(r.error ?? "부르지 못했어요."); });
  }
  // 존 바로 가기: 서버가 컬렉션 권한을 보고 그 존 시작점으로 옮겨 준다(where 이벤트로 돌아온다)
  function jumpTo(to: Where, onFail?: () => void) {
    setZonesOpen(false);
    keys.current.clear(); target.current = null;
    socket.current?.emit("jump", to, (r: { ok: boolean; error?: string }) => { if (!r.ok) { onFail?.(); tell(r.error ?? "가지 못했어요."); } });
  }
  // 「내 집으로 가기」(GAME-211, 2등급부터): 마을 서버가 집 문 앞으로 옮겨 준다(where 이벤트로 돌아온다). 서버가 아직 옛 판이면 답이 없어 안내만 띄운다
  function goHouse(id: string) {
    setZonesOpen(false);
    keys.current.clear(); target.current = null;
    socket.current?.timeout(5000).emit("housego", id, (err: Error | null, r?: { ok: boolean; error?: string }) => { if (err || !r?.ok) tell(r?.error ?? "지금은 집으로 갈 수 없어요. 잠시 뒤 다시 해 주세요."); });
  }
  // 의뢰판 「이동하기」(GAME-109): 마을 서버가 정해 둔 자리로 옮겨 준다(where 이벤트로 돌아온다). 실습 게시판은 새 창
  function goQuest(key: string) {
    if (!QUEST_SPOTS[key]) { window.open(QUEST_BOARD_LINK, "_blank", "noopener"); return; }
    setQuestOpen(false);
    keys.current.clear(); target.current = null;
    socket.current?.emit("questgo", key, (r: { ok: boolean; error?: string }) => { if (!r.ok) tell(r.error ?? "가지 못했어요."); });
  }
  // 이 사람에게 가기: 서버가 장소 권한을 보고 옆으로 옮겨 준다(where 이벤트로 돌아온다)
  function goTo(p: Person) {
    gotoName.current = p.name;
    socket.current?.emit("goto", p.pid, (r: { ok: boolean; error?: string }) => { if (r.ok) setCard(null); else tell(r.error ?? "가지 못했어요."); });
  }
  // 내 옆으로 부르기(GAME-158): 상대가 수락해야 온다
  function summonTo(p: Person) {
    socket.current?.emit("summon", p.pid, (r: { ok: boolean; error?: string }) => { if (r.ok) { setCard(null); tell(`📣 ${p.name}님을 불렀어요. 수락하면 와요`); } else tell(r.error ?? "부르지 못했어요."); });
  }
  async function answerSummon(from: string, yes: boolean): Promise<{ ok: boolean; error?: string }> {
    try { return await socket.current!.timeout(6000).emitWithAck("summon:answer", { from, yes }); } catch { return { ok: false, error: "연결하지 못했어요. 잠시 뒤 다시 해 주세요." }; }
  }
  // 관리자 모두 모으기
  function gatherAll() {
    if (!window.confirm("이 마을 방 사람 모두를 내 옆으로 부를까요? (30초에 한 번)")) return;
    socket.current?.emit("gather", (r: { ok: boolean; error?: string; moved?: number; door?: number }) => {
      if (!r.ok) return tell(r.error ?? "모으지 못했어요.");
      tell(`📣 ${r.moved}명을 불렀어요${r.door ? `, 오피스 컬렉션이 없는 ${r.door}명은 오피스 문 앞으로` : ""}`);
      setListOpen(false);
    });
  }
  function openLook() {
    keys.current.clear();
    // 가진 날개가 있으면 「이동」 칸에서 고를 수 있게 미리 읽는다(못 읽으면 날개 칸 없이 연다)
    void wingApiRef.current?.({}).catch(() => undefined);
    target.current = null;
    setMenu(null);
    setLookOpen(true);
  }
  // 새 입장권을 실시간 서버에 보여 주면 나가지 않고 모두에게 바뀐 모습이 보인다
  async function applyLook(fresh: string, done = "바꿨어요! 새 모습 멋져요 ✨") {
    const s = socket.current;
    if (!s) throw Error("마을과 연결이 끊겼어요. 다시 들어와 주세요.");
    s.auth = { ticket: fresh };
    const r: { ok: boolean; error?: string } | null = await s.timeout(5000).emitWithAck("profile", fresh).catch(() => null);
    if (!r?.ok) throw Error(r?.error ?? "저장은 됐어요. 마을에 다시 들어오면 바뀐 모습이 보여요.");
    if (done) tell(done);
  }
  function startFocus(topic: number, minutes: number) {
    setFocusOpen(false);
    socket.current?.emit("focus", { topic, minutes });
    try { localStorage.setItem(LAST_FOCUS, JSON.stringify({ topic, minutes })); } catch {}
  }
  // X키: 가장 최근에 했던 집중(공부할 것·시간)을 그대로 다시 시작한다. 처음이면 고르는 창을 연다. 이미 집중 중이면 그대로 둔다
  // (2026-12-10 사용자 「단축키 x -> 가장 최근에 했던 집중 모드 반복」)
  function focusAgain() {
    if (live.current.get(me.current)?.focus) return;
    const last = readLastFocus();
    if (last) startFocus(last.topic, last.minutes); else { keys.current.clear(); target.current = null; setFocusOpen(true); }
  }
  useEffect(() => { againRef.current = focusAgain; });
  const mine = people.find((p) => p.pid === meId);
  // 날개(2026-12-14 학생 공개 「모든 존에서 되게」「학생에게까지 열어 이제」): DB에 단 날개가 입장권에 실려 모두에게 보인다
  const myWing = isWing(mine?.wing) ? mine.wing : null;
  const wingEquipped = !!myWing;
  const wingApi = async (body: Record<string, unknown>) => {
    const r = await fetch("/api/space/wings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.wings) throw Error(d.message ?? "날개를 불러오지 못했어요.");
    const w = d.wings as { balance: number; owned: WingId[]; wearing: WingId | null; price: number; shop: boolean };
    setWingShop({ balance: w.balance, owned: w.owned, wearing: w.wearing, price: w.price, open: w.shop });
    return w;
  };
  useEffect(() => { wingApiRef.current = wingApi; });
  const openWingShop = () => { setWingShopOpen(true); void wingApi({}).catch((e: Error) => tell(e.message)); };
  async function equipWing(id: WingId | null) {
    await wingApi({ do: "wear", wing: id });
    const response = await fetch("/api/space/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(joinPayload()) });
    const { ticket, message, newTitles } = await response.json();
    if (!response.ok || typeof ticket !== "string") throw Error(message ?? "날개를 바꾸지 못했어요.");
    announceNewTitles(newTitles);
    await applyLook(ticket, id ? "날개를 달았어요! Z로 날아올라요 🪽" : "날개를 벗었어요.");
  }
  const guardianWithMe = isGuardian(parsePetTag(mine?.pet)?.id);
  // 신수는 날개를 달아도 보이고 탄다(2026-12-15 사용자 「신수는 보이게」). 이때 Z는 신수 타기·내리기, 날개 이륙은 신수를 쉬게 두면 돌아온다
  const canRide = (!wingEquipped || guardianWithMe) && !!mine && (parsePetTag(mine.pet)?.stage ?? 0) >= ADULT_STAGE && !!looks[lookOf(mine)]?.sit;
  const rideNow = canRide && !mine?.walk;
  const vehicleNow = vehicleOf(parsePetTag(mine?.pet)?.id);
  const rideId = rideNow ? parsePetTag(mine?.pet)?.id ?? null : null;
  useEffect(() => { riding.current = rideId ? rideHalf(rideId) : 0; ghostRide.current = isGuardian(rideId); }, [rideId]);
  // 탈 때·날 때 움직이는 그림을 띠로 바꿔 둔다(2026-12-10). 띠가 생기면 드래곤 장 넘김과 탄 캐릭터 위치가 같은 CSS 시계로 움직인다
  const [strips, setStrips] = useState<Record<string, Strip>>({});
  const stripKeys = [...new Set(people.flatMap((p) => {
    const t = parsePetTag(p.pet);
    return t && t.stage >= ADULT_STAGE ? [rideFile(t.id), ...(t.stage >= FLY_STAGE ? [flyFile(t.id)] : [])] : [];
  }))].filter((n) => village[n]).sort().join(" ");
  useEffect(() => {
    let on = true;
    for (const n of stripKeys.split(" ").filter(Boolean)) {
      void webpStrip(village[n]).then((st) => { if (on && st && st.n === 4) setStrips((m) => (m[n] ? m : { ...m, [n]: st })); });
    }
    return () => { on = false; };
  }, [stripKeys, village]);
  const stripOf = (pet: string | undefined) => {
    const t = parsePetTag(pet), ride = t && strips[rideFile(t.id)], fly = t && t.stage >= FLY_STAGE ? strips[flyFile(t.id)] : undefined;
    return {
      sync: [ride && "ride", fly && "fly"].filter(Boolean).join(" ") || undefined,
      vars: { ...(ride && { "--rideT": `${ride.ms}ms` }), ...(fly && { "--flyT": `${fly.ms}ms` }) } as React.CSSProperties,
    };
  };
  // 비행 드래곤은 버튼 하나(2026-12-09 사용자 「타기랑 날기 중 하나만 나오는게 맞지」): 날기 = 올라타서 바로 날기, 날 때는 내리기
  const flyId = canRide ? parsePetTag(mine?.pet)?.id ?? "" : "";
  const canFly = canRide && (parsePetTag(mine?.pet)?.stage ?? 0) >= FLY_STAGE && !!village[flyFile(flyId)] && !!village[flyFile(flyId, true)];
  const flyNow = canFly && rideNow && !!mine?.fly;
  const useTestWing = wingEquipped && !guardianWithMe && !!mine && !mine.focus && !mine.sit;
  /** 날개로 나는 중: 드래곤처럼 마을 서버가 모두에게 알린다 */
  const testWingFlight = !!mine?.fly && wingEquipped;
  // 날개로 날 때도 드래곤처럼 장애물·물을 모두 통과한다(2026-12-14 사용자 「나는거니까 조금 더 높게 날아서 다 통과하게」)
  const wingFlyNow = useTestWing && testWingFlight;
  useEffect(() => { flying.current = flyNow || wingFlyNow; }, [flyNow, wingFlyNow]);
  // 날개로 날면 드래곤을 탈 때처럼 1.2배 빠르다(2026-12-14 사용자 「날개 달렸을 때 좀 더 빨라지는 거 아냐? 오히려 달릴 때가 더 빠른 거 같은데」)
  // 날 때도(날개·드래곤) 정령의 샘 E는 그대로 뜬다(2026-12-14 사용자 「치유의 샘에 가도 버프 효과 적용하는 거 E 안 나오네」 「드래곤으로 날 때도 뜨는 게 맞잖아」)
  const wingFlyRef = useRef(false);
  useEffect(() => { wingFlyRef.current = wingFlyNow; }, [wingFlyNow]);
  useEffect(() => {
    if (!useTestWing && testWingFlight) socket.current?.emit("fly", false);
  }, [useTestWing, testWingFlight]);
  // 날 수 있는 드래곤은 「걷기」와 「날기」 둘뿐: 들어오자마자·드래곤을 바꾼 뒤 타고만 있으면 바로 날아오른다
  // (2026-12-09 「내리기 - 날기만 있어야하는데 맨처음엔 타기 모드네」)
  const rideOnly = canFly && rideNow && !mine?.fly;
  // 날기 요청이 서버에서 버려지면(너무 잦은 요청) 탄 채로 멈춰 있었다(2026-12-10 「Z 연타하면 … 뒤에는 안되네」). 날 때까지 다시 보낸다
  useEffect(() => {
    if (!rideOnly) return;
    socket.current?.emit("fly", true);
    const again = setInterval(() => socket.current?.emit("fly", true), 1500);
    return () => clearInterval(again);
  }, [rideOnly]);
  // 타기·내리기(날기) 버튼과 Z키가 같이 쓴다(2026-12-09 「Z 드래곤 타기 내리기 단축키로」)
  const toggleRide = () => {
    const s = socket.current;
    if (!s || !canRide) return;
    // 연타는 잠깐(RIDE_GAP)만 막는다. 서버가 받는 횟수(10초에 30번)를 넘지 않아 멈춘 채로 남지 않는다
    const t = performance.now();
    if (t - lastRide.current < RIDE_GAP) return;
    lastRide.current = t;
    if (!canFly) { s.emit("ride", !rideNow); return; }
    if (flyNow) { s.emit("ride", false); return; }
    if (!rideNow) s.emit("ride", true);
    s.emit("fly", true);
  };
  // 야시장이 열리면 마을에 있는 모두에게 큰 알림을 한 번(2026-12-29 사용자 「야시장 열릴때 다들 알수있게 알림 띄워줘야할듯」). 늦게 들어온 사람도 그날 처음이면 본다
  useEffect(() => {
    if (!gmNight || !goodsOpen()) return;
    const key = "cf.space.market-told", day = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
    const t = setTimeout(() => {
      try { if (localStorage.getItem(key) === day) return; localStorage.setItem(key, day); } catch { /* 저장이 막혀도 알린다 */ }
      if (whereRef.current === "golmok") return;
      tellBig({ icon: "🏮", title: "골목 야시장이 열렸어요!", text: "오늘 자정까지 누구나 들어올 수 있어요. 새 옷과 꾸미기, 탈것이 반값이에요.", market: true });
    }, 1500);
    return () => clearTimeout(t);
  }, [gmNight, tellBig]);
  const goMarket = async () => {
    try {
      const r = await socket.current?.timeout(6000).emitWithAck("market:go") as { ok: boolean; error?: string } | undefined;
      if (!r?.ok) tell(r?.error ?? "야시장에 가지 못했어요. 잠시 뒤 다시 눌러 주세요.");
    } catch { tell("야시장에 가지 못했어요. 새로고침한 뒤 다시 눌러 주세요."); }
  };
  /** 금, 토, 일 팻말: 열렸으면 바로 가고, 아니면 여는 때를 알린다 */
  const marketSign = () => { if (gmNight) void goMarket(); else tell(`🏮 야시장은 ${nightMarketNext()}에 열려요. 자정까지 누구나 갈 수 있어요.`); };
  useEffect(() => { tentRef.current = () => { if (marketDay) marketSign(); else setApplyOpen(true); }; });
  const toggleFlight = () => {
    const t = performance.now();
    if (t - lastRide.current < RIDE_GAP) return;
    lastRide.current = t;
    socket.current?.emit("fly", !testWingFlight);
  };
  useEffect(() => { rideRef.current = useTestWing ? toggleFlight : toggleRide; });
  const grab = async () => {
    if (Date.now() - grabAt.current < 200) return;
    grabAt.current = Date.now();
    const r: { ok: boolean; error?: string; code?: string } = await socket.current?.timeout(6000).emitWithAck("catch").catch(() => ({ ok: false, error: "다시 눌러 주세요." })) ?? { ok: false };
    if (!r.ok) {
      tell(r.error?.includes("가까이") ? `조금 더 가까이! ${isTouch() ? "조이스틱을 끝까지 밀어" : "Shift를 누르고"} 달려서 쫓아가 보세요.` : r.error ?? "다시 눌러 주세요.");
      // 멀면 그쪽으로 다가간다(방향키로 쫓는 중에는 그대로)
      const b = bot.current;
      if (b && r.error?.includes("가까이") && !keys.current.size) target.current = { x: b.x, y: b.y };
      return;
    }
    const res = await fetch("/api/space/catch", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: r.code }) }).then(async (x) => ({ ok: x.ok, d: await x.json() })).catch(() => null);
    // 잡은 것은 가운데 알림이 말한다. 받지 못했을 때만 따로 알린다
    if (res?.ok) footprintsChanged();
    // 하루 발자국 1000을 다 채웠으면 발자국은 0이지만 잡은 횟수는 센다(2026-12-14)
    if (res?.ok && res.d?.catch?.gained === 0) { setBotWon("오늘 발자국 1000을 다 모아서 발자국은 못 받았지만, 잡은 횟수는 세었어요!"); setTimeout(() => setBotWon(null), 8000); }
    if (!res?.ok) { setBotWon(res?.d?.message ?? "연결하지 못했어요. 발자국을 받지 못했어요."); setTimeout(() => setBotWon(null), 8000); }
  };
  useEffect(() => { grabRef.current = () => void grab(); });
  const fighter = (pid: string, name: string) => { const p = people.find((x) => x.pid === pid); return { pid, name: p?.name ?? name, face: p && looks[lookOf(p)]?.stand }; };
  const sendDuel = async (m: Omit<DuelNotice, "from"> & { to: string; draw?: boolean; strike?: boolean }): Promise<{ ok: boolean; error?: string }> => {
    try { return await socket.current!.timeout(6000).emitWithAck("duel", m); } catch { return { ok: false, error: "연결하지 못했어요. 잠시 뒤 다시 해 주세요." }; }
  };
  const chosen = people.find((p) => p.pid === menu);
  const teamView = villageTeam.state && {
    ...villageTeam.state,
    incoming: villageTeam.state.incoming.filter((invitation) => !muted.has(invitation.name)),
  };
  const teamInvites = teamView?.incoming.length ?? 0;
  // 팀 채팅(CLS-105)은 팀에 들어가 있어야 고를 수 있다. 실제로 누가 받는지는 마을 서버가 입장권의 팀으로 정한다
  const hasTeam = !!teamView?.team;
  // 드롭다운에 보일 값: 공지를 고른 동안은 공지, 보내고 나면 원래 범위로 돌아간다
  const chatMode: ChatScope = whisperTo ? "whisper" : chatScope === "team" && !hasTeam ? "all" : chatScope;
  const scopeNow: ScopePick = admin && shout ? "notice" : chatMode;
  const popInvites = teamView?.incoming.filter((invitation) => !laterInvites.has(invitation.id)) ?? [];
  // 프로필을 연 사람이 우리 팀이 아니면 어느 팀인지 물어본다 → 다른 팀이면 「팀 대결」 버튼을 띄운다
  const rivalName = chosen && teamView?.team && !teamView.team.members.some((m) => m.name === chosen.name) ? chosen.name : "";
  useEffect(() => {
    if (!rivalName) return;
    let live = true;
    void teamDuelRival(rivalName).then((team) => { if (live) setRival(team ? { name: rivalName, team } : null); });
    return () => { live = false; };
  }, [rivalName]);
  // 작전본부 의자에 앉은 팀원(GAME-167): 팀원 모두 부르기 · 팀 텔레파시
  // 버튼은 본부 의자(탁자 12자리 · 본부장 의자)에 앉았을 때만. 본부 구역 바닥에 앉은 것은 아니다
  const atHq = !!mine?.sit && !mine.focus && where === "fantasy" && atHqSeat(mine) && !!teamView?.team;
  // 판타지 모험대 안에 있는 팀원(어디에 있든, 앉지 않아도). 2026-12-16 사용자 「이거 나만 뜬다는데?」 「판타지모험대 안에만 있으면 뜨게 수정해줘」
  // — 작전본부 구역 안에 있을 때만 확인해서, 본부 밖에 있던 팀원에게는 창이 안 떴다
  const inFantasyTeam = where === "fantasy" && !!teamView?.team;
  const mates = teamView?.team ? people.filter((p) => p.pid !== meId && teamView.team!.members.some((m) => !m.me && m.name === p.name)) : [];
  // 동굴 보스 팀원 부르기(GAME-228): 어느 존에 있든 접속 중인 팀원에게 가운데 카드가 뜨고, 수락하면 동굴 입구로 와서 동굴에 들어간다
  async function callCaveTeam(): Promise<string> {
    const names = (teamView?.team?.members ?? []).filter((m) => !m.me).map((m) => m.name).slice(0, 9);
    if (!names.length) return "팀원이 없어요.";
    try {
      const r: { ok: boolean; error?: string; sent?: number } = await socket.current!.timeout(6000).emitWithAck("summon:cave", names);
      return r.ok ? `📣 팀원 ${r.sent}명을 불렀어요. 수락하면 동굴로 와요` : r.error ?? "부르지 못했어요.";
    } catch { return "연결하지 못했어요. 잠시 뒤 다시 해 주세요."; }
  }
  function callTeam() {
    if (!mates.length) return tell("지금 마을에 있는 팀원이 없어요.");
    socket.current?.emit("summon:team", mates.map((p) => p.pid).slice(0, 9), (r: { ok: boolean; error?: string; sent?: number }) =>
      tell(r.ok ? `📣 팀원 ${r.sent}명을 불렀어요. 수락하면 작전본부로 와요` : r.error ?? "부르지 못했어요."));
  }
  // 판타지 모험대에 있는 동안 팀원이 판을 시작하면 내 화면에도 창이 열린다(4초마다 확인).
  // 앉은 사람만 6초마다 보던 것을 바꿈(2026-12-14 사용자 「텔레파시 창이 팀원한테 안뜨나본데」 — 모이는 시간이 15초뿐이라 서 있거나 늦으면 못 봤다)
  const telepathyOpen = !!telepathy;
  useEffect(() => {
    if (!inFantasyTeam || telepathyOpen) return;
    let alive = true;
    const poll = window.setInterval(() => {
      telepathyRequest("state").then((state) => { if (alive) popTelepathy(state); }).catch(() => {});
    }, 4000);
    return () => { alive = false; window.clearInterval(poll); };
  }, [inFantasyTeam, telepathyOpen, popTelepathy]);
  async function openTelepathy() {
    try { const state = await telepathyRequest("state"); if (state.team) { telepathySkip.current = null; setTelepathy(state); } else tell("팀에 들어가면 팀 텔레파시를 할 수 있어요."); }
    catch (e) { tell(e instanceof Error ? e.message : "텔레파시에 연결하지 못했어요."); }
  }
  const myPlace = mine ? place : "";
  const talker = ALL_NPCS.find((n) => n.id === talk?.id);
  useChatWidth(dock, chatForm, `${logOpen}${!!talker}${simple}${dockOpen}${!!whisperTo}`);
  // 대화창은 말 거는 동안(talker) 잠깐 빠졌다가 다시 붙는다. 다시 붙을 때도 맨 아래(최근 말)로 내린다(2026-12-12 「퀴즈를 누르면 채팅창이 가장 위로 올라가있는 문제」)
  const logShown = logOpen && !talker;
  useEffect(() => { const l = logList.current; if (l) l.scrollTop = l.scrollHeight; }, [lines, logShown]);
  const closeNpc = ALL_NPCS.find((n) => n.id === close);
  const quest = current && QUESTS[current];
  const quiet = myPlace === "강의 도서관" || myPlace === "집중 자습관";
  // 오피스 팀플 구역: 같은 구역 사람에게만 말이 보인다
  // 걸을 때마다 바뀌는 위치(place, 0.25초마다)로 정한다. people의 내 위치는 앉거나 들어올 때만 바뀌어 이전 팀에 남았다(2026-12-02 사용자 신고)
  const myZone = where === "office" && place.startsWith("오피스 ") ? place.slice(4) : null;
  /** 미니맵(존마다 바탕이 바뀐다): 지금 존에 있는 사람만, 꼬마 AI는 마을에서만 */
  const readMap = () => ({
    me: live.current.get(me.current) ?? null,
    people: [...live.current.values()].filter((p) => p.pid !== me.current && (p.place ?? "village") === whereRef.current),
    bot: whereRef.current === "village" ? bot.current : null,
  });
  const mapCtx = { playing: !!screen?.state.now, art: village, teams, houses: houseBoard?.houses ?? [] };
  const previewGrade = useSyncExternalStore(noSub, readPreview, () => 0);
  const cardOf = card ? people.find((p) => p.pid === card) ?? null : null;
  /** 지금 서 있는 팀 구역(팀 이름을 바꿀 수 있는 곳) */
  // 숨바꼭질(GAME-189): 숨기·찾기 동안 아직 안 들킨 사람의 이름표를 가린다(본인 화면에서는 보인다)
  const hiddenNames = new Set(hide && hide.phase !== "gather" ? hide.hiders : []);
  const hideSeeker = hide && hide.phase !== "gather" ? hide.seeker : null;
  // 숨는 사람은 펫·날개·정령·가호까지 가린다(GAME-196, 2026-12-16 사용자 「숨는 사람들은 펫같은것도 다 숨겨줘야」). 화면에서만 가리고 실제 상태는 그대로
  const veil = (p: Person): Person => hiddenNames.has(p.pid) ? { ...p, pet: "", wing: undefined, fly: false, buffs: undefined, spirit: null } : p;
  /** 스텔라의 무대 조명에 걸린 사람은 잠깐 춤추는 모습으로 보인다 */
  // 가온의 왈츠는 쓴 사람과 걸린 사람이 함께 춘다
  const dancers = new Set(skillFx.filter((x) => ((x.kind === "spotlight" || x.kind === "beat") && !x.from) || x.kind === "waltz").map((x) => x.pid));
  const shown = people.map(veil).map((p) => (dancers.has(p.pid) && !p.dance ? { ...p, dance: true } : p));
  /** 스킬 동작을 하는 중이고 그 옷의 동작 그림이 있으면 그 동작. 타거나 앉아 있어도 일어나서 한다 */
  const castOf = (p: Person) => (looks[lookOf(p)]?.skill && !p.focus ? casts[p.pid] : undefined);
  /** 스킬 때문에 눈에 씌운 것(하트 눈, 선글라스) */
  const eyesFx = (pid: string) => { const x = skillFx.find((v) => v.pid === pid && wearsFx(v.kind, v.from)); return x && EYES_OF[x.kind]; };
  /** 스킬에 걸려 몸 색이나 움직임이 바뀐 것. 여러 개면 마지막에 걸린 것 */
  const bodyFx = (pid: string) => skillFx.findLast((x) => x.pid === pid && !x.from && BODY_FX.includes(x.kind));
  /** 절: 옆모습을 허리에서 접어 휘가 있는 쪽으로 숙인다. 앉거나 타거나 날고 있으면 그 자리에서 일어나 숙인다(2026-12-30 사용자 「인사가 아니라 몸이 늘어나는데」). 집중하는 사람은 말풍선만 */
  const bowOf = (p: Person) => { const x = bodyFx(p.pid); return x?.kind === "bow" && looks[lookOf(p)]?.walk && !p.focus && !castOf(p) ? x : undefined; };
  /** 타거나 날면서 추는 춤(2026-12-30 사용자 「날때랑 타있을때도 … 왜 춤 안춰짐?」): 안장 위나 공중에서 춤 그림을 보인다. 움직이면 서버가 멈춘다 */
  const airDance = (p: Person) => (p.dance && !p.sit && !p.focus && !castOf(p) && (wingFlying(p) || (!p.walk && (parsePetTag(p.pet)?.stage ?? 0) >= ADULT_STAGE && !!looks[lookOf(p)]?.sit)) ? looks[lookOf(p)]?.dance : undefined);
  const hideMine = !!hide?.players.includes(meId);
  useBackGuard(hideMine || !!drawView.v?.players.some((p) => p.pid === meId), () => tell("게임 중이라 뒤로 가기를 막았어요. 마을을 나가려면 「나가기」를 눌러 주세요."));
  /** 모집 중에 보여 줄 참가자 이름. 마을 전체에서 찾는다(다른 존에서 참가할 수 있다) */
  const hideNames = hide?.phase === "gather" ? hide.players.map((pid) => ({ pid, name: people.find((p) => p.pid === pid)?.name ?? "" })).filter((p) => p.name) : [];
  useEffect(() => { hidingRef.current = hide && hide.phase !== "gather" ? hide.players : []; }, [hide]);
  /** 숨바꼭질을 하는 존과 그 이름(2026-12-30 사용자 「모집한 사람이 있는 존에서 시작하게」) */
  const hideHere = !!hide && where === (hide.zone ?? "village"), hideZoneName = ZONES.find((z) => z.id === (hide?.zone ?? "village"))?.label ?? "마을";
  const hideLeft = hide ? Math.max(0, Math.ceil((hide.until - (nowMs || Date.now())) / 1000)) : 0;
  // 시간을 재며 겨루는 중에는 큰 알림을 띄우지 않고 기다렸다가 끝나면 띄운다(GAME-291)
  const playing = !!duel || teamDuelAuto || !!telepathy || !!cave || (hideMine && hide?.phase !== "gather") || (!!drawView.v && drawView.v.phase !== "gather" && drawView.v.players.some((x) => x.pid === meId));
  useEffect(() => { playingRef.current = playing; }, [playing]);
  const hideAsk = hide?.phase === "gather" && !hideMine && !hideCallOff && !playing && !mine?.focus;
  const hideAct = (event: "hide:open" | "hide:join" | "hide:leave") => {
    if (event !== "hide:leave") { keys.current.clear(); target.current = null; setHideHome(null); }
    socket.current?.emit(event, (r: { ok: boolean; error?: string }) => { if (!r.ok) tell(r.error ?? "지금은 할 수 없어요."); });
  };
  const stallAsk = where === "golmok" || where === "village" || guideOpen;
  /** 이번 주 신청을 받는 중(월~목)이고 아직 안 냈으면 위쪽에 알린다 */
  const applyTill = stalls?.applyWeek ? stallDay(stalls.applyWeek, -1) : null;
  /** 천막 세 자리가 다 찼으면 마감(GAME-353) */
  const applyFull = stallFull(stalls), applyLeft = stalls?.left;
  const applyAsk = !!applyTill && !marketDay && !applyFull && !stalls?.applied.some((i) => i.week === stalls.applyWeek && ["wait", "ok", "done"].includes(i.status));
  useEffect(() => { applyRef.current = !!applyTill || (marketDay && goodsOpen()); }, [applyTill, marketDay]);
  /** 입점 알림: 들어올 때 한 번, 그 뒤로는 관리자와 신청이 남아 있는 사람만 2분마다 가볍게 묻는다 */
  const stallWatch = !!accountStatus.read()?.admin || !!stalls?.applied.some((i) => ["wait", "ok"].includes(i.status));
  const stallTold = useRef(new Set<string>());
  useEffect(() => {
    const ask = () => fetch("/api/notices?stall=1", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((d: { keys?: string[] } | null) => {
      const fresh = (d?.keys ?? []).filter((k) => !stallTold.current.has(k));
      for (const k of fresh) { stallTold.current.add(k); const n = personal(k); if (n) tellBig({ icon: n.icon, title: n.title, text: n.body, stall: k }); }
      if (fresh.length) window.dispatchEvent(new Event(NOTICES_CHANGED));
    }).catch(() => {});
    void ask();
    if (!stallWatch) return;
    const t = setInterval(() => { if (document.visibilityState === "visible") void ask(); }, 120_000);
    return () => clearInterval(t);
  }, [stallWatch, tellBig]);
  const stallSeen = (key: string, go: boolean) => {
    setMust((l) => l.slice(1));
    void fetch("/api/notices", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key }) }).then(() => window.dispatchEvent(new Event(NOTICES_CHANGED))).catch(() => {});
    const kind = stallNotice(key);
    if (go && kind === "new") window.open("/admin/stalls", "_blank", "noopener"); else if (go) { keys.current.clear(); setApplyOpen(true); }
  };
  useEffect(() => { if (stallAsk) void askStall({}).then((d) => setStalls(d.board)).catch(() => {}); }, [stallAsk, gmNight]);
  /** 「할 거리」 빨간 숫자(2026-12-22 사용자 「그날 할일이 남아잇으면 할거리에 몇개 남았는지 숫자 빨간색으로」): 지금 있는 존에서 오늘 다 못 한 미션 수
   *  (GAME-300, 2026-12-28 「지금 존만 세기」: 오늘 할 일 판과 같게 마을 미션은 섞지 않는다) */
  const todayLeftCount = (() => {
    if (!studioToday) return 0;
    const z: GuidePlace = todoZone(where);
    const items = ZONE_GUIDE[z] ?? [];
    return items.filter((it) => { const v = it.room ? studioToday[it.room as TodayKey] : undefined; return v && v.done < v.total; }).length;
  })();
  const hideBack = () => { setHideHome(null); keys.current.clear(); target.current = null; socket.current?.timeout(5000).emit("hide:back", (err: Error | null, r?: { ok: boolean; error?: string }) => { if (err || !r?.ok) tell(r?.error ?? "돌아가지 못했어요."); }); };
  const myTeam = OFFICE_ZONES.find((z) => z.name === myZone && z.id.startsWith("team")) ?? null;
  /** 이름 바꾸기 창이 열린 팀 */
  const renameZone = where === "office" && renaming ? OFFICE_ZONES.find((z) => z.id === renaming) ?? null : null;

  return (
    <div className={`${styles.village} village-full`} data-phone={phone || undefined} data-talking={(talker && talk) ? true : undefined} data-song={songShown || undefined} data-log={logOpen && !talker} data-bot={botOn && !mine?.focus} ref={view} onPointerDown={walkTo} data-dusk={where === "village" ? phase : undefined} style={roomHouse(where) ? { background: "#1d1612" } : undefined}>
      <div ref={world} className={styles.world} data-quake={wides.some((x) => x.kind === "quake") || undefined} data-time={phase} data-where={where} data-gmnight={where === "golmok" && gmNight ? true : undefined} style={roomHouse(where) ? { ...ROOM_WORLD, backgroundImage: "none", backgroundColor: "#1d1612" } : { ...sizeOf(where), backgroundImage: where === "creator" && !village.cground ? undefined : `url("${village[where === "office" ? "officeroom" : where === "medieval" ? "mground" : where === "fantasy" ? "fground" : where === "creator" ? "cground" : where === "golmok" ? (gmNight ? "gmnground" : "gmground") : where === "cosmos" ? "csground" : "ground-grass"]}")`, backgroundColor: where === "creator" ? "#3b3531" : undefined, backgroundSize: where !== "village" ? "100% 100%" : undefined }}>
        {roomHouse(where) && (() => {
          // 집 안(GAME-212): 바닥 · 뒷벽 무늬를 이어 깔고 등급만큼 넓힌다. 현관 깔개(아래 가운데)를 기준으로 넓어진다
          const h = roomHouse(where)!, g = houseBoard?.houses.find((x) => x.id === h.id)?.grade ?? 1, f = roomFloor(g), old = roomArt(h.style), w = f.right - f.left;
          // 바닥 · 벽지(2026-12-18 사용자 「바닥이 너무 정신사나워서 가구가 티가 안남」): 기본은 잔잔한 마루와 크림 벽, 0번은 그 집의 옛 무늬
          const art = { mat: old.mat, floor: decor?.floor === 0 ? old.floor : skinSrc("floor", decor?.floor ?? 1), wall: decor?.wall === 0 ? old.wall : skinSrc("wall", decor?.wall ?? 1) };
          return <>
            <div aria-hidden="true" style={{ position: "absolute", left: f.left - ROOM_EDGE, top: f.top - ROOM_WALL - ROOM_EDGE, width: w + ROOM_EDGE * 2, height: f.bottom - f.top + ROOM_WALL + ROOM_EDGE * 2, background: ROOM_TRIM[h.style], borderRadius: 14, boxShadow: "0 0 0 4px rgba(0,0,0,.35), 0 30px 80px rgba(0,0,0,.55)" }} />
            <div aria-hidden="true" style={{ position: "absolute", left: f.left, top: f.top - ROOM_WALL, width: w, height: ROOM_WALL, backgroundImage: `url("${art.wall}")`, backgroundSize: `auto ${ROOM_WALL}px`, backgroundRepeat: "repeat-x", backgroundPosition: "center top" }} />
            <div aria-hidden="true" style={{ position: "absolute", left: f.left, top: f.top, width: w, height: f.bottom - f.top, backgroundImage: `linear-gradient(180deg, rgba(40,22,10,.38), rgba(40,22,10,0) 46px), url("${art.floor}")`, backgroundSize: "100% 100%, 640px 640px", backgroundRepeat: "no-repeat, repeat", backgroundPosition: "center top, center bottom" }} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={art.mat} alt="" draggable={false} style={{ position: "absolute", left: ROOM_DOOR.x - 115, top: ROOM_DOOR.y - 55, width: 230, maxWidth: "none", pointerEvents: "none" }} />
            <RoomSplitWalls grade={g} wall={art.wall} trim={ROOM_TRIM[h.style]} />
            {decor && <RoomFurniture decor={decor} art={village} edit={decorOn} picked={decorPick} onPick={setDecorPick} onMove={moveFurniture}
              yard={houseBoard?.houses.find((x) => x.id === decor.house)?.yard ?? []}
              onCall={decor.mine && !decor.model ? (id) => { keys.current.clear(); target.current = null; setPetCall(id); } : undefined} />}
          </>;
        })()}
        {where === "village" && <>
        {GROUND.map((g, i) => <div key={`edge${i}`} className={styles.edge} data-kind={g.kind} style={{ left: g.left, top: g.top, width: g.right - g.left, height: g.bottom - g.top }} />)}
        {GROUND.map((g, i) => <div key={i} className={styles.ground} data-kind={g.kind} style={{ left: g.left, top: g.top, width: g.right - g.left, height: g.bottom - g.top, backgroundImage: `url("${village[`ground-${g.kind}`]}")`, ...(g.kind === "stone" && VILLAGE_ART["ground-stone"] && { backgroundSize: 430, backgroundPosition: `${-g.left}px ${-g.top}px` }) }} />)}
        {/* 분수 둘레 바닥 무늬(GAME-359) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {village.medal && <img src={village.medal} alt="" draggable={false} style={{ position: "absolute", left: FOUNTAIN.x - 480, top: FOUNTAIN.y - 375, width: 960, maxWidth: "none", pointerEvents: "none" }} />}
        </>}
        {/* 금, 토, 일에는 같은 자리에 야시장 팻말(GAME-338, 2026-12-30 사용자 「금~일에는 6시에 야시장 오픈된다는 팻말로 넣어주면 될듯 잘보이게」). 열린 동안 누르면 바로 간다 */}
        {where === "village" && marketDay && goodsOpen() && <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.prop} src={village.booth ?? `/space/golmok/${gmNight || phase === "night" ? "night" : "day"}/gm-stall-red.webp`} alt="" draggable={false} style={{ left: APPLY_STAND.x - 150, top: APPLY_STAND.y - 330, width: 300, height: "auto", zIndex: APPLY_STAND.y }} data-click title={marketDay ? "야시장" : "야시장 입점 신청"} onPointerDown={(e) => e.stopPropagation()} onClick={() => { keys.current.clear(); target.current = null; if (marketDay) marketSign(); else setApplyOpen(true); }} />
          <button type="button" className={`${styles.stallSign} ${styles.applySign}`} data-far="" data-main="" data-wool={village.booth ? "" : undefined} data-market={gmNight ? "open" : "soon"} tabIndex={-1} style={{ left: APPLY_STAND.x, top: APPLY_STAND.y - 132 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => { keys.current.clear(); target.current = null; marketSign(); }}>{gmNight ? <><b>야시장 열렸어요!</b><em>눌러서 바로 가기</em><small>오늘 자정까지, 누구나</small></> : <><b>🏮 야시장</b><em>{nightMarketNext()} 오픈!</em><small>자정까지, 누구나 갈 수 있어요</small></>}</button>
        </>}
        {where === "village" && applyTill && !marketDay && <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.prop} src={village.booth ?? `/space/golmok/${phase === "night" ? "night" : "day"}/gm-stall-red.webp`} alt="" draggable={false} style={{ left: APPLY_STAND.x - 150, top: APPLY_STAND.y - 330, width: 300, height: "auto", zIndex: APPLY_STAND.y }} data-click title={marketDay ? "야시장" : "야시장 입점 신청"} onPointerDown={(e) => e.stopPropagation()} onClick={() => { keys.current.clear(); target.current = null; if (marketDay) marketSign(); else setApplyOpen(true); }} />
          <button type="button" className={`${styles.stallSign} ${styles.applySign}`} data-far="" data-main="" data-wool={village.booth ? "" : undefined} data-apply="" data-full={applyFull || undefined} tabIndex={-1} style={{ left: APPLY_STAND.x, top: APPLY_STAND.y - 132 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => { keys.current.clear(); target.current = null; setApplyOpen(true); }}>{applyFull ? <><b>신청 마감</b><em>세 자리가 다 찼어요</em><small>다음 신청 {stallNext(stalls!.applyWeek!)}부터</small></> : <><b>입점 신청</b>{applyLeft !== undefined && <em>남은 자리 {applyLeft}</em>}<small>옷, 탈것, 꾸미기 팔기, {applyTill}까지</small></>}</button>
        </>}
        {where === "office" && <OfficeDecor rug={village.orug} />}
        {/* 중세 왕국 구역 이름(GAME-81): 야외라 대화는 왕국 전체에 들리고, 이름만 보여 준다 */}
        {/* 크리에이터 스튜디오(GAME-215): 지도 그림이 생기기 전까지 방마다 색 바닥 · 이름 · 간판 */}
        {where === "golmok" && (gmNight ? <NeonGlow /> : lights && lights.lit > 0 && <LampLights lit={lights.lit} />)}
        {/* 천막 안내(GAME-304): 옷 노점(분홍)은 낮에 여는 때를 알리고, 아직 파는 것이 없는 천막에는 늘 「오픈 준비 중」 */}
        {where === "golmok" && GOLMOK.props.filter((p) => p.kind.startsWith("gm-stall")).map((p) => {
          const id = (Object.keys(NIGHT_STALLS) as NightStallId[]).find((k) => NIGHT_STALLS[k].kind === p.kind);
          if (!goodsOpen() && id !== "clothes") return <span key={p.kind} className={styles.stallSign} style={{ left: p.x, top: p.y - 128 }}>오픈 준비 중</span>;
          const shop = id ? null : stalls?.stalls.find((s) => s.slot === STUDENT_STALLS.indexOf(p.kind) + 1);
          if (shop) return <Fragment key={p.kind}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {shop.pieces.map((g, n) => g.image && <img key={g.id} className={styles.stallGood} src={g.image} alt="" aria-hidden="true" draggable={false} style={{ left: p.x + (n - 1) * 66, top: p.y - 104, width: 62, height: 84, objectFit: "contain", zIndex: Math.round(p.y) + 1 }} />)}
            <button type="button" className={styles.stallSign} data-main="" data-brand={shop.brand.length > 7 ? "long" : ""} tabIndex={-1} style={{ left: p.x, top: p.y - 226 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => { keys.current.clear(); target.current = null; setStallOpen(shop.id); }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <b>{shop.logoImage ? <img src={shop.logoImage} alt="" /> : "🐾"}{shop.brand}</b><small>{gmNight ? `예약받는 중, ${stallPrice(shop.pieces)}` : "오픈 준비 중"}</small></button>
          </Fragment>;
          if (!id) return <button key={p.kind} type="button" className={styles.stallSign} data-main="" data-apply="" tabIndex={-1} style={{ left: p.x, top: p.y - 132 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => { keys.current.clear(); target.current = null; setApplyOpen(true); }}><b>입점 신청</b><small>내 물건 팔기, 눌러 보기</small></button>;
          const open = () => { keys.current.clear(); target.current = null; setNightOpen(id); };
          return gmNight
            ? <Fragment key={p.kind}>
                {id !== "clothes" && STALL_GOODS[id].map((g) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={g.src} className={styles.stallGood} src={g.src} alt="" aria-hidden="true" draggable={false} style={{ left: p.x + g.dx, top: p.y - (id === "ride" ? 102 : 116), width: g.w, zIndex: Math.round(p.y) + 1 }} />
                ))}
                <button type="button" className={styles.mailLabel} tabIndex={-1} style={{ left: p.x, top: NIGHT_STALLS[id].y - 330 }} onPointerDown={(e) => e.stopPropagation()} onClick={open}>{NIGHT_STALLS[id].label}</button>
              </Fragment>
            : <button key={p.kind} type="button" className={styles.stallSign} data-main="" tabIndex={-1} style={{ left: p.x, top: p.y - 126 }} onPointerDown={(e) => e.stopPropagation()} onClick={open}><b>{NIGHT_STALLS[id].day}</b>오픈 준비 중<small>{NIGHT_HOURS}</small></button>;
        })}
        {/* 손수레 자리의 판매 랭킹 게시판(GAME-356) */}
        {where === "golmok" && GOLMOK.props.filter((p) => p.kind === "gm-rank").map((p) => <button key="rank-label" type="button" className={styles.mailLabel} tabIndex={-1} style={{ left: p.x, top: p.y - p.h - 14 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => { keys.current.clear(); target.current = null; setRankOpen(true); }}>🏆 야시장 판매 랭킹</button>)}
        {/* 로아의 시장실(GAME-360) */}
        {where === "golmok" && <button type="button" className={styles.mailLabel} tabIndex={-1} style={{ left: GOLMOK_TOYS.gacha.x, top: GOLMOK_TOYS.gacha.y - 335 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => { keys.current.clear(); target.current = null; setToy("gacha"); }}>🔮 SQL 빈칸 뽑기</button>}
        {where === "golmok" && <button type="button" className={styles.mailLabel} tabIndex={-1} style={{ left: HALL_AT.x, top: HALL_AT.y - 170 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => { keys.current.clear(); target.current = null; setHallOpen(true); }}>🏛️ 로아의 시장실{lights && ` 🏮 ${lights.lit}/${lights.lamps}`}</button>}
        {/* 탈것이 지나간 흔적(GAME-307) */}
        <RideTrails people={() => live.current} place={where} />
        {/* 오늘 남은 퀴즈 표시는 가게가 아니라 그 가게 꼬마 머리 위에만(GAME-301, 2026-12-29 사용자 「같은 퀴즈면 집에 있는 퀴즈표시는 빼야지」) */}
        {where === "golmok" && (Object.keys(GOLMOK_SHOPS) as GolmokShopId[]).map((k) => <button key={`gs${k}`} type="button" className={styles.mailLabel} tabIndex={-1} style={{ left: GOLMOK_SHOPS[k].x, top: GOLMOK_SHOPS[k].y - 150 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => { keys.current.clear(); target.current = null; setGmShop(k); }}>{GOLMOK_SHOPS[k].label}</button>)}
        {where === "creator" && <StudioStaff art={village} />}
        {/* 골목 가는 문: 스튜디오 오른쪽 끝에 골목 아치를 세운다(2026-12-29 사용자 「문 없는데 크리에이터스튜디오에?」) */}
        {where === "creator" && golmokOn && <img className={styles.prop} src="/space/golmok/day/gm-archl.webp" alt="" draggable={false} style={{ left: GOLMOK_DOOR.x - 210, top: GOLMOK_DOOR.y - 567, width: 420, height: 717, zIndex: GOLMOK_DOOR.y + 150, transform: "scaleX(-1)", pointerEvents: "none" }} />}
        {where === "creator" && golmokOn && <button type="button" className={`${styles.mailLabel} ${styles.doorLabel}`} tabIndex={-1} style={{ left: GOLMOK_DOOR.x - 120, top: GOLMOK_DOOR.y - 40, zIndex: 9000 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => goDoor("golmok")}>🏮 골목 마을</button>}
        {/* 우주 연구소(GAME-350): 만드는 동안 관리자에게만 */}
        {where === "golmok" && cosmosOn && <button type="button" className={`${styles.mailLabel} ${styles.doorLabel}`} tabIndex={-1} style={{ left: COSMOS_DOOR.x - 60, top: COSMOS_DOOR.y - 60, zIndex: 9000 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => goDoor("cosmos")}>🚀 우주 연구소</button>}
        {where === "cosmos" && COSMOS_SPOTS.map((s) => <span key={s.id} className={styles.mailLabel} style={{ left: s.x, top: s.y - 150 }}>{s.label}</span>)}
        {where === "cosmos" && <button type="button" className={`${styles.mailLabel} ${styles.doorLabel}`} tabIndex={-1} style={{ left: COSMOS_EXIT.x, top: COSMOS_EXIT.y - 190, zIndex: 9000 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => goDoor("out")}>🏮 골목 마을로</button>}
        {where === "creator" && (() => { const g = CREATOR.props.find((p) => p.kind === "cr-gallery"); return g ? <GalleryWall prop={g} version={galleryVer + guestVer} onOpen={() => setStudioOpen("aigallery")} /> : null; })()}
        {where === "creator" && people.filter((p) => p.place === "creator" && p.sit && onAirSeat(p) && !muted.has(p.name)).map((p) => <OnAirBubble key={`onair${p.pid}`} x={p.x} y={p.y - 250} nickname={p.name} mine={p.pid === meId} text={p.onair} onSend={(t, cb) => socket.current?.emit("onair", t, (r?: { ok: boolean; error?: string }) => cb(r?.ok ? "" : r?.error ?? "알리지 못했어요."))} />)}
        {/* PD 책상: 그림 한 장에 의자가 들어 있어, 앉은 사람이 의자 앞 · 책상 앞판 뒤에 오도록 앞판(위 36% 아래)만 한 번 더 그린다(2026-12-22 「이 의자는 왜 못 앉아?」) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {where === "creator" && (() => { const g = CREATOR.props.find((p) => p.kind === "cr-pddesk"); return g && village["cr-pddesk"] ? <img className={styles.prop} src={village["cr-pddesk"]} alt="" draggable={false} aria-hidden="true" style={{ left: g.x - g.w / 2, top: g.y - g.h, width: g.w, height: g.h, zIndex: Math.round(g.y), clipPath: "inset(36% 0 0 0)", pointerEvents: "none" }} /> : null; })()}
        {where === "creator" && (() => { const g = CREATOR.props.find((p) => p.kind === "cr-screen"); return g ? <ChannelBoard prop={g} version={todayVer} onOpen={() => setStudioOpen("channel")} /> : null; })()}
        {where === "creator" && CREATOR_ZONES.map((z) => <div key={`cz${z.id}`} className={styles.studioRoom} data-open={z.open || undefined} data-plain={village.cground ? undefined : true} aria-hidden="true" style={{ left: z.left, top: z.top, width: z.right - z.left, height: z.bottom - z.top, background: village.cground ? undefined : z.tint }} />)}
        {/* 방 이름표는 소품 위 칸에(2026-12-18 사용자 「옮겨줘」: 새 입구 아치 · 장비 선반이 「스튜디오 입구」 · 「촬영 세트장」 표지판을 가렸다) */}
        {where === "creator" && CREATOR_ZONES.map((z) => <div key={`ct${z.id}`} className={styles.studioTag} data-open={z.open || undefined} aria-hidden="true" style={{ left: z.left + 38, top: z.top + 32 }}><b>{z.icon} {z.name}</b>{!z.open && <small>촬영 준비 중</small>}{z.id === "stage" && <small>7번 춤: 같이 추면 조명이 켜져요</small>}</div>)}
        {where === "creator" && (() => {
          // 무대 조명(GAME-243): 무대 바닥에서 춤추는 사람 수만큼. 그림과 같은 자리 · 같은 깊이에 겹친다
          const st = CREATOR.props.find((p) => p.kind === "cr-stage2");
          if (!st) return null;
          const n = people.filter((p) => p.dance && !p.sit && !p.focus && p.x >= STAGE_FLOOR.left && p.x <= STAGE_FLOOR.right && p.y >= STAGE_FLOOR.top && p.y <= STAGE_FLOOR.bottom).length;
          const { lit, party } = stageLights(n);
          return (
            <div className={styles.stageLights} data-party={party || undefined} aria-hidden="true" style={{ left: st.x - st.w / 2, top: st.y - st.h, width: st.w, height: st.h, zIndex: STAGE_DEPTH }}>
              {[27.9, 42.7, 57.8, 72.6].map((x, k) => <i key={k} data-on={k < lit || undefined} style={{ left: `${x}%`, animationDelay: `${-k * 0.6}s` }}><b /></i>)}
              {party && Array.from({ length: 14 }, (_, k) => <s key={k} style={{ left: `${12 + ((k * 37) % 76)}%`, animationDelay: `${-(k * 0.29) % 2.2}s` }} />)}
            </div>
          );
        })()}
        {where === "creator" && (Object.keys(CREATOR_STANDS) as CreatorStand[]).map((k) => <button key={`cs${k}`} type="button" className={styles.mailLabel} tabIndex={-1} style={{ left: CREATOR_STANDS[k].x, top: CREATOR_STANDS[k].y - 120 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => { keys.current.clear(); target.current = null; setStudioOpen(k); }}>{CREATOR_STANDS[k].label}{leftLabel(studioToday, k) && <span className={styles.todayLeft} title={`오늘 아직 남은 문제 ${leftLabel(studioToday, k)}`}>퀴즈 <b>?</b></span>}</button>)}
        {where === "fantasy" && FANTASY_ZONES.map((z) => <span key={`fz${z.id}`} className={styles.zoneTag} data-on={place === `판타지 모험대 ${z.name}` || undefined} style={{ left: z.left + 14, top: z.top + 10 }}>{z.name}</span>)}
        {/* 중세 왕국 아래 가운데(왕좌의 뜰 뒤) 판타지로 가는 나무 아치 */}
        {where === "fantasy" && <button type="button" className={styles.mailLabel} tabIndex={-1} style={{ left: GUILD_BOARD.x, top: GUILD_BOARD.y - 326 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => { keys.current.clear(); target.current = null; setQuestOpen(true); }}>📜 의뢰 게시판</button>}
        {where === "medieval" && fantasyOn && <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.prop} data-kind="treearch" data-click title="판타지 모험대 가기" src={village.treearch} alt="" draggable={false} style={{ left: FANTASY_DOOR.x - 220, top: FANTASY_DOOR.y + 90 - 361, width: 440, height: 361, zIndex: FANTASY_DOOR.y + 90 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => goDoor("fantasy")} />
          <button type="button" className={`${styles.mailLabel} ${styles.doorLabel}`} tabIndex={-1} style={{ left: FANTASY_DOOR.x, top: FANTASY_DOOR.y - 300 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => goDoor("fantasy")}>🗺️ 판타지 모험대</button>
        </>}
        {where === "medieval" && MEDIEVAL_ZONES.map((z) => <span key={`mz${z.id}`} className={styles.zoneTag} data-on={place === `중세 왕국 ${z.name}` || undefined} style={{ left: z.left + 14, top: z.top + 10 }}>{z.name}</span>)}
        {/* OX 퀴즈존(GAME-84): 왕좌 앞 광장 바닥의 O·X 구역 */}
        {where === "medieval" && (["O", "X"] as const).map((k) => { const z = OX_ZONES[k]; return <div key={`ox${k}`} className={styles.oxZone} data-side={k} data-live={!!ox || undefined} aria-hidden="true" style={{ left: z.left, top: z.top, width: z.right - z.left, height: z.bottom - z.top }}><b>{k}</b></div>; })}
        {/* 구역 이름표는 가로등·가구보다 위에 따로 그린다(2026-12-04 사용자 「ox 퀴즈존 지역 이름도 가려졌다」) */}
        {where === "medieval" && <span className={styles.oxTag} aria-hidden="true" style={{ left: (OX_ZONES.O.left + OX_ZONES.O.right) / 2, top: OX_ZONES.O.top - 58 }}>OX 퀴즈존</span>}
        {where === "office" && OFFICE_ZONES.map((z) => <div key={z.id} className={styles.zone} data-on={myZone === z.name || undefined} data-locked={!!locks[z.id] || undefined} style={{ left: z.left, top: z.top, width: z.right - z.left, height: z.bottom - z.top }} />)}
        {/* 팀 이름표는 가구·파티션보다 위에 그린다(2026-12-02 사용자 신고 「몇 팀인지 가려져서 안 보여」) */}
        {where === "office" && OFFICE_ZONES.filter((z) => z.id === nearTag).map((z) => <button key={`hint${z.id}`} type="button" className={styles.tagHint} style={{ left: z.left + 14, top: z.top + 64 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => setRenaming(z.id)}><kbd>E</kbd> {z.name} 이름 바꾸기</button>)}
          {/* 조별 퀴즈 벽 리더보드(GAME-284): 판이 열려 있는 동안 대표 자리 오른쪽 벽에 */}
          {where === "office" && tquiz && <TeamQuizBoard quiz={tquiz} names={teams} />}
          {where === "office" && playCode && !tquiz && <OfficeWall code={playCode} />}
          {/* 「내 과정」 게시판(GAME-285): 오른쪽 책장 위 벽 코르크판. 누르거나 가까이서 E */}
          {where === "office" && (
            <button type="button" className={courseBoardStyles.board} aria-label="내 과정 게시판 열기" style={{ left: OFFICE_COURSE_BOARD.x - OFFICE_COURSE_BOARD.width / 2, top: OFFICE_COURSE_BOARD.y - OFFICE_COURSE_BOARD.height, width: OFFICE_COURSE_BOARD.width, height: OFFICE_COURSE_BOARD.height, zIndex: OFFICE_COURSE_BOARD.y }} onPointerDown={(e) => e.stopPropagation()} onClick={() => { keys.current.clear(); target.current = null; setCourseBoardOpen(true); }}>
              <span className={courseBoardStyles.boardTitle}>📌 내 과정</span>
              <span className={courseBoardStyles.notes} aria-hidden="true"><span className={courseBoardStyles.note} /><span className={courseBoardStyles.note} /><span className={courseBoardStyles.note} /></span>
            </button>
          )}
          {where === "office" && OFFICE_ZONES.map((z) => <span key={`tag${z.id}`} className={styles.zoneTag} data-on={myZone === z.name || undefined} style={{ left: z.left + 14, top: z.top + 10 }}>{locks[z.id] && "🔒 "}{z.name}{teams[z.id] && <small>, {teams[z.id]}</small>}{callZones[z.id] && <small>, 📞 {callZones[z.id].n}명 통화 중{callZones[z.id].screen && " 🖥️"}</small>}</span>)}
        {traces.filter((trace) => trace.place === where && trace.expiresAt > nowMs).map((trace) => (
          <SpiritTraceMarker key={trace.id} trace={trace} now={nowMs} selected={selectedTrace === trace.id}
            onSelect={() => { keys.current.clear(); target.current = null; setSelectedTrace((id) => id === trace.id ? null : trace.id); }}
            onClose={() => setSelectedTrace(null)} />
        ))}
        {traceReactions.filter((reaction) => reaction.place === where && reaction.until > nowMs).map((reaction) => <SpiritTraceFeedback key={reaction.key} reaction={reaction} />)}
        {mapOf(where).props.map((p, i) => HOUSE_KINDS.has(p.kind) && houseAt(where, p.kind, p.x, p.y) ? (
          // 분양 집(GAME-211): 오두막 · 풍차 자리에 등급 그림을 그린다. 입주 정보는 house_state(60초마다 다시 읽음)에서 온다
          <HouseView key={i} house={houseAt(where, p.kind, p.x, p.y)!} state={housePreview(previewGrade) ?? houseStateOf(houseBoard, houseAt(where, p.kind, p.x, p.y)!.id, village)}
            onOpen={(door) => { const h = houseAt(where, p.kind, p.x, p.y)!; keys.current.clear(); target.current = null; if (door) enterByDoor(h); else setHouseOpen(h); }} />
        ) : p.kind === "gate" ? (
          // 출입 게이트: 같은 그림을 기둥 둘·유리문 둘로 잘라 그리고, 가까이 오면 유리문이 기둥 뒤로 밀려 열린다
          <div key={i} className={styles.gate} data-open={gateOpen || undefined} style={{ left: p.x - p.w / 2, top: p.y - p.h, width: p.w, height: p.h, zIndex: Math.round(p.y) }}>
            {(["glassL", "glassR", "postL", "postR"] as const).map((part) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={part} data-part={part} src={village[p.kind]} alt="" draggable={false} />
            ))}
          </div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} className={styles.prop} data-far="" data-kind={p.kind} src={p.kind === "racecourse" ? "/space/racecourse.webp" : village[where === "golmok" ? golmokKind(p.kind, gmNight) : p.kind]} alt="" draggable={false} style={{ left: p.x - p.w / 2, top: p.y - p.h, width: p.w, height: p.h, zIndex: p.kind === "mat" || p.kind === "gm-mat" || p.kind === "pond" ? 1 : p.kind === "cr-stage2" ? STAGE_DEPTH : p.kind === "cr-pddesk" ? Math.round(p.y) - PDDESK_BACK : Math.round(p.y) }}
            // 이름표가 있는 것은 그림을 눌러도 열린다(우편함·선물상자·도서관·라이브 강의실, 2026-12-02 사용자 요청)
            {...(() => { const open = propOpen(p); return open ? { "data-click": true, title: open.title, onPointerDown: (e: React.PointerEvent) => e.stopPropagation(), onClick: () => { keys.current.clear(); target.current = null; open.go(); } } : {}; })()} />
        ))}
        {where === "fantasy" && FANTASY.props.filter((p) => p.kind === "fshop").map((p) => (
          <div key="wing-shop" className={styles.wingShopDisplay} style={{ left: p.x, top: p.y - p.h - 18, zIndex: Math.round(p.y) + 1 }}>
            <button type="button" className={styles.wingShopSign} onPointerDown={(e) => e.stopPropagation()} onClick={() => { keys.current.clear(); target.current = null; openWingShop(); }}>루루의 날개 상점</button>
            <div className={styles.wingShopSamples} aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {["sun-feather", "firefly", "crescent"].map((id) => <img key={id} src={`/test-wings/${id}-open.webp`} alt="" draggable={false} />)}
            </div>
          </div>
        ))}
        {where === "fantasy" && FANTASY.props.filter((p) => p.kind === "alchemy").map((p) => (
          <span key="spirit-workshop" className={styles.mailLabel} style={{ left: p.x, top: p.y - p.h - 16 }}>정령 공방</span>
        ))}
        {/* 콘텐츠가 있는 곳은 위에 이름표를 단다(GAME-193, 2026-12-15 사용자 「콘텐츠 있는곳은 위에 이름표도 달아줘야지」「빠진곳도 다 넣어줘」). 누르면 E와 같이 열린다 */}
        {where === "fantasy" && GUARDIAN_HOUSE && <button type="button" className={styles.mailLabel} tabIndex={-1} style={{ left: GUARDIAN_HOUSE.x, top: GUARDIAN_HOUSE.y - GUARDIAN_HOUSE.h - 16 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => { keys.current.clear(); target.current = null; openStand("guardian"); }}>🐉 오방신수의 집</button>}
        {where === "fantasy" && FANTASY.props.filter((p) => p.kind === "cave").map((p) => (
          <button key="cave-label" type="button" className={styles.mailLabel} tabIndex={-1} style={{ left: p.x, top: p.y - p.h - 16 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => { keys.current.clear(); target.current = null; openStand("cave"); }}>🕳️ 동굴</button>
        ))}
        {where === "medieval" && ([["nest", "nest", "🥚 용 둥지"], ["stall", "feed", "🧪 시장 노점: 펫 영양제"], ["racecourse", "race", "🐉 드래곤 경마장"], ["rack", "train", "⚔️ 훈련장"]] as const).map(([kind, stand, label]) => MEDIEVAL.props.filter((p) => p.kind === kind).map((p, i) => (
          <button key={`${kind}-label${i}`} type="button" className={styles.mailLabel} tabIndex={-1} style={{ left: p.x, top: p.y - p.h - 16 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => { keys.current.clear(); target.current = null; openStand(stand); }}>{label}</button>
        )))}
        {where === "village" && VILLAGE.props.filter((p) => p.kind === "xmastree").map((p, i) => (
          <div key={`lights${i}`} className={styles.lights} data-far="" data-step="" aria-hidden="true" style={{ left: p.x - p.w / 2, top: p.y - p.h, width: p.w, height: p.h, zIndex: Math.round(p.y) }}>
            <b />
            {BULBS.map(([x, y, color], k) => <i key={k} style={{ left: `${x}%`, top: `${y}%`, color, animationDelay: `${-(k * 0.37) % 2.4}s` }} />)}
          </div>
        ))}
        {/* 모닥불 캠프: 벤치에 앉은 사람이 많을수록 큰 불 그림으로 바꾼다(돌 둘레 가운데·바닥선은 그대로) */}
        {where === "fantasy" && (() => { const n = campfireSitters(people), lv = campfireLevel(n), look = CAMPFIRE_LOOKS[lv], base = CAMPFIRE_LOOKS[0]; return lv > 0 && village[look.file] ? mapOf(where).props.filter((p) => p.kind === "campfire").map((p, i) => { const k = p.w / base.w; return (
          <div key={`fire${i}`} className={styles.fire} aria-hidden="true" style={{ left: p.x - p.w / 2 + (base.cx - look.cx) * k, top: p.y - look.h * (p.h / base.h), width: look.w * k, height: look.h * (p.h / base.h), zIndex: Math.round(p.y) + 1 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={village[look.file]} alt="" draggable={false} />
            <b>🔥 {n}명이 모였어요</b>
          </div>
        ); }) : null; })()}
        <RoseTrail list={roses} />
        {wides.map((x) => <WideGround key={x.id} fx={x} />)}
        {shown.filter((p) => (p.place ?? "village") === where).map((p) => (
          <div key={p.pid} className={styles.person} data-cast={!!castOf(p) || undefined} data-fx={bodyFx(p.pid)?.kind} data-bow={!!bowOf(p) || undefined} data-airdance={!!airDance(p) || undefined} data-vehicle={isVehicle(parsePetTag(p.pet)?.id) ? parsePetTag(p.pet)!.id : undefined} data-hider={hiddenNames.has(p.pid) || undefined} data-me={p.pid === meId} data-ghost={(ghosts[p.pid] ?? 0) > nowMs || undefined} data-ride={(parsePetTag(p.pet)?.stage ?? 0) >= ADULT_STAGE && !!looks[lookOf(p)]?.sit && !p.walk}
            data-fly={(parsePetTag(p.pet)?.stage ?? 0) >= FLY_STAGE && !!looks[lookOf(p)]?.sit && !p.walk && !!p.fly && !!village[flyFile(parsePetTag(p.pet)?.id ?? "")] || undefined}
            data-awake={(() => { const t = parsePetTag(p.pet); return t?.awake && isGuardian(t.id) ? t.awake : undefined; })()}
            data-grade={looks[lookOf(p)]?.grade} style={{ ...petVars(p.pet, village), ...stripOf(p.pet).vars, "--fo": `${(bodyFx(p.pid)?.order ?? 0) * 0.16}s`, "--gd": `${-([...p.pid].reduce((a, c) => a + c.charCodeAt(0), 0) % 80) / 10}s` } as React.CSSProperties} data-sync={stripOf(p.pet).sync} data-dance={!!p.dance && !p.sit && !p.focus && !!looks[lookOf(p)]?.dance} data-bs={!!looks[lookOf(p)]?.backStand} data-sit={!!(p.focus || p.sit) && !!looks[lookOf(p)]?.sit} data-floor={!!(p.focus || p.sit) && !!looks[lookOf(p)]?.floor} data-hit={hits[p.pid] === undefined ? undefined : hits[p.pid] % 2} ref={(el) => { const l = live.current.get(p.pid); if (l) l.el = el; }}>
            <span className={styles.dust} aria-hidden="true"><i /><i /><i /></span>
            {/* 날 때 땅에 남는 그림자(2026-12-09 「그림자라도 넣어서 날고있다는거 티나게」) */}
            <span className={styles.flyShadow} aria-hidden="true" />
            {skillFx.filter((x) => x.pid === p.pid).map((x) => <SkillUnder key={x.id} fx={x} />)}
            {/* 전설 캐릭터(GAME-94): 걸을 때 발밑에 빛 가루. 그림이 아니라 효과라 모든 캐릭터·의상에 같이 붙는다 */}
            {looks[lookOf(p)]?.grade === "전설" && <span className={styles.sparkle} aria-hidden="true"><i /><i /><i /><i /></span>}
            {/* 희귀·전설·유니크(2026-12-07): 걸을 때 캐릭터 뒤로 반짝이가 따라온다 */}
            {looks[lookOf(p)]?.grade && <span className={styles.trail} aria-hidden="true"><i /><i /><i /><i /><i /><i /></span>}
            <button type="button" className={styles.body} data-test-wing-flight={wingFlying(p) || undefined} aria-label={p.name} tabIndex={-1} onClick={() => { if (p.pid === meId) openLook(); else setMenu(menu === p.pid ? null : p.pid); }}>
              <span className={styles.shadow} />
              {bowOf(p) && <span key={bowOf(p)!.id} className={styles.bowing} data-left={bowOf(p)!.left || undefined} aria-hidden="true"><Bend src={looks[lookOf(p)].walk} /></span>}
              {airDance(p) && <span className={styles.airDance} style={{ backgroundImage: `url("${airDance(p)}")` }} aria-hidden="true" />}
              {castOf(p) && <span key={castOf(p)!.id} className={styles.casting} data-left={castOf(p)!.left || undefined} style={{ backgroundImage: `url("${looks[lookOf(p)].skill}")` }} aria-hidden="true" />}
              {isWing(p.wing) && !p.focus && !p.sit && !(isGuardian(parsePetTag(p.pet)?.id) && !p.walk) && (
                <span className={styles.testWing} aria-hidden="true">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className={styles.wingLeft} src={wingImage(p.wing, true)} alt="" draggable={false} />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className={styles.wingRight} src={wingImage(p.wing, true)} alt="" draggable={false} />
                </span>
              )}
              {wingFlying(p) && looks[lookOf(p)] && <>
                {/* 날 때도 얼굴 꾸미기(2026-12-23 사용자 「날고있을때도 꾸미기 보였음 좋겠는데」): 나는 그림이 서 있는 그림이라 서기 자리 그대로, 날개 앞 · 몸 뒤(귀)와 몸 앞 두 층 */}
                <PersonDeco deco={p.deco} stand={looks[lookOf(p)].stand} hasFront={false} hasSit={false} hasFloor={false} hasBackStand={!!(looks[lookOf(p)].backStand ?? looks[lookOf(p)].back)} layer="back" classes={WING_DECO_CLASSES} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={styles.wingFlightPose} src={looks[lookOf(p)].stand} alt="" draggable={false} />
                {/* 날면서 위로 가면 뒷모습(2026-12-14 사용자 「뒷모습도 안 보이고」). 멈춘 뒷모습 → 뒤로 걷기 그림 순서, 둘 다 없으면 정면 그대로 */}
                {(looks[lookOf(p)].backStand ?? looks[lookOf(p)].back) && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className={styles.wingFlightBack} src={looks[lookOf(p)].backStand ?? looks[lookOf(p)].back} alt="" draggable={false} />
                )}
                <PersonDeco deco={p.deco} stand={looks[lookOf(p)].stand} hasFront={false} hasSit={false} hasFloor={false} hasBackStand={!!(looks[lookOf(p)].backStand ?? looks[lookOf(p)].back)} layer="front" classes={WING_DECO_CLASSES} />
                {eyesFx(p.pid) && <PersonDeco deco={eyesFx(p.pid)} stand={looks[lookOf(p)].stand} hasFront={false} hasSit={false} hasFloor={false} hasBackStand={!!(looks[lookOf(p)].backStand ?? looks[lookOf(p)].back)} layer="front" classes={WING_DECO_CLASSES} />}
                {/* 날개로 날 때도 얼굴 낙서(2026-12-30 사용자 「날때도 얼굴에 낙서한거 보이게」) */}
                <PersonDoodle strokes={doodles[p.pid]?.until > Date.now() ? doodles[p.pid].strokes : undefined} stand={looks[lookOf(p)].stand} hasFront={false} hasSit={false} hasFloor={false} classes={WING_DECO_CLASSES} />
              </>}
              {!wingFlying(p) && looks[lookOf(p)] && <>
                {/* 얼굴 꾸미기(GAME-244): 솟은 동물 귀는 그림 뒤, 나머지는 앞. 앞모습(서기 · 앞으로 걷기 · 앉기)에서만 보인다 */}
                <PersonDeco deco={p.deco} stand={looks[lookOf(p)].stand} hasFront={!!looks[lookOf(p)].front} hasSit={!!((p.focus || p.sit) && looks[lookOf(p)].sit)} hasFloor={!!((p.focus || p.sit) && looks[lookOf(p)].floor)} hasRide={(parsePetTag(p.pet)?.stage ?? 0) >= ADULT_STAGE && !!looks[lookOf(p)].sit} sit={looks[lookOf(p)].sit} floor={looks[lookOf(p)].floor} hasBack={!!looks[lookOf(p)].back} hasBackStand={!!looks[lookOf(p)].backStand} layer="back" classes={DECO_CLASSES} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={styles.stand} src={looks[lookOf(p)].stand} alt="" draggable={false} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={styles.walk} src={looks[lookOf(p)].walk} alt="" draggable={false} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={styles.front} src={looks[lookOf(p)].front ?? looks[lookOf(p)].walk} alt="" draggable={false} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={styles.backward} src={looks[lookOf(p)].back ?? looks[lookOf(p)].walk} alt="" draggable={false} />
                {/* 멈춘 뒷모습(GAME-163): 뒤로 걷다 멈추면 정면 대신 뒷모습으로 선다. 그림이 없는 캐릭터는 지금처럼 정면 */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {looks[lookOf(p)].backStand && <img className={styles.backStand} src={looks[lookOf(p)].backStand} alt="" draggable={false} />}
                {/* 춤(GAME-161): 춤추는 사람 것만 받아 온다. 4박자 움직이는 webp */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p.dance && looks[lookOf(p)].dance && <img className={styles.dancing} src={looks[lookOf(p)].dance} alt="" draggable={false} />}
                {/* 앉아서 집중하는 모습 (GAME-44). 앉은 사람 것만 받아 온다 */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {(p.focus || p.sit) && looks[lookOf(p)].sit && <img className={styles.sitting} src={looks[lookOf(p)].sit} alt="" draggable={false} />}
                {/* 의자가 없는 곳(돗자리·바닥)에서는 바닥에 앉는다 */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {(p.focus || p.sit) && looks[lookOf(p)].floor && <img className={styles.onFloor} src={looks[lookOf(p)].floor} alt="" draggable={false} />}
                {/* 다 자란 드래곤(GAME-83)을 타면 앉은 그림을 드래곤 등에 올린다 */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {(parsePetTag(p.pet)?.stage ?? 0) >= ADULT_STAGE && looks[lookOf(p)].sit && <img className={styles.rider} src={looks[lookOf(p)].sit} alt="" draggable={false} />}
                <PersonDeco deco={p.deco} stand={looks[lookOf(p)].stand} hasFront={!!looks[lookOf(p)].front} hasSit={!!((p.focus || p.sit) && looks[lookOf(p)].sit)} hasFloor={!!((p.focus || p.sit) && looks[lookOf(p)].floor)} hasRide={(parsePetTag(p.pet)?.stage ?? 0) >= ADULT_STAGE && !!looks[lookOf(p)].sit} sit={looks[lookOf(p)].sit} floor={looks[lookOf(p)].floor} hasBack={!!looks[lookOf(p)].back} hasBackStand={!!looks[lookOf(p)].backStand} layer="front" classes={DECO_CLASSES} />
                {eyesFx(p.pid) && <PersonDeco deco={eyesFx(p.pid)} stand={looks[lookOf(p)].stand} hasFront={!!looks[lookOf(p)].front} hasSit={!!((p.focus || p.sit) && looks[lookOf(p)].sit)} hasFloor={!!((p.focus || p.sit) && looks[lookOf(p)].floor)} hasRide={(parsePetTag(p.pet)?.stage ?? 0) >= ADULT_STAGE && !!looks[lookOf(p)].sit} sit={looks[lookOf(p)].sit} floor={looks[lookOf(p)].floor} hasBack={!!looks[lookOf(p)].back} hasBackStand={!!looks[lookOf(p)].backStand} layer="front" classes={DECO_CLASSES} />}
                <PersonDoodle strokes={doodles[p.pid]?.until > Date.now() ? doodles[p.pid].strokes : undefined} stand={looks[lookOf(p)].stand} hasFront={!!looks[lookOf(p)].front} hasSit={!!((p.focus || p.sit) && looks[lookOf(p)].sit)} hasFloor={!!((p.focus || p.sit) && looks[lookOf(p)].floor)} hasRide={(parsePetTag(p.pet)?.stage ?? 0) >= ADULT_STAGE && !!looks[lookOf(p)].sit} classes={DECO_CLASSES} />
              </>}
            </button>
            {(() => {
              const companion = hiddenNames.has(p.pid) ? null : p.pid === meId ? spirit : p.spirit;
              return companion && (
                <span className={`${styles.headCrown} ${styles.spiritAnchor}`} aria-hidden="true">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={spiritImage(companion)} alt="" draggable={false} />
                </span>
              );
            })()}
            {/* 왕좌의 왕(GAME-84): 머리 위에 왕관. 모두에게 보이고, 왕 시간이 끝나거나 왕이 바뀌면 사라진다.
                앉으면(의자·왕좌) 앉은 그림 높이로, 드래곤을 타면 탄 자리로 같이 옮긴다 */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {king && king.pid === p.pid && king.until > nowMs && village.kingcrown && <img className={styles.headCrown} src={village.kingcrown} alt="" aria-hidden="true" draggable={false} />}
            {/* 데리고 다니는 드래곤(GAME-82): 캐릭터 뒤쪽에서 같이 걷고, 앉으면 같이 앉는다. 누르면 잠깐 들어 올린다.
                단계(GAME-83)마다 그림·크기가 다르고, 가만히 서 있으면 뿜기, 성인이면 캐릭터가 올라탄다 */}
            {(() => {
              const tag = parsePetTag(p.pet);
              // 탈것(GAME-307)은 타고 있을 때만 보인다. 내리거나 앉으면 접어 둔다
              if (isVehicle(tag?.id) && (p.walk || p.sit || p.focus)) return null;
              if ((isWing(p.wing) && !isGuardian(tag?.id)) || !tag || !petImage(village, "stand", tag.id, tag.stage)) return null;
              const puff = petImage(village, "puff", tag.id, tag.stage);
              return (
                <button type="button" className={styles.pet} tabIndex={-1} aria-label={`${p.name}의 ${petName(tag.id)}`} data-held={heldPet === p.pid} data-puff={!!puff} data-saddle={tag.stage >= ADULT_STAGE && !!village[rideFile(tag.id)] && !!village[rideFile(tag.id, true)]}
                  onPointerDown={(e) => e.stopPropagation()} onClick={() => {
                    // 타고 있으면 드래곤 그림이 사람을 덮는다. 그때 누르면 사람을 누른 것으로 친다(2026-12-09 「드래곤 타고있을때는 캐릭터가 안눌려」)
                    // 앉아 있으면(옆에 내려 둔 용) 타고 있는 게 아니니 용을 누른 것으로(2026-12-11 「용 누르면 용이 안눌리고 캐릭터 상태창이」)
                    if (tag.stage >= ADULT_STAGE && !!looks[lookOf(p)]?.sit && !p.walk && !(p.focus || p.sit)) { if (p.pid === meId) openLook(); else setMenu(menu === p.pid ? null : p.pid); return; }
                    hopPet.current(p.pid); socket.current?.emit("pethop", p.pid);
                  }}>
                  <span className={styles.petShadow} />
                  {/* 각성 ★3(GAME-188): 신수 몸 크기 가호 문양이 두근두근 나타났다 사라진다(2026-12-15 사용자 요청으로 번쩍임에서 바꿈) */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {tag.awake === 3 && guardianOf(tag.id) && <img className={styles.guardMark} src={guardianCrest(guardianOf(tag.id)!.element)} alt="" draggable={false} />}
                  {PET_LOOKS.map((m) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={m} data-m={m} src={petImage(village, m, tag.id, tag.stage)} alt="" draggable={false} loading="lazy" />
                  ))}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {puff && <img data-m="puff" src={puff} alt="" draggable={false} loading="lazy" />}
                  {/* 탈 때는 안장 단 사선 모습만(앞·뒤 모습 없이). 그림이 아직 없으면 예전처럼 */}
                  {tag.stage >= ADULT_STAGE && village[rideFile(tag.id)] && village[rideFile(tag.id, true)] && <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img data-m="ride" src={strips[rideFile(tag.id)]?.src ?? village[rideFile(tag.id)]} data-strip={!!strips[rideFile(tag.id)] || undefined} style={strips[rideFile(tag.id)] && { aspectRatio: `${strips[rideFile(tag.id)].w} / ${strips[rideFile(tag.id)].h}` }} alt="" draggable={false} loading="lazy" />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img data-m="rides" src={village[rideFile(tag.id, true)]} alt="" draggable={false} loading="lazy" />
                  </>}
                  {/* 날 때(GAME-141): 날개 편 그림. 날갯짓(움직일 때)·떠 있기(멈췄을 때) */}
                  {tag.stage >= FLY_STAGE && village[flyFile(tag.id)] && village[flyFile(tag.id, true)] && <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img data-m="fly" src={strips[flyFile(tag.id)]?.src ?? village[flyFile(tag.id)]} data-strip={!!strips[flyFile(tag.id)] || undefined} style={strips[flyFile(tag.id)] && { aspectRatio: `${strips[flyFile(tag.id)].w} / ${strips[flyFile(tag.id)].h}` }} alt="" draggable={false} loading="lazy" />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img data-m="flys" src={village[flyFile(tag.id, true)]} alt="" draggable={false} loading="lazy" />
                  </>}
                </button>
              );
            })()}
          </div>
        ))}
        {/* 천막 앞 호객꾼 둘(GAME-339): 월~목은 입점 신청, 금~일은 야시장. 누르면 천막과 같다 */}
        {where === "village" && ((marketDay && goodsOpen()) || applyTill) && (() => { const mode = marketDay && goodsOpen() ? (gmNight ? "open" as const : "soon" as const) : applyFull ? "full" as const : "apply" as const; return <Barkers board={village.placard} mode={mode} title={mode === "full" ? "신청 마감" : mode === "apply" ? "입점 신청" : mode === "soon" ? "야시장" : "야시장 열렸어요!"} text={mode === "full" ? `다음은 ${stallNext(stalls!.applyWeek!)}` : mode === "apply" ? (applyLeft !== undefined ? `남은 자리 ${applyLeft}` : `${applyTill}까지 받아요`) : mode === "soon" ? `${nightMarketNext()} 오픈!` : "오늘 자정까지"} me={() => { const p = live.current.get(me.current); return p && !p.focus ? p : null; }}
          onPick={() => { keys.current.clear(); target.current = null; if (mode === "apply" || mode === "full") setApplyOpen(true); else marketSign(); }} />; })()}
        {where === "village" && sheepMonth && <SheepFlock me={() => live.current.get(me.current) ?? null} caught={sheepGot} onNear={setSheepNear}
          onCatch={(id) => { if (sheepNear === id) catchSheep(id); else { const el = live.current.get(me.current); if (el) tell("🐑 붉은 양에게 더 가까이 다가가서 잡아 보세요."); } }} />}
        {/* 강아지: 마을은 마을 강아지, 오피스는 직원 강아지 */}
        {where === "golmok" && <GolmokKids busy={gmShop} near={kidNear} left={(Object.keys(GOLMOK_SHOPS) as GolmokShopId[]).filter((k) => leftLabel(studioToday, k))} onVisit={(k) => { keys.current.clear(); target.current = null; setGmShop(k.id); }} />}
        {where === "golmok" && <GolmokCats busy={talk?.id ?? quizNpc?.id ?? null} left={quizLeft} mutter={mutter} fed={fed} given={churu?.given} me={() => live.current.get(me.current)} onVisit={visit} />}
        {where !== "golmok" && npcsOf(where).map((n, i) => (
          <button key={n.id} type="button" className={styles.npc} data-far="" tabIndex={-1} aria-label={`${n.name}에게 말 걸기`} onClick={() => visit(n)} style={{ left: n.x, top: n.y, height: n.h, zIndex: n.y, animationDelay: `${-i * 0.7}s` }}>
            <span className={styles.shadow} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={village[`npc-${n.id}`]} alt="" draggable={false} />
          </button>
        ))}
        {where !== "golmok" && npcsOf(where).map((n) => (
          <div key={n.id} className={styles.tag} style={{ left: n.x, top: n.y }}>
            <span className={styles.name} data-npc="true">{n.name}</span>
            {n.id === GUIDE && current === "talk" && !talk && <span className={styles.mark} style={{ bottom: n.h + 4 }} aria-hidden="true">!</span>}
            {quizLeft.includes(n.id) && talk?.id !== n.id && mutter?.id !== n.id && !(n.id === GUIDE && current === "talk") && <span className={styles.quizMark} style={{ bottom: n.h + 8 }} aria-hidden="true">퀴즈 <b>?</b></span>}
            {mutter?.id === n.id && talk?.id !== n.id && !(n.id === GUIDE && current === "talk") && <span className={styles.bubble} style={{ bottom: n.h + 12 }}>{mutter.text}</span>}
          </div>
        ))}
        {/* 사건 인물(직업 옷)과 숨은 단서(GAME-270). 숨은 단서는 나무 · 화분 바로 뒤 자리에 있고, 빛만 그 위로 새어 나오게 그린다(z를 올림) */}
        {spotsHere.map((q) => q.at.npc ? (
          <button key={q.id} type="button" className={styles.caseNpc} tabIndex={-1} aria-label={`${q.name}에게 말 걸기`} onClick={() => goCase(q.id)} style={{ left: q.at.x, top: q.at.y, zIndex: q.at.y }}>
            <span className={styles.shadow} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {(looks[`${q.at.npc}j`] ?? looks[String(q.at.npc)]) && <img src={(looks[`${q.at.npc}j`] ?? looks[String(q.at.npc)]).stand} alt="" draggable={false} />}
          </button>
        ) : q.at.img ? (
          <button key={q.id} type="button" className={styles.caseDoor} tabIndex={-1} aria-label={`${q.name} 열기`} onClick={() => goCase(q.id)} style={{ left: q.at.x, top: q.at.y, zIndex: q.at.y, width: q.at.w }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={q.at.img} alt="" draggable={false} />
          </button>
        ) : (
          <button key={q.id} type="button" className={styles.caseGlow} tabIndex={-1} aria-label="빛나는 것 살펴보기" onClick={() => goCase(q.id)} style={{ left: q.at.x, top: q.at.y, zIndex: q.at.y + 320 }}><i /><i /><i /></button>
        ))}
        {spotsHere.filter((q) => q.at.npc || q.at.img).map((q) => (
          <div key={q.id} className={styles.tag} style={{ left: q.at.x, top: q.at.y }}>
            <span className={styles.name} data-npc="true">{q.label ?? q.name}</span>
            {q.left > 0 && caseSpot !== q.id && <span className={styles.caseMark} style={{ bottom: q.at.img ? 265 : 150 }} aria-hidden="true">!</span>}
          </div>
        ))}
        {where === "fantasy" && <div className={styles.fireflies} aria-hidden="true">{FIREFLIES.map((f, i) => <span key={i} style={{ left: f.x, top: f.y, animationDuration: `${f.drift}s, ${f.blink}s`, animationDelay: `-${f.delay}s, -${f.delay / 2}s`, ["--dx" as string]: `${f.dx}px`, ["--dy" as string]: `${f.dy}px`, ["--s" as string]: f.size }} />)}</div>}
        {/* 마을에만 있는 것: 시간대·전광판·꼬마 AI·이름표 */}
        {where === "village" && <>
        {/* 시간대 덧칠: 땅·물건·사람 위, 이름표·말풍선·건물 이름표 아래. 밤에는 가로등 불빛만 따로 빛난다 */}
        {/* 등불 둘레는 빛을 얹지 않고 어두운 막을 지운다(Dusk) */}
        <Dusk phase={phase} />
        <Billboard screen={screen?.state ?? null} on={music.on} slot={screenSlot} onOn={(on) => setMusic({ ...music, on })} onAsk={() => { keys.current.clear(); target.current = null; setScreenOpen(true); }} />
        {botOn && (
          <button ref={botEl} type="button" className={styles.bot} tabIndex={-1} aria-label="꼬마 AI 잡기" onPointerDown={(e) => { e.stopPropagation(); void grab(); }}>
            {/* 움직이는 것을 누르면 떼기 전에 달아나 클릭이 안 된다. 누르는 순간 잡는다 */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={village.bot} alt="" draggable={false} />
          </button>
        )}
        {CHRISTMAS && GIFT_BOXES.map((g, i) => <button key={i} type="button" className={`${styles.mailLabel} ${styles.boxLabel}`} tabIndex={-1} style={{ left: g.x, top: g.y - 150 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => { keys.current.clear(); target.current = null; setBoxOpen(true); }}>🎁 오늘의 선물</button>)}
        {/* 광장 게시판 그림 위 글씨: 최신 공지 하나 + 이번 달 MVP 1위 */}
        <div className={styles.boardFace} aria-hidden="true" style={{ left: BOARD_AT.x - 80, top: BOARD_AT.y - 170, zIndex: BOARD_AT.y + 1 }}>
          <p className={styles.boardHead}>📢 공지</p>
          <p className={styles.boardNotice}>{board?.notices[0]?.body ?? "게시판을 눌러 보세요"}</p>
          <p className={styles.boardHead}>🏆 {board?.month ?? ""}월 MVP</p>
          <p className={styles.boardMvp}>🏅 {board?.mvp.study[0]?.name ?? "-"}, ✨ {board?.mvp.catch[0]?.name ?? "-"}</p>
        </div>
        <button type="button" className={`${styles.mailLabel} ${styles.shopLabel}`} tabIndex={-1} style={{ left: KIOSK_AT.x, top: KIOSK_AT.y - 225 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => setShopOpen(true)}>🛍️ 발자국 상점{onSale && <em>파격세일</em>}</button>
        <button type="button" className={styles.mailLabel} tabIndex={-1} style={{ left: BOARD_AT.x, top: BOARD_AT.y - 270 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => setBoardOpen(true)}>📋 마을 게시판</button>
        {/* 건물 이름표(누르면 그 건물 창) */}
        <button type="button" className={`${styles.mailLabel} ${styles.doorLabel}`} tabIndex={-1} style={{ left: DOORS.library.x, top: DOORS.library.y - 500 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => goDoor("library")}>📚 강의 도서관</button>
        <button type="button" className={`${styles.mailLabel} ${styles.doorLabel} ${styles.liveLabel}`} tabIndex={-1} style={{ left: DOORS.live.x, top: DOORS.live.y - 490 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => goDoor("live")}>📺 라이브 강의실</button>
        <button type="button" className={`${styles.mailLabel} ${styles.doorLabel}`} tabIndex={-1} style={{ left: DOORS.office.x, top: DOORS.office.y - 470 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => goDoor("office")}>🏢 오피스</button>
        {/* 2026-12-04 사용자 「분수가 중세왕국이라는 것 같잖아, 이름표 가깝게」: 분수 아래가 아니라 문 두 탑 사이(아치 위 돌벽)에 붙인다 */}
        <button type="button" className={`${styles.mailLabel} ${styles.doorLabel}`} tabIndex={-1} style={{ left: DOORS.medieval.x, top: DOORS.medieval.y - 170 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => goDoor("medieval")}>🏰 중세 왕국</button>
        {/* 크리에이터 스튜디오 문(GAME-241): 마을 오른쪽 끝 돌 아치 위. 들어갈 수 있는지는 마을 서버가 정한다(2026-12-22 학생 공개) */}
        <button type="button" className={`${styles.mailLabel} ${styles.doorLabel}`} tabIndex={-1} style={{ left: DOORS.creator.x - 20, top: DOORS.creator.y - 300 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => goDoor("creator")}>🎬 크리에이터 스튜디오</button>
        <button type="button" className={styles.mailLabel} tabIndex={-1} style={{ left: MAILBOX.x, top: MAILBOX.y - 156 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => { keys.current.clear(); target.current = null; setMailOpen(true); }}>📮 우편함</button>
        <button type="button" className={styles.mailLabel} tabIndex={-1} style={{ left: FOUNTAIN.x, top: FOUNTAIN.y - 360 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => { keys.current.clear(); target.current = null; setFortuneOpen(true); }}>⛲ 오늘의 운세</button>
        <button type="button" className={styles.mailLabel} tabIndex={-1} style={{ left: GALLERY.x, top: GALLERY.y - 232 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => { keys.current.clear(); target.current = null; setPhotosOpen(true); }}>📷 마을 사진관</button>
        {/* 2026-12-07 「의뢰 게시판 위에 의뢰게시판 표시해줘」 */}
        <button type="button" className={styles.mailLabel} tabIndex={-1} style={{ left: TODAY_BOARD.x, top: TODAY_BOARD.y - 243 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => { keys.current.clear(); target.current = null; setQuestOpen(true); }}>📜 의뢰 게시판</button>
        </>}
        {/* 이름표와 말풍선은 물건에 가려지지 않게 위에 따로 둔다 */}
        {shown.filter((p) => (p.place ?? "village") === where).map((p) => (
          <div key={p.pid} className={styles.tag} data-me={p.pid === meId} data-ride={(parsePetTag(p.pet)?.stage ?? 0) >= ADULT_STAGE && !!looks[lookOf(p)]?.sit && !p.walk} data-fly={(isFlying(p) && !!looks[lookOf(p)]?.sit && !!village[flyFile(parsePetTag(p.pet)?.id ?? "")]) || undefined} data-wingfly={wingFlying(p) || undefined} style={petVars(p.pet, village)} ref={(el) => { const l = live.current.get(p.pid); if (l) l.tag = el; }}>
            {/* 희귀는 은색, 전설은 금색 테두리(GAME-94, 2026-12-06 사용자 「✨는 빼고 테두리만」), 유니크는 무지개 테두리 */}
            <span className={styles.name} data-grade={looks[lookOf(p)]?.grade} style={hiddenNames.has(p.pid) && p.pid !== meId ? { display: "none" } : undefined}>{titleOf(p.title) && <span className={styles.titleRibbon} data-grade={titleOf(p.title)?.grade} data-on-tag="true">{titleOf(p.title)?.icon} {titleOf(p.title)?.label}</span>}{king && king.pid === p.pid && king.until > nowMs && <span className={styles.crown} aria-label="왕">👑</span>}{(ghosts[p.pid] ?? 0) > nowMs && "👻 "}{!!p.home && <span className={styles.homeMark} data-gold={p.home >= 4 || undefined} title={`${p.home}등급 집에 살아요`} aria-label={`${p.home}등급 집`}>🏠</span>}{p.name}{liveBuffs(p).length > 0 && <span className={styles.buffs} data-tick={minute}
              title={liveBuffs(p).map((b) => `${SPIRIT_NAMES[b.e]}의 가호, ${b.from}님이 나눠줌, ${Math.max(1, Math.ceil((b.until - Date.now()) / 60000))}분 남음\n${SPIRIT_BRIEF[b.e]}`).join("\n\n")}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {liveBuffs(p).map((b) => <img key={b.e} src={spiritImage(b.e)} alt={`${SPIRIT_NAMES[b.e]}의 가호`} width={16} height={16} draggable={false} />)}
            </span>}</span>
            {hideSeeker === p.pid && <span className={styles.seekerMark}>🔦 술래</span>}
            {p.focus && <span className={styles.focus} data-tick={minute}>📖 {TOPICS[p.focus.topic]} {left(p.focus).replace(" 남음", "")}</span>}
            {fights[p.pid] && <span className={styles.fight} data-mark={fights[p.pid]}>{fights[p.pid] === "vs" ? "VS" : fights[p.pid] === "win" ? "🏆 WIN" : "LOSE"}</span>}
            {bubbles[p.pid] && <span className={bubbles[p.pid].whisper ? `${styles.bubble} ${styles.whisperBubble}` : styles.bubble}>{bubbles[p.pid].whisper && "🤫 "}{bubbles[p.pid].text}</span>}
            {skillFx.some((x) => x.pid === p.pid) && <span className={styles.skillOver}>{skillFx.filter((x) => x.pid === p.pid).map((x) => <SkillOver key={x.id} fx={x} posed={!!castOf(p)} />)}</span>}
            {pops.filter((x) => x.pid === p.pid).map((x) => <span key={x.id} className={styles.pop} aria-hidden="true">{x.mark}</span>)}
            {gloves.filter((g) => g.from === p.pid).map((g) => <span key={g.id} className={styles.glove} style={{ "--dx": `${g.dx}px`, "--dy": `${g.dy}px`, "--rot": `${Math.round(Math.atan2(g.dy, g.dx) * 180 / Math.PI + 90)}deg` } as React.CSSProperties} aria-hidden="true">🥊</span>)}
          </div>
        ))}
      </div>

      {CHRISTMAS && where === "village" && <div className={styles.snow} aria-hidden="true" />}
      {movingTo && (
        <div className={styles.moving} role="status">
          <div className={styles.movingWalk}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {mine && looks[lookOf(mine)] && <img src={looks[lookOf(mine)].walk} alt="" draggable={false} />}
            <span className={styles.movingDust} aria-hidden="true" />
          </div>
          <p>{roomHouse(movingTo) ? `🏠 ${roomName(movingTo)}으로 들어가는 중…` : movingTo === "office" ? "🏢 오피스로 출근하는 중…" : movingTo === "medieval" ? "🏰 중세 왕국으로 가는 중…" : movingTo === "fantasy" ? "🗺️ 판타지 숲으로 가는 중…" : movingTo === "creator" ? "🎬 스튜디오로 가는 중…" : movingTo === "golmok" ? "🏮 골목 마을로 가는 중…" : movingTo === "cosmos" ? "🚀 우주 연구소로 떠나는 중…" : "🌳 마을로 나가는 중…"}</p>
          <span className={styles.movingDots} aria-hidden="true"><i /><i /><i /></span>
        </div>
      )}

      {/* 오피스에서는 유튜브 화면을 끄고 차분한 배경음만(2026-12-02 사용자 요청) */}
      {introZone && <ZoneIntroDialog zone={introZone} onClose={() => setIntroZone(null)} />}
      {voteOpen && !introZone && !cave && !teamOpen && <VotePopup onClose={() => setVoteOpen(false)} />}
      {music.on && where === "office" && !introZone && <ZoneSong song={OFFICE_SONG} volume={music.volume} />}
      {music.on && where === "medieval" && !introZone && <ZoneSong song={MEDIEVAL_SONG} volume={music.volume} />}
      {music.on && where === "fantasy" && !introZone && <ZoneSong song={FANTASY_SONG} volume={music.volume} />}
      {music.on && where === "creator" && !introZone && <ZoneSong song={CREATOR_SONG} volume={music.volume} />}
      {music.on && where === "golmok" && !introZone && <ZoneSong key={gmNight ? "night" : "day"} song={gmNight ? GOLMOK_NIGHT_SONG : GOLMOK_SONG} volume={music.volume} />}
      {music.on && where === "village" && mainSong && <ZoneSong song={MAIN_SONG} volume={music.volume} onNext={() => { setMainSong(false); tell("📺 유튜브 신청곡(전광판)으로 바꿨어요"); }} />}
      {music.on && where === "village" && !mainSong && <ScreenPlayer screen={screen?.state ?? null} at={screen?.at ?? 0} volume={music.volume} slot={screenSlot} onEnd={(n) => socket.current?.emit("screen:end", n)} onWatch={(v) => { watchingRef.current = v; socket.current?.emit("screen:watch", v); }} onClose={() => { setMusic({ ...music, on: false }); tell("노래를 껐어요. 아래 🔇 버튼을 누르면 다시 켜져요."); }} onBack={() => { setMainSong(true); tell("🎵 기본곡(도파민 클래스)으로 돌아왔어요"); }} />}
      {wides.map((x) => <WideSky key={x.id} fx={x} />)}
      <div className={styles.top} ref={topBar} data-more={(phone && more) || undefined}
        onClick={(e) => { if (!phone || !more) return; const t = e.target as HTMLElement; if (t.closest("[data-keep]:not([data-menu])") || (t.closest("button, a") && !t.closest("[aria-expanded], [data-stay], [data-menu]"))) setMore(false); }}>
        <button type="button" data-keep className={styles.chip} onClick={() => { socket.current?.disconnect(); leaveVillage(); }}>← 나가기</button>
        <button type="button" className={styles.chip} onClick={() => { keys.current.clear(); target.current = null; setLessonOpen(true); }}>📺 지금 하는 강의</button>
        {wallet && walletLevel && (
          <a className={`${styles.chip} ${styles.wallet}`} href="/me/footprints" target="_blank" rel="noopener" title="발자국 내역, 레벨 올리는 법"
            aria-label={`레벨 ${walletLevel.level}, 경험치 ${walletLevel.need ? `${walletLevel.exp} / ${walletLevel.need}` : "최고"}, 발자국 ${wallet.balance.toLocaleString()}개`}>
            <b>Lv.{walletLevel.level}</b>
            <span className={styles.walletBar} aria-hidden="true"><i style={{ width: `${Math.round(walletLevel.progress * 100)}%` }} /></span>
            <span className={styles.wide}>{walletLevel.need ? `${walletLevel.exp}/${walletLevel.need}` : "MAX"}</span>
            <span>🐾 {wallet.balance.toLocaleString()}</span>
          </a>
        )}
        <button type="button" className={styles.chip} aria-label="출석 달력" onClick={() => { keys.current.clear(); target.current = null; setStampOpen(true); }}>📅 <span className={styles.wide}>출석</span></button>
        <button type="button" className={`${styles.chip} ${styles.inviteChip}`} title="친구를 초대하면 둘 다 발자국을 받아요" onClick={() => { keys.current.clear(); target.current = null; setInviteOpen(true); }}>🎁 <b>친구 초대</b></button>
        {/* 지금 맵 이름과 여기 강아지들이 내는 퀴즈 분야(2026-12-02 사용자 요청 「안 헷갈리게」) */}
        {/* 누르면 존 목록 → 바로 그 존 시작점으로(2026-12-03 사용자 「위쪽 마을을 누르면 바로 다른 존으로 이동」) */}
        <div className={styles.zoneWrap} data-zones data-keep>
          <button type="button" className={`${styles.chip} ${styles.mapChip}`} aria-expanded={zonesOpen} aria-haspopup="true" title="다른 존으로 바로 가기, 이 맵의 친구들이 내는 퀴즈 분야" onClick={() => setZonesOpen((v) => !v)}><b>{roomHouse(where) ? `🏠 ${roomName(where)}` : ZONES.find((z) => z.id === where)?.label}</b><span>{where === "creator" ? "자소서와 포트폴리오" : where === "golmok" ? "데이터 읽기" : where === "cosmos" ? "서비스 기획" : "퀴즈, "}{where === "creator" || where === "golmok" || where === "cosmos" ? "" : where === "fantasy" ? "AI 에이전트와 프롬프트" : QUIZ_TOPICS[where === "office" ? "marketing" : where === "medieval" ? "python" : "ai-basic"]}</span><i aria-hidden="true">▾</i></button>
          {where === "cosmos" && <button type="button" className={styles.chip} aria-pressed={magnet} aria-label={`자석 신발 ${magnet ? "켜짐" : "꺼짐"}`} style={phone && magnet ? { background: "var(--color-ink)" } : undefined} title="켜면 떠다니지 않고 걸어요" onClick={() => { const on = !magnet; setMagnet(on); try { localStorage.setItem(MAGNET, on ? "1" : "0"); } catch { /* 이번에만 */ } tell(on ? "🧲 자석 신발을 켰어요. 이제 걸어 다녀요." : "🚀 자석 신발을 껐어요. 둥둥 떠다녀요!"); }}><b>{phone ? "🧲" : `🧲 자석 신발 ${magnet ? "켜짐" : "꺼짐"}`}</b></button>}
          {zonesOpen && (
            <div className={styles.zoneMenu} role="menu" aria-label="존 바로 가기">
              {houseBoard?.asks.map((a) => <button key={`ask-${a.house}`} type="button" role="menuitem" onClick={() => { setZonesOpen(false); setHouseOpen(HOUSES.find((h) => h.id === a.house) ?? null); }}><b>🤝 룸메이트 부탁이 왔어요</b><small>{a.owner} 님의 집</small></button>)}
              {/* 내 집으로 가기는 맨 위에 고정(2026-12-18 사용자 「내집으로 가기가 젤 위에 고정되어야하지 않을까?」) */}
              {HOUSES.filter((h) => houseBoard?.houses.some((i) => i.id === h.id && (i.mine || i.mateMe) && i.grade >= HOUSE_GO_FROM)).map((h) => (
                <button key={h.id} type="button" role="menuitem" onClick={() => goHouse(h.id)}>
                  <b>🏠 내 집으로 가기</b><small>{houseTitle(h)}</small>
                </button>
              ))}
              {ZONES.filter((z) => (z.id !== "fantasy" || fantasyOn) && (z.id !== "creator" || creatorOn) && (z.id !== "golmok" || golmokOn) && (z.id !== "cosmos" || cosmosOn)).map((z) => (
                <button key={z.id} type="button" role="menuitem" aria-current={z.id === where || undefined} disabled={z.id === where} onClick={() => jumpTo(z.id)}>
                  <b>{z.label}</b><small>{z.id === where ? "지금 여기" : z.note}</small>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className={styles.zoneWrap} data-games>
          <button type="button" className={styles.chip} aria-expanded={gamesOpen} aria-haspopup="true" title="마을에서 같이 하는 게임" onClick={() => setGamesOpen((v) => !v)}>🎮 <span className={styles.wide}>게임</span></button>
          {gamesOpen && (
            <div className={styles.zoneMenu} role="menu" aria-label="게임">
              <button type="button" role="menuitem" disabled={!!hide && (hide.phase !== "gather" || hideMine)}
                onClick={() => { setGamesOpen(false); hideAct(hide ? "hide:join" : "hide:open"); }}>
                <b>🙈 숨바꼭질 {hide?.phase === "gather" && !hideMine ? "참가" : "열기"}</b>
                <small>{hide?.phase === "gather" ? (hideMine ? "모집 중: 참가했어요" : `모집 중: ${hide.players.length}명`) : hide ? "지금 한 판이 진행 중이에요" : "3명부터, 술래가 6번으로 쳐서 찾아요"}</small>
              </button>
              <button type="button" role="menuitem" disabled={!!drawView.v && (drawView.v.phase !== "gather" || drawView.v.players.some((x) => x.pid === meId))}
                onClick={() => { setGamesOpen(false); socket.current?.emit(drawView.v ? "draw:join" : "draw:open", (r: { ok: boolean; error?: string }) => { if (!r.ok) tell(r.error ?? "지금은 할 수 없어요."); }); }}>
                <b>🎨 그림으로 말해요 {drawView.v?.phase === "gather" && !drawView.v.players.some((x) => x.pid === meId) ? "참가" : "열기"}</b>
                <small>{drawView.v?.phase === "gather" ? `모집 중: ${drawView.v.players.length}명` : drawView.v ? "지금 한 판이 진행 중이에요" : "어느 존에서든, 3~8명, 10문제"}</small>
              </button>
            </div>
          )}
        </div>
        {/* 존별 할 거리 안내(GAME-203, 2026-12-16 사용자 「존마다 어떤 콘텐츠가 있는지 안내가이드」) */}
        <button type="button" className={styles.chip} title={todayLeftCount ? `이 존에서 오늘 남은 미션 ${todayLeftCount}개` : "존마다 할 수 있는 것 보기"} onClick={() => setGuideOpen(true)}>🧭 <span className={styles.wide}>할 거리</span>{todayLeftCount > 0 && <span className={styles.todayCount}>{todayLeftCount}</span>}</button>
        <div className={styles.bell} data-keep><HeaderBell village={(kind) => { keys.current.clear(); if (kind === "back" || kind === "got") setLookOpen(true); else setApplyOpen(true); }} /></div>
        {applyAsk && <button type="button" className={`${styles.chip} ${styles.applyChip}`} title={`내가 만든 옷, 탈것, 꾸미기를 야시장에서 팔아요. ${applyTill}까지`} onClick={() => { keys.current.clear(); setApplyOpen(true); }}>🎪 <b>입점 신청</b><small className={styles.wide}>{applyLeft !== undefined ? `남은 자리 ${applyLeft}` : `${applyTill}까지`}</small></button>}
        {cases.length > 0 && <button type="button" className={styles.chip} title="사건 수첩: 난이도, 지금 할 일, 증거" onClick={() => setNotebook(true)}>🗂️ <span className={styles.wide}>사건</span>{cases.some((c) => c.todo.length) && <span className={styles.todayCount} aria-label="진행 중">!</span>}</button>}
        {/* 2026-12-05 사용자 「다시 보지 않기 클릭했을때 다시 영상을 볼수있는 방법이 없는데? 영상 다시 보는 버튼 작게」 */}

        {hasIntro(where) && <button type="button" className={`${styles.chip} ${styles.introChip}`} title="이 존 소개영상 다시 보기" onClick={() => setIntroZone(where)}>▶ 소개영상</button>}
        {phone && <button type="button" data-keep data-menu className={`${styles.chip} ${styles.moreChip}`} aria-expanded={more} aria-label={more ? "메뉴 닫기" : "메뉴 열기"} onClick={() => { setMore((v) => !v); setEmotes(false); }}>{more ? "✕" : "☰"}{!more && todayLeftCount > 0 && <span className={styles.todayCount}>{todayLeftCount}</span>}</button>}
        {phone && more && <>
          <button type="button" className={styles.chip} disabled={!mine} onClick={openLook}>👕 내 모습</button>
          <button type="button" className={styles.chip} disabled={shooting} onClick={() => void shoot()}>📷 사진 찍기</button>
          <button type="button" className={styles.chip} onClick={() => setPhonePanel((v) => (v === "team" ? null : "team"))}>👥 팀</button>
          {todayZones(studioToday, todoZone(where), creatorOn, golmokOn).length > 0 && <button type="button" className={styles.chip} onClick={() => setPhonePanel((v) => (v === "today" ? null : "today"))}>📋 오늘 할 일</button>}
          <button type="button" data-stay className={styles.chip} aria-pressed={music.on} onClick={() => setMusic({ ...music, on: !music.on })}>{music.on ? "🔊 노래 끄기" : "🔇 노래 켜기"}</button>
          {music.on && !(where === "village" && !mainSong) && <button type="button" className={styles.chip} aria-pressed={songShown} onClick={() => setSongShown((v) => !v)}>🎵 {songShown ? "노래 판 숨기기" : "노래와 가사"}</button>}
          {where === "village" && !mainSong && <button type="button" className={styles.chip} onClick={() => { setMainSong(true); setMusic({ ...music, on: true }); }}>🎵 도파민 클래스 듣기</button>}
          {admin && <button type="button" className={styles.chip} onClick={callBot}>🤖 꼬마 AI 부르기</button>}
          <div className={`${styles.chip} ${styles.zoomRow}`} data-stay role="group" aria-label="지도 크기"><span>지도 크기</span><button type="button" aria-label="축소" onClick={() => zoomBy(-ZOOM.step)}>－</button><button type="button" aria-label="원래 크기" onClick={() => zoomBy(0)}>1×</button><button type="button" aria-label="확대" onClick={() => zoomBy(ZOOM.step)}>＋</button></div>
          {!botOn && botAt && <div className={`${styles.chip} ${styles.botChip}`}><span>다음 꼬마 AI</span><BotCountdown at={botAt} image={village.bot} /></div>}
          {(spirit || !!blessing?.received?.length) && <div className={`${styles.chip} ${styles.botChip}`} data-stay><span>정령 가호</span><SpiritBlessingBadge spirit={spirit ?? null} stars={blessing?.preview && blessing.preview !== blessing.element ? 1 : blessing?.stars} preview={!!blessing?.preview} received={blessing?.received ?? []} /></div>}
        </>}
        {/* 지금 있는 곳 + 함께 N명은 한 묶음: 이름이 길어도 옆 칩만 아래로 떨어지지 않게(2026-12-18 사용자 「존 이름이 좀 길면 옆의 창이 밑으로 내려오네」) */}
        <div className={styles.placeRow}>
        <div className={`${styles.chip} ${styles.placeChip}`}><b>{myPlace || "마을"}</b>{quiet && <span>🤫 말하지 않는 곳</span>}{myZone && <span>{myZone === "대표 자리" ? "📢 대표 자리: 말하면 오피스 전체에 공지돼요" : myZone === "복도" ? "💬 복도: 오피스 전체에 말이 보여요" : myZone === "회의실" ? "💬 회의실 사람에게만 말이 보여요" : `💬 ${myTeam && teams[myTeam.id] ? `${myZone}(${teams[myTeam.id]})` : myZone}: 오피스 전체에 말이 보여요${myTeam ? ", 팀끼리는 채팅창에서 「팀」을 골라요" : ""}`}</span>}
          {myTeam && <button type="button" className={styles.teamEdit} onClick={() => setRenaming((v) => (v ? null : myTeam.id))} aria-expanded={!!renaming}>✏️ 팀 이름</button>}
          {/* 팀 방 잠그기(2026-12-07 사용자 결정: 안에 있는 사람 누구나 잠그고 연다. 모두 나가면 저절로 열린다) */}
          {myTeam && <button type="button" className={styles.teamEdit} title={locks[myTeam.id] ? "누구나 들어올 수 있게 열어요" : teamView?.team?.mineLeader ? "지금 안에 있는 사람과 우리 팀원만 드나들 수 있게 잠가요" : "지금 안에 있는 사람만 드나들 수 있게 잠가요"} onClick={() => socket.current?.emit("team:lock", !locks[myTeam.id], (r: { ok: boolean; error?: string }) => { if (!r.ok) tell(r.error ?? "바꾸지 못했어요."); })}>{locks[myTeam.id] ? "🔓 열기" : "🔒 잠그기"}</button>}</div>
        {renameZone && (
          <form className={styles.teamForm} onPointerDown={(e) => e.stopPropagation()} onSubmit={(e) => {
            e.preventDefault();
            const name = String(new FormData(e.currentTarget).get("name") ?? "");
            socket.current?.emit("team:name", { id: renameZone.id, name }, (r: { ok: boolean; error?: string }) => { if (r.ok) setRenaming(null); else tell(r.error ?? "바꾸지 못했어요."); });
          }}>
            <label>{renameZone.name} 이름 <input name="name" maxLength={12} defaultValue={teams[renameZone.id] ?? ""} placeholder="예: 마케팅 드림팀" ref={renameInput} onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); setRenaming(null); } }} /></label>
            <button type="submit">바꾸기</button>
            <button type="button" onClick={() => setRenaming(null)}>닫기</button>
            <small>오피스 누구나 바꿀 수 있어요. 비우면 원래 이름</small>
          </form>
        )}
        {!simple && <button type="button" className={styles.chip} aria-expanded={listOpen} title="지금 마을에 있는 사람 보기" onClick={() => { setListOpen((v) => !v); /* 휴대폰: 펼친 메뉴 안쪽에 잘려서 열리지 않게 메뉴를 닫는다 */ setMore(false); }}>
          <span>마을 {room}</span><span>함께 <b>{stats.people}</b>명</span><span>집중 <b>{stats.focusing}</b>명</span><span>오늘 함께 공부한 시간 <b>{hours(stats.minutes)}</b></span><span aria-hidden="true">{listOpen ? "▴" : "▾"}</span>
        </button>}
        </div>
        {listOpen && (
          <section data-keep className={styles.roster} aria-label="지금 마을에 있는 사람" onPointerDown={(e) => e.stopPropagation()}>
            <header><b>지금 함께 {people.length}명</b>{admin && <button type="button" className={styles.gather} onClick={gatherAll} title="이 방 사람 모두를 내 옆으로">📣 모두 모으기</button>}<button type="button" aria-label="목록 닫기" onClick={() => setListOpen(false)}>✕</button></header>
            <ul>
              {[...people].sort((a, b) => Number(b.pid === meId) - Number(a.pid === meId) || a.name.localeCompare(b.name, "ko")).map((p) => (
                <li key={p.pid}>
                  <button type="button" onClick={() => { setCard(p.pid); setListOpen(false); }}>
                    <span className={styles.face}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {looks[lookOf(p)] && <img src={looks[lookOf(p)].stand} alt="" draggable={false} />}
                    </span>
                    <b>{p.name}</b>{p.pid === meId && <em>나</em>}{spots[p.pid] && <small>{spots[p.pid]}</small>}{muted.has(p.name) && <small>차단함</small>}
                    {p.focus && <small data-tick={minute}>📖 {TOPICS[p.focus.topic]}</small>}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        {cardOf && (
          <section data-keep className={styles.personCard} data-grade={looks[lookOf(cardOf)]?.grade} aria-label={`${cardOf.name} 캐릭터`} onPointerDown={(e) => e.stopPropagation()}>
            <button type="button" className={styles.cardClose} aria-label="카드 닫기" onClick={() => setCard(null)}>✕</button>
            <div className={styles.cardBody}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {looks[lookOf(cardOf)] && <img src={looks[lookOf(cardOf)].stand} alt={`${cardOf.name} 전신`} draggable={false} />}
              {/* 캐릭터를 눌렀을 때와 같은 등급 카드(GAME-336b, 2026-12-31 사용자 「여기서 클릭했을때도 전설, 희귀 캐릭터 다르게」) */}
              {looks[lookOf(cardOf)]?.grade && <><span className={styles.cardGlints} aria-hidden="true"><i /><i /><i /><i /><i /></span><span className={styles.cardGrade}>{looks[lookOf(cardOf)]?.grade}</span></>}
            </div>
            {titleOf(cardOf.title) && <span className={styles.titleRibbon} data-grade={titleOf(cardOf.title)?.grade}>{titleOf(cardOf.title)?.icon} {titleOf(cardOf.title)?.label}</span>}
            <b>{cardOf.name}{cardOf.pid === meId && <em>나</em>}</b>
            <p>{cardOf.lv ? `Lv.${cardOf.lv}` : "Lv.-"}, 캐릭터 {cardOf.n ?? 0}명</p>
            <p className={styles.cardWhere}>📍 {spots[cardOf.pid] ?? (roomHouse(cardOf.place) ? `🏠 ${roomName(cardOf.place)}` : cardOf.place === "office" ? "🏢 오피스" : cardOf.place === "medieval" ? "🏰 중세 왕국" : cardOf.place === "fantasy" ? "🗺️ 판타지 모험대" : cardOf.place === "creator" ? "🎬 크리에이터 스튜디오" : cardOf.place === "golmok" ? "🏮 골목 마을" : cardOf.place === "cosmos" ? "🚀 우주 연구소" : "마을")}</p>
            {/* 「내 채널」(GAME-238): 스튜디오가 열린 사람끼리 서로 구독 */}
            <CardChannel key={cardOf.pid} nickname={cardOf.name} />
            <div className={styles.cardActions}>
              {cardOf.pid === meId
                ? <button type="button" onClick={() => { setCard(null); openLook(); }}>내 모습 바꾸기</button>
                : <>
                    <button type="button" data-main onClick={() => goTo(cardOf)}>👣 이 사람에게 가기</button>
                    <button type="button" onClick={() => summonTo(cardOf)}>📣 내 옆으로 부르기</button>
                    <button type="button" onClick={() => { setMenu(cardOf.pid); setCard(null); }}>더 보기</button>
                  </>}
            </div>
          </section>
        )}
      </div>
      {botOn && !mine?.focus && <p className={styles.appear} role="status">⭐ <b>꼬마 AI 등장!</b> <span>지도의 별로 달려가 먼저 잡으면 발자국 50</span></p>}
      {status && <p className={styles.status} role="status">{status}</p>}
      {note && <p className={styles.note} role="status">{note}</p>}
      {onAirNote && !muted.has(onAirNote.name) && <OnAirNote key={`${onAirNote.pid}${onAirNote.text ?? ""}`} nickname={onAirNote.name} text={onAirNote.text} onClose={() => setOnAirNote(null)} />}
      {channelOf && <ChannelDialog key={channelOf} channelKey={channelOf} onClose={() => setChannelOf(null)} />}
      {/* 숨바꼭질(GAME-189): 마을에서 열고 참가한다. 숨는 시간의 술래는 화면을 가린다 */}
      {hide?.phase === "hiding" && hide.seeker === meId && <div className={styles.hideBlind} role="status"><b>🙈 눈 감는 중</b><span>{hideLeft}초 뒤에 찾으러 가요</span></div>}
      {hideNews && <div key={hideNews.id} className={styles.hideFx} data-kind={hideNews.kind} role="status">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={hideNews.kind === "found" ? "/space/hide-found.webp" : "/space/hide-caught.webp"} alt="" draggable={false} />
        <p><b>{hideNews.kind === "found" ? "찾았다!" : hideNews.kind === "caught" ? "들켰다!" : "잡혔어요!"}</b>{hideNews.kind !== "caught" && <span>{hideNews.name}</span>}</p>
      </div>}
      {hideAsk && hide && <BigCall icon="🙈" tab="🙈 숨바꼭질 모집 중" title="숨바꼭질 모집 중!" onClose={() => setHideCallOff(true)}
        actions={[{ label: "안 할래요", onClick: () => setHideCallOff(true) }, { label: "참가하기", main: true, onClick: () => hideAct("hide:join") }]}>
        <p className="text-lg font-bold">{hide.players.length}명 참가, 시작까지 <em className="not-italic text-[#d9432f] tabular-nums">{hideLeft}초</em></p>
        <GatherNames players={hideNames} me={meId} card />
        <p>{hideHere ? "지금 있는 곳에서 해요" : `${hideZoneName}에서 해요. 참가하면 그곳으로 이동해요`}</p>
        <p>끝날 때까지 다른 존으로 갈 수 없어요</p>
      </BigCall>}
      {/* 가운데 모집 카드가 떠 있으면 위쪽 막대는 중복이라 숨긴다(2026-12-16 사용자 「위에뜨는건 없어도될듯, 중복이니까」) */}
      {hide && (hideHere || hideMine || hide.phase === "gather") && !talk && !focusOpen && !hideAsk && <div className={styles.hideBar} data-gather={hide.phase === "gather" || undefined}>
        {hide?.phase === "gather" && <><div className={styles.hideRow}><span>🙈 숨바꼭질 모집 중: {hide.players.length}명, {hideLeft}초</span>{!hideMine ? <button type="button" onClick={() => hideAct("hide:join")}>참가</button> : <button type="button" onClick={() => hideAct("hide:leave")}>참가 취소</button>}</div><GatherNames players={hideNames} me={meId} /></>}
        {hide?.phase === "hiding" && <><span>{hide.seeker === meId ? "🙈 눈 감는 중" : hideMine ? "🏃 숨으세요!" : "🙈 숨바꼭질, 숨는 중"}</span><b className={styles.hideClock}>⏱ {hideLeft}초</b></>}
        {hide?.phase === "seek" && <><span>{hide.seeker === meId ? "🔦 내가 술래, 6번으로 쳐서 찾기" : hide.hiders.includes(meId) ? "🤫 숨는 중" : hide.found.includes(meId) ? "🔎 들켰어요" : "🙈 숨바꼭질"}, 숨은 사람 {hide.hiders.length}명</span><b className={styles.hideClock} data-soon={hideLeft <= 30 || undefined}>⏱ {Math.floor(hideLeft / 60)}:{String(hideLeft % 60).padStart(2, "0")}</b></>}
      </div>}
      <DrawGame getSocket={getSocket} me={meId} view={drawView.v} viewAt={drawView.at} quiet={playing || !!mine?.focus} tell={tell} standOf={(pid) => { const x = people.find((q) => q.pid === pid); return x ? looks[lookOf(x)].stand : undefined; }} />
      {hideHome && !hide && where !== hideHome && <div className={styles.hideBar}>
        <span>🙈 숨바꼭질이 끝났어요</span>
        <button type="button" onClick={hideBack}>{ZONES.find((z) => z.id === hideHome)?.label ?? "원래 존"}(으)로 돌아가기</button>
        <button type="button" onClick={() => setHideHome(null)}>여기 있기</button>
      </div>}
      {quest && current && (
        <section className={styles.quest} aria-label="마을 안내" onPointerDown={(e) => e.stopPropagation()}>
          <div className={styles.questTop}><span>처음 온 친구 안내</span><b>{STEPS.indexOf(current) + 1} / {STEPS.length}</b></div>
          <strong>{quest.title}</strong>
          <p>{phone && current === "react" ? "오른쪽 아래 「표정」을 누르고 하나를 골라요" : quest.hint}</p>
          <div className={styles.dots} aria-hidden="true">{STEPS.map((s) => <i key={s} data-on={(replay ?? done ?? []).includes(s)} data-now={s === current} />)}</div>
          <div className={styles.questEnd}>
            {current === "avatar" && <button type="button" className={styles.questGo} onClick={openLook}>내 모습 열기</button>}
            <button type="button" onClick={() => finish(current === "avatar" ? "avatar" : "skip")}>{current === "avatar" ? "안내 마치기" : "건너뛰기"}</button>
          </div>
        </section>
      )}
      {news && (
        <div key={news.text} className={styles.news} data-kind={news.kind} role="alert">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {news.kind === "bot" && <img src={village["bot-caught"]} alt="" draggable={false} />}
          <span aria-hidden="true">📢</span>
          {news.kind === "bot" ? <b><em>{news.text}</em>님이 AI봇을 잡아서<br />50발자국을 획득하셨습니다!</b> : <><b>{news.text}</b><small>{news.by}님의 공지</small></>}
          {/* 잡은 사람에게 축하 보내기. 한 번 누르면 끝 */}
          {news.kind === "bot" && news.pid && (
            <button type="button" className={styles.congrats} disabled={congrats} onPointerDown={(e) => e.stopPropagation()}
              onClick={() => { socket.current?.emit("cheer", news.pid, "congrats"); setCongrats(true); }}>{congrats ? "🎉 축하를 보냈어요" : "🎉 축하 보내기"}</button>
          )}
          {/* 닫기(2026-12-03 사용자 「x표시 만들어서 끌수잇게」): 공지는 대화 기록 줄에 남는다. ESC로도 닫힌다 */}
          <button type="button" className={styles.newsClose} aria-label="알림 닫기" onPointerDown={(e) => e.stopPropagation()} onClick={() => { clearTimeout(newsOff.current); setNews(null); }}>✕</button>
        </div>
      )}
      {botWon && (
        <div className={styles.botWon} role="status">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={village["bot-caught"]} alt="" draggable={false} /><b>{botWon}</b>
          <button type="button" className={styles.newsClose} aria-label="알림 닫기" onPointerDown={(e) => e.stopPropagation()} onClick={() => setBotWon(null)}>✕</button>
        </div>
      )}
      {party && <div className={styles.party} role="status"><b>🎉 마을 안내를 모두 마쳤어요!</b><span>언제든 놀러 와!</span></div>}
      {talker && talk && (
        <div className={styles.talk} role="dialog" aria-label={`${talker.name} 대화`} onPointerDown={(e) => e.stopPropagation()}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={village[`npc-${talker.id}`]} alt="" draggable={false} />
          <div>
            <b>{talker.name} <small>{talker.breed}</small></b>
            {churu && where === "golmok" && CATS.some((c) => c.id === talker.id) && <span className={styles.churuBond} role="img" aria-label={`친한 정도 ${HEARTS}칸 중 ${Math.min(HEARTS, churu.given[talker.id] ?? 0)}칸`}>{Array.from({ length: HEARTS }, (_, i) => <i key={i} data-on={i < (churu.given[talker.id] ?? 0)}>♥</i>)}{!churu.have && <small>퀴즈를 맞히면 츄르가 생겨요</small>}</span>}
            <p aria-live="polite">{talker.id === GUIDE && quest && talk.n === 0 ? quest.say : linesOf(talker)[talk.n]}</p>
            <div className={styles.talkEnd}>
              {talker.id === GUIDE && !current && <button type="button" className={styles.plain} onClick={() => { walked.current = 0; setReplay([]); setTalk(null); }}>안내 다시 보기</button>}
              {quizLeft.includes(talker.id) && <button type="button" className={styles.plain} onClick={() => { keys.current.clear(); target.current = null; setQuizNpc(talker); setTalk(null); }}>🐾 퀴즈</button>}
              {churu && where === "golmok" && CATS.some((c) => c.id === talker.id) && <button type="button" className={styles.plain} disabled={!churu.have || giving} onClick={() => void giveChuru(talker.id)}>🐟 츄르 주기 {churu.have}개</button>}
              <button type="button" onClick={() => meet(talker)}>{talk.n + 1 < linesOf(talker).length ? "다음" : "또 올게"}</button>
            </div>
          </div>
        </div>
      )}
      {nearCase && !closeNpc && !talk && !focusOpen && !caseSpot && (() => { const q = spotsHere.find((x) => x.id === nearCase); return q ? <button type="button" className={styles.sit} onClick={() => { keys.current.clear(); target.current = null; setCaseSpot(q.id); }}><kbd>E</kbd> {q.at.npc ? `🔍 ${q.name}에게 말 걸기` : q.at.img ? `🚪 ${q.name} 문 열기` : `✨ ${q.at.hide ?? ""} 뒤 빛나는 것 살펴보기`}</button> : null; })()}
      {closeNpc && !(botOn && nearBot) && !talk && !focusOpen && <button type="button" className={styles.sit} onClick={() => meet(closeNpc)}><kbd>E</kbd> {closeNpc.name}에게 말 걸기</button>}
      {botOn && nearBot && <button type="button" className={styles.grab} onPointerDown={(e) => { e.stopPropagation(); void grab(); }}><kbd>E</kbd> 꼬마 AI 잡기!</button>}
      {nearScreen && !(botOn && nearBot) && !seat && !closeNpc && !talk && !focusOpen && <button type="button" className={styles.sit} onClick={() => { keys.current.clear(); target.current = null; setScreenOpen(true); }}><kbd>E</kbd> 📺 전광판 신청곡</button>}
      {screenOpen && mine && <ScreenDialog screen={screen?.state ?? null} admin={admin} name={mine.name} near={nearScreen} onClose={() => setScreenOpen(false)}
        send={async (event, ...args) => { try { return await socket.current!.timeout(6000).emitWithAck(event, ...args); } catch { return { ok: false, error: "연결하지 못했어요. 잠시 뒤 다시 해 주세요." }; } }} />}
      {nearCourseBoardOn && !closeNpc && !talk && !focusOpen && !mine?.focus && <button type="button" className={styles.sit} onClick={() => { keys.current.clear(); target.current = null; setCourseBoardOpen(true); }}><kbd>E</kbd> 📌 내 과정 보기</button>}
      {nearRoulette && !closeNpc && !talk && !focusOpen && !mine?.focus && <button type="button" className={styles.sit} onClick={() => { keys.current.clear(); target.current = null; setLunchOpen(true); }}><kbd>E</kbd> 🎡 점심 메뉴 돌리기</button>}
      {seat && !nearRoulette && !nearMail && !nearHouse && !nearStand && !door && !nearBox && !closeNpc && !(botOn && nearBot) && !talk && !focusOpen && <button type="button" className={styles.sit} onClick={sit}><kbd>스페이스</kbd> 앉기</button>}
      {sheepNear !== null && sheepGot === null && !sheepOpen && !(botOn && nearBot) && !talk && !focusOpen && !mine?.focus && <button type="button" className={styles.grab} onPointerDown={(e) => { e.stopPropagation(); catchSheep(sheepNear); }}><kbd>E</kbd> 🐑 붉은 양 잡기!</button>}
      {nearBox && !door && !nearMail && !closeNpc && !(botOn && nearBot) && !talk && !focusOpen && <button type="button" className={styles.sit} onClick={() => setBoxOpen(true)}><kbd>E</kbd> 🎁 오늘의 선물상자 열기</button>}
      {door && !nearMail && !closeNpc && !(botOn && nearBot) && !talk && !focusOpen && !mine?.focus && <button type="button" className={styles.sit} onClick={() => openDoor.current(door)}><kbd>E</kbd> {door === "library" ? "📚 책장 열기" : door === "office" ? "🏢 오피스 들어가기" : door === "medieval" ? "🏰 중세 왕국 가기" : door === "creator" ? (admin ? "🎬 크리에이터 스튜디오 가기" : "🎬 크리에이터 스튜디오, 준비 중") : door === "fantasy" ? "🗺️ 판타지 모험대 가기" : door === "golmok" ? "🏮 골목 마을 가기" : door === "cosmos" ? "🚀 우주 연구소 가기" : door === "out" ? (roomHouse(where) ? "🚪 집 밖으로 나가기" : where === "fantasy" ? "🏰 중세 왕국으로 나가기" : where === "golmok" ? "🎬 스튜디오로 나가기" : where === "cosmos" ? "🏮 골목 마을로 나가기" : "🌳 마을로 나가기") : "📺 라이브 강의실 들어가기"}</button>}
      {nearStand && !nearMail && !door && !nearBox && !closeNpc && !(botOn && nearBot) && !talk && !focusOpen && <button type="button" className={styles.sit} onClick={() => { keys.current.clear(); target.current = null; openStand(nearStand); }}><kbd>E</kbd> {nearStand.startsWith("night-") ? (gmNight ? `${NIGHT_STALLS[nearStand.slice(6) as NightStallId].label}, 반값` : `${NIGHT_STALLS[nearStand.slice(6) as NightStallId].day}, 오픈 준비 중`) : nearStand in GOLMOK_SHOPS ? GOLMOK_SHOPS[nearStand as GolmokShopId].label : nearStand in CREATOR_STANDS ? CREATOR_STANDS[nearStand as CreatorStand].label : nearStand === "cave" ? "동굴 들어가기" : nearStand === "spirit" ? "내 정령 알아보기" : nearStand === "spring" ? "💧 샘의 기운 받기, 표식 10개까지 (1시간)" : nearStand === "apply" && marketDay ? (gmNight ? "🏮 야시장 가기" : "🏮 야시장 여는 때 보기") : nearStand === "apply" ? "🎪 야시장 입점 신청하기" : nearStand === "rank" ? "🏆 야시장 판매 랭킹 보기" : nearStand === "hall" ? "🏛️ 로아의 시장실 들어가기" : nearStand.startsWith("toy-") ? GOLMOK_TOYS[nearStand.slice(4) as GolmokToy].label : nearStand === "board" ? "📋 마을 게시판 보기" : nearStand === "gallery" ? "📷 마을 사진관 보기" : nearStand === "nest" ? "🥚 용 둥지: 드래곤 알 사기" : nearStand === "feed" ? "🧪 펫 영양제 사기" : nearStand === "race" ? "🐉 드래곤 경마장: 발자국 걸기" : nearStand === "train" ? "🗡️ 훈련장: 파이썬 훈련" : nearStand === "quest" ? "📜 오늘의 의뢰 보기" : nearStand === "wings" ? "🪽 루루의 날개 상점" : nearStand === "guardian" ? "🐉 오방신수의 집: 신수 모시기" : nearStand === "screen" ? (myScreen ? "🖥️ 화면 공유 끝내기" : "🖥️ 화면 공유하기") : "🛍️ 발자국 상점 들어가기"}</button>}
      {nearHouse && !houseOpen && !door && !nearStand && !nearBox && !closeNpc && !(botOn && nearBot) && !talk && !focusOpen && <button type="button" className={styles.sit} onClick={() => { keys.current.clear(); target.current = null; openHouse.current(nearHouse); }}><kbd>E</kbd> {houseHint(nearHouse, houseBoard)}</button>}
      {nearMail && !closeNpc && !(botOn && nearBot) && !talk && !focusOpen && !mine?.focus && <button type="button" className={styles.sit} onClick={() => setMailOpen(true)}><kbd>E</kbd> 📮 우편함에 의견과 버그 신고 넣기</button>}
      {linkAsk && <LinkDialog {...linkAsk} onClose={() => setLinkAsk(null)} />}
      {sheepOpen && <XmasBoxDialog event="sheep" onClose={() => setSheepOpen(false)} onLucky={(ticket) => socket.current?.emit("lucky", ticket)} />}
      {boxOpen && <XmasBoxDialog onClose={() => setBoxOpen(false)} onLucky={(ticket) => socket.current?.emit("lucky", ticket)} />}
      {wingShopOpen && where === "fantasy" && <WingShopPreview avatar={mine ? looks[lookOf(mine)]?.stand : undefined} shop={wingShop ?? undefined}
        onBuy={async (id) => { await wingApi({ do: "buy", wing: id }); footprintsChanged(); }}
        onEquip={(id) => { void equipWing(id).then(() => setWingShopOpen(false)).catch((error: Error) => tell(error.message)); }}
        onClose={() => setWingShopOpen(false)} />}
      {shopOpen && <ShopDialog onClose={() => setShopOpen(false)} />}
      {boardOpen && <BoardDialog data={board} admin={admin} onChange={setBoard} onClose={() => setBoardOpen(false)} />}
      {libraryOpen && <LibraryDialog onClose={() => setLibraryOpen(false)} onOutside={(href, host) => setLinkAsk({ href, host, by: "도서관" })} />}
      {courseBoardOpen && <CourseBoardDialog onClose={() => setCourseBoardOpen(false)} />}
      {lunchOpen && <LunchDialog onClose={() => setLunchOpen(false)} spin={() => new Promise((ok) => { const s = socket.current; if (!s) { ok({ ok: false, error: "연결이 끊겼어요." }); return; } s.timeout(5000).emit("lunch", (err: Error | null, r: { ok: boolean; n?: number; error?: string }) => ok(err ? { ok: false, error: "응답이 없어요. 잠시 뒤 다시 돌려 주세요." } : r)); })} />}
      {mailOpen && <MailDialog image={village.mailbox} onClose={() => setMailOpen(false)} />}
      {fortuneOpen && <FortuneDialog image={village.fountain} onClose={() => setFortuneOpen(false)} />}
      {houseOpen && <HouseDialog house={houseOpen} board={houseBoard} art={village} onBoard={setHouseBoard} onClose={() => setHouseOpen(null)} />}
      {decor?.model && !movingTo && roomHouse(where) && <button type="button" className={decorStyles.open} onClick={() => { keys.current.clear(); target.current = null; setHouseOpen(roomHouse(where)); }}>🏡 모델하우스, 이 집 입주하기</button>}
      {decor?.mine && !decorOn && !movingTo && <button type="button" className={decorStyles.open} onClick={() => { keys.current.clear(); target.current = null; setEntryOpen(false); setDecorOpen(true); }}>🛋️ 집 꾸미기</button>}
      {decor?.mine && !decorOn && !entryOpen && !movingTo && <button type="button" className={entryStyles.open} onClick={() => { keys.current.clear(); target.current = null; setEntryOpen(true); }}>🚪 집 출입</button>}
      {decor?.mine && entryOpen && !decorOn && <EntryPanel house={decor.house} onClose={() => setEntryOpen(false)}
        onPolicy={(policy) => new Promise<number>((ok) => { const s = socket.current; if (!s) { ok(0); return; } s.timeout(5000).emit("house:policy", policy, (err: Error | null, r?: { ok: boolean; out?: number }) => ok(!err && r?.ok ? r.out ?? 0 : 0)); })} />}
      {petCall !== null && decor?.mine && !decorOn && <PetCallPicker decor={decor} spotId={petCall} art={village}
        yard={houseBoard?.houses.find((x) => x.id === decor.house)?.yard ?? []} onDecor={setRoomDecor} onClose={() => setPetCall(null)} />}
      {decorOn && decor && <DecorPanel house={{ id: decor.house, grade: decor.grade }} decor={decor} art={village} picked={decorPick}
        yard={houseBoard?.houses.find((x) => x.id === decor.house)?.yard ?? []} at={() => live.current.get(me.current) ?? null}
        onDecor={setRoomDecor} onPick={setDecorPick} onClose={() => { setDecorOpen(false); setDecorPick(null); }} />}
      {houseDue && houseBoard && !houseOpen && <HouseDueChip left={new Date(houseDue.paidUntil).getTime() - new Date(houseBoard.now).getTime()} onOpen={() => { keys.current.clear(); target.current = null; setHouseOpen(HOUSES.find((h) => h.id === houseDue.id) ?? null); }} />}
      {houseNotice && !houseOpen && <HouseNotice board={houseNotice} onSeen={() => { houseCall({ do: "seen" }).then(setHouseBoard).catch(() => {}); }} onClose={() => setHouseNotice(null)} />}
      {photosOpen && <PhotoDialog image={village.gallery} onClose={() => setPhotosOpen(false)} onShoot={() => void shoot()} />}
      {shot && <CameraDialog studio={shotFromSet} photo={shot} place={guideZone(where) === "creator" ? "village" : guideZone(where) as Exclude<Where, RoomPlace | "creator" | "golmok" | "cosmos">} onClose={() => { setShot(null); setShotFromSet(false); }} />}

      {chosen && (
        // 다른 사람 카드(2026-12-03 사용자 「전신 사진도 보이게, 창 넓혀서 정보 위·기능 아래」): 사람 목록 전신 카드와 같은 모양
        <div className={`${styles.menu} ${styles.menuCard}`} data-grade={looks[lookOf(chosen)]?.grade} role="dialog" aria-label={`${chosen.name}님`} onPointerDown={(e) => e.stopPropagation()}>
          <button type="button" className={styles.cardClose} aria-label="닫기" onClick={() => setMenu(null)}>✕</button>
          <div className={styles.menuHead}>
            <div className={styles.cardBody}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {looks[lookOf(chosen)] && <img src={looks[lookOf(chosen)].stand} alt={`${chosen.name} 전신`} draggable={false} />}
              {/* 등급마다 다른 카드(GAME-336, 2026-12-30 사용자 「나오는 소개 카드창도 일반 희귀 전설 유니크 다르게」) */}
              {looks[lookOf(chosen)]?.grade && <><span className={styles.cardGlints} aria-hidden="true"><i /><i /><i /><i /><i /></span><span className={styles.cardGrade}>{looks[lookOf(chosen)]?.grade}</span></>}
            </div>
            <div className={styles.menuInfo}>
              {titleOf(chosen.title) && <span className={styles.titleRibbon} data-grade={titleOf(chosen.title)?.grade}>{titleOf(chosen.title)?.icon} {titleOf(chosen.title)?.label}</span>}
              <b>{chosen.name}</b>
              <div className={styles.cardBlessings} aria-label="현재 가호">
                {([...new Set([...(chosen.spirit ? [chosen.spirit] : []), ...liveBuffs(chosen).map((b) => b.e)])]).map((element) => (
                  <span key={element} title={`${chosen.spirit === element ? "본인 가호" : liveBuffs(chosen).filter((b) => b.e === element).map((b) => `${b.from}님이 준 가호`).join("\n")}\n${SPIRIT_BRIEF[element]}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={spiritImage(element)} alt="" width={28} height={28} draggable={false} />
                    {SPIRIT_NAMES[element]}의 가호
                  </span>
                ))}
              </div>
              <p>{chosen.lv ? `Lv.${chosen.lv}` : "Lv.-"}, 캐릭터 {chosen.n ?? 0}명</p>
              <p className={styles.cardWhere}>📍 {spots[chosen.pid] ?? (roomHouse(chosen.place) ? `🏠 ${roomName(chosen.place)}` : chosen.place === "office" ? "🏢 오피스" : chosen.place === "medieval" ? "🏰 중세 왕국" : chosen.place === "fantasy" ? "🗺️ 판타지 모험대" : chosen.place === "creator" ? "🎬 크리에이터 스튜디오" : "🌳 마을")}</p>
              {chosen.focus && <p>📖 {TOPICS[chosen.focus.topic]} 집중 중</p>}
              {liveBuffs(chosen).map((b) => <p key={b.e} className={styles.cardBuff}>✨ <b>{SPIRIT_NAMES[b.e]}의 가호</b>, {b.from}님이 나눠줌, {Math.max(1, Math.ceil((b.until - Date.now()) / 60000))}분 남음<br /><span>{SPIRIT_BRIEF[b.e]}</span></p>)}
              {SKILLS[chosen.char] && <p>{SKILLS[chosen.char].icon} {looks[lookOf(chosen)]?.grade ? `${looks[lookOf(chosen)].grade} 스킬` : "스킬"}: <b>{SKILLS[chosen.char].name}</b></p>}
              {muted.has(chosen.name) && <p>🚫 차단한 사람</p>}
            </div>
          </div>
          {/* 채널 한 줄(2026-12-30 사용자 「채널도 안보이네」): 캐릭터를 눌러 여는 카드에도 넣는다. 채널이 없으면 아무것도 안 보인다 */}
          <div className={styles.menuChannel}><CardChannel key={chosen.pid} nickname={chosen.name} /></div>
          <div className={styles.menuActions}>
          <button type="button" onClick={() => { socket.current?.emit("cheer", chosen.pid); setMenu(null); }}>📣 응원하기</button>
          {!muted.has(chosen.name) && <button type="button" onClick={() => { setShout(false); setWhisperTo({ pid: chosen.pid, name: chosen.name }); setLogOpen(true); setMenu(null); setTimeout(() => input.current?.focus(), 0); }}>🤫 귓속말</button>}
          {/* GAME-122 · 집중 중인 사람은 마을 서버가 신청을 막는다 — 고르기 전에 미리 알려 준다 */}
          <button type="button" disabled={!!chosen.focus} title={chosen.focus ? "집중이 끝나면 신청할 수 있어요" : undefined} onClick={() => { keys.current.clear(); target.current = null; setInvite(null); myAsk.current = { to: chosen.pid, id: null }; setDuel({ with: chosen.pid, name: chosen.name, id: null }); setMenu(null); }}>{chosen.focus ? "⚔️ 대결 (집중이 끝난 뒤에)" : "⚔️ 대결 (퀴즈와 타격)"}</button>
          <button type="button" onClick={() => { keys.current.clear(); target.current = null; setGift({ pid: chosen.pid, name: chosen.name }); setMenu(null); }}>🐾 선물</button>
          {!muted.has(chosen.name) && teamView?.team?.mineLeader !== false && (
            <button type="button" disabled={villageTeam.busy} onClick={() => void inviteVillageTeam(chosen.name)}>👥 팀 초대</button>
          )}
          {/* GAME-206 · 다른 팀 사람이면 그 팀에 팀 대결을 건다(팀 창 대신 프로필에서) */}
          {rival && rival.name === chosen.name && !muted.has(chosen.name) && (
            <button type="button" disabled={rival.team.busy && !villageTeam.duel} title={rival.team.busy ? "그 팀은 지금 다른 대결 중이에요" : undefined}
              onClick={() => { keys.current.clear(); target.current = null; setTeamDuelTarget(rival.team.tag); setTeamDuelHidden(""); setTeamDuelOpen(true); setMenu(null); }}>⚔️ 팀 대결, {rival.team.name}{rival.team.busy && " (대결 중)"}</button>
          )}
          {blessing?.element && <button type="button" onClick={() => { keys.current.clear(); target.current = null; setSharing({ pid: chosen.pid, name: chosen.name }); setMenu(null); }}>✨ {SPIRIT_NAMES[blessing.element]}의 가호 나눠주기{blessing.shareLeft !== undefined && `, 오늘 ${Math.max(0, blessing.shareLeft)}/3`}</button>}
          {SKILLS[chosen.char] && <button type="button" onClick={() => {
            const off = !skillOff;
            skillOffRef.current = off; setSkillOff(off); setSkillFx([]); setRoses([]); setMenu(null);
            try { if (off) localStorage.setItem(SKILL_OFF, "1"); else localStorage.removeItem(SKILL_OFF); } catch { /* 이번에만 */ }
            tell(off ? "다른 사람의 스킬 효과를 껐어요. 내 스킬은 그대로 보여요." : "다른 사람의 스킬 효과를 다시 켰어요.");
          }}>✨ 스킬 효과 {skillOff ? "켜기" : "끄기"}</button>}
          <button type="button" onClick={() => {
            const n = new Set(muted), off = n.delete(chosen.name);
            if (!off) n.add(chosen.name);
            saveBlocked(n);
            setMuted(n);
            setMenu(null);
            tell(off ? `${chosen.name}님 차단을 풀었어요.` : `${chosen.name}님을 차단했어요. 말, 응원, 선물 알림, 대결 신청이 보이지 않아요.`);
          }}>{muted.has(chosen.name) ? "차단 풀기" : "차단"}</button>
          {admin && <button type="button" onClick={() => { if (confirm(`${chosen.name}님을 10분 동안 내보낼까요?`)) socket.current?.emit("kick", chosen.pid, () => {}); setMenu(null); }}>내보내기</button>}
          </div>
        </div>
      )}

      {/* 팀 화면 공유(2026-12-07): 같은 팀 구역 사람에게만 */}
      {where === "office" && myTeam && <TeamCall key={`${meId}${myTeam.id}`} actRef={shareAct} getSocket={getSocket} me={meId} zone={myTeam.id} zoneName={myTeam.name} nameOf={(pid) => people.find((p) => p.pid === pid)?.name ?? "팀원"} faceOf={(pid) => { const p = people.find((x) => x.pid === pid); return p && looks[lookOf(p)]?.stand; }} tell={tell} onScreen={setMyScreen} />}
      {mapOpen && !simple && !phone && !roomHouse(where) && <MiniMap place={where} read={readMap} ctx={mapCtx} pins={casePins}
        onGo={(p) => { goal.current = null; target.current = p; }} onOpen={() => { keys.current.clear(); setBigMap(true); }} />}
      {bigMap && !roomHouse(where) && (
        <BigMap onClose={() => setBigMap(false)} pal={where === "fantasy" ? "숲 동물" : where === "medieval" ? "고양이" : "강아지"}>
          <MiniMap big place={where} read={readMap} ctx={mapCtx} pins={casePins}
            onGo={(p) => { goal.current = null; target.current = p; setBigMap(false); }} />
        </BigMap>
      )}
      {/* 왼쪽 패널: 팀 · 오늘 할 일을 따로따로 접는다(2026-12-22 「따로따로 접을수있게 해줘」). 접힌 패널은 작은 단추로 남는다 */}
      {meId && !simple && (!phone || phonePanel) && (
        <div className={styles.leftStack} onPointerDown={(e) => e.stopPropagation()}>
          {phone && phonePanel !== "team" ? null : !phone && panelsFold.is(folded, "team") ? (
            <button type="button" className={styles.panelsIcon} title="팀 펼치기" aria-label="팀 패널 펼치기" onClick={() => panelsFold.set("team", false)}>👥 <small>팀</small> ▸</button>
          ) : (<div className={styles.foldBox}>{/* 접기 버튼은 판 제목 오른쪽에 둔다(2026-12-29 사용자 「같은 패널에서 접게」) */}
            <button type="button" className={styles.panelsFold} title="팀 접기" aria-label="팀 접기" onClick={() => (phone ? setPhonePanel(null) : panelsFold.set("team", true))}>{phone ? "✕" : "◀"}</button>
            <VillageTeamCard state={teamView} invites={teamInvites} online={(name) => people.some((p) => p.name === name)}
              onOpen={() => { keys.current.clear(); target.current = null; setMenu(null); setTeamOpen(true); void villageTeam.refresh(); }} />
          </div>)}
          {todayZones(studioToday, todoZone(where), creatorOn, golmokOn).length > 0 && (!phone || phonePanel === "today") && (!phone && panelsFold.is(folded, "today") ? (
            <button type="button" className={styles.panelsIcon} title="오늘 할 일 펼치기" aria-label={`오늘 할 일 펼치기${todayLeftCount ? `, 오늘 남은 미션 ${todayLeftCount}개` : ""}`} onClick={() => panelsFold.set("today", false)}>
              📋 <small>오늘 할 일</small>{todayLeftCount > 0 && <span className={styles.todayCount}>{todayLeftCount}</span>} ▸
            </button>
          ) : (<div className={styles.foldBox}>
            <button type="button" className={styles.panelsFold} title="오늘 할 일 접기" aria-label="오늘 할 일 접기" onClick={() => (phone ? setPhonePanel(null) : panelsFold.set("today", true))}>{phone ? "✕" : "◀"}</button>
            <TodayPanel key={todoZone(where)} today={studioToday} here={todoZone(where)} creatorOn={creatorOn} golmokOn={golmokOn} onGuide={() => setGuideOpen(true)} />
          </div>))}
        </div>
      )}
      <div className={styles.mapTools} onPointerDown={(e) => e.stopPropagation()}>
        {/* 꼬마 AI 남은 시간: 도구 줄 맨 위에 둔다. 따로 띄워 두면 간단히 단추가 생기며 줄이 길어져 겹쳤다(2026-12-22 사용자 「간단히 버튼도 겹친다 봇이랑」) */}
        {!simple && !phone && !botOn && botAt && <BotCountdown at={botAt} image={village.bot} />}
        {phone ? (!roomHouse(where) && <button type="button" className={styles.mapBtn} aria-label="지도 크게 보기" onClick={() => { keys.current.clear(); setBigMap(true); }}>🗺️</button>) : <>
        <button type="button" className={styles.simpleToggle} aria-pressed={simple} title={simple ? "숨긴 판을 모두 다시 보여요" : "옆 판들을 숨기고 지도만 크게 봐요"}
          onClick={() => { simpleView.set(!simple); setDockOpen(false); }}>{simple ? "👁️ 다 보기" : "👁️ 간단히"}</button>
        <div className={styles.zoom} role="group" aria-label="지도, 확대와 축소">
          <button type="button" aria-label="확대" title="확대 (스크롤)" onClick={() => zoomBy(ZOOM.step)}>＋</button>
          <button type="button" aria-label="원래 크기" title="원래 크기" onClick={() => zoomBy(0)}>1×</button>
          <button type="button" aria-label="축소" title="축소 (스크롤)" onClick={() => zoomBy(-ZOOM.step)}>－</button>
          <button type="button" aria-label={mapOpen ? "미니맵 닫기" : "미니맵 열기"} title="미니맵" aria-pressed={mapOpen} onClick={() => setMapOpen((v) => !v)}>🗺️</button>
        </div>
        </>}
        {!simple && !phone && (spirit || !!blessing?.received?.length) && <div className={styles.spiritTools}>
          <SpiritBlessingBadge spirit={spirit ?? null} stars={blessing?.preview && blessing.preview !== blessing.element ? 1 : blessing?.stars} preview={!!blessing?.preview} received={blessing?.received ?? []} />
          {spirit && tracesReady && (
            <div className={styles.spiritPlantRow}>
              <button type="button" className={styles.spiritPlant} onClick={() => void plantSpirit()} title={traceQuota?.remaining === 0 ? "C: 표식 심기 (가장 오래된 내 표식이 새 표식으로 바뀌어요)" : "C: 정령 표식 심기"}
                onKeyDown={(event) => { if (event.key === " ") event.stopPropagation(); }}>
                표식 심기<kbd className={styles.key} aria-hidden="true">C</kbd>
              </button>
              {traceQuota && <span className={styles.spiritQuota} role="status" title={`내 표식은 동시에 ${traceQuota.limit}개까지 남아요. 더 심으면 가장 오래된 것이 사라져요.`} aria-label={`내 표식 ${traceQuota.limit}개 중 ${traceQuota.limit - traceQuota.remaining}개 심음`}>
                표식 {traceQuota.limit - traceQuota.remaining}/{traceQuota.limit}
              </span>}
            </div>
          )}
        </div>}
      </div>
      <Stick onMove={(v) => { stick.current = v; }} />

      <div className={styles.bottom}>
        {/* 대화창은 채팅 바 바로 위에 붙여 「여기서 쓴 말이 여기 올라온다」가 보이게 한다 (2026-12-02 사용자 요청) */}
        <div className={styles.dock} data-log={logOpen && !talker && !(simple && !dockOpen && !whisperTo)} ref={dock}>
        {/* 간단히 보기: 아래 판은 💬 하나. 누르면 다시 펴진다. 귓속말을 고르면 저절로 펴진다 */}
        {simple && !dockOpen && !whisperTo ? (
          <button type="button" className={styles.dockOpen} aria-label="채팅과 버튼 펼치기" title="채팅과 버튼 펼치기" onClick={() => setDockOpen(true)}>💬</button>
        ) : <>
        {logOpen && !talker && (
          <section className={styles.log} aria-label="마을 대화" onPointerDown={(e) => e.stopPropagation()}>
            <header><b>💬 대화</b><button type="button" aria-label="대화창 닫기" title="닫기" onClick={() => setLogOpen(false)}>✕</button></header>
            <ol ref={logList}>
              {lines.length === 0 && <li className={styles.quiet}>아직 오간 말이 없어요. 먼저 인사해 볼까요?</li>}
              {lines.filter((l) => !muted.has(l.name)).map((l) => (
                <li key={l.id} className={l.whisper ? styles.whisper : l.team ? styles.teamLine : undefined}>{(() => { const tag = lineTag(l); return tag && <span className={styles.logTag} title={tag.title}>{tag.text}</span>; })()}{l.whisper ? <button type="button" className={styles.whisperName} title={`${l.whisper.name}님에게 귓속말`} onClick={() => { setShout(false); setWhisperTo({ pid: l.whisper!.pid, name: l.whisper!.name }); input.current?.focus(); }}>{l.name}</button> : <b>{l.name}</b>}{" "}
                  {/* 링크는 http·https만, 우리 사이트는 새 탭으로 바로, 바깥은 어디로 가는지 먼저 보여 준다 */}
                  {splitLinks(l.text, location.hostname).map((p, i) => "href" in p
                    ? <a key={i} href={p.href} target="_blank" rel="noopener noreferrer nofollow ugc" title={p.href} className={styles.link}
                        onClick={(e) => { if (!p.inside) { e.preventDefault(); setLinkAsk({ href: p.href, host: p.host, by: l.name }); } }}>{p.text}</a>
                    : <span key={i}>{p.text}</span>)}
                </li>
              ))}
            </ol>
            <p className={styles.scopeNote} data-scope={scopeNow} aria-live="polite">{scopeNote(scopeNow, { whisperName: whisperTo?.name, zone: myZone })}</p>
          </section>
        )}
        {/* 대화창을 닫아도 팀 · 귓속말 · 공지는 누가 보는지 알 수 있게 */}
        {!(logOpen && !talker) && scopeNow !== "all" && <p className={styles.scopeChip} data-scope={scopeNow}>{scopeNote(scopeNow, { whisperName: whisperTo?.name, zone: myZone })}</p>}
        {/* 버튼은 한 벌이고, 놓는 자리만 컴퓨터와 휴대폰이 다르다(GAME-344) */}
        {(() => {
          const chatB = <button type="button" aria-pressed={logOpen} onClick={() => setLogOpen((v) => !v)} aria-label={logOpen ? "대화창 닫기" : "대화창 열기"} title={logOpen ? "대화창 닫기" : "대화창 열기"}>💬</button>;
          const lookB = <button type="button" className={styles.lookOpen} disabled={!mine} aria-label="내 모습 바꾸기" onClick={openLook}>👕 <span>내 모습</span></button>;
          const shotB = <button type="button" disabled={shooting} aria-label="지금 화면 사진 찍기" title="지금 보이는 마을 화면을 찍어요" onClick={() => void shoot()}>{shooting ? "⏳" : "📷"}</button>;
          const botB = admin && <button type="button" aria-label="꼬마 AI 부르기" title="꼬마 AI를 지금 불러요(10분에 한 번)" onClick={callBot}>🤖</button>;
          const formB = <form ref={chatForm} onSubmit={speak} className={scopeNow === "notice" ? styles.noticing : scopeNow === "whisper" ? styles.whispering : scopeNow === "team" ? styles.teamTalking : undefined}>
            {/* 보낼 범위(CLS-105): 전체 · 팀 · 귓속말. 팀이 없으면 「팀」은 고를 수 없고 이유를 보여 준다 */}
            <select className={styles.scopePick} value={scopeNow} aria-label="보낼 범위" title={hasTeam ? "누구에게 보낼지 골라요" : `누구에게 보낼지 골라요. ${NO_TEAM}`}
              onChange={(e) => { const v = e.target.value as ScopePick; setShout(v === "notice"); if (v === "notice") { setWhisperTo(null); setTimeout(() => input.current?.focus(), 0); return; } if (v !== "whisper") setWhisperTo(null); setChatScope(v); input.current?.focus(); }}>
              {scopeOptions({ hasTeam, admin }).map((o) => <option key={o.value} value={o.value} disabled={o.disabled} title={o.reason}>{o.label}</option>)}
            </select>
            {whisperTo && <button type="button" className={styles.whisperTag} aria-label={`${whisperTo.name}님에게 귓속말 그만하기`} title="귓속말 그만하기" onClick={() => { setWhisperTo(null); setChatScope("all"); }}>🤫 {whisperTo.name} ✕</button>}
            {scopeNow === "whisper" && !whisperTo && (
              <select className={styles.whisperPick} value="" aria-label="귓속말 받을 사람" onChange={(e) => { const p = people.find((q) => q.pid === e.target.value); if (p) { setWhisperTo({ pid: p.pid, name: p.name }); input.current?.focus(); } }}>
                <option value="" disabled>받는 사람 고르기</option>
                {whisperCandidates(people, meId, muted).map((p) => <option key={p.pid} value={p.pid}>{p.name}</option>)}
              </select>
            )}
            <input ref={input} value={draft} maxLength={MAX_TEXT} disabled={((quiet && chatMode === "all") || !!mine?.focus) && !(admin && shout)} aria-label="할 말" onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") e.currentTarget.blur(); }}
              title={scopeNote(scopeNow, { whisperName: whisperTo?.name, zone: myZone })}
              placeholder={scopeNow !== "all" ? scopePlaceholder(scopeNow, { whisperName: whisperTo?.name, allText: "" }) : mine?.focus ? "집중 중이에요" : quiet ? "여기는 조용히 공부하는 곳이에요" : myZone === "대표 자리" ? "오피스 전체에 공지돼요" : myZone === "회의실" ? "회의실 사람에게만 보여요" : myZone ? "오피스 전체에 보여요" : touch ? "여기에 말해 보세요" : "Enter를 누르고 말해 보세요"} />
          </form>;
          const musicB = <div className={styles.music} role="group" aria-label="마을 노래">
            {/* 전광판으로 넘긴 사람도 언제든 유코 노래로 돌아온다(2026-12-02 사용자 질문 「다시 도파민송으로 돌아갈 수도 있어?」) */}
            {where === "village" && !mainSong && <button type="button" aria-label="도파민 클래스 다시 듣기" title="도파민 클래스 다시 듣기" onClick={() => { setMainSong(true); setMusic({ ...music, on: true }); }}>🎵</button>}
            <button type="button" aria-pressed={music.on} aria-label={music.on ? "노래 끄기" : "노래 켜기"} title={music.on ? `노래 끄기${where === "office" ? ", 오피스 출근송" : where === "medieval" ? ", 중세 왕국의 아침" : where === "fantasy" ? ", 유코와 함께하는 신비한 숲" : where === "creator" ? `, ${CREATOR_SONG.title}` : where === "golmok" ? `, ${(gmNight ? GOLMOK_NIGHT_SONG : GOLMOK_SONG).title}` : mainSong ? ", 도파민 클래스" : screen?.state.now ? `, ♪ ${screen.state.now.title}` : ""}` : "노래 켜기 (바꾸기는 발표 무대에서)"} onClick={() => setMusic({ ...music, on: !music.on })}>{music.on ? "🔊" : "🔇"}</button>
            <input type="range" min={0} max={100} step={5} value={music.volume} disabled={!music.on} aria-label="노래 소리 크기" onChange={(e) => setMusic({ ...music, volume: e.target.valueAsNumber })} onPointerUp={(e) => e.currentTarget.blur()} />
          </div>;
          const reactB = <div className={styles.reacts} role="group" aria-label="감정 표현">
            {REACTIONS.map((r, i) => <button key={r} type="button" aria-label={`감정 표현 ${i + 1}`} title={`${i + 1}`} onClick={() => react(i)}>{r}<kbd className={styles.key} aria-hidden="true">{i + 1}</kbd></button>)}
            <button type="button" aria-label="가까운 사람 치기" title="6: 가까운 사람 툭 치기" onClick={punch}>🥊<kbd className={styles.key} aria-hidden="true">6</kbd></button>
            <button type="button" aria-label="춤추기" aria-pressed={!!mine?.dance} title="7: 춤추기(다시 누르거나 걸으면 멈춰요)" onClick={dance}>💃<kbd className={styles.key} aria-hidden="true">7</kbd></button>
            {/* 전설 전용 스킬(GAME-326): 전설 캐릭터일 때만 보인다 */}
            {mine && SKILLS[mine.char] && <button type="button" data-skill aria-label={`캐릭터 스킬 ${SKILLS[mine.char].name}`} title={`8: ${SKILLS[mine.char].name}. ${SKILLS[mine.char].how}`} onClick={castSkill}>{SKILLS[mine.char].icon}<kbd className={styles.key} aria-hidden="true">8</kbd></button>}
          </div>;
          const sitB = !mine?.focus && <button type="button" aria-pressed={!!mine?.sit} title="스페이스" onClick={() => (mine?.sit ? stand() : sit())}>{mine?.sit ? "🧍 일어나기" : "🪑 앉기"}<kbd className={styles.key} aria-hidden="true">Space</kbd></button>;
          const wingB = useTestWing && <button type="button" aria-pressed={testWingFlight} aria-keyshortcuts="Z" title={testWingFlight ? "Z: 날개를 접고 땅에 내려와요" : "Z: 날개로 날아올라요"} onClick={toggleFlight}>{testWingFlight ? "🪽 착지" : "🪽 이륙"}<kbd className={styles.key} aria-hidden="true">Z</kbd></button>;
          const rideB = canRide && !canFly && <button type="button" aria-pressed={rideNow} title={vehicleNow ? (rideNow ? `Z: ${vehicleNow.name}에서 내려요` : `Z: ${vehicleNow.name}에 타요`) : rideNow ? "Z: 드래곤에서 내려 옆에 데리고 다녀요" : "Z: 성인 드래곤에 올라타요"} onClick={toggleRide}>{vehicleNow?.icon ?? "🐉"} {rideNow ? "내리기" : "타기"}<kbd className={styles.key} aria-hidden="true">Z</kbd></button>;
          const flyB = canFly && <button type="button" aria-pressed={flyNow} title={flyNow ? "Z: 드래곤에서 내려 옆에 데리고 다녀요" : "Z: 드래곤을 타고 날아올라 무엇이든 넘어 가요"}
            onClick={toggleRide}>{flyNow ? "🐉 내리기" : "🪽 날기"}<kbd className={styles.key} aria-hidden="true">Z</kbd></button>;
          const marketB = gmNight && goodsOpen() && where !== "golmok" && !mine?.focus && <button type="button" data-market="" title="금, 토, 일 저녁 6시~자정, 누구나 갈 수 있어요" onClick={() => void goMarket()}>🏮 야시장 가기</button>;
          const focusB = mine?.focus
            ? <button type="button" className={styles.main} onClick={() => socket.current?.emit("focus", null)}>{phone ? "⏹️ 집중 끝내기" : `집중 끝내기 (${left(mine.focus)})`}</button>
            : <button type="button" className={styles.main} title="X: 지난번 집중을 바로 다시 시작" onClick={() => setFocusOpen(true)}>📖 집중하기<kbd className={styles.key} aria-hidden="true">X</kbd></button>;
          const foldB = simple && <button type="button" aria-label="채팅과 버튼 접기" title="다시 💬 하나로 접어요" onClick={() => { setDockOpen(false); setWhisperTo(null); }}>▾ 접기</button>;
          const skill = mine && SKILLS[mine.char];
          return phone ? <>
            <div className={styles.pad} onPointerDown={(e) => e.stopPropagation()}>
              {spirit && tracesReady && <button type="button" onClick={() => void plantSpirit()}>🌱 표식</button>}
              {marketB}{wingB}{rideB}{flyB}{sitB}
              {skill && <button type="button" data-skill aria-label={`캐릭터 스킬 ${skill.name}`} onClick={castSkill}>{skill.icon} 스킬</button>}
              <button type="button" aria-expanded={emotes} onClick={() => setEmotes((v) => !v)}>😊 표정</button>
              {focusB}
              {emotes && <div className={styles.emotes}>{reactB}</div>}
            </div>
            <div className={styles.phoneBar}>{chatB}{formB}</div>
          </> : <div className={styles.tools}>{chatB}{lookB}{shotB}{botB}{formB}{musicB}{reactB}{sitB}{wingB}{rideB}{flyB}{marketB}{focusB}{foldB}</div>;
        })()}
        </>}
        </div>
      </div>
      {!teamOpen && !teamDuelOpen && !playing && popInvites[0] && <TeamInvitePopup key={popInvites[0].id} invite={popInvites[0]}
        more={popInvites.length - 1} busy={villageTeam.busy} onAction={villageTeam.change}
        onLater={() => { const id = popInvites[0]?.id; if (id) setLaterInvites((prev) => new Set(prev).add(id)); }} />}
      {teamOpen && <VillageTeamDialog state={teamView} busy={villageTeam.busy} loadError={villageTeam.loadError}
        onClose={() => setTeamOpen(false)} onAction={villageTeam.change} onRefresh={() => void villageTeam.refresh()}
        />}
      {(teamDuelOpen || teamDuelAuto) && <TeamDuelDialog rival={teamDuelTarget} strike={teamStrike} onTicket={(ticket) => { socket.current?.timeout(4000).emit("teamstrike:go", ticket, () => {}); }}
        onClose={() => { setTeamDuelOpen(false); setTeamDuelTarget(""); setTeamDuelHidden(villageTeam.duel?.id ?? ""); void villageTeam.refresh(); }} />}
      {/* 우리 팀에 걸린 대결은 어느 존에 있든 알린다 */}
      {!teamDuelOpen && !teamDuelAuto && villageTeam.duel && <TeamDuelWatch duel={villageTeam.duel} quiet={playing || !!mine?.focus} onOpen={() => { keys.current.clear(); target.current = null; setTeamDuelHidden(""); setTeamDuelOpen(true); }} />}
      {atHq && !telepathy && !talk && !focusOpen && (
        <div className={styles.hqBar} onPointerDown={(e) => e.stopPropagation()}>
          <button type="button" onClick={callTeam}>📣 팀원 모두 부르기</button>
          <button type="button" onClick={openTelepathy}>🔮 팀 텔레파시</button>
        </div>
      )}
      {telepathy && <TelepathyDialog initial={telepathy} onStarted={() => socket.current?.emit("telepathy:call")} onClose={(game) => { telepathySkip.current = skipTelepathy(game, Date.now()); setTelepathy(null); }} />}
      {cave && where === "fantasy" && <CaveBossDialog initial={cave.initial} visit={cave.visit} onClose={() => setCave(null)} onCallTeam={callCaveTeam} />}
      {spiritOpen && where === "fantasy" && <SpiritWorkshopDialog onClose={() => setSpiritOpen(false)} offer={blessing} onOffer={setBlessing} />}
      {hallOpen && where === "golmok" && <GolmokHall onLights={setLights} onClose={() => setHallOpen(false)} />}
      {toy && where === "golmok" && <GolmokToys toy={toy} onLights={setLights} onClose={() => setToy(null)} />}
      {rankOpen && where === "golmok" && <StallRankDialog onClose={() => setRankOpen(false)} />}
      {applyOpen && <StallApplyDialog onBoard={setStalls} onClose={() => setApplyOpen(false)} />}
      {stallOpen !== null && stalls && where === "golmok" && <StallDialog key={stallOpen} id={stallOpen} board={stalls} onBoard={setStalls} onClose={() => setStallOpen(null)} />}
      {nightOpen && where === "golmok" && <NightMarketDialog key={nightOpen} stall={nightOpen} onClose={() => setNightOpen(null)} />}
      {gmShop && where === "golmok" && <GolmokShop shop={gmShop} onClose={() => { setGmShop(null); setTodayVer((v) => v + 1); }} />}
      {studioOpen && where === "creator" && <StudioDialog kind={studioOpen} onClose={() => { if (studioOpen === "aigallery") setGalleryVer((v) => v + 1); else setTodayVer((v) => v + 1); setStudioOpen(null); }} onShot={(b) => { setShotFromSet(true); setShot(b); }} onSaved={applyLook}
        look={mine ? looks[lookOf(mine)] ?? null : null}
        extras={{ pet: mine?.pet ? (() => { const t = parsePetTag(mine.pet); return t ? petImage(village, "stand", t.id, t.stage) : undefined; })() : undefined, title: titleOf(mine?.title) ? `${titleOf(mine?.title)?.icon} ${titleOf(mine?.title)?.label}` : undefined }} />}
      {guardianOpen && where === "fantasy" && <GuardianDialog onClose={() => setGuardianOpen(false)} onFollow={(m) => { setSpiritRead((n) => n + 1); return rejoin(m); }} />}
      {questOpen && <QuestDialog image={village.questboard ?? village.qboard} onClose={() => setQuestOpen(false)} onGo={goQuest} />}
      {nestOpen && <NestDialog images={village} admin={admin} onFollow={() => rejoin("🐉 드래곤이 나를 따라와요!")} onClose={() => setNestOpen(false)} />}
      {where === "medieval" && (ox || oxMine || (king?.pid === meId && king.until > nowMs)) && (
        <OxPanel ox={ox} now={nowMs} mine={oxMine} king={people.find((p) => p.pid === (ox?.king ?? king?.pid))?.name ?? null}
          kingLeft={king?.pid === meId && king.until > nowMs ? Math.ceil((king.until - nowMs) / 1000) : null}
          onAsk={askOx} onClear={() => setOxMine(null)} />
      )}
      {where !== "office" && mine && playCode && <OfficeCall key={playCode} onGo={() => jumpTo("office")} />}
      {where === "office" && mine && playCode && !tquiz && <OfficePanel key={playCode} code={playCode} name={mine.name} zone={/^오피스 (\d+)팀$/.exec(place)?.[1] ?? null} boss={admin && !!mine.sit && atBossSeat(mine)} teacher={admin} />}
      {/* 오피스 조별 퀴즈(GAME-284): 강사가 대표 자리에 앉으면 출제 패널, 오피스의 다른 사람에게는 문제 팝업 */}
      {where === "office" && mine && ((admin && mine.sit && atBossSeat(mine) && !playCode) || tquiz) && (
        <div className={teamQuizStyles.wrap}>
          {admin && mine.sit && atBossSeat(mine)
            ? <TeamQuizHost quiz={tquiz} names={teams} call={callTeamQuiz} />
            : tquiz && <TeamQuizPopup quiz={tquiz} zoneTeam={(() => { const z = zoneOf(mine); return z?.id.startsWith("team") ? z.id : null; })()} names={teams} call={callTeamQuiz} />}
        </div>
      )}
      {raceOpen && <RaceDialog images={village} onBet={() => setRaceKick((k) => k + 1)} onClose={() => setRaceOpen(false)} />}
      {caseSpot?.includes(":") && <CaseFiles key={caseSpot} spot={caseSpot} look={caseLook(mine ? looks[lookOf(mine)] : undefined)} onView={seeCase} onClose={(say) => { setCaseSpot(null); if (say) tell(say); }} />}
      {notebook && <CaseNotebook cases={cases} later={casesLater} where={where} onView={seeCase} onMap={() => { setNotebook(false); keys.current.clear(); setBigMap(true); }} onGo={(id, zone) => { setNotebook(false); setCaseWay(id); if (zone !== where) jumpTo(zone as Where, () => setCaseWay(null)); }} onClose={() => setNotebook(false)} />}
      {guideOpen && <GuideDialog where={todoZone(where)} creatorOn={creatorOn} golmokOn={golmokOn} onApply={stalls ? () => { setGuideOpen(false); setApplyOpen(true); } : undefined} onGo={(p) => { keys.current.clear(); goal.current = null; target.current = p; }} onClose={() => { setGuideOpen(false); setTodayVer((v) => v + 1); }} />}
      {/* 걸어 둔 판은 어느 존에 있든 출발·결과를 알린다 */}
      <RaceWatch kick={raceKick} quiet={raceOpen} onOpen={() => setRaceOpen(true)} />
      {feedOpen && <FeedDialog images={village} onGrown={() => rejoin("🐉 드래곤이 쑥 자랐어요!")} onClose={() => setFeedOpen(false)} />}
      {trainOpen && <TrainDialog onClose={() => setTrainOpen(false)} />}
      {lookOpen && mine && <LookDialog mine={mine} pets={village} onSaved={applyLook} onSpiritChanged={setBlessing} stand={looks[lookOf(mine)]?.stand} deco={mine.deco}
        wings={wingShop?.owned.length || myWing ? { selected: myWing, owned: wingShop?.owned ?? (myWing ? [myWing] : []), equip: equipWing } : undefined}
        onClose={() => { setLookOpen(false); finish("avatar"); }} />}
      {lessonOpen && <LessonDialog last={lastLesson} onClose={() => setLessonOpen(false)} />}
      {summon && !playing && <SummonInvite key={summon.at} at={summon.at} name={summon.name} face={fighter(summon.from, summon.name).face} cave={summon.cave} answer={(yes) => answerSummon(summon.from, yes)} onClose={() => setSummon((v) => (v?.at === summon.at ? null : v))} />}
      {must[0] && !playing && <BigCall key={must[0].id} icon={must[0].icon} tab={`${must[0].icon} ${must[0].title}`} title={must[0].title} onClose={() => (must[0].stall ? stallSeen(must[0].stall, false) : setMust((l) => l.slice(1)))}
        actions={must[0].stall ? [{ label: "확인", main: /-(back|got)-/.test(must[0].stall), onClick: () => stallSeen(must[0].stall!, false) }, ...(/-(back|got)-/.test(must[0].stall) ? [] : [{ label: must[0].stall.startsWith("stall-new-") ? "신청 보러 가기" : "내 신청 보기", main: true, onClick: () => stallSeen(must[0].stall!, true) }])] : must[0].market ? [{ label: "나중에", onClick: () => setMust((l) => l.slice(1)) }, { label: "야시장 가기", main: true, onClick: () => { setMust((l) => l.slice(1)); void goMarket(); } }] : must[0].office ? [{ label: "나중에", onClick: () => setMust((l) => l.slice(1)) }, { label: "오피스로 가기", main: true, onClick: () => { setMust((l) => l.slice(1)); jumpTo("office"); } }] : [{ label: must.length > 1 ? `다음 알림 (${must.length - 1})` : "확인", main: true, onClick: () => setMust((l) => l.slice(1)) }]}>
        {must[0].text && <p>{must[0].text}</p>}
      </BigCall>}
      {invite && !duel && !playing && <DuelInvite key={invite.id} id={invite.id} you={fighter(invite.from, invite.name)} send={sendDuel} onClose={() => setInvite((v) => (v === invite ? null : v))}
        onAccept={() => { keys.current.clear(); target.current = null; myAsk.current = null; setDuel({ with: invite.from, name: invite.name, id: invite.id }); setInvite(null); }} />}
      {duel && mine && <DuelDialog key={duel.id ?? duel.with} id={duel.id} me={fighter(meId, mine.name)} you={fighter(duel.with, duel.name)} hideYours={muted.has(duel.name)} notice={duelNotice} strike={strike} send={sendDuel} onAsked={(id) => { if (myAsk.current && myAsk.current.to === duel.with) myAsk.current = { to: duel.with, id }; }} onClose={() => { myAsk.current = null; setDuel(null); }} />}
      {gift && <GiftDialog key={gift.pid} you={fighter(gift.pid, gift.name)} onClose={() => setGift(null)}
        balance={async () => { const r = await fetch("/api/space/footprints", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }); return r.ok ? (await r.json()).footprints?.balance ?? null : null; }}
        send={async (m) => { try { return await socket.current!.timeout(6000).emitWithAck("gift", m); } catch { return { ok: false, error: "연결하지 못했어요. 잠시 뒤 다시 해 주세요." }; } }} />}
      {sharing && blessing?.element && <SpiritShareDialog key={sharing.pid} you={fighter(sharing.pid, sharing.name)} spirit={blessing.element} star={toStar(blessing.stars)} left={blessing.shareLeft}
        onShared={() => setSpiritRead((n) => n + 1)} onClose={() => setSharing(null)}
        send={async (m) => { try { return await socket.current!.timeout(6000).emitWithAck("spirit:share", m); } catch { return { ok: false, error: "연결하지 못했어요. 잠시 뒤 다시 해 주세요." }; } }} />}
      <VisitStamp open={stampOpen} onOpen={() => { keys.current.clear(); target.current = null; setStampOpen(true); }} onClose={() => setStampOpen(false)} onInvite={() => { setStampOpen(false); setInviteOpen(true); }} />
      {inviteOpen && <InviteDialog onClose={() => setInviteOpen(false)} />}
      {quizNpc && <QuizDialog id={quizNpc.id} npc={quizNpc.name} image={village[`npc-${quizNpc.id}`]} onClose={() => setQuizNpc(null)} onAnswered={(id) => setQuizLeft((left) => left.filter((npc) => npc !== id))} />}
      {focusOpen && <FocusDialog onStart={startFocus} onClose={() => setFocusOpen(false)} />}
    </div>
  );
}

function left(f: Focus): string {
  const m = Math.ceil((f.since + f.minutes * 60000 - Date.now()) / 60000);
  return m > 0 ? `${Math.min(m, f.minutes)}분 남음` : "곧 끝나요";
}

const LAST_FOCUS = "cf-space-last-focus";
/** 지난번에 시작한 집중(이 브라우저에만 기억) */
function readLastFocus(): { topic: number; minutes: number } | null {
  try {
    const v = JSON.parse(localStorage.getItem(LAST_FOCUS) ?? "null");
    return v && Number.isInteger(v.topic) && v.topic >= 0 && v.topic < TOPICS.length && (v.minutes === 25 || v.minutes === 50) ? { topic: v.topic, minutes: v.minutes } : null;
  } catch { return null; }
}

function FocusDialog({ onStart, onClose }: { onStart: (topic: number, minutes: number) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [topic, setTopic] = useState(0);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} className={styles.dialog} aria-label="집중하기" onClose={onClose} onPointerDown={(e) => { e.stopPropagation(); if (e.target === ref.current) ref.current?.close(); }}>
      <h2>무엇을 공부할까요?</h2>
      <div className={styles.topics} role="group" aria-label="공부할 것">
        {TOPICS.map((t, i) => <button key={t} type="button" aria-pressed={i === topic} onClick={() => setTopic(i)}>{t}</button>)}
      </div>
      <p>집중하는 동안 머리 위에 남은 시간이 보여요. 걸으면 끝나요. 다음부터는 <kbd>X</kbd>로 같은 집중을 바로 시작해요.</p>
      <div className={styles.starts}>
        <button type="button" onClick={() => onStart(topic, 25)}>25분 시작</button>
        <button type="button" onClick={() => onStart(topic, 50)}>50분 시작</button>
        <button type="button" className={styles.plain} onClick={() => ref.current?.close()}>나중에</button>
      </div>
    </dialog>
  );
}

/** 큰 지도 창. 누른 곳으로 걸어가며 닫힌다 */
function BigMap({ onClose, pal, children }: { onClose: () => void; pal: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} onPointerDown={(e) => e.stopPropagation()} aria-labelledby="bigmap-title"
      className="m-auto w-[min(var(--space-dialog-w),calc(100vw-24px))] rounded-3xl border-0 bg-paper p-4 text-ink shadow-xl backdrop:bg-ink/50">
      <div className="mb-3 flex items-center justify-between px-2">
        <h2 id="bigmap-title" className="text-lg font-bold">🗺️ 마을 지도 <small className="ml-1 text-sm font-normal text-mute">가고 싶은 곳을 누르면 걸어가요</small></h2>
        <button type="button" aria-label="지도 닫기" onClick={() => ref.current?.close()} className="grid h-10 w-10 place-items-center rounded-full text-xl hover:bg-gardenia">✕</button>
      </div>
      {children}
      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 px-2 text-xs text-ink-soft"><span><b className="text-[#e0392b]">●</b> 나</span><span><b className="text-[#4f7fc4]">●</b> 다른 사람</span><span><b className="text-[#8a5a3c]">●</b> {pal}</span><span><b className="text-[#ffc83d]">★</b> 꼬마 AI</span><span><b className="text-[#e2542f]">■</b> 우편함</span></p>
    </dialog>
  );
}

/** 다음 꼬마 AI까지 남은 시간. 오른쪽 확대 단추 위에 작게(2026-12-02 사용자 배치). 1초마다 바뀐다 */
function BotCountdown({ at, image }: { at: number; image?: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const left = Math.max(0, at - now), s = Math.floor(left / 1000);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60, two = (n: number) => String(n).padStart(2, "0");
  return (
    <p className={styles.botNext} title="다음 꼬마 AI가 나오기까지" aria-label={`다음 꼬마 AI까지 ${h > 0 ? `${h}시간 ` : ""}${m}분 ${sec}초`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {image ? <img src={image} alt="" draggable={false} /> : <span aria-hidden="true">🤖</span>}
      <b>{left > 0 ? `${h > 0 ? `${h}:` : ""}${two(m)}:${two(sec)}` : "곧!"}</b>
    </p>
  );
}

/** 손가락으로 움직이는 조이스틱(터치 기기에서만 보인다) */
function Stick({ onMove }: { onMove: (v: Spot | null) => void }) {
  const knob = useRef<HTMLSpanElement>(null);
  const put = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), max = r.width / 2 - 20;
    let x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    const far = Math.hypot(x, y);
    if (far > max) { x *= max / far; y *= max / far; }
    if (knob.current) knob.current.style.transform = `translate(${x}px, ${y}px)`;
    onMove(far < 10 ? null : { x: x / max, y: y / max });
  };
  const end = (e: React.PointerEvent) => { e.stopPropagation(); if (knob.current) knob.current.style.transform = ""; onMove(null); };
  return (
    <div className={styles.stick} aria-hidden="true"
      onPointerDown={(e) => { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); put(e); }}
      onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) put(e); }}
      onPointerUp={end} onPointerCancel={end}><span ref={knob} /></div>
  );
}
