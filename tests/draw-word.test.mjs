import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { readDrawWord, signDrawWord } from '../lib/space/drawToken.ts';

const secret = 's'.repeat(40);
test('그림으로 말해요 제시어(GAME-253): 다른 정답과 뜻까지 서명하고, 마을 서버가 같은 글로 확인한다', () => {
  // 마을 서버의 wordOk를 그대로 가져와 비교한다
  const src = readFileSync(new URL('../chat-server/space.mjs', import.meta.url), 'utf8').match(/wordOk: (\(game.*?), sig\),\r?\n/s)[1].replace('oxOk(', '(');
  const text = new Function(`return ${src})`)();
  for (const v of [{ word: 'MCP', also: ['엠씨피'], mean: '뜻' }, { word: '이상치', also: [], mean: '혼자 튀는 값' }, { word: '사과', also: [], mean: null }, '바나나']) {
    const w = readDrawWord(v), sent = JSON.parse(JSON.stringify(w));
    assert.equal(signDrawWord(secret, 'g', 3, w), createHmac('sha256', secret).update(text('g', 3, sent.word, '', sent.also, sent.mean)).digest('base64url'));
  }
  assert.notEqual(signDrawWord(secret, 'g', 3, readDrawWord({ word: 'MCP', also: ['엠씨피'], mean: '' })), signDrawWord(secret, 'g', 3, readDrawWord('MCP')));
  for (const bad of [null, '', 3, {}, { word: '' }]) assert.equal(readDrawWord(bad), null);
  assert.deepEqual(readDrawWord({ word: '스킬', also: ['skill', 1, ''], mean: 2 }), { word: '스킬', also: ['skill'], mean: '' });
});
