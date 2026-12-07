import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('의상 투표 창은 매달 1~15일(한국 시간)에만 뜬다', async () => {
  globalThis.localStorage = {store: {}, getItem(k) { return this.store[k] ?? null; }, setItem(k, v) { this.store[k] = v; }};
  const {shouldShowVote, hideVote, markVoteShown} = await import('../lib/space/votePopup.ts');
  assert.equal(shouldShowVote(new Date('2026-12-15T14:59:00Z')), true);
  assert.equal(shouldShowVote(new Date('2026-12-15T15:00:00Z')), false);
  assert.equal(shouldShowVote(new Date('2026-12-31T15:00:00Z')), true); // 한국 1월 1일
  hideVote(new Date('2026-12-07T03:00:00Z'));
  assert.equal(shouldShowVote(new Date('2026-12-08T03:00:00Z')), false);
  assert.equal(shouldShowVote(new Date('2027-01-02T03:00:00Z')), true); // 다음 달은 다시
  markVoteShown();
  assert.equal(shouldShowVote(new Date('2027-01-02T03:00:00Z')), false); // 한 페이지에 한 번
});

test('투표 창 규칙과 붉은 양 확정 캐릭터가 DB와 같다', () => {
  const popup = readFileSync(new URL('../lib/space/votePopup.ts', import.meta.url), 'utf8');
  assert.match(popup, /day > 15/);
  assert.match(popup, /classflow-vote-hide:\$\{month\}/);
  const vote = readFileSync(new URL('../components/characters/CostumeVote.tsx', import.meta.url), 'utf8');
  assert.match(vote, /'2026-12-01': \{ ids: \[1, 2, 3, 4, 5, 6, 7, 8, 97, 101\]/);
  // 101 테리도 투표 요청이 막히지 않는다(2026-12-07 「테리한테 투표가 안돼」)
  const route = readFileSync(new URL('../app/api/characters/vote/route.ts', import.meta.url), 'utf8');
  assert.match(route, /> 200/);
  assert.match(readFileSync(new URL('../components/space/VotePopup.tsx', import.meta.url), 'utf8'), /href="\/me\/characters"/);
  const room = readFileSync(new URL('../components/space/SpaceRoom.tsx', import.meta.url), 'utf8');
  assert.match(room, /voteOpen && !introZone && <VotePopup/);
});
