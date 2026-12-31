import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseLaunchReview, parseServiceUrl } from '../lib/launch/model.ts';
import { personal } from '../lib/notices/model.ts';
import { navTabs } from '../lib/nav/tabs.ts';
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
test('줄인 주소와 남이 못 여는 주소는 받지 않는다', () => {
  assert.ok(parseServiceUrl('https://my-app.vercel.app/start').ok);
  for (const u of ['https://bit.ly/abc', 'https://127.0.0.1/x', 'http://localhost:3000', 'javascript:alert(1)', '']) assert.ok(!parseServiceUrl(u).ok, u);
});
test('후기는 어디서 멈칫했는지 20자 이상', () => {
  assert.ok(!parseLaunchReview({ result: 'done', stuck: '좋아요' }).ok);
  assert.ok(parseLaunchReview({ result: 'stuck', stuck: '저장 버튼을 눌렀는데 아무 일도 일어나지 않았어요', good: '' }).ok);
  assert.ok(!parseLaunchReview({ result: 'hack', stuck: '가'.repeat(30) }).ok);
});
test('알림은 그 서비스로, 신고는 관리자 화면으로 간다', () => {
  assert.equal(personal('launch-review-12-3').href, '/launch/12');
  assert.equal(personal('launch-report-12-1').href, '/admin/launch');
  assert.equal(personal('launch-hack-1'), null);
});
test('로그인하지 않아도 메뉴와 화면을 볼 수 있다', () => {
  assert.ok(navTabs('student', { session: '', game: false }).some((t) => t.id === 'launch'));
  assert.ok(!/redirect\(/.test(read('app/launch/page.tsx')));
});
