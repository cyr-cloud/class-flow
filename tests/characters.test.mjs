import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {FRONT_BACK_IDS, MEDIEVAL_IDS, PREVIEW_OWNED, SIT_IDS, VIDEO_IDS, videoPath, hideLocked, heldPath, imagePath, newlyOpened, openCollections, parseRoster, walkPath, cardMeta, sexMark, FEMALE_IDS, LAST_ID} from '../lib/characters/model.ts';

const one = {id: 1, col: '오피스', g: '기본', name: '가', age: '29', job: '기획자', mbti: 'INFJ', say: '말', story: '이야기', how: '방법', odds: '1%', price: '200'};

test('preview owns all 100 characters, Yuko included', () => {
  assert.ok(PREVIEW_OWNED.includes(97));
  assert.equal(new Set(PREVIEW_OWNED).size, 116);
  assert.equal(PREVIEW_OWNED.length, 116);
  assert.ok(PREVIEW_OWNED.every((n) => n >= 1 && n <= LAST_ID && n !== 101)); // 101은 주인만
});

test('story and catchphrase of locked characters stay on the server', () => {
  const [a, b] = hideLocked([one, {...one, id: 2}], new Set([1]));
  assert.equal(a.story, '이야기');
  assert.equal(b.story + b.say, '');
  assert.equal(b.how, '방법');
});

test('a broken roster is refused', () => {
  assert.equal(parseRoster(JSON.stringify([one])).length, 1);
  for (const bad of ['x', '[]', '{}', '[null]', JSON.stringify([{...one, col: '없음'}]), JSON.stringify([{...one, story: undefined}])]) assert.equal(parseRoster(bad), null);
  assert.equal(videoPath(11), 'v2/011.mp4');
  assert.equal(new Set(VIDEO_IDS).size, VIDEO_IDS.length);
  assert.equal(walkPath(1), 'w/001.webp');
  assert.equal(heldPath(97), 'h/097.webp');
  assert.equal(imagePath(7), 'c2/007.webp');
});

test('collections open only when a character from them arrives', () => {
  const roster = [one, {...one, id: 2}, {...one, id: 17, col: '중세 왕국'}, {...one, id: 33, col: '판타지 모험대'}];
  assert.deepEqual(openCollections(roster, []), ['오피스']);
  assert.deepEqual(openCollections(roster, [33, 1]), ['오피스', '판타지 모험대']);
  assert.equal(newlyOpened(roster, [], 1), null);
  assert.equal(newlyOpened(roster, [1], 17), '중세 왕국');
  assert.equal(newlyOpened(roster, [1, 17], 17), null);
  assert.equal(newlyOpened(roster, [1], 999), null);
});

test('opening an egg needs the same site and an open game before the draw; test eggs stay with admins', () => {
  const api = readFileSync(new URL('../app/api/characters/[action]/route.ts', import.meta.url), 'utf8');
  const order = ["headers.get('origin')", "action === 'test' || action === 'reset' ? adminApiGuard() : gameApiGuard()", 'if (blocked) return blocked', 'await openEgg('].map((s) => api.indexOf(s));
  assert.ok(order.every((n, i) => n > 0 && (i === 0 || n > order[i - 1])));
});

test('the page checks the switch before reading files, and members only see their own record', () => {
  const page = readFileSync(new URL('../app/me/characters/page.tsx', import.meta.url), 'utf8');
  assert.ok(page.indexOf('if (!open) notFound()') > 0 && page.indexOf('if (!open) notFound()') < page.indexOf('await readCharacters'));
  assert.ok(page.includes("const start = !admin ||"));
  const game = readFileSync(new URL('../lib/auth/game.ts', import.meta.url), 'utf8');
  assert.ok(game.includes("rpc('game_state_for_me')") && game.includes("error ? 'hidden' : gameState(data)"));
});

test('소개 영상 자막: 모든 영상에 있고 순서대로이며 10초 안에 시작한다', async () => {
  const {LINES, lineAt} = await import('../lib/characters/lines.ts');
  for (const id of VIDEO_IDS) {
    const at = LINES[id].map((l) => l[0]);
    assert.deepEqual(at, [...at].sort((a, b) => a - b));
    assert.ok(at.at(-1) < 10);
  }
  assert.equal(lineAt([[1, 'a'], [2, 'b']], 0.5), '');
  assert.equal(lineAt([[1, 'a'], [2, 'b']], 2.5), 'b');
});

test('상태를 모르면 닫힌 것으로 보고, 막을 때마다 알맞게 안내한다', async () => {
  const {gameState, gameMessage, GAME_NOTICE} = await import('../lib/auth/gameState.ts');
  for (const bad of [null, undefined, true, 'OPEN', 'x', 1]) assert.equal(gameState(bad), 'hidden', String(bad));
  for (const ok of ['open', 'paused', 'banned', 'setup', 'hidden']) assert.equal(gameState(ok), ok);
  assert.match(gameMessage('paused'), /점검 중/); assert.match(gameMessage('banned'), /정지/); assert.match(gameMessage('hidden'), /준비 중/);
  assert.match(GAME_NOTICE.paused.text, /그대로/);
});

test('마을 모습 값: 기본·크리스마스·직업 의상, 그림이 없는 직업 의상은 기본으로', async () => {
  const {lookKey, JOB_IDS} = await import('../lib/characters/model.ts');
  assert.equal(lookKey(4, ''), '4'); assert.equal(lookKey(4, 'xmas2026'), '4x'); assert.equal(lookKey(97, 'job'), '97j'); assert.equal(lookKey(4, 'nope'), '4');
  const none = Array.from({length: 100}, (_, i) => i + 1).find((id) => !JOB_IDS.includes(id)); if (none) assert.equal(lookKey(none, 'job'), String(none));
});

test('붉은 양 의상(GAME-108): 오피스 기본 8명 + 유코·테리 커플룩, 마을 모습 값 끝 글자 s를 마을 API가 받는다', async () => {
  const {isLookKey, lookKey, seasonOfKey, SHEEP_IDS, SHEEP_VOTE_IDS, SEASONS, LETTERS} = await import('../lib/characters/model.ts');
  assert.deepEqual(SHEEP_IDS, [1, 2, 3, 4, 5, 6, 7, 8, 97, 101]);
  // 2026-12 인기투표에서 표를 받아 만든 7명(GAME-205, 14 태오는 만들지 않음). DB costume_releases(202612160010)와 같다
  assert.deepEqual(SHEEP_VOTE_IDS, [9, 11, 13, 19, 22, 26, 31]);
  assert.deepEqual(SEASONS.find((s) => s.costume === 'sheep2027').ids, [...SHEEP_IDS, ...SHEEP_VOTE_IDS]);
  assert.equal(lookKey(26, 'sheep2027'), '26s'); assert.equal(seasonOfKey('26s'), 'sheep2027');
  assert.deepEqual([LETTERS.sheepvote2027.rpc, LETTERS.sheepvote2027.costume], ['open_sheep_vote_letter', 'sheep2027']);
  assert.equal(lookKey(97, 'sheep2027'), '97s'); assert.equal(lookKey(101, 'sheep2027'), '101s'); assert.equal(lookKey(10, 'sheep2027'), '10');
  assert.equal(seasonOfKey('101s'), 'sheep2027');
  const route = readFileSync(new URL('../app/api/space/[action]/route.ts', import.meta.url), 'utf8');
  assert.match(route, /keys\.every\(isLookKey\)/);
  for (const k of ['4', '4x', '97j', '8s', '101s']) assert.ok(isLookKey(k), k);
  assert.ok(!isLookKey('118s'));
});

test('중세 왕국 17~32번도 앉기·바닥·앞뒤 걷기 그림을 쓴다(선물상자 후보, 2026-12-03)', () => {
  assert.deepEqual(MEDIEVAL_IDS, Array.from({length: 16}, (_, i) => i + 17));
  for (const id of MEDIEVAL_IDS) { assert.ok(FRONT_BACK_IDS.includes(id)); assert.ok(SIT_IDS.includes(id)); assert.ok(VIDEO_IDS.includes(id)); }
});

test('공개한 존의 캐릭터는 앉기, 앞뒤 걷기, 춤이 모두 이어져 있다(2026-12-29 「골목마을 애들은 춤동작 안만들어져있어?」)', async () => {
  const { DANCE_IDS, GOLMOK_IDS } = await import('../lib/characters/model.ts');
  assert.equal(GOLMOK_IDS.length, 16);
  for (let id = 1; id <= GOLMOK_IDS.at(-1); id++) for (const list of [FRONT_BACK_IDS, SIT_IDS, DANCE_IDS]) assert.ok(list.includes(id), String(id));
});

// 다음 컬렉션 안내(2026-12-04): 한 명만 얻어도 열리고, 그 컬렉션 캐릭터를 가장 빨리 받는 레벨을 알려 준다
test('다음 컬렉션은 아직 안 열린 첫 컬렉션과 가장 이른 레벨', async () => {
  const { nextCollection } = await import('../lib/characters/model.ts');
  const c = (id, col, how) => ({ id, col, how, g: '기본', name: String(id), age: '', job: '', mbti: '', say: '', story: '', odds: '', price: '' });
  const roster = [c(1, '오피스', '가입 알'), c(17, '중세 왕국', 'Lv.39에 획득'), c(25, '중세 왕국', 'Lv.54에 획득'), c(33, '판타지 모험대', 'Lv.55에 획득'), c(90, '마스터', '목표')];
  assert.deepEqual(nextCollection(roster, []), { name: '중세 왕국', level: 39, prev: '오피스', have: 0, total: 1 });
  assert.equal(nextCollection(roster, [1]).name, '판타지 모험대'); // 오피스 기본(여기선 1명)을 다 모아 중세가 열림
  assert.deepEqual(nextCollection(roster, [25]), { name: '판타지 모험대', level: 55, prev: '중세 왕국', have: 1, total: 2 });
  assert.equal(nextCollection(roster, [25, 33]), null); // 마스터는 안내하지 않는다
});

// 2026-12-04 「오피스 컬렉션 기본 캐릭터 다 얻어도 중세 왕국 컬렉션 열리는 거 아니었어?」 → 앞 컬렉션 기본을 모두 모으면 다음이 열린다
test('앞 컬렉션 기본 캐릭터를 모두 모으면 다음 컬렉션과 그 존이 열린다', async () => {
  const { basicProgress, nextCollection, openSpaces } = await import('../lib/characters/model.ts');
  const c = (id, col, g) => ({ ...one, id, col, g });
  const roster = [c(1, '오피스', '기본'), c(2, '오피스', '기본'), c(9, '오피스', '희귀'), c(17, '중세 왕국', '기본'), c(25, '중세 왕국', '희귀'), c(33, '판타지 모험대', '기본')];
  assert.deepEqual(openCollections(roster, [1, 9]), ['오피스']); // 희귀는 세지 않는다
  assert.deepEqual(basicProgress(roster, [1, 9], '오피스'), { have: 1, total: 2 });
  assert.deepEqual(openCollections(roster, [1, 2]), ['오피스', '중세 왕국']);
  assert.ok(openSpaces(roster, [1, 2]).includes('medieval'));
  assert.equal(newlyOpened(roster, [1], 2), '중세 왕국'); // 기본 마지막 한 명으로 열림
  assert.equal(newlyOpened(roster, [1, 2], 17), '판타지 모험대'); // 중세는 이미 열렸고, 중세 기본(여기선 1명)을 다 모아 판타지가 열림
  assert.equal(newlyOpened(roster, [1, 2, 17], 25), null);
  assert.deepEqual(openCollections(roster, [1, 2, 17]), ['오피스', '중세 왕국', '판타지 모험대']); // 중세 기본도 다 모으면 판타지
  // 2026-12-14 판타지 존 공개: 중세 기본을 다 모았거나 판타지 캐릭터가 하나라도 있으면 판타지 존(fantasy)도 열린다
  assert.ok(openSpaces(roster, [1, 2, 17]).includes('fantasy'));
  assert.ok(openSpaces(roster, [1, 33]).includes('fantasy'));
  assert.ok(!openSpaces(roster, [1, 2]).includes('fantasy'));
  // 골목 마을은 첫 야시장(2026-12-25 저녁 6시)부터, 크리에이터 기본을 다 모았거나 골목 캐릭터가 있으면 열린다(GAME-279)
  const alley = [...roster, { id: 49, col: '크리에이터 스튜디오', g: '기본', how: '' }, { id: 65, col: '골목 마을', g: '기본', how: '' }];
  const before = Date.parse('2026-12-25T17:59:59+09:00'), after = Date.parse('2026-12-25T18:00:00+09:00');
  assert.ok(!openSpaces(alley, [1, 65], before).includes('golmok'));
  assert.ok(openSpaces(alley, [1, 65], after).includes('golmok') && openSpaces(alley, [1, 49], after).includes('golmok'));
  assert.ok(!openSpaces(alley, [1, 2], after).includes('golmok'));
  assert.deepEqual(nextCollection(roster, [1]), { name: '중세 왕국', level: null, prev: '오피스', have: 1, total: 2 });
});

test('붉은 양 잠옷은 2027-01-01 0시(한국) 전에는 그림 주소를 만들지 않는다', async () => {
  const {liveSeasons, SHEEP, XMAS} = await import('../lib/characters/model.ts');
  const names = (t) => liveSeasons(Date.parse(t)).map((s) => s.costume);
  // 네온 야시장 의상(GAME-279)은 2026-12-25 저녁 6시부터
  assert.deepEqual(names('2026-12-25T17:59:59+09:00'), [XMAS]);
  assert.deepEqual(names('2026-12-31T23:59:59+09:00'), [XMAS, 'nightmarket2026']);
  assert.deepEqual(names('2027-01-01T00:00:00+09:00'), [XMAS, SHEEP, 'nightmarket2026']);
  assert.deepEqual(names('2027-01-01T17:59:59+09:00'), [XMAS, SHEEP, 'nightmarket2026']);
  assert.deepEqual(names('2027-01-01T18:00:00+09:00'), [XMAS, SHEEP, 'nightmarket2026', 'newyear2027']);
  const files = readFileSync(new URL('../lib/characters/files.ts', import.meta.url), 'utf8');
  // 주소는 모두 만들되, 관리자가 아니면 공개 전 의상 주소를 뺀다(관리자는 1월 전에도 입어 본다)
  assert.match(files, /characterFiles\(admin = false\)/);
  assert.match(files, /!admin \? released\(f\)/);
  const space = readFileSync(new URL('../lib/space/store.ts', import.meta.url), 'utf8');
  assert.match(space, /readLooks\(keys: string\[\], admin = false\)/);
  assert.match(space, /url\.has\(seasonPath\(worn, id, 'stand'\)\)/);
});

test('every character card shows a sex mark between age and job', () => {
  assert.equal(cardMeta(one), '29세, ♀, 기획자, INFJ');
  assert.equal(cardMeta({...one, id: 3}), '29세, ♂, 기획자, INFJ');
  assert.equal(cardMeta({id: 98, age: '', job: '잠들지 않는 AI', mbti: ''}), '♂, 잠들지 않는 AI');
  assert.equal(sexMark(80), '♂'); // 2026-12-23 로아(시장)를 남자로
  assert.equal(sexMark(97), '♀');
  assert.equal(sexMark(101), '♂');
  assert.equal(new Set(FEMALE_IDS).size, FEMALE_IDS.length);
  assert.ok(FEMALE_IDS.every((n) => n >= 1 && n <= LAST_ID));
});

test('발자국으로 데려오기는 공개된 컬렉션(1~32)만(GAME-139)', async () => {
  const { forSale, SALE_LAST } = await import('../lib/characters/model.ts');
  assert.equal(SALE_LAST, 48);
  for (const id of [1, 16, 17, 32, 33, 48]) assert.ok(forSale(id), String(id));
  for (const id of [0, 49, 97, 101, 1.5, NaN]) assert.ok(!forSale(id), String(id));
});

test('상점 캐릭터 칸: 얻는 방법 글에서 받는 레벨을 뽑는다', async () => {
  const { levelText } = await import('../lib/characters/model.ts');
  assert.equal(levelText('가입 알(6명 중 1명)'), 'Lv.2~6');
  assert.equal(levelText('Lv.13 달성'), 'Lv.13');
  assert.equal(levelText('선물상자'), null);
});

// 강의 화면이 붉은 양 · 야시장 옷을 거절하던 것(2026-12-28). 계절 의상을 더하면 마을과 강의가 함께 받아야 한다
test('모습 값: 모든 계절 의상을 마을과 강의가 받는다', async () => {
  const {isLookKey, lookKey, SEASONS} = await import('../lib/characters/model.ts');
  for (const s of SEASONS) for (const id of s.ids) assert.ok(isLookKey(lookKey(id, s.costume)), `${s.costume} ${id}`);
  assert.equal(new Set(SEASONS.map((s) => s.mark)).size, SEASONS.length); assert.ok(SEASONS.every((s) => s.mark !== 'j'));
  assert.equal(lookKey(25, 'newyear2027'), '25f'); assert.equal(lookKey(2, 'newyear2027'), '2'); assert.ok(isLookKey('4j'));
  for (const bad of ['', '0', '118', '4z', '4xx', 4, null, '../x']) assert.ok(!isLookKey(bad));
});

test('조선 시대 16명은 공개 전이라 관리자에게만 보인다(GAME-317)', async () => {
  const m = await import('../lib/characters/model.ts');
  const card = (id, col) => ({ ...one, id, col });
  // 앞 컬렉션을 다 모아도 열리지 않고 「다음 컬렉션」으로도 안내하지 않는다
  const roster = [card(1, '오피스'), card(17, '중세 왕국'), card(81, '우주 연구소'), card(102, '조선 시대')];
  assert.ok(!openCollections(roster, [1, 17, 81]).includes('조선 시대'));
  assert.equal(m.nextCollection(roster.filter((c) => c.id === 81 || c.id === 102 || c.id === 1), [1, 81]), null);
  // 앉기, 앞뒤 걷기, 춤, 한복까지 16명 모두 이어져 있다
  for (const id of m.JOSEON_IDS) for (const list of [m.FRONT_BACK_IDS, m.SIT_IDS, m.DANCE_IDS, m.JOB_IDS]) assert.ok(list.includes(id), String(id));
  assert.equal(m.JOSEON_IDS.filter((id) => sexMark(id) === '♀').length, 8);
  for (const k of ['102', '117j']) assert.ok(m.isLookKey(k), k);
  for (const k of ['118', '0', '102x1']) assert.ok(!m.isLookKey(k), k);
  assert.ok(m.JOSEON_IDS.every((id) => !m.forSale(id)));
  const files = readFileSync(new URL('../lib/characters/files.ts', import.meta.url), 'utf8');
  const rule = new RegExp(files.match(/Number\(\/(.+?)\/\.exec\(p\)/)[1]);
  for (const p of ['c2/102.webp', 'job/walk/117.webp', 'v2/110.mp4']) assert.ok(m.HIDDEN_IDS.includes(Number(rule.exec(p)?.[1])), p);
  for (const p of ['c2/101.webp', 'space/tree.webp', 'bg/office.webp']) assert.ok(!m.HIDDEN_IDS.includes(Number(rule.exec(p)?.[1])), p);
});

test('관리자가 쓰는 공개 전 캐릭터만 남에게 보인다(GAME-317)', async () => {
  const m = await import('../lib/characters/model.ts');
  assert.ok(m.unreleasedKey('102') && m.unreleasedKey('117j'));
  assert.ok(!m.unreleasedKey('53j') && !m.unreleasedKey('101'));
  const shown = m.wornKeys([{ user_id: 'a', character_id: 102 }, { user_id: 'b', character_id: 104 }], [
    { user_id: 'a', character_id: 102, costume: 'job' }, { user_id: 'a', character_id: 103, costume: 'job' }, { user_id: 'b', character_id: 102, costume: 'job' }]);
  assert.deepEqual([...shown].sort(), ['102j', '104']);
});
