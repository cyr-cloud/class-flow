import { signTracePosition, tracePosition } from '@/lib/space/spiritTraceToken';
import { GOLMOK_SHOPS, type GolmokShopId } from '@/lib/space/golmok';
import { buyNight, readNight } from '@/lib/space/nightMarket';
import { isSpirit } from '@/lib/space/spiritBlessing';
import { readSpiritPreview, writeSpiritPreview } from '@/lib/space/spiritPreview';
import { checkGame } from '@/lib/auth/game';
import { gameMessage } from '@/lib/auth/gameState';
import { authConfig } from '@/lib/auth/config';
import { readLiveLessons } from '@/lib/live/village';
import { readFootprints } from '@/lib/footprints/store';
import { LEVEL_STEPS, levelOf } from '@/lib/footprints/level';
import { claimLevel } from '@/lib/footprints/claim';
import { readLibrary } from '@/lib/space/library';
import { boxToday, openBox } from '@/lib/space/xmasBox';
import { hasTitle, newTitlesOf, shelfOf, titleOf, topTitle, wornTitle, type TitleMetric } from '@/lib/space/titles';
import { hasBadWord } from '@/chat-server/badwords.mjs';
import { chooseTitle, markTitlesSeen, readTitleTops, readTitles } from '@/lib/space/titleStore';
import { fortuneOf, kstDate } from '@/lib/space/fortune';
import { changeNotice, readBoard } from '@/lib/space/board';
import { buyMarketItem, readShop, SHOP_COSTUMES } from '@/lib/space/shop';
import { forSale, imagePath, isLookKey } from '@/lib/characters/model';
import { buyEgg, feedPet, followPet, lookPet, readNest } from '@/lib/space/nest';
import { buyGuardian, followGuardian, readGuardians } from '@/lib/space/guardianShop';
import { GUARDIAN_LUCKY, isGuardian, type GuardianId } from '@/lib/space/guardians';
import { buyWing, readWings, wearingWing, wearWing } from '@/lib/space/wings';
import { isWing, type WingId } from '@/lib/space/wingList';
import { buyGoods, chooseRide, readRides } from '@/lib/space/rides';
import { isVehicle, type VehicleId } from '@/lib/space/vehicles';
import { buyDeco, downFriendDeco, readDeco, reportFriendDeco, wearDeco, wearingDeco } from '@/lib/space/decos';
import { decodeDeco, decoItem, encodeDeco, isFriendDeco } from '@/lib/space/decoList';
import { readTrain, revealTrain, submitTrain } from '@/lib/space/train';
import { noteMistake } from '@/lib/practice/mistakes';
import { isPet, parsePetTag } from '@/lib/space/pets';
import { openOxToken, signOxAnswer, signOxQuestion } from '@/lib/space/oxToken';
import { oxAnswer, oxOpen } from '@/lib/space/oxStore';
import { createUserClient } from '@/lib/supabase/server';
import { characterFiles } from '@/lib/characters/files';
import { deletePhoto, listPhotos, reportPhoto, setPhoto } from '@/lib/space/photoStore';
import { isPhotoReason } from '@/lib/space/photos';
import { COMMENT_MAX, GUEST_MAX, isSocialKind } from '@/lib/space/guestbook';
import { addComment, addGuest, deleteComment, deleteGuest, listComments, listGuestbook, reportText, setText, toggleLike } from '@/lib/space/guestbookStore';
import { DUEL_STAKES, isDuelId } from '@/lib/duel/model';
import { settleStrike } from '@/lib/duel/strikeStore';
import { reportTeamStrike, teamStrikeTicket } from '@/lib/space/teamStrikeStore';
import { videoId } from '@/lib/space/screen';
import { isHouseDo, isMateBoardDo, isMateDo, isHouseId } from '@/lib/space/houses';
import { isEntryMode, readHouseEntry } from '@/lib/space/houseEntry';
import { housePass, housePolicy } from '@/lib/space/houseEntryTicket';
import { isFurnitureDo } from '@/lib/space/roomDecor';
import { checkVideo, luckyTicket, videoTicket } from '@/lib/space/video';
import { isOwnImagePath } from '@/lib/gallery/model';
import { isQuizTopic } from '@/lib/quiz/topics';
import { ALL_NPCS, FANTASY_NPC_IDS, GOLMOK_NPC_IDS, MEDIEVAL_NPC_IDS, OFFICE_NPC_IDS, isStep } from '@/lib/space/npcs';
import { eggWaiting, finishStep, readCloset, readLooks, readStroll, myTeamTag, myCourseTags, spaceCharacter, spaceTicket } from '@/lib/space/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// 같이 공부하기 마을 (GAME-31). 열어 둔 사람만(GAME-46).
// join: 입장권(프로필의 대표 캐릭터) · looks: 다른 사람 모습 그림 { keys } · step: 첫 안내에서 마친 일 { step } · closet: 고를 수 있는 내 캐릭터 · me: 수업 화면에서 걷는 내 캐릭터 · lessons: 지금 하는 강의
// quiz: 강아지가 낼 오늘 문제 { npc } · answer: 퀴즈 답 { id, choice, npc } · quizleft: 아직 물어볼 강아지들 · visit: 오늘 출석(하루 한 번, GAME-51) · duel: 퀴즈 대결 { do, id… } (GAME-34) · catch: 꼬마 AI를 잡은 값 { code } (GAME-56) — 문제·채점·하루 한 번은 DB 함수가 지킨다 (GAME-49)
export async function POST(request: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  if (action !== 'join' && action !== 'house' && action !== 'housemate' && action !== 'mateboard' && action !== 'furniture' && action !== 'houseentry' && action !== 'titles' && action !== 'title' && action !== 'fortune' && action !== 'photos' && action !== 'guestbook' && action !== 'social' && action !== 'looks' && action !== 'step' && action !== 'closet' && action !== 'me' && action !== 'lessons' && action !== 'quiz' && action !== 'answer' && action !== 'quizleft' && action !== 'studio' && action !== 'studioedit' && action !== 'studiobooth' && action !== 'studiointerview' && action !== 'studiomanager' && action !== 'golmokshop' && action !== 'churu' && action !== 'golmokhall' && action !== 'nightmarket' && action !== 'rides' && action !== 'escape' && action !== 'deco' && action !== 'visit' && action !== 'duel' && action !== 'catch' && action !== 'gift' && action !== 'footprints' && action !== 'level' && action !== 'library' && action !== 'xmasbox' && action !== 'sheepbox' && action !== 'board' && action !== 'shop' && action !== 'nest' && action !== 'wings' && action !== 'guardian' && action !== 'train' && action !== 'video' && action !== 'feedback' && action !== 'ox' && action !== 'focus' && action !== 'quest' && action !== 'spirit' && action !== 'cave' && action !== 'team' && action !== 'telepathy' && action !== 'race' && action !== 'teamduel') return Response.json({ message: '찾을 수 없는 요청입니다.' }, { status: 404 });
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(process.env.NEXT_PUBLIC_SITE_URL || request.url).origin) {
    return Response.json({ message: '사이트에서 다시 시도해주세요.' }, { status: 403 });
  }
  if (!authConfig()) return Response.json({ message: '준비 중입니다.' }, { status: 503 });
  const me = await checkGame({ readOnly: false });
  if (me.access === 'anonymous') return Response.json({ message: '로그인이 필요해요.' }, { status: 401 });
  if (!me.open || !me.userId) return Response.json({ message: gameMessage(me.state) }, { status: 403 });

  let body: Record<string, unknown> | null = null;
  try {
    const raw = await request.text();
    body = raw.length < 4096 ? JSON.parse(raw) : null;
  } catch { /* 아래에서 막는다 */ }
  if (!body || typeof body !== 'object') return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
  const headers = { 'Cache-Control': 'private, no-store' };

  if (action === 'looks') {
    const keys = Array.isArray(body.keys) ? body.keys : [];
    if (keys.length > 120 || !keys.every(isLookKey)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    return Response.json({ looks: await readLooks(keys as string[], me.access === 'admin') }, { headers });
  }

  // 마을 사진 갤러리(GAME-93): list · report { id, reason } · delete { id }(올린 사람·관리자) · hide/show { id }(관리자). 올리기는 /api/space/photo
  if (action === 'photos') {
    const id = body.id;
    if (body.do !== undefined && body.do !== 'list' && !Number.isSafeInteger(id)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    if (body.do === 'report') {
      if (!isPhotoReason(body.reason)) return Response.json({ message: '신고 이유를 골라 주세요.' }, { status: 400 });
      const r = await reportPhoto(id as number, body.reason);
      if (r.error) return Response.json({ message: r.error }, { status: 409 });
    } else if (body.do === 'delete') {
      if (!(await deletePhoto(id as number))) return Response.json({ message: '지우지 못했어요.' }, { status: 409 });
    } else if (body.do === 'hide' || body.do === 'show') {
      if (me.access !== 'admin') return Response.json({ message: '관리자만 할 수 있어요.' }, { status: 403 });
      if (!(await setPhoto(id as number, body.do === 'hide' ? 'hidden' : 'visible'))) return Response.json({ message: '바꾸지 못했어요.' }, { status: 409 });
    } else if (body.do !== undefined && body.do !== 'list') return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    const photos = await listPhotos();
    return photos ? Response.json({ photos, admin: me.access === 'admin' }, { headers }) : Response.json({ message: '사진을 불러오지 못했어요.' }, { status: 503 });
  }

  // 마을 방명록(GAME-210): list | add { body } · delete { id }(쓴 사람·관리자) · report { id, reason } · hide/show { id }(관리자)
  if (action === 'guestbook') {
    const id = body.id;
    if (body.do === 'add') {
      if (typeof body.body !== 'string' || !body.body.trim() || body.body.length > GUEST_MAX * 2) return Response.json({ message: '내용을 확인해 주세요.' }, { status: 400 });
      const err = await addGuest(body.body);
      if (err) return Response.json({ message: err }, { status: 409 });
    } else if (body.do !== undefined && body.do !== 'list') {
      if (!Number.isSafeInteger(id)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
      if (body.do === 'delete') { if (!(await deleteGuest(id as number))) return Response.json({ message: '지우지 못했어요.' }, { status: 409 }); }
      else if (body.do === 'report') {
        if (!isPhotoReason(body.reason)) return Response.json({ message: '신고 이유를 골라 주세요.' }, { status: 400 });
        const err = await reportText('guest', id as number, body.reason);
        if (err) return Response.json({ message: err }, { status: 409 });
      } else if (body.do === 'hide' || body.do === 'show') {
        if (me.access !== 'admin') return Response.json({ message: '관리자만 할 수 있어요.' }, { status: 403 });
        if (!(await setText('guest', id as number, body.do === 'hide' ? 'hidden' : 'visible'))) return Response.json({ message: '바꾸지 못했어요.' }, { status: 409 });
      } else return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    }
    const entries = await listGuestbook();
    return entries ? Response.json({ entries, admin: me.access === 'admin' }, { headers }) : Response.json({ message: '방명록을 불러오지 못했어요.' }, { status: 503 });
  }
  // 좋아요 · 댓글(GAME-210, 사진 · 방명록 글): like { kind, id } → { liked, likes } | comments { kind, id } · comment { kind, id, body } · uncomment/report/hide/show { kind, id, comment }
  if (action === 'social') {
    const { kind, id } = body;
    if (!isSocialKind(kind) || !Number.isSafeInteger(id)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    if (body.do === 'like') {
      const r = await toggleLike(kind, id as number);
      return 'error' in r ? Response.json({ message: r.error }, { status: 409 }) : Response.json(r, { headers });
    }
    if (body.do === 'comment') {
      if (typeof body.body !== 'string' || !body.body.trim() || body.body.length > COMMENT_MAX * 2) return Response.json({ message: '내용을 확인해 주세요.' }, { status: 400 });
      const err = await addComment(kind, id as number, body.body);
      if (err) return Response.json({ message: err }, { status: 409 });
    } else if (body.do === 'uncomment' || body.do === 'report' || body.do === 'hide' || body.do === 'show') {
      const c = body.comment;
      if (!Number.isSafeInteger(c)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
      if (body.do === 'uncomment') { if (!(await deleteComment(c as number))) return Response.json({ message: '지우지 못했어요.' }, { status: 409 }); }
      else if (body.do === 'report') {
        if (!isPhotoReason(body.reason)) return Response.json({ message: '신고 이유를 골라 주세요.' }, { status: 400 });
        const err = await reportText('comment', c as number, body.reason);
        if (err) return Response.json({ message: err }, { status: 409 });
      } else {
        if (me.access !== 'admin') return Response.json({ message: '관리자만 할 수 있어요.' }, { status: 403 });
        if (!(await setText('comment', c as number, body.do === 'hide' ? 'hidden' : 'visible'))) return Response.json({ message: '바꾸지 못했어요.' }, { status: 409 });
      }
    } else if (body.do !== 'comments') return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    const comments = await listComments(kind, id as number);
    return comments ? Response.json({ comments, admin: me.access === 'admin' }, { headers }) : Response.json({ message: '댓글을 불러오지 못했어요.' }, { status: 503 });
  }

  // 소원 분수 오늘의 운세(GAME-98): 회원 id와 한국 날짜로 미리 써 둔 문구를 고른다. 기록하지 않는다
  if (action === 'fortune') return Response.json({ fortune: fortuneOf(me.userId, kstDate()) }, { headers });

  // 집 분양(GAME-211): {} 상태 · { do: rent | prepay | upgrade | leave, house, grade? } · { do: seen }. 값 · 잔액 · 정산은 DB 함수가 지킨다
  if (action === 'house') {
    const client = await createUserClient();
    if (body.do !== undefined && (!isHouseDo(body.do) || (body.do !== 'seen' && !isHouseId(body.house)))) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400, headers });
    // 인사말은 남에게 보이는 글이라 욕설 · 비하 표현을 먼저 거른다(마을 서버 팀 이름과 같은 목록, LEGAL-33). 빠진 말은 신고 3건 가림으로 막는다
    if (body.do === 'greet' && typeof body.text === 'string' && hasBadWord(body.text)) return Response.json({ message: '쓸 수 없는 말이 들어 있어요. 다른 말로 써 주세요.' }, { status: 409, headers });
    const { data, error } = body.do === undefined ? await client.rpc('house_state')
      : await client.rpc('house_act', { p_house: body.do === 'seen' ? null : body.house, p_do: body.do, p_grade: typeof body.grade === 'number' && Number.isInteger(body.grade) ? body.grade : null,
          ...(body.do === 'greet' ? { p_text: typeof body.text === 'string' ? body.text.slice(0, 200) : '' } : {}),
          ...(body.do === 'yard' ? { p_pick: Array.isArray(body.pick) && body.pick.length === 2 && body.pick.every((v: unknown) => typeof v === 'string' && /^[a-z]{0,12}$/.test(v)) ? body.pick : [] } : {}) });
    if (error) {
      if (error.code === '42501') return Response.json({ message: '아직 들어갈 수 없는 곳이에요.' }, { status: 403, headers });
      if (error.code === 'P0001' || error.code === '40001') return Response.json({ message: error.message }, { status: 409, headers });
      return Response.json({ message: '집 정보를 불러오지 못했어요.' }, { status: 503, headers });
    }
    return Response.json({ board: data }, { headers });
  }

  // 룸메이트(GAME-287): { do: ask | cancel | yes | no | out | stay, house, user? }. 누가 무엇을 할 수 있는지는 DB가 지킨다
  if (action === 'housemate') {
    const user = typeof body.user === 'string' && /^[0-9a-f-]{36}$/i.test(body.user) ? body.user : null;
    if (!isMateDo(body.do) || !isHouseId(body.house) || (body.do === 'ask' && !user)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400, headers });
    const { data, error } = await (await createUserClient()).rpc('house_mate_act', { p_do: body.do, p_house: body.house, p_user: user });
    if (error) return Response.json({ message: error.code === 'P0001' ? error.message : error.code === '42501' ? '아직 들어갈 수 없는 곳이에요.' : '잠시 뒤에 다시 눌러 주세요.' }, { status: error.code === 'P0001' ? 409 : error.code === '42501' ? 403 : 503, headers });
    return Response.json({ board: data }, { headers });
  }

  // 마을 게시판 「룸메 구해요」(GAME-358): {} 목록 · { do: post | remove | report | wish | unwish | take, text?, user?, house? }
  if (action === 'mateboard') {
    const user = typeof body.user === 'string' && /^[0-9a-f-]{36}$/i.test(body.user) ? body.user : null, text = typeof body.text === 'string' ? body.text.slice(0, 200) : null;
    if (body.do !== undefined && !isMateBoardDo(body.do)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400, headers });
    if (body.do === 'post' && text && hasBadWord(text)) return Response.json({ message: '쓸 수 없는 말이 들어 있어요. 다른 말로 써 주세요.' }, { status: 409, headers });
    const client = await createUserClient();
    const { data, error } = body.do === undefined ? await client.rpc('house_mate_board') : await client.rpc('house_mate_board_act', { p_do: body.do, p_body: text, p_user: user, p_house: isHouseId(body.house) ? body.house : null });
    if (error) return Response.json({ message: error.code === 'P0001' ? error.message : error.code === '42501' ? '아직 들어갈 수 없는 곳이에요.' : '잠시 뒤에 다시 해 주세요.' }, { status: error.code === 'P0001' ? 409 : error.code === '42501' ? 403 : 503, headers });
    return Response.json({ board: data }, { headers });
  }

  // 집 안 꾸미기(GAME-212): { room: 집 } 그 방의 가구 · 바닥 · 벽지 · {} 내 가구 · { do: buy | place | move | remove | skin | pet, … }. 값 · 잔액 · 넓이는 DB 함수가 지킨다
  if (action === 'furniture') {
    const client = await createUserClient();
    const whole = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && Math.abs(v) < 1e9 ? v : null);
    const word = (v: unknown, re: RegExp) => (typeof v === 'string' && re.test(v) ? v : null);
    if (body.room !== undefined ? !isHouseId(body.room) : body.do !== undefined && (!isFurnitureDo(body.do) || (body.do !== 'buy' && !isHouseId(body.house)))) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400, headers });
    const { data, error } = body.room !== undefined ? await client.rpc('furniture_room', { p_house: body.room })
      : body.do === undefined ? await client.rpc('furniture_state')
      : await client.rpc('furniture_act', { p_do: body.do, p_item: word(body.item, /^[a-z0-9-]{2,24}$/), p_house: body.do === 'buy' ? null : body.house,
          p_x: whole(body.x), p_y: whole(body.y), p_id: whole(body.id), p_pet: word(body.pet, /^[a-z]{0,12}$/) });
    if (error) {
      if (error.code === '42501') return Response.json({ message: '아직 들어갈 수 없는 곳이에요.' }, { status: 403, headers });
      if (error.code === 'P0001' || error.code === '40001') return Response.json({ message: error.message }, { status: 409, headers });
      return Response.json({ message: '가구 정보를 불러오지 못했어요.' }, { status: 503, headers });
    }
    return Response.json(body.room !== undefined ? { room: data } : body.do === undefined ? { state: data } : { state: data?.state ?? null, room: data?.room ?? null }, { headers });
  }

  // 집 출입(GAME-222): { house } 들어가도 되는지(되면 마을 서버에 낼 들어가기 표) · { find } 초대할 사람 찾기 · { do: mode|invite|uninvite, house, mode?, user? } 집주인이 바꾸기.
  // 집주인에게는 출입 표(policy)도 준다 — 화면이 마을 서버에 보내 안에 있는 사람 가운데 못 있을 사람을 내보낸다
  if (action === 'houseentry') {
    const secret = process.env.CHAT_TOKEN_SECRET;
    if (!secret) return Response.json({ message: '준비 중입니다.' }, { status: 503, headers });
    const client = await createUserClient();
    const uuid = (v: unknown) => (typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v) ? v : null);
    if (body.find !== undefined) {
      if (typeof body.find !== 'string' || body.find.length > 20) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400, headers });
      const { data, error } = await client.rpc('house_entry_find', { p_q: body.find });
      return error ? Response.json({ message: '사람을 찾지 못했어요.' }, { status: 503, headers }) : Response.json({ people: Array.isArray(data) ? data : [] }, { headers });
    }
    const act = body.do;
    if (!isHouseId(body.house) || (act !== undefined && !(act === 'mode' ? isEntryMode(body.mode) : (act === 'invite' || act === 'uninvite') && uuid(body.user)))) {
      return Response.json({ message: '잘못된 요청입니다.' }, { status: 400, headers });
    }
    const { data, error } = act === undefined ? await client.rpc('house_entry', { p_house: body.house })
      : await client.rpc('house_entry_act', { p_do: act, p_house: body.house, p_mode: act === 'mode' ? body.mode : null, p_user: act === 'mode' ? null : uuid(body.user) });
    if (error) {
      if (error.code === '42501') return Response.json({ message: '아직 들어갈 수 없는 곳이에요.' }, { status: 403, headers });
      if (error.code === 'P0001') return Response.json({ message: error.message }, { status: 409, headers });
      return Response.json({ message: '집 출입을 확인하지 못했어요.' }, { status: 503, headers });
    }
    const entry = readHouseEntry(data);
    if (!entry) return Response.json({ message: '집 출입을 확인하지 못했어요.' }, { status: 503, headers });
    const team = typeof (data as { team?: unknown })?.team === 'string' ? (data as { team: string }).team : null;
    // 룸메이트는 출입을 어떻게 바꿔도 있을 수 있다: 「나만」이면 룸메이트 한 사람만 초대한 표를 준다
    const mateId = uuid((data as { mateId?: unknown })?.mateId);
    const guests = entry.mode === 'me' ? [] : entry.invites.map((g) => g.id).filter((g) => g !== mateId);
    return Response.json({
      entry,
      ...(entry.ok ? { pass: housePass(secret, me.userId, body.house) } : {}),
      ...(entry.mine ? { policy: housePolicy(secret, { ownerId: me.userId, house: body.house, mode: mateId && entry.mode === 'me' ? 'invited' : entry.mode, invites: mateId ? [mateId, ...guests] : guests, team: entry.mode === 'me' ? null : team }) } : {}),
    }, { headers });
  }

  if (action === 'me') {
    const mine = await readStroll(me.access === 'admin');
    return Response.json({ me: mine, egg: mine ? false : await eggWaiting() }, { headers });
  }

  if (action === 'visit') {
    const { data, error } = await (await createUserClient()).rpc('village_visit');
    return error ? Response.json({ message: '출석을 확인하지 못했어요.' }, { status: 503 }) : Response.json({ visit: data }, { headers });
  }

  // 우편함 (GAME-62): 버그 신고·의견
  if (action === 'feedback') {
    if (typeof body.kind !== 'string' || typeof body.text !== 'string' || body.text.length > 1200 || (body.device !== undefined && typeof body.device !== 'string') || (body.images !== undefined && !(Array.isArray(body.images) && body.images.length <= 3 && body.images.every((p) => isOwnImagePath(p, me.userId!))))) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    const { error } = await (await createUserClient()).rpc('send_feedback', { p_kind: body.kind, p_body: body.text, p_device: String(body.device ?? '').slice(0, 200), p_images: body.images ?? [] });
    return error ? Response.json({ message: error.code === 'P0001' ? error.message : '보내지 못했어요. 잠시 뒤 다시 해 주세요.' }, { status: error.code === 'P0001' ? 409 : 503 }) : Response.json({ ok: true }, { headers });
  }

  // 전광판 신청곡 (GAME-60): 유튜브에 있고 다른 곳에서 틀 수 있는 영상만 표를 준다
  if (action === 'video') {
    const v = typeof body.link === 'string' && body.link.length < 300 ? videoId(body.link) : null;
    if (!v) return Response.json({ message: '유튜브 영상 링크를 넣어 주세요.' }, { status: 400 });
    const key = process.env.CHAT_TOKEN_SECRET;
    if (!key || key.length < 32) return Response.json({ message: '마을 연결을 준비 중이에요.' }, { status: 503 });
    const found = await checkVideo(v);
    if (!found) return Response.json({ message: '없는 영상이거나 다른 사이트에서 재생할 수 없는 영상이에요.' }, { status: 409 });
    return Response.json({ ticket: videoTicket(key, { userId: me.userId, v, title: found.title }), title: found.title }, { headers });
  }

  // 명예의 전당 집중왕(2026-12-04): 집중 시작 { do: 'start', minutes: 25|50 } · 끝 { do: 'end' }. 시간은 DB 시계로 잰다
  if (action === 'focus') {
    if (body.do !== 'start' && body.do !== 'end') return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    if (body.do === 'start' && body.minutes !== 25 && body.minutes !== 50) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    const db = await createUserClient();
    // 오방신수 각성 ★3(GAME-188, 2026-12-15 사용자 「3단계 달성하면 전체 공지도 띄워줘, 전설 캐릭터 나왔을 때처럼」):
    // 집중을 끝낸 이번에 ★3이 된 신수가 있으면 전설 캐릭터와 같은 축하 표를 붙인다. 각성은 DB focus_end가 올리고, 여기서는 앞뒤만 견준다
    const secret = process.env.CHAT_TOKEN_SECRET;
    const before = body.do === 'end' && secret ? await readGuardians() : null;
    const { data, error } = body.do === 'start' ? await db.rpc('focus_start', { p_plan: body.minutes }) : await db.rpc('focus_end');
    if (error) return Response.json({ message: '집중 시간을 적지 못했어요.' }, { status: 503 });
    const risen = before?.owned.some((g) => g.following && g.awake < 3) ? (await readGuardians())?.owned.find((g) => g.awake === 3 && before.owned.some((o) => o.id === g.id && o.awake < 3)) : undefined;
    return Response.json({ ok: true, value: data, ...(risen && secret ? { lucky: luckyTicket(secret, { userId: me.userId, char: `${GUARDIAN_LUCKY}${risen.id}` }) } : {}) }, { headers });
  }
  if (action === 'footprints') return Response.json({ footprints: await readFootprints() }, { headers });
  // 상단 바: 발자국과 함께 닿은 레벨의 캐릭터를 받는다(캐릭터 조건표 v4). 받은 뒤에 읽어야 새 캐릭터가 맞다
  // 강의 도서관 책장(GAME-64): 유코스토어 상품 + 클래스플로우 유튜브 강의
  if (action === 'library') {
    const books = await readLibrary();
    return books ? Response.json({ books }, { headers }) : Response.json({ message: '책장을 불러오지 못했어요.' }, { status: 503 });
  }
  // 발자국 상점(GAME-72·140): 읽기 | buy { character, costume } | char { character }. 값·잔액은 DB 함수가 정한다
  if (action === 'shop') {
    const expected = typeof body.expected === 'number' && Number.isSafeInteger(body.expected) && body.expected > 0 ? body.expected : null;
    if (body.do === 'buy') {
      if (!Number.isInteger(body.character) || typeof body.costume !== 'string' || !SHOP_COSTUMES.includes(body.costume)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
      const err = await buyMarketItem(body.character as number, body.costume, expected);
      if (err) return Response.json({ message: err }, { status: 409 });
    }
    if (body.do === 'char') {
      if (!forSale(body.character as number)) return Response.json({ message: '아직 데려올 수 없는 캐릭터예요.' }, { status: 400 });
      const err = await buyMarketItem(body.character as number, null, expected);
      if (err) return Response.json({ message: err }, { status: 409 });
    }
    const shop = await readShop();
    return shop ? Response.json({ shop }, { headers }) : Response.json({ message: '발자국 상점을 불러오지 못했어요.' }, { status: 503 });
  }
  // 중세 훈련장 파이썬 훈련(GAME-88): 읽기 | submit { problem, stage, answer } | reveal { problem, stage }. 채점·발자국·하루 상한은 DB 함수가 정한다
  // 드래곤 경마장(GAME-202): 판·배당·결과·잔액·정산은 DB 함수(dragon_race)가 정한다. bet { dragon, amount, kind: win(1등 맞히기)|place(3등 안에 들기) } · cancel · seen { race } · 그 밖에는 지금 판 보기
  if (action === 'race') {
    const bet = body.do === 'bet';
    if (bet && (!Number.isInteger(body.dragon) || !Number.isInteger(body.amount))) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    // seen { race }: 그 판의 결과 창을 봤다(GAME-224, 같은 결과 창이 다시 뜨지 않게)
    const seen = body.do === 'seen';
    if (seen && !(Number.isInteger(body.race) && (body.race as number) > 0)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    const { data, error } = await (await createUserClient()).rpc('dragon_race', bet ? { p_do: 'bet', p_dragon: body.dragon, p_amount: body.amount, p_kind: body.kind === 'place' ? 'place' : 'win' } : seen ? { p_do: 'seen', p_race: body.race } : { p_do: body.do === 'cancel' ? 'cancel' : 'state' });
    if (error) return Response.json({ message: error.code === 'P0001' ? error.message : '경마장을 불러오지 못했어요.' }, { status: error.code === 'P0001' ? 409 : 503 });
    return Response.json({ race: data }, { headers });
  }
  if (action === 'train') {
    if (body.do === 'submit' || body.do === 'reveal') {
      const problem = body.problem, stage = body.stage, answer = body.answer;
      if (typeof problem !== 'string' || !/^TR-\d{3}$/.test(problem) || (stage !== 1 && stage !== 2 && stage !== 3)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
      if (body.do === 'reveal') {
        const r = await revealTrain(problem, stage);
        if (!('error' in r)) await noteMistake(problem, stage, 'reveal'); // 훈련장에서 정답 본 것도 오답 노트에(GAME-203, 오솔길과 같은 기록)
        return 'error' in r ? Response.json({ message: r.error }, { status: 409 }) : Response.json({ reveal: r }, { headers });
      }
      const blanks = Array.isArray(answer) && answer.length <= 8 && answer.every((a) => typeof a === 'string' && a.length <= 200);
      const output = !!answer && typeof answer === 'object' && !Array.isArray(answer) && typeof (answer as { output?: unknown }).output === 'string' && (answer as { output: string }).output.length <= 3000;
      if (stage === 1 ? !blanks : !output) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
      const r = await submitTrain(problem, stage, stage === 1 ? (answer as string[]) : { output: (answer as { output: string }).output });
      if ('error' in r) return Response.json({ message: r.error }, { status: 409 });
      await noteMistake(problem, stage, r.correct ? 'right' : 'wrong'); // 틀리면 오답 노트에, 다시 맞히면 빠진다(GAME-203)
      return Response.json({ result: r }, { headers });
    }
    const train = await readTrain();
    return train ? Response.json({ train }, { headers }) : Response.json({ message: '훈련장을 불러오지 못했어요.' }, { status: 503 });
  }
    // 용 둥지(GAME-82): 읽기 | buy(알 사기 · 바로 부화) | follow { pet | null } | feed { pet }(영양제, GAME-83). 값·뽑기는 DB 함수가 정한다
  // 오방신수(GAME-188): 목록 | buy { id } | follow { id | null }. 값·조건·각성은 DB가 정한다
  if (action === 'guardian') {
    if (body.do === 'buy' || body.do === 'follow') {
      if (body.do === 'buy' ? !isGuardian(body.id) : body.id !== null && !isGuardian(body.id)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
      const err = body.do === 'buy' ? await buyGuardian(body.id as GuardianId) : await followGuardian(body.id as GuardianId | null);
      if (err) return Response.json({ message: err }, { status: 409 });
    }
    const guardians = await readGuardians();
    return guardians ? Response.json({ guardians }, { headers }) : Response.json({ message: '신수를 불러오지 못했어요.' }, { status: 503 });
  }
  // 야시장 탈것(GAME-307): 목록 · 고르기 · 상점에서 사기(정가)
  if (action === 'rides') {
    if (body.do !== undefined && body.do !== 'use' && body.do !== 'buy') return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    if (body.do === 'use' && body.ride !== null && !isVehicle(body.ride)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    const err = body.do === 'use' ? await chooseRide(body.ride as VehicleId | null) : body.do === 'buy' ? await buyGoods('ride', body.ride, body.expected, false) : null;
    if (err) return Response.json({ message: err }, { status: 409 });
    const rides = await readRides();
    return rides ? Response.json({ rides }, { headers }) : Response.json({ message: '탈것을 불러오지 못했어요.' }, { status: 503 });
  }
  // 날개(2026-12-14 학생 공개): 목록·발자국 500으로 사기·달기/벗기. 값·잔액·권한은 DB가 정한다
  if (action === 'wings') {
    if (body.do === 'buy' || body.do === 'wear') {
      if (body.do === 'buy' ? !isWing(body.wing) : body.wing !== null && !isWing(body.wing)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
      const err = body.do === 'buy' ? await buyWing(body.wing as WingId) : await wearWing(body.wing as WingId | null) ?? (body.wing ? await chooseRide(null).then(() => null) : null); // 날개를 달면 탈것은 내려 둔다
      if (err) return Response.json({ message: err }, { status: 409 });
    }
    const wings = await readWings();
    return wings ? Response.json({ wings }, { headers }) : Response.json({ message: '날개를 불러오지 못했어요.' }, { status: 503 });
  }

  // 얼굴 꾸미기(GAME-244): 목록 · 발자국으로 사기(분장실) · 붙이기(내 모습). 값 · 잔액 · 권한은 DB가 정한다
  if (action === 'deco') {
    if (body.do === 'buy') {
      if (typeof body.id !== 'string' || !decoItem(body.id)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
      const err = await buyDeco(body.id);
      if (err) return Response.json({ message: err }, { status: 409 });
    } else if (body.do === 'wear') {
      if (typeof body.deco !== 'string' || body.deco.length > 400) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
      const clean = encodeDeco(decodeDeco(body.deco));
      if (clean !== body.deco) return Response.json({ message: '꾸미기 값이 올바르지 않아요.' }, { status: 400 });
      const err = await wearDeco(clean);
      if (err) return Response.json({ message: err }, { status: 409 });
    } else if (body.do === 'report' || body.do === 'down') {
      // 친구 스티커(GAME-245) 신고 · 내리기
      if (typeof body.id !== 'string' || !isFriendDeco(body.id)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
      if (body.do === 'report' && (typeof body.reason !== 'string' || !['copy', 'bad', 'private', 'etc'].includes(body.reason))) return Response.json({ message: '신고 까닭을 골라 주세요.' }, { status: 400 });
      const err = body.do === 'report' ? await reportFriendDeco(body.id, body.reason as string) : await downFriendDeco(body.id);
      if (err) return Response.json({ message: err }, { status: 409 });
    }
    const deco = await readDeco();
    return deco ? Response.json({ deco }, { headers }) : Response.json({ message: '꾸미기를 불러오지 못했어요.' }, { status: 503 });
  }

  if (action === 'nest') {
    let hatched: string | undefined;
    if (body.do === 'buy') {
      const r = await buyEgg();
      if ('error' in r) return Response.json({ message: r.error }, { status: 409 });
      hatched = r.pet;
    } else if (body.do === 'follow') {
      if (body.pet !== null && !isPet(body.pet) && !isGuardian(body.pet)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
      const err = await followPet(body.pet);
      if (err) return Response.json({ message: err }, { status: 409 });
    } else if (body.do === 'look') {
      // 모습 고르기(GAME-180): 지금 단계까지의 모습으로 데리고 다닌다. 단계 확인은 DB 함수(pet_look)가 한다
      const look = body.look;
      if (!isPet(body.pet) || typeof look !== 'number' || !Number.isInteger(look) || look < 0 || look > 4) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
      const err = await lookPet(body.pet, look);
      if (err) return Response.json({ message: err }, { status: 409 });
    } else if (body.do === 'feed') {
      // 펫 영양제(GAME-83): 한 단계 진화. 값·잔액은 DB 함수(feed_pet)가 정한다
      if (!isPet(body.pet)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
      const r = await feedPet(body.pet);
      if ('error' in r) return Response.json({ message: r.error }, { status: 409 });
    }
    const nest = await readNest();
    return nest ? Response.json({ nest, hatched }, { headers }) : Response.json({ message: '용 둥지를 불러오지 못했어요.' }, { status: 503 });
  }
  // OX 퀴즈존(GAME-84): open { token } 왕이 마을 서버에서 받은 표로 문제를 뽑는다 · answer { token } 선 자리 표로 채점받는다.
  // 표는 마을 서버가 서명하고, 문제·정답·발자국은 DB가 정한다. 돌려주는 문제·정답에는 사이트가 서명해 마을 서버가 믿게 한다
  if (action === 'ox') {
    const secret = process.env.CHAT_TOKEN_SECRET;
    if (!secret || secret.length < 32) return Response.json({ message: '마을 연결을 준비 중이에요.' }, { status: 503 });
    if (body.do === 'open') {
      const t = openOxToken(secret, 'oxking', body.token, me.userId);
      if (!t || !isQuizTopic(t.category)) return Response.json({ message: '왕좌에 앉은 왕만 문제를 낼 수 있어요.' }, { status: 403 });
      const r = await oxOpen(t.round as string, t.category);
      if ('error' in r) return Response.json({ message: r.error }, { status: 409 });
      return Response.json({ ...r, sig: signOxQuestion(secret, r.round, r.seconds, r.statement) }, { headers });
    }
    if (body.do === 'answer') {
      const t = openOxToken(secret, 'oxside', body.token, me.userId);
      if (!t || !['O', 'X', ''].includes(t.side as string)) return Response.json({ message: '답을 확인하지 못했어요.' }, { status: 403 });
      const r = await oxAnswer(t.round as string, t.side === '' ? null : t.side === 'O');
      if ('error' in r) return Response.json({ message: r.error }, { status: 409 });
      const answer = r.answer ? 'O' : 'X';
      return Response.json({ ...r, answer, sig: signOxAnswer(secret, r.round, answer) }, { headers });
    }
    return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
  }
  // 광장 게시판(GAME-71): 읽기 | 관리자 공지 add { body } · delete { id }
  if (action === 'board') {
    if (body.do === 'add' || body.do === 'delete') {
      if (me.access !== 'admin') return Response.json({ message: '관리자만 할 수 있어요.' }, { status: 403 });
      const value = body.do === 'add' ? body.body : body.id;
      if (body.do === 'add' ? typeof value !== 'string' || value.length > 300 : !Number.isSafeInteger(value)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
      const err = await changeNotice(body.do, value as string | number);
      if (err) return Response.json({ message: err }, { status: 409 });
    }
    const board = await readBoard();
    return board ? Response.json({ board }, { headers }) : Response.json({ message: '게시판을 불러오지 못했어요.' }, { status: 503 });
  }
  // 크리스마스 선물상자(GAME-65): today | open. 뽑기는 DB 함수가 한다
  if (action === 'xmasbox' || action === 'sheepbox') {
    const event = action === 'sheepbox' ? 'sheep' as const : 'xmas' as const;
    if (body.do === 'open') {
      const r = await openBox(event);
      if ('error' in r) return Response.json({ message: r.error }, { status: 409 });
      // 새 전설 캐릭터면 마을 축하 표를 붙인다(GAME-94). 관리자는 시험으로 여러 번 열 수 있어 운영에서는 붙이지 않는다
      const secret = process.env.CHAT_TOKEN_SECRET;
      if (secret && r.result === 'egg' && !r.duplicate && r.character?.grade === '전설' && (me.access !== 'admin' || process.env.NODE_ENV !== 'production')) r.lucky = luckyTicket(secret, { userId: me.userId, char: r.character.name });
      return Response.json(r, { headers });
    }
    const t = await boxToday(event);
    return t ? Response.json(t, { headers }) : Response.json({ message: '선물상자를 불러오지 못했어요.' }, { status: 503 });
  }
  if (action === 'level') {
    const claim = await claimLevel();
    // 열린 마을 공간도 같이 보낸다: 새로 열린 존을 창으로 알린다(2026-12-03 사용자 「존이 열릴 때도 … 모달창」)
    const [footprints, look] = await Promise.all([readFootprints(), spaceCharacter()]);
    return Response.json({ footprints, claim, spaces: look?.spaces ?? null }, { headers });
  }

  // 발자국 선물 (GAME-57): create { amount } · take { id } · state { id } · cancel { id }
  if (action === 'gift') {
    const client = await createUserClient(), id = body.id, what = body.do;
    if (what === 'create' ? !Number.isInteger(body.amount) : !isDuelId(id)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    const call = what === 'create' ? client.rpc('gift_create', { p_amount: body.amount })
      : what === 'take' ? client.rpc('gift_take', { p_id: id })
      : what === 'state' || what === 'cancel' ? client.rpc('gift_state', { p_id: id, p_cancel: what === 'cancel' }) : null;
    if (!call) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    const { data, error } = await call;
    if (error) return Response.json({ message: error.code === 'P0001' ? error.message : '선물을 이어 가지 못했어요.' }, { status: error.code === 'P0001' ? 409 : 503 });
    return Response.json({ gift: data }, { headers });
  }

  if (action === 'catch') {
    if (typeof body.code !== 'string' || !/^[0-9a-f]{64}$/.test(body.code)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    const { data, error } = await (await createUserClient()).rpc('village_catch', { p_code: body.code });
    if (error) return Response.json({ message: error.code === 'P0001' ? error.message : '발자국을 주지 못했어요.' }, { status: error.code === 'P0001' ? 409 : 503 });
    return Response.json({ catch: data }, { headers });
  }

  if (action === 'duel') {
    const client = await createUserClient(), id = body.id, what = body.do;
    const strike = what === 'create' && body.mode === 'strike';
    if (what === 'create' ? (!strike && !isQuizTopic(body.category)) || !DUEL_STAKES.some((n) => n === body.stake) : !isDuelId(id)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    // 타격 대결(GAME-103) 결과: 마을 서버 서명을 확인하고 정산한 뒤 지금 모습을 돌려준다
    if (what === 'strike') {
      const secret = process.env.CHAT_TOKEN_SECRET;
      if (!secret) return Response.json({ message: '지금은 결과를 정리할 수 없어요.' }, { status: 503 });
      const r = await settleStrike(secret, me.userId, id as string, body.token);
      if ('error' in r) return Response.json({ message: r.error }, { status: r.status });
      const { data, error } = await client.rpc('duel_state', { p_id: id });
      return error ? Response.json({ message: '결과를 읽지 못했어요.' }, { status: 503 }) : Response.json({ duel: data }, { headers });
    }
    if (what === 'answer' && (typeof body.text !== 'string' || body.text.length > 60)) return Response.json({ message: '답은 60자까지 쓸 수 있어요.' }, { status: 400 });
    const call = strike ? client.rpc('duel_create_strike', { p_stake: body.stake }) : what === 'create' ? client.rpc('duel_create', { p_category: body.category, p_stake: body.stake })
      : what === 'state' ? client.rpc('duel_state', { p_id: id })
      : what === 'accept' ? client.rpc('duel_accept', { p_id: id })
      : what === 'giveup' ? client.rpc('duel_giveup', { p_id: id })
      : what === 'close' ? client.rpc('duel_close', { p_id: id })
      : what === 'answer' ? client.rpc('duel_answer', { p_id: id, p_text: body.text }) : null;
    if (!call) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    const { data, error } = await call;
    // P0001은 사람에게 보여 줄 글을 DB가 정해 둔 것이다
    if (error) return Response.json({ message: error.code === 'P0001' ? error.message : '대결을 이어 가지 못했어요. 잠시 뒤 다시 해 주세요.' }, { status: error.code === 'P0001' ? 409 : 503 });
    return Response.json({ duel: data }, { headers });
  }

  // 오늘의 의뢰판(2026-12-06, DB 202612060003): 보기 {} · 보상 받기 { do: 'claim', id }. 마을 자습관 왼쪽, 누구나
  if (action === 'spirit') {
    const preview = me.access === 'admin' ? await readSpiritPreview(me.userId) : null;
    const client = await createUserClient();
    if (body.do === 'trace') {
      const point = tracePosition(body);
      if (!point) return Response.json({ message: '빈 땅에서 표식을 심어 주세요.' }, { status: 400, headers });
      const secret = process.env.CHAT_TOKEN_SECRET;
      if (!secret || secret.length < 32) return Response.json({ message: '표식을 준비 중이에요.' }, { status: 503, headers });
      if (preview) return Response.json({ token: signTracePosition(secret, me.userId, preview, point) }, { headers });
      const { data, error } = await client.rpc('my_spirit_blessing');
      if (error?.code === '42501' || (!error && !isSpirit(data?.element))) {
        return Response.json({ message: '정령의 가호를 먼저 받아 주세요.' }, { status: 403, headers });
      }
      if (error) return Response.json({ message: '가호를 확인하지 못했어요.' }, { status: 503, headers });
      return Response.json({ token: signTracePosition(secret, me.userId, data.element, point) }, { headers });
    }
    // 가호 나눔(GAME-166h): share {} · take { id } · state { id }. 누가·몇 번·무엇은 DB가 정한다
    if (body.do === 'share' || body.do === 'take' || body.do === 'state') {
      if (body.do !== 'share' && !isDuelId(body.id)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400, headers });
      const { data, error } = body.do === 'share' ? await client.rpc('spirit_share_create')
        : await client.rpc(body.do === 'take' ? 'spirit_share_take' : 'spirit_share_state', { p_id: body.id });
      if (error) return Response.json({ message: error.code === 'P0001' ? error.message : '가호를 나누지 못했어요.' }, { status: error.code === 'P0001' ? 409 : error.code === '22023' ? 404 : 503, headers });
      return Response.json({ share: data }, { headers });
    }
    const buy = body.do === 'buy';
    const element = body.element, revision = body.revision;
    if (buy ? !isSpirit(element) || typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 0
      : body.do !== undefined) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400, headers });
    const { data, error } = buy
      ? await client.rpc('buy_spirit_blessing', { p_element: element, p_revision: revision })
      : await client.rpc('my_spirit_blessing');
    if (error) {
      if (error.code === '42501') return Response.json({ message: '아직 들어갈 수 없는 공방이에요.' }, { status: 403, headers });
      if (error.code === 'P0001' || error.code === '40001') return Response.json({ message: error.message }, { status: 409, headers });
      return Response.json({ message: '정령 공방을 불러오지 못했어요.' }, { status: 503, headers });
    }
    if (buy && me.access === 'admin') await writeSpiritPreview(me.userId, null);
    return Response.json({ offer: preview && !buy ? { ...data, preview } : data }, { headers });
  }

  if (action === 'team') {
    const { action: operation, target, id } = body;
    if (typeof operation !== 'string' || !['state', 'invite', 'accept', 'decline', 'cancel', 'leave'].includes(operation)
      || (operation === 'invite' && (typeof target !== 'string' || target.trim().length < 1 || target.length > 80))
      || (['accept', 'decline', 'cancel'].includes(operation) && !isDuelId(id))) {
      return Response.json({ message: '잘못된 요청이에요.' }, { status: 400, headers });
    }
    const client = await createUserClient();
    const { data, error } = await client.rpc('classflow_team', {
      p_action: operation, p_target: operation === 'invite' ? target : null, p_invite: isDuelId(id) ? id : null,
    });
    if (error) {
      const status = error.code === '42501' ? 403 : error.code === 'P0001' ? 409 : 503;
      return Response.json({ message: status === 503 ? '팀 기능을 준비하고 있어요.' : error.message }, { status, headers });
    }
    // 우리 팀에 걸린 팀 퀴즈 대결이 있으면 같이 알려 준다(GAME-206). 따로 묻지 않게 팀 읽기에 얹는다. 실패해도 팀 읽기는 그대로 간다
    let duel = null;
    if (operation === 'state' && data?.team) {
      const peek = await client.rpc('team_duel', { p_do: 'peek' });
      duel = peek.error ? null : peek.data?.duel ?? null;
    }
    return Response.json({ state: data, duel }, { headers });
  }

  // 팀 퀴즈 대결(GAME-206, 2026-12-17): 참가자 각자 발자국을 걸고 단답형 5문제를 먼저 맞히기(DB 202612170001)
  if (action === 'teamduel') {
    const what = body.do;
    if (typeof what !== 'string' || !['state', 'ask', 'accept', 'decline', 'cancel', 'join', 'leave', 'answer', 'strike', 'rival'].includes(what)
      || (what === 'rival' && (typeof body.name !== 'string' || !body.name.trim() || body.name.length > 80))
      || (what === 'ask' && (typeof body.team !== 'string' || !/^[a-f0-9]{16}$/.test(body.team) || (body.mode !== 'strike' && !isQuizTopic(body.category)) || ![1, 2, 5, 10].includes(body.stake as number)))
      || (what === 'answer' && (typeof body.text !== 'string' || body.text.length > 200))) {
      return Response.json({ message: '잘못된 요청이에요.' }, { status: 400, headers });
    }
    // 프로필에서 팀 대결 걸기: 그 이름의 사람이 나와 다른 팀이면 그 팀을 알려 준다(아니면 null)
    if (what === 'rival') {
      const { data, error } = await (await createUserClient()).rpc('team_duel_rival', { p_name: body.name });
      return Response.json({ rival: error ? null : data ?? null }, { headers });
    }
    // 팀 타격 대결: 마을 서버가 서명한 결과를 확인해 넣은 뒤 지금 모습을 돌려준다. 이미 들어온 방의 결과면 그대로 지나간다
    const secret = process.env.CHAT_TOKEN_SECRET;
    const strike = what === 'ask' && body.mode === 'strike';
    if (what === 'strike' && secret) await reportTeamStrike(secret, body.token);
    const { data, error } = await (await createUserClient()).rpc('team_duel', {
      p_do: what === 'strike' ? 'state' : what, p_team: what === 'ask' ? body.team : null, p_category: what === 'ask' && !strike ? body.category : null,
      p_stake: what === 'ask' ? body.stake : null, p_text: what === 'answer' ? body.text : null, ...(strike ? { p_mode: 'strike' } : {}),
    });
    if (error) {
      const status = error.code === '42501' ? 403 : error.code === 'P0001' ? 409 : 503;
      return Response.json({ message: status === 503 ? '팀 퀴즈 대결을 준비하고 있어요.' : error.message }, { status, headers });
    }
    // 참가한 사람에게는 마을 서버에 가져갈 시작표를 같이 준다(겨루기 전·겨루는 동안)
    const d = data?.duel;
    if (secret && d?.mode === 'strike' && d.joined && (d.phase === 'ready' || d.phase === 'strike') && typeof d.startsAt === 'number' && typeof d.endsAt === 'number') {
      const ticket = await teamStrikeTicket(secret, d.id, d.startsAt, d.endsAt);
      if (ticket) return Response.json({ teamDuel: { ...data, ticket } }, { headers });
    }
    return Response.json({ teamDuel: data }, { headers });
  }

  // 팀 텔레파시(2026-12-14): 주제에 맞는 단어 5개, 같은 단어를 적은 사람 수가 점수(DB 202612140230)
  if (action === 'telepathy') {
    const operation = body.do, words = body.words;
    if ((operation !== 'state' && operation !== 'start' && operation !== 'submit')
      || (operation === 'submit' && (!Array.isArray(words) || words.length !== 5 || !words.every((w) => typeof w === 'string' && w.length <= 40)))) {
      return Response.json({ message: '잘못된 요청이에요.' }, { status: 400, headers });
    }
    const { data, error } = await (await createUserClient()).rpc('team_telepathy', { p_action: operation, p_words: operation === 'submit' ? words : null });
    if (error) {
      const status = error.code === '42501' ? 403 : error.code === 'P0001' ? 409 : 503;
      return Response.json({ message: status === 503 ? '텔레파시를 준비하고 있어요.' : error.message }, { status, headers });
    }
    return Response.json({ telepathy: data }, { headers });
  }

  if (action === 'cave') {
    const { action: operation, visit, match, round, choice } = body;
    if (!isDuelId(visit) || typeof operation !== 'string'
      || !['enter', 'state', 'leave', 'start', 'answer'].includes(operation)
      || (operation === 'start' && match !== null && !isDuelId(match))
      || (operation === 'answer' && (!isDuelId(match) || typeof round !== 'number'
        || !Number.isInteger(round) || round < 1 || round > 9
        || typeof choice !== 'string' || choice.length > 120))) {
      return Response.json({ message: '잘못된 요청이에요.' }, { status: 400, headers });
    }
    const client = await createUserClient();
    const { data, error } = await client.rpc('cave_boss', {
      p_action: operation, p_visit: visit, p_match: isDuelId(match) ? match : null,
      p_round: operation === 'answer' ? round : null, p_choice: operation === 'answer' ? choice : null,
    });
    if (error) {
      const status = error.code === '42501' ? 403 : error.code === 'P0001' ? 409 : 503;
      return Response.json({ message: status === 503 ? '동굴을 준비하고 있어요.' : error.message }, { status, headers });
    }
    return Response.json({ cave: data }, { headers });
  }

  if (action === 'quest') {
    const client = await createUserClient();
    // 존에서만 하는 의뢰(훈련장=중세)는 그 존을 연 사람에게만(2026-12-07, DB 202612070003). 관리자는 모든 존
    const zones = me.access === 'admin' ? ['office', 'medieval', 'fantasy'] : (await spaceCharacter())?.spaces ?? [];
    // 팀 의뢰(2026-12-14): 주간 3개, 팀마다 랜덤, 목표는 팀원 수만큼 커진다(DB 202612140220)
    if (body.do === 'team' || body.do === 'teamclaim') {
      if (body.do === 'teamclaim' && body.slot !== 1 && body.slot !== 2 && body.slot !== 3) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
      const { data, error } = body.do === 'team' ? await client.rpc('my_team_quests') : await client.rpc('claim_team_quest', { p_slot: body.slot });
      if (error) return Response.json({ message: error.code === 'P0001' ? error.message : body.do === 'team' ? '팀 의뢰를 불러오지 못했어요.' : '보상을 받지 못했어요. 잠시 뒤 다시 해 주세요.' }, { status: error.code === 'P0001' ? 409 : 503 });
      return Response.json(body.do === 'team' ? { team: data } : { result: data }, { headers });
    }
    if (body.do === 'claim') {
      if (typeof body.id !== 'string' || !/^[a-z0-9]{2,20}$/.test(body.id)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
      const { data, error } = await client.rpc('claim_guild_quest', { p_id: body.id, p_zones: zones });
      if (error) return Response.json({ message: error.code === 'P0001' ? error.message : '보상을 받지 못했어요. 잠시 뒤 다시 해 주세요.' }, { status: error.code === 'P0001' ? 409 : 503 });
      return Response.json({ result: data }, { headers });
    }
    const { data, error } = await client.rpc('my_guild_quests', { p_zones: zones });
    return error ? Response.json({ message: '의뢰판을 불러오지 못했어요.' }, { status: 503 }) : Response.json({ board: data }, { headers });
  }

  // 크리에이터 스튜디오 PD 「오늘 촬영」(GAME-215, 2026-12-18): 하루 세 문제. 문제 고르기 · 채점 · 발자국(맞힌 문제마다 2, 한 문제에 한 번)은 DB 함수가 한다.
  // 스튜디오를 연 사람만: DB creator_open_for_me()(2026-12-22 학생 공개 — 판타지 기본을 다 모았거나 크리에이터 캐릭터가 있는 사람 · 관리자). { do: 'today' } 또는 { do: 'answer', slot, choice }
  if (action === 'studio') {
    const client = await createUserClient();
    if (body.do === 'answer') {
      if (!Number.isInteger(body.slot) || (body.slot as number) < 1 || (body.slot as number) > 3 || !Number.isInteger(body.choice) || (body.choice as number) < 1 || (body.choice as number) > 4) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
      const { data, error } = await client.rpc('answer_studio_mission', { p_slot: body.slot, p_choice: body.choice });
      if (error) return Response.json({ message: error.code === '22023' ? error.message : error.code === '42501' ? '아직 열리지 않은 존이에요.' : '채점하지 못했어요. 잠시 뒤 다시 해 주세요.' }, { status: error.code === '22023' ? 409 : error.code === '42501' ? 403 : 503 });
      return Response.json({ result: data, footprints: await readFootprints() }, { headers });
    }
    if (body.do !== 'today') return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    const { data, error } = await client.rpc('my_studio_mission');
    if (error) return Response.json({ message: error.code === '42501' ? '아직 열리지 않은 존이에요.' : '오늘 촬영을 불러오지 못했어요.' }, { status: error.code === '42501' ? 403 : 503 });
    return Response.json({ mission: data }, { headers });
  }

  // 크리에이터 스튜디오 편집실(GAME-231, 2026-12-18): 책상 3개(cut 문장 자르기 · order 순서 놓기 · spot 고칠 곳 찾기), 책상마다 하루 세 문제.
  // 맞히면 발자국 2(한 문제에 한 번), 세 문제를 다 풀면 연습(발자국 없음). 채점 · 보상은 DB 함수. 정답은 DB에만 있다.
  // { do: 'today' } · { do: 'practice', desk } · { do: 'answer', desk, slot, pick: number[] }
  if (action === 'studioedit') {
    const client = await createUserClient();
    const desk = body.desk;
    const deskOk = desk === 'cut' || desk === 'order' || desk === 'spot';
    if (body.do === 'answer') {
      const pick = body.pick;
      if (!deskOk || !Number.isInteger(body.slot) || (body.slot as number) < 0 || (body.slot as number) > 3
        || !Array.isArray(pick) || pick.length > 14 || !pick.every((v) => Number.isInteger(v) && v >= 1 && v <= 14)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
      const { data, error } = await client.rpc('answer_studio_edit', { p_desk: desk, p_slot: body.slot, p_pick: pick });
      if (error) return Response.json({ message: error.code === '22023' ? error.message : error.code === '42501' ? '아직 열리지 않은 존이에요.' : '채점하지 못했어요. 잠시 뒤 다시 해 주세요.' }, { status: error.code === '22023' ? 409 : error.code === '42501' ? 403 : 503 });
      return Response.json({ result: data, footprints: (data as { gained?: number })?.gained ? await readFootprints() : undefined }, { headers });
    }
    if (body.do === 'practice') {
      if (!deskOk) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
      const { data, error } = await client.rpc('practice_studio_edit', { p_desk: desk });
      if (error) return Response.json({ message: error.code === '22023' ? error.message : error.code === '42501' ? '아직 열리지 않은 존이에요.' : '문제를 가져오지 못했어요.' }, { status: error.code === '22023' ? 409 : error.code === '42501' ? 403 : 503 });
      return Response.json({ item: data }, { headers });
    }
    if (body.do !== 'today') return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    const { data, error } = await client.rpc('my_studio_edit');
    if (error) return Response.json({ message: error.code === '42501' ? '아직 열리지 않은 존이에요.' : '편집실을 불러오지 못했어요.' }, { status: error.code === '42501' ? 403 : 503 });
    return Response.json({ edit: data }, { headers });
  }

  // 크리에이터 스튜디오 녹음 부스(GAME-239, 2026-12-20): 캐릭터 목소리 1초 듣고 누구인지 맞히기. 하루 5문제, 1초에 맞히면 발자국 3 · 2초 2 · 3초 1.
  // 틀리면 DB가 다음 길이의 파일 이름을 준다(어느 파일이 누구인지는 DB에만). 보기 캐릭터의 이름 · 얼굴은 여기서 붙인다.
  // { do: 'today' } · { do: 'practice' } · { do: 'answer', slot, pick }
  if (action === 'studiobooth') {
    const client = await createUserClient();
    const files = await characterFiles();
    type BoothItem = { options?: number[] };
    const dress = (it: BoothItem | null | undefined) => it && Array.isArray(it.options) ? { ...it, choices: it.options.map((id) => { const c = files?.roster.find((r) => r.id === id); return { id, name: c?.name ?? `${id}번`, col: c?.col ?? '', image: files?.url.get(imagePath(id)) ?? '' }; }) } : it;
    if (body.do === 'answer') {
      if (!Number.isInteger(body.slot) || (body.slot as number) < 0 || (body.slot as number) > 5 || !Number.isInteger(body.pick) || (body.pick as number) < 1 || (body.pick as number) > 200) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
      const { data, error } = await client.rpc('answer_studio_booth', { p_slot: body.slot, p_pick: body.pick });
      if (error) return Response.json({ message: error.code === '22023' ? error.message : error.code === '42501' ? '아직 열리지 않은 존이에요.' : '채점하지 못했어요. 잠시 뒤 다시 해 주세요.' }, { status: error.code === '22023' ? 400 : error.code === '42501' ? 403 : 503 });
      return Response.json({ result: dress(data as BoothItem), footprints: (data as { gained?: number })?.gained ? await readFootprints() : undefined }, { headers });
    }
    if (body.do === 'practice') {
      const { data, error } = await client.rpc('practice_studio_booth');
      if (error) return Response.json({ message: error.code === '22023' ? error.message : error.code === '42501' ? '아직 열리지 않은 존이에요.' : '문제를 가져오지 못했어요.' }, { status: error.code === '22023' ? 400 : error.code === '42501' ? 403 : 503 });
      return Response.json({ item: dress(data as BoothItem) }, { headers });
    }
    if (body.do !== 'today') return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    const { data, error } = await client.rpc('my_studio_booth');
    if (error) return Response.json({ message: error.code === '42501' ? '아직 열리지 않은 존이에요.' : '녹음 부스를 불러오지 못했어요.' }, { status: error.code === '42501' ? 403 : 503 });
    const st = data as { items?: BoothItem[]; practice?: BoothItem | null };
    return Response.json({ booth: { ...st, items: (st.items ?? []).map(dress), practice: dress(st.practice) } }, { headers });
  }

  // 크리에이터 스튜디오 인터뷰 부스(GAME-240, 2026-12-20): 이어지는 면접 3턴. 캐릭터 답을 보고 가장 좋은 꼬리 질문을 고른다.
  // 하루 면접 2번, 맞힌 선택마다 발자국 2. 면접 내용 · 정답은 DB에만. 지원자 캐릭터의 이름 · 얼굴은 여기서 붙인다.
  // { do: 'today' } · { do: 'practice' } · { do: 'answer', slot, pick }
  // 크리에이터 스튜디오 매니저 데스크(GAME-242, 2026-12-21): 가상 공고를 보고 신인 캐릭터의 경험 카드 넷 중 앞에 내세울 하나를 고른다.
  // 하루 세 문제, 맞히면 발자국 2. 문제 · 정답은 DB에만. 캐릭터 이름 · 얼굴은 여기서 붙인다.
  // { do: 'today' } · { do: 'practice' } · { do: 'answer', slot, pick }
  // 골목 사건 파일(방탈출, GAME-270): open { case } · try { case, step, answer } · hint { case, step } · submit { case, culprit, motive, method }
  // 사건 내용 · 정답 · 채점은 모두 DB 함수(my_escape · escape_try …)가 맡는다. 골목 마을에 들어갈 수 있는 사람만(2026-12-24).
  if (action === 'escape') {
    const client = await createUserClient();
    const cs = typeof body.case === 'string' && /^case\d{2}$/.test(body.case) ? body.case : null;
    const step = typeof body.step === 'string' && /^s\d{1,2}[a-z]?$/.test(body.step) ? body.step : null;
    if (!cs) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    const fail = (error: { code?: string; message: string }) => Response.json({ message: error.code === '22023' ? error.message : error.code === '42501' ? '아직 열리지 않은 사건이에요.' : '사건 파일을 불러오지 못했어요. 잠시 뒤 다시 해 주세요.' }, { status: error.code === '22023' ? 400 : error.code === '42501' ? 403 : 503 });
    const pick = (v: unknown) => (Number.isInteger(v) && (v as number) >= 1 && (v as number) <= 4 ? (v as number) : null);
    let res;
    if (body.do === 'open') res = await client.rpc('my_escape', { p_case: cs });
    else if (body.do === 'try' && step) {
      const answer = body.answer === undefined || body.answer === null ? null : typeof body.answer === 'string' && body.answer.length <= 40 ? body.answer : undefined;
      if (answer === undefined) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
      res = await client.rpc('escape_try', { p_case: cs, p_step: step, p_answer: answer });
    } else if (body.do === 'hint' && step) res = await client.rpc('escape_hint', { p_case: cs, p_step: step });
    else if (body.do === 'submit') {
      const c = pick(body.culprit), m = pick(body.motive), w = pick(body.method);
      if (!c || !m || !w) return Response.json({ message: '세 가지를 모두 골라 주세요.' }, { status: 400 });
      res = await client.rpc('escape_submit', { p_case: cs, p_culprit: c, p_motive: m, p_method: w });
    } else return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    if (res.error) return fail(res.error);
    const won = (res.data as { won?: number } | null)?.won;
    return Response.json({ result: res.data, footprints: won ? await readFootprints() : undefined }, { headers });
  }

  if (action === 'studiomanager') {
    const client = await createUserClient();
    const files = await characterFiles();
    type MgItem = { char?: number };
    const dress = (it: MgItem | null | undefined) => {
      if (!it || !Number.isInteger(it.char)) return it;
      const c = files?.roster.find((r) => r.id === it.char);
      return { ...it, who: { name: c?.name ?? '신인', age: c?.age ?? '', job: c?.job ?? '', image: files?.url.get(imagePath(it.char as number)) ?? '' } };
    };
    if (body.do === 'answer') {
      if (!Number.isInteger(body.slot) || (body.slot as number) < 0 || (body.slot as number) > 3 || !Number.isInteger(body.pick) || (body.pick as number) < 1 || (body.pick as number) > 4) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
      const { data, error } = await client.rpc('answer_studio_manager', { p_slot: body.slot, p_pick: body.pick });
      if (error) return Response.json({ message: error.code === '22023' ? error.message : error.code === '42501' ? '아직 열리지 않은 존이에요.' : '고르지 못했어요. 잠시 뒤 다시 해 주세요.' }, { status: error.code === '22023' ? 400 : error.code === '42501' ? 403 : 503 });
      return Response.json({ result: dress(data as MgItem), footprints: (data as { won?: number })?.won ? await readFootprints() : undefined }, { headers });
    }
    if (body.do === 'practice') {
      const { data, error } = await client.rpc('practice_studio_manager');
      if (error) return Response.json({ message: error.code === '22023' ? error.message : error.code === '42501' ? '아직 열리지 않은 존이에요.' : '문제를 가져오지 못했어요.' }, { status: error.code === '22023' ? 400 : error.code === '42501' ? 403 : 503 });
      return Response.json({ item: dress(data as MgItem) }, { headers });
    }
    if (body.do !== 'today') return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    const { data, error } = await client.rpc('my_studio_manager');
    if (error) return Response.json({ message: error.code === '42501' ? '아직 열리지 않은 존이에요.' : '매니저 데스크를 불러오지 못했어요.' }, { status: error.code === '42501' ? 403 : 503 });
    const st = data as { items?: MgItem[]; practice?: MgItem | null };
    return Response.json({ manager: { ...st, items: (st.items ?? []).map(dress), practice: dress(st.practice) } }, { headers });
  }

  // 골목 마을 가게 문제(GAME-275). 정답 · 해설은 답한 뒤에만 온다
  // 골목 야시장 노점(GAME-279): 목록 | buy { character, costume, expected }. 여는 시간 · 값 · 권한은 DB가 정한다
  if (action === 'nightmarket') {
    if (body.do !== undefined && body.do !== 'buy' && body.do !== 'goods') return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    const err = body.do === 'buy' ? await buyNight(body.character, body.costume, body.expected) : body.do === 'goods' ? await buyGoods(body.kind, body.id, body.expected, true) : null;
    if (err) return Response.json({ message: err }, { status: 409 });
    const market = await readNight();
    return market ? Response.json({ market }, { headers }) : Response.json({ message: '노점을 불러오지 못했어요. 잠시 뒤 다시 해 주세요.' }, { status: 503 });
  }
  // 골목 고양이 츄르(GAME-302): 가진 개수와 친한 정도. 개수는 DB가 센다
  if (action === 'churu') {
    if ((body.do !== 'mine' && body.do !== 'give') || (body.do === 'give' && (typeof body.cat !== 'string' || !GOLMOK_NPC_IDS.includes(body.cat)))) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    const client = await createUserClient();
    const { data, error } = body.do === 'give' ? await client.rpc('give_churu', { p_cat: body.cat }) : await client.rpc('my_churu');
    if (error) return Response.json({ message: error.code === '22023' ? error.message : error.code === '42501' ? '아직 열리지 않은 존이에요.' : '츄르를 꺼내지 못했어요. 잠시 뒤 다시 해 주세요.' }, { status: error.code === '22023' ? 409 : error.code === '42501' ? 403 : 503 });
    return Response.json({ churu: data }, { headers });
  }
  // 골목 시장실 가로등과 단골 도장(GAME-360). 세고 판정하는 것은 모두 DB
  if (action === 'golmokhall') {
    const gift = body.do === 'gift';
    if (typeof body.do !== 'string' || !['see', 'take', 'stamps', 'gift'].includes(body.do) || (gift && (typeof body.shop !== 'string' || !Object.hasOwn(GOLMOK_SHOPS, body.shop)))) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    const client = await createUserClient();
    const { data, error } = gift ? await client.rpc('take_golmok_stamp', { p_shop: body.shop }) : await client.rpc(body.do === 'see' ? 'golmok_lights' : body.do === 'take' ? 'take_golmok_lights' : 'my_golmok_stamps');
    if (error) return Response.json({ message: error.code === 'P0001' ? error.message : error.code === '42501' ? (body.do === 'stamps' || gift ? '골목 마을을 연 사람만 도장을 모을 수 있어요.' : '아직 들어갈 수 없는 곳이에요.') : '시장실을 열지 못했어요. 잠시 뒤 다시 해 주세요.' }, { status: error.code === 'P0001' ? 409 : error.code === '42501' ? 403 : 503 });
    return Response.json(body.do === 'stamps' || gift ? { stamps: data } : { lights: data }, { headers });
  }
  if (action === 'golmokshop') {
    const shop = body.shop;
    if (typeof shop !== 'string' || (shop !== 'blank' && !Object.hasOwn(GOLMOK_SHOPS, shop))) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    const client = await createUserClient();
    const fail = (error: { code?: string; message: string }, text: string) => Response.json({ message: error.code === '22023' ? error.message : error.code === '42501' ? '아직 열리지 않은 존이에요.' : text }, { status: error.code === '22023' ? 400 : error.code === '42501' ? 403 : 503 });
    if (body.do === 'answer') {
      const { slot, pick } = body;
      if (!Number.isInteger(slot) || (slot as number) < 0 || (slot as number) > 3 || !Number.isInteger(pick) || (pick as number) < 0 || (pick as number) > 999999999) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
      const { data, error } = await client.rpc('answer_golmok_shop', { p_shop: shop, p_slot: slot, p_pick: pick });
      return error ? fail(error, '답하지 못했어요. 잠시 뒤 다시 해 주세요.') : Response.json({ result: data }, { headers });
    }
    if (body.do === 'practice') {
      const { data, error } = await client.rpc('practice_golmok_shop', { p_shop: shop });
      return error ? fail(error, '문제를 가져오지 못했어요.') : Response.json({ item: data }, { headers });
    }
    if (body.do !== 'today') return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    const [{ data, error }, files] = await Promise.all([client.rpc('my_golmok_shop', { p_shop: shop }), characterFiles()]);
    if (error) return fail(error, '가게를 열지 못했어요. 잠시 뒤 다시 해 주세요.');
    if (shop === 'blank') return Response.json({ shop: data }, { headers }); // 뽑기(SQL 빈칸)는 주인이 없다
    const id = GOLMOK_SHOPS[shop as GolmokShopId].char;
    return Response.json({ shop: { ...(data as object), who: { name: files?.roster.find((r) => r.id === id)?.name ?? '', image: files?.url.get(imagePath(id)) ?? '' } } }, { headers });
  }

  if (action === 'studiointerview') {
    const client = await createUserClient();
    const files = await characterFiles();
    type IvItem = { char?: number };
    const dress = (it: IvItem | null | undefined) => {
      if (!it || !Number.isInteger(it.char)) return it;
      const c = files?.roster.find((r) => r.id === it.char);
      return { ...it, who: { name: c?.name ?? '지원자', age: c?.age ?? '', job: c?.job ?? '', image: files?.url.get(imagePath(it.char as number)) ?? '' } };
    };
    if (body.do === 'answer') {
      if (!Number.isInteger(body.slot) || (body.slot as number) < 0 || (body.slot as number) > 2 || !Number.isInteger(body.pick) || (body.pick as number) < 1 || (body.pick as number) > 4) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
      const { data, error } = await client.rpc('answer_studio_interview', { p_slot: body.slot, p_pick: body.pick });
      if (error) return Response.json({ message: error.code === '22023' ? error.message : error.code === '42501' ? '아직 열리지 않은 존이에요.' : '고르지 못했어요. 잠시 뒤 다시 해 주세요.' }, { status: error.code === '22023' ? 400 : error.code === '42501' ? 403 : 503 });
      return Response.json({ result: dress(data as IvItem), footprints: (data as { won?: number })?.won ? await readFootprints() : undefined }, { headers });
    }
    if (body.do === 'practice') {
      const { data, error } = await client.rpc('practice_studio_interview');
      if (error) return Response.json({ message: error.code === '22023' ? error.message : error.code === '42501' ? '아직 열리지 않은 존이에요.' : '면접을 가져오지 못했어요.' }, { status: error.code === '22023' ? 400 : error.code === '42501' ? 403 : 503 });
      return Response.json({ item: dress(data as IvItem) }, { headers });
    }
    if (body.do !== 'today') return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    const { data, error } = await client.rpc('my_studio_interview');
    if (error) return Response.json({ message: error.code === '42501' ? '아직 열리지 않은 존이에요.' : '인터뷰 부스를 불러오지 못했어요.' }, { status: error.code === '42501' ? 403 : 503 });
    const st = data as { items?: IvItem[]; practice?: IvItem | null };
    return Response.json({ interview: { ...st, items: (st.items ?? []).map(dress), practice: dress(st.practice) } }, { headers });
  }

  if (action === 'quizleft') {
    // 마을 강아지 + 오피스 직원 강아지 + 중세 고양이(오피스·중세 쪽을 못 읽으면 마을만)
    const client = await createUserClient();
    // 판타지 숲 동물(2026-12-06): 존을 연 사람만(DB fantasy_open_for_me). 못 열었으면 DB가 거절해서 빈 목록
    const [{ data, error }, office, medieval, fantasy, alley] = await Promise.all([client.rpc('my_quiz_left'), client.rpc('my_office_quiz_left'), client.rpc('my_medieval_quiz_left'), client.rpc('my_fantasy_quiz_left'), client.rpc('my_golmok_quiz_left')]);
    return error ? Response.json({ message: '퀴즈를 불러오지 못했어요.' }, { status: 503 }) : Response.json({ left: [...(data ?? []), ...(office.error ? [] : office.data ?? []), ...(medieval.error ? [] : medieval.data ?? []), ...(fantasy.error ? [] : fantasy.data ?? []), ...(alley.error ? [] : alley.data ?? [])] }, { headers });
  }

  if (action === 'quiz' || action === 'answer') {
    if (typeof body.npc !== 'string' || !ALL_NPCS.some((n) => n.id === body.npc)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    const client = await createUserClient();
    if (action === 'answer' && (typeof body.id !== 'string' || !/^[A-Z][A-Z0-9-]{1,19}$/.test(body.id) || !Number.isInteger(body.choice) || (body.choice as number) < 1 || (body.choice as number) > 4)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    // 오피스 직원 강아지는 마케팅 문제·따로 세는 하루 기록(GAME-73)
    // 중세 고양이는 Python 문제·따로 세는 하루 기록(GAME-81, DB 0027)
    // 판타지 숲 동물은 AI 에이전트·프롬프트 문제(2026-12-06, DB 0049). 존을 연 사람만(DB fantasy_open_for_me가 막는다)
    const kind = OFFICE_NPC_IDS.includes(body.npc) ? 'office_' : MEDIEVAL_NPC_IDS.includes(body.npc) ? 'medieval_' : FANTASY_NPC_IDS.includes(body.npc) ? 'fantasy_' : GOLMOK_NPC_IDS.includes(body.npc) ? 'golmok_' : ''; // 골목 길고양이는 데이터 분석 문제(GAME-277)
    const { data, error } = action === 'quiz' ? await client.rpc(`my_${kind}quiz`, { p_npc: body.npc }) : await client.rpc(`answer_${kind}quiz`, { p_id: body.id, p_choice: body.choice, p_npc: body.npc });
    if (error) return Response.json({ message: error.code === '22023' ? '문제가 바뀌었어요. 다시 열어 주세요.' : error.code === '42501' ? '아직 열리지 않은 존이에요.' : '퀴즈를 불러오지 못했어요. 잠시 뒤 다시 해 주세요.' }, { status: error.code === '22023' ? 409 : error.code === '42501' ? 403 : 503 });
    // 쇠 · 물의 가호(GAME-166h · 303): 지금 문제에서 지울 오답 보기들. 가호가 없거나 못 읽으면 그냥 넘어간다
    if (action === 'quiz' ? data?.state === 'ask' : data?.retry === true) {
      const zone = kind ? kind.slice(0, -1) : 'village';
      const hint = await client.rpc('spirit_hints', { p_zone: zone, p_npc: body.npc, p_tried: action === 'answer' ? body.choice : null });
      if (!hint.error && Array.isArray(hint.data)) data.removed = hint.data;
    }
    const footprints = await readFootprints();
    return Response.json(action === 'quiz' ? { quiz: data, footprints } : { result: data, footprints }, { headers });
  }

  if (action === 'lessons') {
    try {
      return Response.json({ lessons: await readLiveLessons() }, { headers });
    } catch {
      return Response.json({ message: '강의 목록을 불러오지 못했어요.' }, { status: 503 });
    }
  }

  if (action === 'closet') {
    const items = await readCloset(me.access === 'admin');
    return items ? Response.json({ items }, { headers }) : Response.json({ message: '내 캐릭터를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.' }, { status: 503 });
  }

  // 마을 칭호(GAME-213). titles: 내 기록 · 단 칭호(관리자는 맨 윗단계에 닿은 학생 수도) · title: 단 칭호 바꾸기 { title } → 새 입장권
  if (action === 'titles' || action === 'title') {
    const admin = me.access === 'admin';
    const fp = await readFootprints();
    const mine = await readTitles({ level: fp ? levelOf(fp.earned).level : undefined, admin });
    if (!mine) return Response.json({ message: '칭호를 준비 중이에요.' }, { status: 503, headers });
    // 못 모은 칭호는 이름 · 조건 · 기록 수치를 내려주지 않는다(GAME-219). 화면은 받은 목록만 그린다
    if (action === 'titles') {
      const list = shelfOf(mine.stats, LEVEL_STEPS.length + 1);
      const tops = admin ? (Object.entries(await readTitleTops()) as [TitleMetric, number][]).filter(([, n]) => n > 0).map(([m, n]) => ({ label: topTitle(m)?.label ?? m, n })) : [];
      return Response.json({ titles: { list, worn: wornTitle(mine.chosen, mine.stats) ?? '' }, ...(admin ? { tops } : {}) }, { headers });
    }
    const picked = body.title === '' ? null : titleOf(body.title);
    if (body.title !== '' && (!picked || !hasTitle(picked, mine.stats))) return Response.json({ message: '아직 얻지 못한 칭호예요.' }, { status: 400, headers });
    const failed = await chooseTitle(picked?.id ?? '');
    if (failed) return Response.json({ message: failed }, { status: 400, headers });
    // 아래에서 새 입장권을 만들어 돌려준다(화면이 마을 서버에 보여 주면 바로 바뀐다)
  }

  if (action === 'step') {
    if (!isStep(body.step)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    const ok = await finishStep(body.step);
    return Response.json({ ok }, { status: ok ? 200 : 503, headers });
  }

  const secret = process.env.CHAT_TOKEN_SECRET, url = process.env.CHAT_SERVER_URL;
  if (!secret || secret.length < 32 || !url) return Response.json({ message: '마을 연결을 준비 중이에요.' }, { status: 503 });
  const [look, fp, wing, team, deco, courses] = await Promise.all([spaceCharacter(), readFootprints(), wearingWing(), myTeamTag().catch(() => null), wearingDeco(), myCourseTags().catch(() => null)]);
  // 단 칭호(GAME-213): 얻은 것인지 여기서 다시 센다. DB 함수가 아직 없으면 관리자만 「태초의 설계자」
  const titles = await readTitles({ level: fp ? levelOf(fp.earned).level : undefined, admin: me.access === 'admin' });
  const title = titles ? wornTitle(titles.chosen, titles.stats) : me.access === 'admin' ? 'founder' : undefined;
  if (!look) return Response.json({ message: '먼저 알을 열어 캐릭터를 만나 주세요.' }, { status: 409 });
  if (!me.nickname) return Response.json({ message: '닉네임을 먼저 정해 주세요.' }, { status: 409 });
  // 관리자 드래곤 테스트(2026-12-04): 관리자는 갖지 않은 드래곤·단계도 입장권에 실어 데리고 다녀 본다. DB는 바꾸지 않는다
  const testWithoutPet = action === 'join' && me.access === 'admin' && body.testWithoutPet === true;
  const testPet = action === 'join' && me.access === 'admin' && typeof body.testPet === 'string' && parsePetTag(body.testPet) ? body.testPet : '';
  // 새 칭호(GAME-224): 입장권을 만들 때 이미 센 기록으로 고른다. 처음(seen 없음)에는 지금 가진 칭호를 알린 것으로만 적는다
  let newTitles: ReturnType<typeof newTitlesOf>['fresh'] = [];
  if (action === 'join' && titles && titles.seen !== undefined) {
    const { fresh, mark } = newTitlesOf(titles.stats, titles.seen, LEVEL_STEPS.length + 1);
    if ((mark.length || titles.seen === null) && await markTitlesSeen(mark, titles.seen === null)) newTitles = fresh;
  }
  const ticket = spaceTicket(secret, { userId: me.userId, name: me.nickname, ...look, ...(testWithoutPet ? { pet: '' } : testPet ? { pet: testPet } : {}), wing, deco, team, courses, lv: fp ? levelOf(fp.earned).level : undefined, admin: me.access === 'admin', title, home: titles?.home });
  return Response.json({ ticket, url, ...(newTitles.length ? { newTitles } : {}) }, { headers });
}
