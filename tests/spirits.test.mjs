import assert from 'node:assert/strict';
import { test } from 'node:test';
import { strongestSpirit } from '../lib/space/spirits.ts';

test('spirit workshop returns one element and uses the Seoul solar-hour day boundary', () => {
  assert.equal(strongestSpirit('2000-01-01', '12:00'), 'earth');
  assert.equal(strongestSpirit('1990-05-17', '23:20'), 'fire');
  assert.equal(strongestSpirit('1990-05-17', '23:35'), 'water');
});

test('spirit workshop rejects invalid dates and nonexistent civil birth times', () => {
  assert.equal(strongestSpirit('2023-02-29', '12:00'), null);
  assert.equal(strongestSpirit('2024-02-29', ''), null);
  assert.equal(strongestSpirit('2024-02-29', '24:00'), null);
  assert.equal(strongestSpirit('1988-05-08', '02:30'), null);
});
