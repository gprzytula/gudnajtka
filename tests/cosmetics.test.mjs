import test from 'node:test';
import assert from 'node:assert/strict';
import * as store from '../js/store.js';
import { ECONOMY } from '../js/economy.js';
import { CATALOG, owns, current, buy, equip, caseSummary } from '../js/cosmetics.js';

test('free defaults are owned and equipped', () => {
  const S = store.defaults();
  assert.equal(owns(S, 'ink', 'sepia'), true);
  assert.equal(owns(S, 'stamp', 'plain'), true);
  assert.equal(current(S, 'ink'), 'sepia');
});

test('buying costs ink once and never goes below zero', () => {
  const S = store.defaults();
  S.ink = ECONOMY.cosmetic.ink - 1;
  assert.deepEqual(buy(S, 'ink', 'moon'), { ok: false, reason: 'ink' });
  assert.equal(S.ink, ECONOMY.cosmetic.ink - 1);
  S.ink = ECONOMY.cosmetic.ink + 4;
  assert.equal(buy(S, 'ink', 'moon').ok, true);
  assert.equal(S.ink, 4);
  assert.deepEqual(buy(S, 'ink', 'moon'), { ok: false, reason: 'owned' });
  assert.equal(S.ink, 4);
  assert.equal(buy(S, 'ink', 'nope').ok, false);
});

test('only owned looks can be equipped; unknown saved ids fall back', () => {
  const S = store.defaults();
  assert.equal(equip(S, 'stamp', 'round'), false);
  S.ink = 100;
  buy(S, 'stamp', 'round');
  assert.equal(equip(S, 'stamp', 'round'), true);
  assert.equal(current(S, 'stamp'), 'round');
  S.cosmetics.ink = 'plum';           // saved but never bought
  assert.equal(current(S, 'ink'), 'sepia');
  S.cosmetics.ink = 'bogus';
  assert.equal(current(S, 'ink'), 'sepia');
});

test('every catalog id is unique and has a name', () => {
  for (const type of Object.keys(CATALOG)) {
    const ids = CATALOG[type].map(x => x.id);
    assert.equal(new Set(ids).size, ids.length);
    assert.equal(CATALOG[type][0].cost, 0);
    CATALOG[type].forEach(x => assert.ok(x.name));
  }
});

test('caseSummary counts this case only', () => {
  const S = store.defaults();
  S.earned = { 'a/0/0': 9, 'a/0': 5, 'ab/0/0': 100, 'b/0': 4 };
  S.lexicon = {
    ONE: { case: 'a', story: false }, TWO: { case: 'a' }, GLOSS: { case: 'a', story: true }, OTHER: { case: 'b' }
  };
  const c = { id: 'a', nights: [{}, {}, {}], suspects: [{ id: 'x', name: 'Mr X' }, { id: 'y', name: 'Ms Y' }], solution: { suspect: 'x' } };
  const r = caseSummary(S, c, 'x', 1000);
  assert.deepEqual(r, { nights: 3, words: 2, ink: 14, right: true, named: 'Mr X', at: 1000 });
  assert.equal(caseSummary(S, c, 'y').right, false);
  assert.equal(caseSummary(S, c, undefined).named, '');
});
