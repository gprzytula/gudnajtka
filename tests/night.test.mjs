import test from 'node:test';
import assert from 'node:assert/strict';
import { nextOpening } from '../js/night.js';

const at = (d, h, m = 0) => new Date(2026, 11, d, h, m);

test('a night finished in the evening opens the next one at 5:00 the next morning', () => {
  assert.equal(nextOpening(at(22, 22, 30)), at(23, 5).getTime());
  assert.equal(nextOpening(at(22, 23, 59)), at(23, 5).getTime());
});

test('a night finished after midnight does not lock the coming evening', () => {
  assert.equal(nextOpening(at(23, 0, 20)), at(23, 5).getTime());
  assert.equal(nextOpening(at(23, 4, 59)), at(23, 5).getTime());
});

test('from 5:00 on, a new day has begun; month and year ends work', () => {
  assert.equal(nextOpening(at(23, 5)), at(24, 5).getTime());
  assert.equal(nextOpening(at(31, 22)), new Date(2027, 0, 1, 5).getTime());
});
