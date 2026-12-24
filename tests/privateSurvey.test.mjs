import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanSurvey, hidePrivateSurveys } from '../lib/lecture/survey.ts';

// CLS-108 강사만 보는 서술형 카드
test('private 는 서술형 카드에만 남는다', () => {
  const cards = cleanSurvey({ id: 'a', type: 'survey', prompt: '건의할 점', display: 'cards', options: [], multiple: false, private: true });
  assert.equal(cards.private, true);
  const bar = cleanSurvey({ id: 'b', type: 'survey', prompt: '난이도', display: 'bar', options: ['1', '2'], multiple: false, private: true });
  assert.equal('private' in bar, false);
  const open = cleanSurvey({ id: 'c', type: 'survey', prompt: 'TMI', display: 'cards', options: [], multiple: false });
  assert.equal('private' in open, false);
});

test('학생에게는 강사만 보는 장의 남의 답이 빠지고 본인 답과 공개 장은 남는다', () => {
  const state = { surveyResponses: [
    { slideId: 'p', responderId: 'me', text: '내 건의' },
    { slideId: 'p', responderId: 'you', text: '남의 건의' },
    { slideId: 'o', responderId: 'you', text: '남의 TMI' },
  ] };
  const out = hidePrivateSurveys(state, new Set(['p']), 'me');
  assert.deepEqual(out.surveyResponses.map(r => r.text), ['내 건의', '남의 TMI']);
  const anon = hidePrivateSurveys(state, new Set(['p']), '');
  assert.deepEqual(anon.surveyResponses.map(r => r.text), ['남의 TMI']);
});
