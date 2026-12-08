import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { noticePage, noticePages } from '../lib/space/noticePage.ts';

test('공지 쪽 나누기(GAME-121): 5개씩, 최신이 1번', () => {
  const all = Array.from({ length: 12 }, (_, i) => `n${12 - i}`); // 최신부터 온다
  assert.equal(noticePages(0), 1);
  assert.equal(noticePages(12), 3);
  assert.deepEqual(noticePage(all, 1).map((r) => [r.no, r.notice]), [[1, 'n12'], [2, 'n11'], [3, 'n10'], [4, 'n9'], [5, 'n8']]);
  assert.deepEqual(noticePage(all, 3).map((r) => r.no), [11, 12]);
  assert.deepEqual(noticePage(all, 9).map((r) => r.no), [11, 12]); // 넘치면 마지막 쪽
});

test('게시판 화면이 공지를 쪽으로 나눠 최신부터 1번을 붙인다', () => {
  const ui = readFileSync(new URL('../components/space/BoardDialog.tsx', import.meta.url), 'utf8');
  assert.match(ui, /noticePage\(data\.notices, page\)/);
  assert.match(ui, /aria-label="공지 쪽"/);
  assert.doesNotMatch(ui, /data\.notices\.length - i/);
});

test('명예의 전당 동점(GAME-127): 메달은 줄 순서가 아니라 DB가 준 등수로', () => {
  const ui = readFileSync(new URL('../components/space/BoardDialog.tsx', import.meta.url), 'utf8');
  assert.match(ui, /MEDAL\[\(r\.rank \?\? i \+ 1\) - 1\]/);
});
