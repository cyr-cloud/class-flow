import {test} from 'node:test';
import assert from 'node:assert/strict';
import {zipSync, strToU8} from 'fflate';
import {extractNotes} from '../lib/lecture/pptxNotes.ts';

const MB = 1024 * 1024;
const rel = (id, target) => `<Relationships><Relationship Id="${id}" Target="${target}"/></Relationships>`;
const deck = (extra = {}) => ({
  'ppt/presentation.xml': strToU8('<p:sldIdLst><p:sldId id="256" r:id="rId1"/></p:sldIdLst>'),
  'ppt/_rels/presentation.xml.rels': strToU8(rel('rId1', 'slides/slide1.xml')),
  'ppt/slides/slide1.xml': strToU8('<p:sld/>'),
  'ppt/slides/_rels/slide1.xml.rels': strToU8(rel('rId9', '../notesSlides/notesSlide7.xml')),
  'ppt/notesSlides/notesSlide7.xml': strToU8('<a:t>대본 &amp; 정답</a:t>'),
  ...extra,
});
const zip = (files) => { const z = zipSync(files); return z.buffer.slice(z.byteOffset, z.byteOffset + z.byteLength); };
const NOTES = [{slideNo: 1, text: '대본 & 정답'}];

test('reads notes in slide order', () => {
  assert.deepEqual(extractNotes(zip(deck())), NOTES);
});

test('never inflates unrelated entries, however large', () => {
  assert.deepEqual(extractNotes(zip(deck({'ppt/media/bomb.bin': new Uint8Array(30 * MB)}))), NOTES);
});

test('rejects an oversized note entry and an oversized total', () => {
  assert.throws(() => extractNotes(zip(deck({'ppt/notesSlides/notesSlide8.xml': new Uint8Array(6 * MB)}))), /너무 커요/);
  const many = Object.fromEntries(Array.from({length: 13}, (_, i) => [`ppt/notesSlides/x${i}.xml`, new Uint8Array(4 * MB)]));
  assert.throws(() => extractNotes(zip(deck(many))), /너무 커요/);
});

test('a forged original size cannot inflate past the declared size', () => {
  const bytes = new Uint8Array(zip(deck({'ppt/notesSlides/notesSlide7.xml': new Uint8Array(6 * MB).fill(65)})));
  const view = new DataView(bytes.buffer);
  let forged = 0;
  // 중앙 디렉터리에 적힌 원래 크기를 10바이트라고 속인다
  for (let i = 0; i + 46 < bytes.length; i++) {
    if (view.getUint32(i, true) === 0x02014b50 && view.getUint32(i + 24, true) === 6 * MB) { view.setUint32(i + 24, 10, true); forged++; }
  }
  assert.equal(forged, 1);
  // 풀이 버퍼가 적힌 크기로 고정돼 있어 오류가 나거나 10바이트까지만 풀린다
  try { assert.deepEqual(extractNotes(bytes.buffer), []); } catch (e) { assert.notEqual(e.name, 'AssertionError'); }
});
