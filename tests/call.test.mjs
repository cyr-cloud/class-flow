import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { CALL_MAX, callOn, callView, callZones, openCallSession as serverOpen, tidyCalls } from '../chat-server/call.mjs';
import { openCallGone, openCallSession, openCallTicket, signCallSession, trackName } from '../lib/space/callToken.ts';

const secret = 's'.repeat(40), me = { pid: 'a1b2c3d4e5f6', room: 1, zone: 'team3' };
const sign = (kind, body) => { const d = Buffer.from(JSON.stringify(body)).toString('base64url'); return `${d}.${createHmac('sha256', secret).update(`space:${kind}:${d}`).digest('base64url')}`; };
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('통화 표: 마을 서버가 서명한, 팀 구역의, 시간이 남은 것만', () => {
  const now = Date.now();
  assert.deepEqual(openCallTicket(secret, sign('call', { ...me, exp: now + 1000 }), now), me);
  assert.equal(openCallTicket(secret, sign('call', { ...me, exp: now - 1 }), now), null);
  assert.equal(openCallTicket(secret, sign('guest', { ...me, exp: now + 1000 }), now), null, '다른 표로는 안 된다');
  assert.equal(openCallTicket(secret, sign('call', { ...me, zone: 'hall', exp: now + 1000 }), now), null);
  assert.equal(openCallTicket('다른 비밀', sign('call', { ...me, exp: now + 1000 }), now), null);
});
test('내 연결은 나만, 같은 구역에서만 쓴다(사이트와 마을 서버가 같은 서명)', () => {
  const now = Date.now(), t = signCallSession(secret, me, 'ses-1', now);
  assert.equal(openCallSession(secret, t, me, now), 'ses-1');
  assert.equal(serverOpen(secret, t, me, now), 'ses-1');
  for (const other of [{ ...me, pid: 'ffffffffffff' }, { ...me, zone: 'team4' }, { ...me, room: 2 }]) { assert.equal(openCallSession(secret, t, other, now), null); assert.equal(serverOpen(secret, t, other, now), null); }
  assert.equal(openCallGone(secret, t, now), null, '연결 서명으로 남을 내보낼 수 없다');
  assert.equal(openCallGone(secret, sign('callgone', { session: 'x', exp: now + 1000 }), now), 'x');
});
test('이름에 방과 구역이 들어가 다른 구역의 소리를 부를 수 없다', () => {
  assert.equal(trackName(me, 'ffffffffffff', 'mic', 2), '1.team3.ffffffffffff.mic.2');
  assert.match(read('app/api/space/call/route.ts'), /trackName: trackName\(t, x\.pid as string/);
});
test('구역을 떠난 사람은 통화에서 빠지고, 받기 연결은 남에게 알리지 않는다', () => {
  const c = () => ({ push: 'p', pull: '비밀', ...callOn({ mic: 1, cam: true, screen: -3 }) });
  assert.deepEqual(callOn({ mic: 1, cam: true, screen: -3 }), { mic: 1, cam: 0, screen: 0 });
  const calls = { team1: { a: c(), b: c() }, team2: { d: c() } };
  assert.doesNotMatch(JSON.stringify(callView(calls, 'team1')), /비밀/);
  const gone = tidyCalls(calls, [{ pid: 'a', zone: 'team1' }, { pid: 'b', zone: 'team2' }]);
  assert.deepEqual(gone.map((g) => g.pid), ['b', 'd']);
  assert.deepEqual(callZones(calls), { team1: { n: 1, screen: false } });
});
test('비밀 키는 서버에만 있고, 카메라와 마이크는 우리 사이트만 쓴다', () => {
  for (const f of ['components/space/TeamCall.tsx', 'lib/space/callClient.ts']) assert.doesNotMatch(read(f), /CF_REALTIME|MediaRecorder/);
  assert.match(read('next.config.ts'), /camera=\(self\), microphone=\(self\)/);
  assert.ok(read('lib/space/guide.ts').includes(`같은 팀 구역에서 ${CALL_MAX}명까지`));
});
test('마을 서버 묶음에 필요한 파일이 모두 들어 있다(빠지면 서버가 안 켜진다)', () => {
  const box = read('chat-server/Dockerfile');
  for (const f of ['index', 'server', 'space', 'store']) for (const [, m] of read(`chat-server/${f}.mjs`).matchAll(/from '\.\/([\w-]+\.mjs)'/g)) assert.ok(box.includes(` ${m} `), m);
});
test('통화에서 나가면 켜짐 표시가 지워진다(다시 들어왔을 때 「잇는 중」에 머물던 원인)', async () => {
  const { CallClient } = await import('../lib/space/callClient.ts'); let seen;
  const c = new CallClient('me', { ticket: async () => ({ token: '', list: [] }), set: async () => {}, leave() {}, change() { seen = { ...c.on }; }, dropped() {} });
  c.on = { mic: 3, cam: 4, screen: 5, sound: 0 }; c.leave();
  assert.deepEqual(seen, { mic: 0, cam: 0, screen: 0, sound: 0 });
});
test('저장된 통화 설정이 이상해도 기본값으로 열리고, 처음에는 마이크와 카메라가 꺼져 있다', async () => {
  const { gearOf } = await import('../lib/space/callGear.ts');
  for (const v of [null, 'x', { gain: 9, vol: -1, mic: 3, useMic: 'yes' }]) assert.deepEqual(gearOf(v), { mic: '', cam: '', out: '', gain: 1, vol: 1, useMic: false, useCam: false });
  assert.equal(gearOf({ gain: 0 }).gain, 0);
});
