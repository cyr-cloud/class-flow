import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SHARE_VIEWERS, lockedOut, tidyLocks, tidyShares, mayRelay, okSignal } from '../chat-server/team.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('팀 방 잠금: 잠글 때 안에 있던 사람만 드나든다', () => {
  const locks = { team1: ['a', 'b'] };
  assert.equal(lockedOut(locks, 'team1', 'a'), false);
  assert.equal(lockedOut(locks, 'team1', 'c'), true);
  assert.equal(lockedOut(locks, 'team2', 'c'), false);
  assert.equal(lockedOut(locks, null, 'c'), false);
});

test('팀 방 잠금: 허락된 사람이 모두 나가면 저절로 풀린다', () => {
  const locks = { team1: ['a'], team2: ['b'] };
  const freed = tidyLocks(locks, [{ pid: 'a', zone: 'team1' }, { pid: 'b', zone: 'team3' }, { pid: 'c', zone: 'team2' }]);
  assert.deepEqual(freed, ['team2']);
  assert.deepEqual(locks, { team1: ['a'] });
});

test('화면 공유: 공유하는 사람이 구역을 떠나면 끝난다', () => {
  const shares = { team1: 'a', team2: 'b' };
  assert.deepEqual(tidyShares(shares, [{ pid: 'a', zone: 'team1' }, { pid: 'b', zone: 'team5' }]), ['team2']);
  assert.deepEqual(shares, { team1: 'a' });
});

test('화면 공유 신호는 같은 구역에서 공유하는 사람과만 오간다', () => {
  const shares = { team1: 'a' };
  assert.equal(mayRelay(shares, { pid: 'b', zone: 'team1' }, { pid: 'a', zone: 'team1' }), true);
  assert.equal(mayRelay(shares, { pid: 'a', zone: 'team1' }, { pid: 'b', zone: 'team1' }), true);
  assert.equal(mayRelay(shares, { pid: 'b', zone: 'team1' }, { pid: 'c', zone: 'team1' }), false, '보는 사람끼리는 안 된다');
  assert.equal(mayRelay(shares, { pid: 'c', zone: 'team2' }, { pid: 'a', zone: 'team1' }), false, '다른 구역은 안 된다');
  assert.equal(mayRelay(shares, { pid: 'a', zone: 'team1' }, { pid: 'a', zone: 'team1' }), false);
});

test('신호는 정해진 종류·크기만', () => {
  assert.equal(okSignal({ type: 'offer', sdp: 'v=0' }), true);
  assert.equal(okSignal({ type: 'hack' }), false);
  assert.equal(okSignal({ type: 'offer', sdp: 'x'.repeat(20000) }), false);
  assert.equal(okSignal(null), false);
});

test('서버·화면이 같은 상한(6명)을 쓰고, 잠긴 방은 걸어서도·순간이동으로도 못 들어간다', () => {
  const server = read('chat-server/space.mjs'), share = read('components/space/TeamShare.tsx'), room = read('components/space/SpaceRoom.tsx');
  assert.equal(SHARE_VIEWERS, 6);
  assert.match(share, /const VIEWERS = 6;/);
  assert.match(server, /lockedOut\(room\.locks, into, me\.pid\)\) \{ socket\.emit\('place'/);
  assert.match(server, /lockedOut\(room\.locks, teamZone\(you\), me\.pid\)/);
  assert.match(server, /socket\.on\('team:lock'/);
  assert.match(server, /mayRelay\(room\.shares/);
  assert.match(room, /locksRef\.current\[z\.id\]/);
  assert.match(room, /"🔒 잠그기"/);
});

test('팀 이름은 그 팀 구역 안 사람만 바꾼다(2026-12-07)', () => {
  const server = read('chat-server/space.mjs');
  assert.match(server, /if \(teamZone\(me\) !== m\.id\) return ack\(\{ ok: false/);
  const room = read('components/space/SpaceRoom.tsx');
  assert.match(room, /z\.id\.startsWith\("team"\) && mine\.x >= z\.left && mine\.x < z\.right && mine\.y >= z\.top && mine\.y < z\.bottom/);
});

test('팀 책상 앞 E로 화면 공유·보기, 보는 쪽에 연결 상태가 뜬다(2026-12-07)', async () => {
  const { nearDesk, OFFICE_DESKS } = await import('../lib/space/office.ts');
  assert.equal(OFFICE_DESKS.length, 33);
  assert.equal(nearDesk({ x: OFFICE_DESKS[0].x, y: OFFICE_DESKS[0].y - 60 }), true);
  assert.equal(nearDesk({ x: OFFICE_DESKS[0].x, y: OFFICE_DESKS[0].y - 400 }), false);
  const share = read('components/space/TeamShare.tsx');
  assert.match(share, /actRef\.current = \(\) => \{ if \(sharing\) stop\(\); else if \(other\) watch\(\); else void start\(\); \}/);
  assert.match(share, /connectionstatechange/);
  assert.match(share, /연결하지 못했어요/);
});

test('존에서만 하는 의뢰는 그 존을 연 사람에게만(2026-12-07)', () => {
  const route = read('app/api/space/[action]/route.ts');
  assert.match(route, /rpc\('my_guild_quests', \{ p_zones: zones \}\)/);
  assert.match(route, /rpc\('claim_guild_quest', \{ p_id: body\.id, p_zones: zones \}\)/);
});
