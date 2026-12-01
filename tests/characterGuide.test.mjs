import {test} from 'node:test';
import assert from 'node:assert/strict';
import {guideSteps, withRo} from '../lib/characters/guide.ts';

const keys = (o) => guideSteps({egg: false, people: true, locked: true, tabs: true, closet: true, ...o}).map((s) => s.key);

test('the first visit is guided one thing at a time, starting with the egg', () => {
  assert.deepEqual(keys({egg: true}), ['egg']);
  assert.deepEqual(keys({}), ['scene', 'how', 'locked', 'tabs', 'closet', 'village']);
});

test('steps that are not on this screen are left out', () => {
  assert.deepEqual(keys({locked: false, closet: false}), ['scene', 'how', 'tabs', 'village']);
  assert.deepEqual(keys({people: false}), ['locked', 'tabs', 'closet', 'village']);
});

test('names get the right ending', () => {
  assert.deepEqual(['코디', '유코', '데이', '준', '레온', '솔', '하늘'].map(withRo), ['코디로', '유코로', '데이로', '준으로', '레온으로', '솔로', '하늘로']);
});
