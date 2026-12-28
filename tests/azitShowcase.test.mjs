import test from 'node:test';
import assert from 'node:assert/strict';
import { azitPromptUrl, parseAzitPrompts, promptGuide } from '../lib/azit/model.ts';

const good = { code: 'p2612281', title: ' 동물 화보 ', prompt: '그려 줘', needs: '내 사진 1장' };
test('아지트 프롬프트: 맞는 것만, 같은 코드는 한 번만', () => {
  const out = parseAzitPrompts([good, good, { ...good, code: '../x' }, { ...good, code: 'p2612282', prompt: ' ' }, null, 3]);
  assert.deepEqual(out, [{ ...good, title: '동물 화보' }]);
  assert.deepEqual(parseAzitPrompts({ a: 1 }), []);
});
test('안내글: 프롬프트 속 백틱이 코드 칸을 깨지 않는다', () => {
  const g = promptGuide({ ...good, prompt: '```\n코드\n```' });
  assert.match(g, /\n````\n```\n코드\n```\n````\n/);
  assert.match(g, /준비물/);
});
test('차시 코드로 아지트의 그 프롬프트 주소를 만든다', () => {
  assert.equal(azitPromptUrl('p2612281'), 'https://azit.yuniq-coding.shop/prompts/2026-12-28/#p1');
  assert.equal(azitPromptUrl('p27010512', true), 'https://azit.yuniq-coding.shop/prompts/2027-01-05/?posted=1#p12');
  for (const bad of [null, undefined, '', 'py03', 'p2612280', 'p26122', 'p2612281/../x']) assert.equal(azitPromptUrl(bad), null);
});
