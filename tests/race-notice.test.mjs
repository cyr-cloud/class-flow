// 드래곤 경마장 결과 창(GAME-221): 무엇을 · 몇 번 띄우는지
import {test, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// 브라우저 저장소 · 이벤트 · fetch 흉내
const data = new Map();
const sent = [];
globalThis.window = {
  localStorage: {getItem: (k) => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, String(v)), removeItem: (k) => data.delete(k)},
  dispatchEvent: () => true, addEventListener() {}, removeEventListener() {},
};
globalThis.fetch = async (url, init) => { sent.push([url, JSON.parse(init.body)]); return {ok: true, json: async () => ({})}; };
const n = await import('../lib/space/raceNotice.ts');

beforeEach(() => { data.clear(); sent.length = 0; });
const result = (race, won = 0, more = {}) => ({race, dragon: 2, amount: 100, kind: 'win', won, winner: 1, rank: 3, ...more});

test('걸면 그 판이 끝나는 시각을 적고, 취소하면 지운다', () => {
  const before = Date.now();
  n.rememberRaceBet(77, 100, 290);
  const p = n.pendingRace();
  assert.equal(p.race, 77);
  assert.ok(p.end >= before + 190_000 && p.end <= Date.now() + 190_000);
  n.forgetRaceBet(76); // 다른 판은 그대로
  assert.equal(n.pendingRace()?.race, 77);
  n.forgetRaceBet(77);
  assert.equal(n.pendingRace(), null);
});

test('DB의 unseen이 있으면 그것을 오래된 판부터 보여 주고, 본 판은 다시 띄우지 않는다', () => {
  const s = {last: result(12), unseen: [result(12, 300), result(11)]};
  assert.deepEqual(n.resultsToShow(s, null).map((r) => r.race), [11, 12]);
  n.markRaceSeen(result(11));
  assert.deepEqual(n.resultsToShow(s, null).map((r) => r.race), [12]);
  assert.deepEqual(sent.at(-1), ['/api/space/race', {do: 'seen', race: 11}]);
});

test('옛 DB(unseen 없음)에서는 걸어 둔 판과 같은 last만 보여 준다(지난 결과가 마을에 올 때마다 뜨지 않게)', () => {
  const s = {last: result(20, 250)};
  assert.deepEqual(n.resultsToShow(s, null), []);
  assert.deepEqual(n.resultsToShow(s, {race: 21, end: 0}), []);
  assert.deepEqual(n.resultsToShow(s, {race: 20, end: 0}).map((r) => r.race), [20]);
});

test('본 판 표시는 판 번호만이 아니라 드래곤 · 건 수 · 방법까지 본다(한 컴퓨터를 여럿이 쓰는 교실)', () => {
  n.markRaceSeen(result(30));
  assert.equal(n.raceSeen(result(30)), true);
  assert.equal(n.raceSeen(result(30, 0, {dragon: 5})), false);
  assert.equal(n.raceSeen(result(30, 0, {kind: 'place'})), false);
});

test('본 판을 표시하면 걸어 둔 그 판도 지운다', () => {
  n.rememberRaceBet(40, 250, 290);
  n.markRaceSeen(result(40));
  assert.equal(n.pendingRace(), null);
});

test('결과 창은 사이트 맨 바깥에 있어 마을 어느 존이든 · 다른 화면이든 뜬다', () => {
  const layout = readFileSync(new URL('../app/layout.tsx', import.meta.url), 'utf8');
  assert.match(layout, /<RaceResultNotice \/>/);
  const sql = readFileSync(new URL('../docs/sql/20261218_dragon_race_seen.sql', import.meta.url), 'utf8');
  assert.match(sql, /update public\.dragon_bets set seen = true where paid;/, '이미 정산된 옛 판은 본 것으로 둔다');
  assert.match(sql, /'unseen', unseen/);
});
