import test from 'node:test';
import assert from 'node:assert/strict';
import { createHide, HIDE } from './hide.mjs';

function setup(n = 4) {
  let t = 1000;
  const folk = Array.from({ length: n }, (_, i) => ({ pid: `p${i}`, name: `사람${i}` }));
  const sent = [], prepared = [];
  const hide = createHide({ now: () => t, random: () => 0, people: () => folk, send: (e, v) => sent.push([e, v]), prepare: (pids, seeker) => prepared.push([pids, seeker]) });
  const all = () => { hide.open(folk[0]); for (const p of folk.slice(1)) hide.join(p); };
  return { hide, folk, sent, prepared, all, go: (ms) => { t += ms; hide.tick(); }, last: (e) => sent.filter((s) => s[0] === e).at(-1)?.[1] };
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
  assert.deepEqual(v.hiders, ['p1', 'p2', 'p3']);
  assert.deepEqual(s.prepared, [[['p0', 'p1', 'p2', 'p3'], 'p0']]);
  assert.equal(s.hide.frozen('p0'), true);
  assert.equal(s.hide.frozen('p1'), false);
  assert.equal(s.hide.seeking('p0'), false);
  s.go(HIDE.HIDING);
  assert.equal(s.hide.view().phase, 'seek');
  assert.equal(s.hide.frozen('p0'), false);
  assert.equal(s.hide.seeking('p0'), true);
});

test('사람이 모자라면 판이 열리지 않고 끝나며, 잠깐 뒤에야 다시 열 수 있다', () => {
  const s = setup(2);
  s.all();
  s.go(HIDE.GATHER);
  assert.equal(s.hide.view(), null);
  assert.equal(s.last('hide:end').why, 'few');
  assert.equal(s.hide.open(s.folk[0]).ok, false);
  s.go(HIDE.COOL);
  assert.equal(s.hide.open(s.folk[0]).ok, true);
});

test('찾는 시간에만 들키고, 다 찾으면 술래가 이긴다', () => {
  const s = setup(3);
  s.all();
  s.go(HIDE.GATHER);
  assert.equal(s.hide.found('p1'), false); // 숨는 시간에는 안 들킨다
  s.go(HIDE.HIDING);
  assert.equal(s.hide.found('p0'), false); // 술래는 숨은 사람이 아니다
  assert.equal(s.hide.found('p1'), true);
  assert.equal(s.hide.found('p1'), false); // 두 번 들키지 않는다
  assert.equal(s.hide.hidden('p1'), false);
  assert.deepEqual(s.hide.view().found, ['p1']);
  assert.deepEqual(s.last('hide:found'), { pid: 'p1', name: '사람1' });
  assert.equal(s.hide.found('p2'), true);
  assert.equal(s.hide.view(), null);
  const end = s.last('hide:end');
  assert.equal(end.win, 'seeker');
  assert.deepEqual(end.found, ['사람1', '사람2']);
});

test('시간이 끝날 때까지 남은 사람이 있으면 숨은 쪽이 이기고, 힌트는 나가지 않는다', () => {
  const s = setup(3);
  s.all();
  s.go(HIDE.GATHER); s.go(HIDE.HIDING);
  s.go(60000);
  assert.equal(s.last('hide:hint'), undefined);
  assert.equal(s.hide.view().phase, 'seek');
  s.go(HIDE.SEEK);
  const end = s.last('hide:end');
  assert.equal(end.win, 'hiders');
  assert.deepEqual(end.survivors, ['사람1', '사람2']);
});

test('술래가 나가면 판이 끝나고, 숨은 사람이 나가면 그 사람만 빠진다', () => {
  const s = setup(4);
  s.all();
  s.go(HIDE.GATHER); s.go(HIDE.HIDING);
  s.hide.drop('p2');
  assert.deepEqual(s.hide.view().hiders, ['p1', 'p3']);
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

test('모집 중에는 참가를 취소할 수 있고, 숨기가 시작되면 못 한다 (2026-12-16)', () => {
  let t = 0; const sent = [];
  const here = [{ pid: 'a', name: 'A' }, { pid: 'b', name: 'B' }, { pid: 'c', name: 'C' }, { pid: 'd', name: 'D' }];
  const h = createHide({ now: () => t, random: () => 0, people: () => here, send: (e, p) => sent.push([e, p]) });
  h.open(here[0]); h.join(here[1]); h.join(here[2]); h.join(here[3]);
  assert.deepEqual(h.leave('d'), { ok: true });
  assert.equal(h.has('d'), false);
  assert.deepEqual(h.view().players, ['a', 'b', 'c']);
  assert.deepEqual(h.join(here[3]), { ok: true }); // 취소한 뒤 다시 참가
  assert.deepEqual(h.leave('d'), { ok: true });
  t = HIDE.GATHER; h.tick();
  assert.equal(h.view().phase, 'hiding');
  assert.equal(h.leave('b').ok, false);
  assert.equal(h.has('b'), true);
});
