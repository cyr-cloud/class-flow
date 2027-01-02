import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { NOT_READY, TITLE_LIST, hasTitle, howGot, newTitlesOf, shelfOf, shownTitles, titleOf, titleValue, topNeeds, topTitle, wornTitle } from '../lib/space/titles.ts';

// 마을 칭호(GAME-213)

test('목록: 383개(사건 칭호 포함, 지금 보이는 것은 377개), 열쇠는 겹치지 않고 입장권에 실을 수 있는 모양', () => {
  assert.equal(TITLE_LIST.length, 383);
  assert.equal(new Set(TITLE_LIST.map((t) => t.id)).size, 383);
  for (const t of TITLE_LIST) {
    assert.match(t.id, /^[a-z0-9]{1,16}$/, t.id);
    assert.ok(t.label && t.icon && t.cond && t.need >= 1, t.id);
    assert.ok(['일반', '고급', '희귀', '영웅', '전설', '신화', '유일'].includes(t.grade), t.id);
  }
  assert.equal(new Set(TITLE_LIST.map((t) => t.label)).size, 383, '이름도 겹치지 않는다');
  // 같은 줄은 뒤로 갈수록 수치가 커진다
  const last = {};
  for (const t of TITLE_LIST) { assert.ok(t.need > (last[t.metric] ?? 0), t.id); last[t.metric] = t.need; }
});

test('마을 서버도 같은 모양의 열쇠만 받는다', () => {
  const server = readFileSync(new URL('../chat-server/space.mjs', import.meta.url), 'utf8');
  assert.ok(server.includes("!/^[a-z0-9]{1,16}$/.test(a.title)"));
});

test('DB가 세는 열쇠와 목록의 조건이 맞는다', () => {
  const app = new Set(['admin', 'lv']);
  for (const t of TITLE_LIST) if (!NOT_READY.has(t.metric) && !app.has(t.metric)) assert.ok(DB_KEYS.has(t.metric), `${t.id}: DB가 ${t.metric}을 세지 않는다`);
});
// 집(GAME-211) 다섯은 docs/sql/20261217_house_rent.sql my_house_titles, AI 갤러리(GAME-233) 둘은 my_gallery_titles가 센다
const DB_KEYS = new Set(['gsbakery', 'gscafe', 'gsflower', 'gsbook', 'gsfood', 'gsgarage', 'gsdetective', 'gspuzzle', 'gsall', 'casegm01', 'casepm10', 'casepm02', 'casepm05', 'caseax11', 'caseax10', 'caseax03', 'caseax04', 'casepm03', 'casepm14', 'casepm06', 'casepm13', 'casepm22', 'casepm07', 'casepm11', 'casepm16', 'casepm08', 'casepm15', 'casepm20', 'casepm90', 'casewk01', 'caseax02', 'caseax01', 'setw', 'setp', 'setc', 'setf', 'setm', 'sets', 'setk', 'setj', 'setr', 'setall', 'aientry', 'aiwin', 'subs', 'house', 'houses', 'rent', 'lord', 'keeper', 'quiz', 'duel', 'teamduel', 'post', 'visit', 'month', 'quest', 'focus', 'chars', 'egg', 'adult', 'guardian', 'catch', 'race', 'cave', 'gift', 'xmas', 'sheep', 'mvp', 'path', 'quizday', 'train', 'strike', 'duelplay', 'streak7', 'focus50', 'focusday', 'owl', 'lark', 'costume', 'wing', 'ox', 'oxking', 'bet', 'jackpot', 'photo', 'spirit', 'share', 'feed', 'earned', 'spent', 'giftgot', 'voted', 'feedback', 'kinds', 'classjoin', 'comment', 'liked', 'team', 'guide']);

test('얻기: 수치에 닿아야 하고, 준비 안 된 조건은 누구도 못 얻는다', () => {
  const quiz100 = titleOf('quiz100'), lord = titleOf('lord'), hand = titleOf('class10');
  assert.equal(hasTitle(quiz100, { quiz: 99 }), false);
  assert.equal(hasTitle(quiz100, { quiz: 100 }), true);
  assert.equal(hasTitle(quiz100, {}), false);
  assert.equal(titleValue(quiz100, { quiz: 823.9 }), 823);
  assert.equal(titleValue(quiz100, { quiz: -3 }), 0);
  // 집(GAME-211)이 생겨 영주 · 대지주도 얻을 수 있다. 대지주는 다섯 채 전부
  assert.equal(hasTitle(lord, { lord: 1 }), true); assert.equal(hasTitle(lord, {}), false);
  assert.equal(hasTitle(titleOf('houses5'), { houses: 4 }), false); assert.equal(hasTitle(titleOf('houses5'), { houses: 5 }), true);
  assert.equal(hasTitle(hand, { class: 999 }), false);
  assert.equal(hasTitle(titleOf('lv140'), { lv: 146 }), true);
  assert.equal(titleOf('lv146'), undefined, '최고 레벨에 묶인 칭호는 두지 않는다');
  assert.equal(titleOf('nope'), undefined);
  assert.equal(titleOf(3), undefined);
});

test('단 칭호: 얻은 것만, 고른 적 없으면 관리자만 「태초의 설계자」', () => {
  assert.equal(wornTitle(null, { admin: 1 }), 'founder');
  assert.equal(wornTitle(null, { quiz: 5000 }), undefined);
  assert.equal(wornTitle('', { admin: 1 }), undefined, '관리자도 뗄 수 있다');
  assert.equal(wornTitle('quiz100', { quiz: 100 }), 'quiz100');
  assert.equal(wornTitle('quiz100', { quiz: 99 }), undefined, 'DB 값을 직접 바꿔도 얻지 않은 칭호는 보이지 않는다');
  assert.equal(wornTitle('founder', { quiz: 100 }), undefined, '관리자가 아니면 못 단다');
  assert.equal(wornTitle('없는칭호', { admin: 1 }), undefined);
});

test('레벨 칭호: 최고 레벨을 올리면 윗단계가 저절로 열린다', () => {
  const lv = (max) => shownTitles(max).filter((t) => t.metric === 'lv').map((t) => t.need);
  assert.equal(shownTitles(146).length, 377);
  assert.equal(lv(146).at(-1), 140);
  assert.equal(lv(150).at(-1), 150);
  assert.equal(lv(200).at(-1), 200);
  assert.ok(!TITLE_LIST.some((t) => /끝|마지막|최종/.test(t.label)), '끝을 뜻하는 이름은 쓰지 않는다');
});

test('맨 윗단계 알림: 단계가 여럿인 줄만, 앱이 세는 것 · 준비 안 된 것은 뺀다', () => {
  const tops = topNeeds();
  assert.equal(tops.quiz, 10000);
  assert.equal(tops.duel, 1000);
  assert.equal(tops.guardian, 5);
  assert.equal(tops.lv, undefined);
  assert.equal(tops.admin, undefined);
  assert.equal(tops.class, undefined);
  assert.equal(tops.xmas, undefined);
  assert.equal(topTitle('quiz').label, '만 문제의 현자');
});

test('화면: 그릴 사람 목록에 칭호가 빠지지 않는다(운영에서 리본이 안 보였던 원인)', () => {
  const room = readFileSync(new URL('../components/space/SpaceRoom.tsx', import.meta.url), 'utf8');
  const sync = room.split('\n').find((l) => l.includes('const sync = () => setPeople('));
  assert.ok(sync && /spirit, title \}\) => \(\{[^}]*spirit, title \}\)/.test(sync));
});

test('칭호 탭(GAME-219): 못 모은 칭호는 이름을 내려주지 않고 조건 · 진행도만, 모은 칭호는 얻은 방법 한 줄', () => {
  const list = shelfOf({ quiz: 120, lv: 30, lord: 1 }, 147);
  assert.equal(list.length, 354, '관리자 칭호는 가진 사람에게만, 못 얻은 사건 칭호는 안내 한 줄로');
  const locked = list.filter((t) => !t.got);
  for (const t of locked) assert.deepEqual(Object.keys(t).sort(), ['got', 'group', 'how'], '이름 · 그림 · 등급 · 열쇠는 싣지 않는다');
  assert.ok(!JSON.stringify(locked).includes('퀴즈 고수'));
  assert.ok(locked.some((t) => t.how === '강아지 퀴즈 정답 120 / 200개'));
  assert.ok(locked.some((t) => t.how === 'Lv.30 / Lv.40'));
  assert.ok(locked.some((t) => t.how === '숨바꼭질에서 찾아낸 사람, 준비 중'));
  assert.ok(locked.some((t) => t.how === '팀에 들어가기'));
  const got = list.filter((t) => t.got);
  assert.deepEqual(got.map((t) => t.id).sort(), ['lord', 'lv10', 'lv20', 'lv30', 'lv5', 'quiz10', 'quiz100', 'quiz30', 'quiz50'].sort());
  assert.equal(got.find((t) => t.id === 'quiz100').how, '강아지 퀴즈 정답 100개 달성');
  assert.equal(got.find((t) => t.id === 'lv30').how, 'Lv.30 달성');
  assert.equal(got.find((t) => t.id === 'lord').how, '중세 왕국 집 5등급');
  assert.equal(got.find((t) => t.id === 'lord').note, '집을 잃으면 사라져요');
  assert.equal(howGot(titleOf('founder')), '마을을 만든 사람');
  assert.equal(howGot(titleOf('earned10000')), '활동으로 모은 발자국 10,000개 달성');
  assert.equal(shelfOf({ admin: 1 }, 147).find((t) => t.got)?.id, 'founder');
});

test('칭호 탭 화면은 전체 목록을 직접 불러오지 않는다(조건이 화면 코드로 새지 않게)', () => {
  const shelf = readFileSync(new URL('../components/space/TitleShelf.tsx', import.meta.url), 'utf8');
  assert.ok(!/import \{[^}]*\b(TITLE_LIST|shownTitles|titleOf|hasTitle)\b/.test(shelf));
});

test('새 칭호(GAME-224): 처음에는 적기만 하고, 그 뒤 새로 얻은 것만 알린다', () => {
  const first = newTitlesOf({ quiz: 30 }, null, 147);
  assert.deepEqual(first.fresh, []);
  assert.deepEqual(first.mark.sort(), ['quiz10', 'quiz30']);
  const next = newTitlesOf({ quiz: 50 }, ['quiz10', 'quiz30'], 147);
  assert.deepEqual(next.fresh.map((t) => t.id), ['quiz50']);
  assert.equal(next.fresh[0].how, '강아지 퀴즈 정답 50개 달성');
  assert.deepEqual(next.mark, ['quiz50']);
  assert.deepEqual(newTitlesOf({ quiz: 50 }, ['quiz10', 'quiz30', 'quiz50'], 147).mark, []);
});

test('새 칭호는 마을 입장 응답으로만 알린다(모든 화면에서 주기적으로 세지 않는다, 2026-12-18 운영 DB 과부하)', () => {
  const head = readFileSync(new URL('../components/HeaderFootprints.tsx', import.meta.url), 'utf8');
  assert.ok(!head.includes('/api/space/titles'), '상단 바가 칭호를 부르지 않는다');
  const route = readFileSync(new URL('../app/api/space/[action]/route.ts', import.meta.url), 'utf8');
  assert.ok(route.includes("action === 'join' && titles && titles.seen !== undefined"));
  const room = readFileSync(new URL('../components/space/SpaceRoom.tsx', import.meta.url), 'utf8');
  assert.ok((room.match(/announceNewTitles\(/g) ?? []).length >= 3);
  assert.ok((room.match(/<TitleGotHost \/>/g) ?? []).length === 2, '로비 · 마을 같은 자리');
});

// 2026-12-29 사용자 「근데 왜 내모습에는 안보이는거같지?」 「난이도대로 나눠」
test('사건 칭호: 못 얻은 것은 제목 없이 한 줄로 안내하고, 등급은 난이도대로다', () => {
  const cases = (s) => shelfOf(s, 147).filter((t) => t.group === '사건 파일');
  assert.equal(cases({}).length, 1); assert.equal(cases({})[0].got, false); assert.ok(!cases({})[0].how.includes('「'));
  const one = cases({ casepm14: 1 }); assert.equal(one.length, 2); assert.equal(one.find((t) => t.got).label, '빠짐없이 확인하는 사람');
  const g = (id) => titleOf(id).grade;
  assert.deepEqual(['casepm14', 'casepm03', 'casepm11', 'casepm90'].map(g), ['고급', '희귀', '영웅', '전설']);
});
