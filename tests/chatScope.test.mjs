import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NO_TEAM, lineTag, scopeNote, scopeOptions, scopePlaceholder, whisperCandidates} from '../lib/space/chatScope.ts';

// CLS-105 채팅 보낼 범위 드롭다운: 전체 · 팀 · 귓속말
test('scope options: all, team, whisper in that order; team is off with a reason when I have no team', () => {
  assert.deepEqual(scopeOptions({hasTeam: true}).map((o) => [o.value, o.label, o.disabled]), [['all', '전체', false], ['team', '팀', false], ['whisper', '귓속말', false]]);
  const none = scopeOptions({hasTeam: false}).find((o) => o.value === 'team');
  assert.equal(none.disabled, true);
  assert.equal(none.reason, NO_TEAM);
  assert.match(none.label, /팀 없음/);
});

test('whisper candidates: everyone online except me and people I blocked, sorted by name', () => {
  const people = [{pid: 'c', name: '하늘'}, {pid: 'me', name: '나'}, {pid: 'a', name: '가람'}, {pid: 'b', name: '차단'}];
  assert.deepEqual(whisperCandidates(people, 'me', new Set(['차단'])).map((p) => p.pid), ['a', 'c']);
  assert.deepEqual(whisperCandidates([], 'me', new Set()), []);
});

test('line tags: [팀], [귓속말 → 이름] for sent, [이름 → 나] for received, zone names stay', () => {
  assert.equal(lineTag({team: true}).text, '[팀]');
  assert.equal(lineTag({team: true}).kind, 'team');
  assert.equal(lineTag({team: true, teamName: '2팀'}).text, '[2팀]', 'the teacher sees which team');
  assert.equal(lineTag({whisper: {name: '가람', out: true}}).text, '[귓속말 → 가람]');
  assert.equal(lineTag({whisper: {name: '가람'}}).text, '[가람 → 나]');
  assert.equal(lineTag({zone: '회의실'}).text, '[회의실]');
  assert.equal(lineTag({}), null);
});

test('admin gets 공지 in the same dropdown, students never see it', () => {
  assert.deepEqual(scopeOptions({hasTeam: true, admin: true}).at(-1), {value: 'notice', label: '📢 공지', disabled: false});
  assert.ok(!scopeOptions({hasTeam: true, admin: false}).some((o) => o.value === 'notice'));
  assert.ok(!scopeOptions({hasTeam: true}).some((o) => o.value === 'notice'));
});

test('the input text is short enough not to be cut, the note under the log says who sees it', () => {
  for (const s of ['team', 'whisper', 'notice']) assert.ok(scopePlaceholder(s, {whisperName: '가람', allText: 'x'}).length <= 14, s);
  assert.equal(scopePlaceholder('all', {allText: '여기에 말해 보세요'}), '여기에 말해 보세요');
  assert.match(scopeNote('team', {}), /우리 팀원에게만 보여요 · 강사님과 운영진도 볼 수 있어요/);
  assert.match(scopeNote('whisper', {whisperName: '가람'}), /가람님에게만 보여요/);
  assert.match(scopeNote('whisper', {whisperName: null}), /먼저 골라/);
  assert.match(scopeNote('notice', {}), /모두의 화면/);
  assert.match(scopeNote('all', {zone: '회의실'}), /회의실 사람에게만/);
  assert.match(scopeNote('all', {zone: '대표 자리'}), /오피스 전체에 공지/);
  assert.match(scopeNote('all', {}), /이곳에 있는 모두/);
});

test('the room wires the dropdown to the server events, not to hiding lines on screen', () => {
  const room = readFileSync(new URL('../components/space/SpaceRoom.tsx', import.meta.url), 'utf8');
  assert.match(room, /aria-label="보낼 범위"/);
  assert.match(room, /emit\("say:team"/);
  assert.match(room, /s\.on\("say:team"/);
  assert.match(room, /aria-label="귓속말 받을 사람"/);
  const server = readFileSync(new URL('../chat-server/space.mjs', import.meta.url), 'utf8');
  // 팀 말은 같은 팀에게만, 귓속말은 받는 사람 소켓 하나에만 보낸다
  assert.match(server, /if \(p\.team === me\.team\) p\.socket\.emit\('say:team', line\)/);
  assert.match(server, /else if \(p\.admin === true \|\| \(me\.crs\.length && p\.ops\.some/);
  assert.match(server, /you\.socket\.emit\('whisper'/);
});
