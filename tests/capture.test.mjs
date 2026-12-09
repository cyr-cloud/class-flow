// 마을 사진 모바일 고침(2026-12-06): 화면 밖 맨 끝 요소만 빼고, 묶음·크기 없는 요소는 남긴다
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { offscreenLeaf, SHOOT_LIMIT_MS } from '../lib/space/capture.ts';

const box = { left: 0, top: 0, right: 400, bottom: 800 };
const el = (kids, r) => ({ childElementCount: kids, getBoundingClientRect: () => ({ ...r, width: r.right - r.left, height: r.bottom - r.top }) });

test('화면 밖 맨 끝 그림은 뺀다', () => {
  assert.equal(offscreenLeaf(el(0, { left: 900, top: 0, right: 1000, bottom: 100 }), box), true);
  assert.equal(offscreenLeaf(el(0, { left: 0, top: -300, right: 100, bottom: -10 }), box), true);
});
test('화면에 걸친 그림, 자식이 있는 묶음, 크기 없는 요소는 남긴다', () => {
  assert.equal(offscreenLeaf(el(0, { left: 380, top: 780, right: 480, bottom: 880 }), box), false);
  assert.equal(offscreenLeaf(el(3, { left: 700, top: 0, right: 800, bottom: 100 }), box), false); // 묶음은 400px 넓혀 본다
  assert.equal(offscreenLeaf(el(3, { left: 1300, top: 0, right: 1400, bottom: 100 }), box), true); // 그보다 멀면 통째로 뺀다
  assert.equal(offscreenLeaf(el(3, { left: 0, top: 2000, right: 0, bottom: 2000 }), box), true); // 크기 없는 묶음(자리 표시)도 멀면 뺀다
  assert.equal(offscreenLeaf(el(0, { left: 900, top: 0, right: 900, bottom: 0 }), box), false);
});
test('찍기는 20초 안에 끝나거나 안내한다', () => { assert.equal(SHOOT_LIMIT_MS, 20000); });

test('사진 찍기(GAME-125): 아직 안 받아진 그림(숨은 lazy 그림)은 빼서 10초 기다리지 않는다', async () => {
  const { unloadedImage } = await import('../lib/space/capture.ts');
  assert.equal(unloadedImage({ tagName: 'IMG', complete: false, naturalWidth: 0 }), true);
  assert.equal(unloadedImage({ tagName: 'IMG', complete: true, naturalWidth: 0 }), true);
  assert.equal(unloadedImage({ tagName: 'IMG', complete: true, naturalWidth: 120 }), false);
  assert.equal(unloadedImage({ tagName: 'DIV' }), false);
  const src = readFileSync(new URL('../lib/space/capture.ts', import.meta.url), 'utf8');
  assert.match(src, /!unloadedImage\(n as HTMLImageElement\)/);
});

test('unloaded images lose src while shooting so the library does not wait 10s, then get it back', async () => {
  const { parkUnloaded } = await import('../lib/space/capture.ts');
  const img = (src, complete, naturalWidth) => {
    const a = new Map([['src', src]]);
    return { tagName: 'IMG', complete, naturalWidth, getAttribute: (k) => a.get(k) ?? null, removeAttribute: (k) => a.delete(k), setAttribute: (k, v) => a.set(k, v), hasAttribute: (k) => a.has(k) };
  };
  const lazy = img('a.webp', false, 0), shown = img('b.webp', true, 64);
  const restore = parkUnloaded({ querySelectorAll: () => [lazy, shown] });
  assert.equal(lazy.getAttribute('src'), null);
  assert.equal(shown.getAttribute('src'), 'b.webp');
  restore();
  assert.equal(lazy.getAttribute('src'), 'a.webp');
});
