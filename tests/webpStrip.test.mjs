import { test } from 'node:test';
import assert from 'node:assert/strict';
import { webpFrames } from '../lib/space/webpStrip.ts';

const le = (n, k) => Array.from({ length: k }, (_, i) => (n >>> (8 * i)) & 0xff);
const chunk = (name, data) => [...name].map((c) => c.charCodeAt(0)).concat(le(data.length, 4), data, data.length & 1 ? [0] : []);
const anmf = (x, y, w, h, ms, payload) => chunk('ANMF', [...le(x / 2, 3), ...le(y / 2, 3), ...le(w - 1, 3), ...le(h - 1, 3), ...le(ms, 3), 3, ...chunk('ALPH', [1, 2, 3]), ...chunk('VP8 ', payload)]);
const riff = (chunks) => { const body = [...'WEBP'].map((c) => c.charCodeAt(0)).concat(...chunks); return new Uint8Array([...'RIFF'].map((c) => c.charCodeAt(0)).concat(le(body.length, 4), body)); };

test('움직이는 webp를 장마다 나누고 자리·길이를 읽는다(탄 캐릭터 맞추기, 2026-12-10)', async () => {
  const b = riff([chunk('VP8X', [0x12, 0, 0, 0, ...le(839, 3), ...le(539, 3)]), chunk('ANIM', [0, 0, 0, 0, 0, 0]), anmf(150, 50, 558, 425, 140, [9, 9]), anmf(88, 108, 644, 343, 140, [7, 7, 7])]);
  const r = webpFrames(b);
  assert.equal(r.w, 840); assert.equal(r.h, 540); assert.equal(r.frames.length, 2);
  assert.deepEqual(r.frames.map((f) => [f.x, f.y, f.w, f.h, f.ms]), [[150, 50, 558, 425, 140], [88, 108, 644, 343, 140]]);
  const one = new Uint8Array(await r.frames[1].blob.arrayBuffer());
  assert.equal(String.fromCharCode(...one.slice(0, 4)), 'RIFF');
  assert.equal(one.length - 8, one[4] | (one[5] << 8));
  assert.equal(String.fromCharCode(...one.slice(12, 16)), 'VP8X');
  assert.equal(one[20], 0x10); // 알파 있음
});

test('움직이지 않는 webp는 나누지 않는다', () => {
  assert.equal(webpFrames(riff([chunk('VP8 ', [1, 2])])), null);
});

test('장마다 덧그리기(blend)·지우기(dispose) 표시를 읽는다(솜사탕 날기는 앞 장 위에 덧그린다, 2026-12-10)', () => {
  const flag = (f) => { const a = anmf(0, 0, 10, 10, 100, [1]); a[8 + 15] = f; return a; };
  const r = webpFrames(riff([chunk('VP8X', [0x12, 0, 0, 0, ...le(9, 3), ...le(9, 3)]), flag(3), flag(1), flag(0), flag(2)]));
  assert.deepEqual(r.frames.map((f) => [f.blend, f.dispose]), [[false, true], [true, true], [true, false], [false, false]]);
});
