import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readTranscriptAsk, signTranscript, transcriptOf } from './transcript.mjs';

const secret = 'x'.repeat(40);
test('서명이 맞고 1분 안의 요청만 받는다', () => {
  const body = JSON.stringify({ room: 'abc123', at: 1000 });
  assert.equal(readTranscriptAsk(body, signTranscript(body, secret), secret, 2000).room, 'abc123');
  assert.throws(() => readTranscriptAsk(body, signTranscript(body, 'y'.repeat(40)), secret, 2000));
  assert.throws(() => readTranscriptAsk(body, signTranscript(body, secret), secret, 120000));
  const bad = JSON.stringify({ room: '../x', at: 1000 });
  assert.throws(() => readTranscriptAsk(bad, signTranscript(bad, secret), secret, 2000));
  // 수업 알림(ring) 서명으로는 못 읽는다
  assert.throws(() => readTranscriptAsk(body, 'live-signature', secret, 2000));
});
test('탭 식별자·반응한 사람은 빼고 이름·글만', () => {
  const out = transcriptOf({ messages: [{ id: '1', actor: 'secret-actor', name: '민수', role: 'student', text: '질문', createdAt: 't', reactions: [{ actor: 'r', name: '지아', emoji: '👍' }] }], hasMore: false });
  assert.deepEqual(out, { messages: [{ name: '민수', role: 'student', text: '질문', createdAt: 't' }], hasMore: false });
});
