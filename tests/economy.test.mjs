import test from 'node:test';
import assert from 'node:assert/strict';
import * as store from '../js/store.js';
import { ECONOMY, earn, spend, canAfford, letterOffer, translationCost, blankReward } from '../js/economy.js';

test('earn adds and records the source; ignores zero', () => {
  const S = store.defaults();
  earn(S, 3, 'a/0/0');
  earn(S, 0, 'a/0/0');
  assert.equal(S.ink, ECONOMY.start + 3);
  assert.equal(S.earned['a/0/0'], 3);
});

test('spend never goes below zero', () => {
  const S = store.defaults();
  S.ink = 2;
  assert.equal(canAfford(S, 3), false);
  assert.equal(spend(S, 3), false);
  assert.equal(S.ink, 2);
  assert.equal(spend(S, 2), true);
  assert.equal(S.ink, 0);
});

test('safety net: one free letter per page when ink is low', () => {
  const S = store.defaults();
  S.ink = 1;
  assert.equal(letterOffer(S, 'p').free, true);
  S.freeUsed.p = true;
  assert.equal(letterOffer(S, 'p').free, false);
  S.ink = 10;
  assert.equal(letterOffer(S, 'q').cost, ECONOMY.cost.letter);
});

test('translation is free with the Polish setting; no-help bonus', () => {
  const S = store.defaults();
  assert.equal(translationCost(S), ECONOMY.cost.translation);
  S.settings.pl = true;
  assert.equal(translationCost(S), 0);
  assert.equal(blankReward(false), blankReward(true) + ECONOMY.earn.noHelp);
});
