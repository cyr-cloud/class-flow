import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { SHARE_TABS, shareTabImage, shareTabOf, tabMetadata } from '../lib/share/tabs.ts';
import { NAV_TABS } from '../lib/nav/tabs.ts';

test('주소로 탭을 찾는다', () => {
  for (const [p, t] of [['/space', 'village'], ['/space/train', 'village'], ['/practice/bank/sql?set=1', 'practice'], ['/me', 'room'], ['/me#my-room', 'room'], ['/me/courses/new', 'courses'], ['/me/characters', 'characters'], ['/student/ABC', 'live'], ['/', null], ['/spaceship', null], ['/login', null]]) assert.equal(shareTabOf(p), t, p);
});
test('머리말의 탭은 모두 자기 미리보기가 있고, 탭마다 제목 · 설명 · 그림이 다르다', () => {
  for (const l of Object.values(NAV_TABS)) for (const t of l) assert.ok(shareTabOf(t.href({ session: 'x', game: true })), t.label);
  const m = Object.keys(SHARE_TABS).map((k) => tabMetadata(k, 't').openGraph);
  for (const f of [(o) => o.title, (o) => o.description, (o) => o.images[0].url]) assert.equal(new Set(m.map(f)).size, m.length);
  for (const k of Object.keys(SHARE_TABS)) assert.ok(existsSync(`public${shareTabImage(k).url}`), k);
});
