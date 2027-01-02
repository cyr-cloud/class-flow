// 골목 마을 지도(GAME-269): 입구 통로 · 가게 문 앞 · 앉는 자리에 닿을 수 있고, 화면과 마을 서버의 값이 같다
import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as g from '../lib/space/golmok.ts';
import * as c from '../lib/space/creator.ts';
import * as srv from '../chat-server/space.mjs';

const reachable = () => {
  const step = 30, seen = new Set([`${g.GOLMOK_START.x},${g.GOLMOK_START.y}`]), q = [g.GOLMOK_START];
  while (q.length) { const p = q.pop(); for (const [dx, dy] of [[step, 0], [-step, 0], [0, step], [0, -step]]) { const n = {x: p.x + dx, y: p.y + dy}, k = `${n.x},${n.y}`; if (!seen.has(k) && g.GOLMOK.walkable(n)) { seen.add(k); q.push(n); } } }
  return [...seen].map((k) => k.split(',').map(Number));
};

test('입구 아치에서 시작 자리까지 걸어 들어오고, 시작 자리는 나가는 띠 밖이다', () => {
  for (let x = 130; x <= g.GOLMOK_START.x; x += 10) assert.ok(g.GOLMOK.walkable({x, y: g.GOLMOK_START.y}), `통로 ${x}`);
  assert.ok(!g.nearGolmokExit(g.GOLMOK_START) && g.nearGolmokExit(g.GOLMOK_EXIT));
});

test('가게 10곳 문 앞과 앉는 자리 모두에 닿는다', () => {
  const pts = reachable(), near = (s, d) => pts.some(([x, y]) => Math.hypot(x - s.x, y - s.y) < d);
  const shops = g.GOLMOK.props.filter((p) => /bakery|cafe|office|flower|book|food|garage|antique|detective|puzzle/.test(p.kind));
  assert.equal(shops.length, 10);
  for (const p of shops) assert.ok(near({x: p.x, y: p.y + 40}, 60), `${p.kind} 문 앞`);
  assert.ok(g.GOLMOK.seats.length >= 40, `앉는 자리 ${g.GOLMOK.seats.length}`);
  for (const s of g.GOLMOK.seats) assert.ok(near(s, 100), `자리 ${s.x},${s.y}`);
});

test('스튜디오 쪽 문 앞은 비어 있고 스튜디오 안이다', () => {
  for (let x = g.GOLMOK_OUTSIDE.x; x <= 5225; x += 10) assert.ok(c.CREATOR.walkable({x, y: g.GOLMOK_DOOR.y}), `문 앞 ${x}`);
  assert.ok(g.nearGolmokDoor(g.GOLMOK_DOOR) && !g.nearGolmokDoor(g.GOLMOK_OUTSIDE));
});

test('화면과 마을 서버의 값이 같다', () => {
  assert.deepEqual(srv.GOLMOK_AREA, g.GOLMOK_AREA);
  assert.deepEqual(srv.GOLMOK_START, g.GOLMOK_START);
  assert.deepEqual(srv.GOLMOK_EXIT, g.GOLMOK_EXIT);
  assert.deepEqual(srv.GOLMOK_DOOR, g.GOLMOK_DOOR);
  assert.deepEqual(srv.GOLMOK_OUTSIDE, g.GOLMOK_OUTSIDE);
  assert.deepEqual(srv.GATE_BANDS.golmok, {doorBand: g.GOLMOK_DOOR_BAND, exitBand: g.GOLMOK_EXIT_BAND});
  assert.equal(srv.parentOf('golmok'), 'creator');
});

test('야시장 밤 모드는 금 · 토 · 일 저녁 6시부터 자정까지(한국 시간)', () => {
  const kst = (s) => new Date(`${s}+09:00`);
  assert.ok(g.nightMarketOn(kst('2026-12-25T18:00:00')) && g.nightMarketOn(kst('2026-12-27T23:59:00')));
  assert.equal(g.nightMarketNext(kst('2026-12-29T13:00:00')), '1월 1일 금요일 저녁 6시'); assert.equal(g.nightMarketNext(kst('2027-01-02T10:00:00')), '오늘 저녁 6시');
  assert.equal(g.nightMarketNext(kst('2027-01-02T00:30:00')), '오늘 저녁 6시'); assert.equal(g.nightMarketNext(kst('2027-01-01T19:00:00')), '지금 열려 있어요');
  assert.ok(!g.nightMarketOn(kst('2026-12-25T17:59:00')) && !g.nightMarketOn(kst('2026-12-28T20:00:00')) && !g.nightMarketOn(kst('2026-12-26T00:30:00')));
  assert.equal(g.golmokKind('gm-cafe', true), 'gmn-cafe');
  assert.equal(g.golmokKind('gm-cafe', false), 'gm-cafe');
  const art = g.golmokArt();
  for (const p of g.GOLMOK.props) assert.ok(art[p.kind] && art[g.golmokKind(p.kind, true)], p.kind);
});

test('네온 빛 그림은 목록과 파일이 같다', async () => {
  const {readdirSync} = await import('node:fs');
  const files = readdirSync('public/space/golmok/glow').sort();
  const want = g.GOLMOK_FILES.flatMap((k) => g.glowOf(k).map((t) => `${k}-${t}.webp`)).sort();
  assert.deepEqual(files, want);
});

test('축소하면 존 전체가 화면에 들어오고, 작은 집은 예전만큼만 줄어든다', async () => {
  const z = await import('../lib/space/zoom.ts');
  const pc = z.fitZoom({width: 1700, height: 900}, g.GOLMOK_WORLD);
  assert.ok(pc * 5400 <= 1700 && pc * 3600 <= 900.01);
  assert.equal(z.fitZoom({width: 1700, height: 900}, {width: 1200, height: 900}), z.ZOOM.min);
  assert.equal(z.fitZoom({width: 375, height: 700}, g.GOLMOK_WORLD), z.LOWEST);
  assert.equal(z.clampZoom(0.1), z.ZOOM.min);
  assert.equal(z.clampZoom(0.1, pc), pc);
});

test('문을 연 가게 앞에 설 수 있고, 가게끼리 · 앉는 자리와 겹치지 않는다', () => {
  for (const [k, s] of Object.entries(g.GOLMOK_SHOPS)) {
    assert.equal(g.golmokShopAt(s), k);
    assert.ok(g.GOLMOK.props.some((p) => p.kind === `gm-${k}` && Math.abs(p.x - s.x) < 5), k);
    for (const c of g.GOLMOK.seats) assert.notEqual(g.golmokShopAt(c), k);
    assert.ok(reachable().some(([x, y]) => g.golmokShopAt({x, y}) === k), `${k} 문 앞에 닿는다`);
  }
});

test('할 거리: 골목 가게마다 문 앞 자리 · 오늘 미션과 이어지고, 공개 가이드에도 나온다', async () => {
  const guide = await import('../lib/space/guide.ts'), t = await import('../lib/space/todayProgress.ts');
  const shops = guide.GUIDE.golmok.filter((i) => i.room && i.room !== 'golmokCats');
  assert.ok(shops.length === guide.GUIDE.golmok.length - 3 && t.TODAY_KEYS.includes('golmokCats'));
  assert.deepEqual(shops.map((i) => i.room), Object.keys(g.GOLMOK_SHOPS));
  for (const i of shops) { assert.ok(t.TODAY_KEYS.includes(i.room)); assert.equal(g.golmokShopAt(i.spot), i.room); }
  assert.ok(guide.GUIDE_ZONES.some((z) => z.id === 'golmok'), '2026-12-25에 열린 존은 공개 가이드에도 있다');
  const ids = (here, on) => guide.shownZones(here, on).map((z) => z.id);
  assert.deepEqual(ids('village', {}), ['village', 'office', 'medieval', 'fantasy']);
  assert.ok(ids('golmok', {}).includes('golmok') && ids('village', {golmok: true}).includes('golmok') && ids('creator', {}).includes('creator'));
});

test('길고양이 여섯 마리는 걸을 수 있는 땅으로만 다니고, 같은 시각이면 모두에게 같은 자리다', async () => {
  const {CATS, catAt, holdCat, moveCats} = await import('../lib/space/cats.ts');
  const {existsSync} = await import('node:fs');
  assert.equal(CATS.length, 6);
  for (const c of CATS) {
    const seen = new Set();
    let before = null;
    for (let t = 0; t < 400_000; t += 200) {
      const p = catAt(c, 1.8e12 + t);
      assert.ok(g.GOLMOK.walkable(p), `${c.name} ${Math.round(p.x)},${Math.round(p.y)}`);
      if (before) assert.ok(Math.hypot(p.x - before.x, p.y - before.y) < 30, `${c.name} 순간이동`);
      seen.add(p.pose); before = p;
    }
    assert.deepEqual([...seen].sort(), ['sit', 'sleep', 'walk'], c.name);
    for (const f of [`${c.id}.webp`, `${c.id}-act.webp`]) assert.ok(existsSync(`public/space/golmok/cats/${f}`), f);
  }
  // 말을 거는 동안은 그 자리에 있고, 끝나면 튀지 않고 이어서 걷다가 제 시각을 따라잡는다
  const c = CATS[0]; let now = 1.8e12;
  while (catAt(c, now).pose !== 'walk') now += 500;
  moveCats(now); moveCats(now += 16);
  const at = {x: c.x, y: c.y};
  for (let i = 0; i < 600; i++) moveCats(now += 16, c.id);
  assert.ok(Math.hypot(c.x - at.x, c.y - at.y) < 3 && c.pose === 'sit');
  let prev = {x: c.x, y: c.y};
  for (let i = 0; i < 4000; i++) { moveCats(now += 16); assert.ok(Math.hypot(c.x - prev.x, c.y - prev.y) < 6, '튐'); prev = {x: c.x, y: c.y}; }
  const p = catAt(c, now); assert.ok(Math.hypot(c.x - p.x, c.y - p.y) < 2, '따라잡지 못함');
  assert.equal(typeof holdCat, 'function');
});
