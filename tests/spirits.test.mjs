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
  assert.equal(strongestSpirit('2024-02-29', '24:00'), null);
  assert.equal(strongestSpirit('1988-05-08', '02:30'), null);
});

test('spirit workshop works without a birth time, counting six characters from the date alone', () => {
  const spirits = ['wood', 'fire', 'earth', 'metal', 'water'];
  assert.ok(spirits.includes(strongestSpirit('2024-02-29', '')));
  assert.ok(spirits.includes(strongestSpirit('1990-05-17', '')));
  // 서머타임으로 없는 시각이 있는 날도 날짜만으로는 된다
  assert.ok(spirits.includes(strongestSpirit('1988-05-08', '')));
  assert.equal(strongestSpirit('2023-02-29', ''), null);
  assert.equal(strongestSpirit('', ''), null);
  assert.equal(strongestSpirit('2024-02-29', ' '), null);
});
