import test from 'node:test';
import assert from 'node:assert/strict';
import { createHide, HIDE, HIDE_PROPS } from './hide.mjs';

function setup(n = 4) {
  let t = 1000;
  const folk = Array.from({ length: n }, (_, i) => ({ pid: `p${i}`, name: `사람${i}`, x: 2000 + i * 400, y: 1600 }));
  const sent = [];
  const prepared = [];
  const hide = createHide({ now: () => t, random: () => 0, people: () => folk, send: (e, v) => sent.push([e, v]), prepare: (pids, seeker) => prepared.push([pids, seeker]) });
  return { hide, folk, sent, prepared, go: (ms) => { t += ms; hide.tick(); }, last: (e) => sent.filter((s) => s[0] === e).at(-1)?.[1] };
}

test('모집 → 숨기 → 찾기 순서로 넘어가고 술래 한 명과 숨는 사람들이 정해진다', () => {
  const s = setup();
  assert.deepEqual(s.hide.open(s.folk[0]), { ok: true });
  for (const p of s.folk.slice(1)) assert.deepEqual(s.hide.join(p), { ok: true });
  assert.equal(s.hide.view().phase, 'gather');
  s.go(HIDE.GATHER);
  const v = s.hide.view();
  assert.equal(v.phase, 'hiding');
  assert.equal(v.seeker, 'p0');
  assert.deepEqual(Object.keys(v.hiders), ['p1', 'p2', 'p3']);
  assert.ok(Object.values(v.hiders).every((k) => HIDE_PROPS.includes(k)));
  assert.equal(v.decoys.length, HIDE.DECOYS);
  assert.deepEqual(s.prepared, [[['p0', 'p1', 'p2', 'p3'], 'p0']]);
  assert.equal(s.hide.frozen('p0'), true);
  assert.equal(s.hide.frozen('p1'), false);
  s.go(HIDE.HIDING);
  assert.equal(s.hide.view().phase, 'seek');
  assert.equal(s.hide.frozen('p0'), false);
});

test('사람이 모자라면 판이 열리지 않고 끝난다', () => {
  const s = setup(2);
  s.hide.open(s.folk[0]); s.hide.join(s.folk[1]);
  s.go(HIDE.GATHER);
  assert.equal(s.hide.view(), null);
  assert.equal(s.last('hide:end').why, 'few');
  assert.equal(s.hide.open(s.folk[0]).ok, false); // 바로 다시 못 연다
  s.go(HIDE.COOL);
  assert.equal(s.hide.open(s.folk[0]).ok, true);
});

test('술래는 가까이에서만 찍을 수 있고, 다 찾으면 술래가 이긴다', () => {
  const s = setup(3);
  s.hide.open(s.folk[0]); s.hide.join(s.folk[1]); s.hide.join(s.folk[2]);
  s.go(HIDE.GATHER);
  assert.equal(s.hide.tag('p0', { pid: 'p1' }).ok, false); // 숨는 시간에는 못 찾는다
  s.go(HIDE.HIDING);
  assert.equal(s.hide.tag('p1', { pid: 'p2' }).ok, false); // 술래만
  assert.match(s.hide.tag('p0', { pid: 'p1' }).error, /가까이/); // 400 떨어짐
  s.folk[0].x = s.folk[1].x - 100;
  assert.deepEqual(s.hide.tag('p0', { pid: 'p1' }), { ok: true, hit: true });
  assert.equal(s.hide.hidden('p1'), false);
  assert.deepEqual(s.hide.view().found, ['p1']);
  s.folk[0].x = s.folk[2].x;
  assert.deepEqual(s.hide.tag('p0', { pid: 'p2' }), { ok: true, hit: true });
  assert.equal(s.hide.view(), null);
  const end = s.last('hide:end');
  assert.equal(end.win, 'seeker');
  assert.deepEqual(end.found, ['사람1', '사람2']);
});

test('가짜 소품을 찍으면 그 소품이 사라지고 술래가 잠깐 멈춘다', () => {
  const s = setup(3);
  s.hide.open(s.folk[0]); s.hide.join(s.folk[1]); s.hide.join(s.folk[2]);
  s.go(HIDE.GATHER); s.go(HIDE.HIDING);
  const d = s.hide.view().decoys[0];
  assert.match(s.hide.tag('p0', { decoy: d.id }).error, /가까이/);
  Object.assign(s.folk[0], { x: d.x, y: d.y });
  assert.deepEqual(s.hide.tag('p0', { decoy: d.id }), { ok: true, hit: false });
  assert.equal(s.hide.view().decoys.length, HIDE.DECOYS - 1);
  assert.equal(s.hide.frozen('p0'), true);
  assert.equal(s.hide.tag('p0', { pid: 'p1' }).ok, false);
  s.go(HIDE.STUN);
  assert.equal(s.hide.frozen('p0'), false);
});

test('시간이 끝날 때까지 남은 사람이 있으면 숨은 쪽이 이긴다', () => {
  const s = setup(3);
  s.hide.open(s.folk[0]); s.hide.join(s.folk[1]); s.hide.join(s.folk[2]);
  s.go(HIDE.GATHER); s.go(HIDE.HIDING);
  s.go(HIDE.HINT);
  assert.deepEqual(s.last('hide:hint'), ['p1', 'p2']);
  s.go(HIDE.SEEK);
  const end = s.last('hide:end');
  assert.equal(end.win, 'hiders');
  assert.deepEqual(end.survivors, ['사람1', '사람2']);
});

test('술래가 나가면 판이 끝나고, 숨은 사람이 나가면 그 사람만 빠진다', () => {
  const s = setup(4);
  s.hide.open(s.folk[0]); for (const p of s.folk.slice(1)) s.hide.join(p);
  s.go(HIDE.GATHER); s.go(HIDE.HIDING);
  s.hide.drop('p2');
  assert.deepEqual(Object.keys(s.hide.view().hiders), ['p1', 'p3']);
  s.hide.drop('p0');
  assert.equal(s.hide.view(), null);
  assert.equal(s.last('hide:end').why, 'seeker-left');
});

test('모집 중에는 12명까지, 연 사람이 빠지면 다음 사람이 이어받는다', () => {
  const s = setup(14);
  s.hide.open(s.folk[0]);
  for (const p of s.folk.slice(1, 12)) assert.equal(s.hide.join(p).ok, true);
  assert.equal(s.hide.join(s.folk[12]).ok, false);
  s.hide.drop('p0');
  assert.equal(s.hide.view().host, 'p1');
  assert.equal(s.hide.has('p0'), false);
});
