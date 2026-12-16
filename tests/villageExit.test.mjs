import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveVillageExit, isVillagePath } from '../lib/space/villageExit.ts';

const O = 'https://class.yuniq-coding.shop';
const r = (o) => resolveVillageExit({ inApp: null, referrer: '', origin: O, stored: null, ...o });

// GAME-201 마을 「나가기」
test('클래스플로우 화면에서 이동해 들어오면 그 화면으로', () => {
  assert.equal(r({ inApp: '/practice/bank/prompt-design' }), '/practice/bank/prompt-design');
  assert.equal(r({ inApp: '/student/abc?x=1', referrer: 'https://www.google.com/' }), '/student/abc?x=1');
});

test('즐겨찾기·주소 직접 입력·새 탭(이전 주소 없음)이면 홈', () => {
  assert.equal(r({}), null);
  assert.equal(r({ stored: '/practice' }), null); // 이 탭에 예전 기억이 있어도 바로 들어왔으면 홈
});

test('다른 사이트에서 들어오면 홈', () => {
  assert.equal(r({ referrer: 'https://www.notion.so/page' }), null);
  assert.equal(r({ referrer: 'https://class.yuniq-coding.shop.evil.com/me' }), null);
  assert.equal(r({ referrer: 'not a url' }), null);
});

test('클래스플로우 화면을 새로 열어 들어오면(새 탭 링크 등) 그 화면으로', () => {
  assert.equal(r({ referrer: `${O}/student/abc` }), '/student/abc');
  assert.equal(r({ referrer: `${O}/me?tab=room` }), '/me?tab=room');
});

test('마을·훈련장 안에서 새로 고침하거나 오가도 처음 들어온 곳을 지킨다', () => {
  assert.equal(r({ referrer: `${O}/space/train`, stored: '/practice' }), '/practice');
  assert.equal(r({ referrer: `${O}/space`, stored: null }), null);
  assert.equal(r({ referrer: `${O}/space`, stored: '/space/train' }), null);
  assert.equal(r({ inApp: '/space/train', referrer: '' }), null); // 마을 쪽 화면은 나갈 곳이 아니다
});

test('마을을 새로 고치면 기억해 둔 곳 그대로', () => {
  assert.equal(r({ reload: true, stored: '/practice' }), '/practice');
  assert.equal(r({ reload: true, stored: null }), null);
});

test('isVillagePath', () => {
  assert.ok(isVillagePath('/space'));
  assert.ok(isVillagePath('/space/train?tab=1'));
  assert.ok(!isVillagePath('/spaces'));
  assert.ok(!isVillagePath('/me'));
});

test('바로 들어왔을 때 나갈 곳은 클래스플로우 첫 화면(/)', async () => {
  const { VILLAGE_HOME } = await import('../lib/space/villageExit.ts');
  assert.equal(VILLAGE_HOME, '/');
});
