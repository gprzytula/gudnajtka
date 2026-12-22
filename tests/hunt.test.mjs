import test from 'node:test';
import assert from 'node:assert/strict';
import * as store from '../js/store.js';
import * as lex from '../js/lexicon.js';
import { ECONOMY } from '../js/economy.js';
import { pool, targets, eligible, pickNext, unhunted, check, reward, inkEarned } from '../js/hunt.js';

const info = (def = 'd') => ({ type: 'noun', def, ex: 'e', pl: 'p' });
// wheel AELNRT: LEARN (blank), ALERT (blank, anagram), RENT, TALE (blanks), LATER (bonus, uses 5 of 6)
const page = () => ({
  wheel: 'AELNRT',
  text: 'An {ALERT} man would {RENT} a {TALE} and {LEARN} {RENTAL}.',
  words: { ALERT: info(), RENT: info(), TALE: info(), LEARN: info(), RENTAL: info() },
  bonus: { word: 'LATER', line: 'x', ...info() },
  extras: { EARN: info(), NEAR: info(), LANE: info(), EAR: info(), ANTLER: info(), ALTER: info(), LEAN: info(), RENAL: info(), TERN: info() }
});
const dev = () => ({ id: 'a', nights: [{ pages: [page(), { wheel: 'ABC', text: '{ABCD}', words: { ABCD: info() }, bonus: { word: 'XXX' }, extras: {} }] }, { pages: [page()] }] });

test('targets: whole-wheel words first, then blanks, bonus, extras longest first; shown by length then A-Z', () => {
  const t = targets(page(), 10);
  assert.equal(t.length, 10);
  // picked (in rank order): ALERT, LEARN, RENTAL(6, uses all 6 letters), ANTLER ... checked below via membership
  assert.ok(t.includes('RENTAL') && t.includes('ANTLER') && t.includes('ALERT') && t.includes('LEARN'));
  assert.ok(!t.includes('EAR'));                                  // 3 letters never a target
  const sorted = [...t].sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
  assert.deepEqual(t, sorted);
  assert.equal(targets(page(), 4).length, 4);
  assert.deepEqual(targets(page(), 4), ['ALERT', 'LEARN', 'ANTLER', 'RENTAL']);
});

test('targets: fewer than n when the pool is small; pool keeps every word', () => {
  const p = { wheel: 'ABCD', text: '{ABCD}', words: { ABCD: info() }, bonus: { word: 'CAB', ...info() }, extras: {} };
  assert.deepEqual(targets(p), ['ABCD']);
  assert.deepEqual(Object.keys(pool(p)).sort(), ['ABCD', 'CAB']);
  assert.equal(pool(p).CAB.kind, 'bonus');
});

test('eligible: only closed nights or closed cases, and only pages with enough targets', () => {
  const cases = [dev()];
  const S = store.defaults();
  assert.deepEqual(eligible(cases, S), []);
  S.nightClosed['a/0'] = true;
  assert.deepEqual(eligible(cases, S), ['a/0/0']);   // page 1 of night 1 has too few targets
  S.done.push('a');
  assert.deepEqual(eligible(cases, S), ['a/0/0', 'a/1/0']);
  const open = { ...dev(), id: 'b' };
  assert.deepEqual(eligible([open], S), []);
});

test('pickNext avoids hunted pages and starts over when all are done', () => {
  const S = store.defaults();
  const keys = ['a/0/0', 'a/1/0', 'a/2/0'];
  S.hunt.done = ['a/0/0', 'a/2/0'];
  assert.equal(pickNext(keys, S, () => 0), 'a/1/0');
  S.hunt.done = [...keys];
  assert.deepEqual(unhunted(keys, S), keys);
  assert.equal(pickNext(keys, S, () => 0.99), 'a/2/0');
  assert.equal(pickNext([], S), null);
});

test('check: target, also, miss', () => {
  const p = page(), hunt = { found: ['ALERT'] };
  assert.equal(check('learn', hunt, p), 'target');
  assert.equal(check('ALERT', hunt, p), 'miss');       // already found
  assert.equal(check('EAR', hunt, p), 'also');         // 3 letters
  assert.equal(check('ZZZZ', hunt, p), 'miss');
  const small = { wheel: 'ABCD', text: '{ABCD}', words: { ABCD: info() }, bonus: { word: 'CAB', ...info() }, extras: {} };
  assert.equal(check('CAB', { found: [] }, small), 'also');
});

test('reward and inkEarned', () => {
  assert.equal(reward(false), ECONOMY.hunt.word);
  assert.equal(reward(true), ECONOMY.hunt.helped);
  const cur = { key: 'a/0/0', found: ['ALERT', 'LEARN', 'RENTAL'], bought: { RENTAL: [0, 1, 2, 3, 4, 5], LEARN: [1] }, hints: { LEARN: { l: 1 } }, free: false, gaveUp: false, paid: true };
  assert.equal(inkEarned(cur), 2 + 1 + 0 + ECONOMY.hunt.finish);
  assert.equal(inkEarned(null), 0);
});

test('lexicon marks hunt words and never changes an existing word', () => {
  const S = store.defaults();
  assert.equal(lex.add(S, 'ALERT', info(), { case: 'a', night: 0 }, true, { hunt: true }), true);
  assert.equal(S.lexicon.ALERT.hunt, true);
  assert.equal(lex.add(S, 'ALERT', info('other'), { case: 'a', night: 1 }, false, { hunt: true }), false);
  assert.equal(S.lexicon.ALERT.night, 0);
});

test('a v3 save migrates to v4 with an empty hunt, and keeps its progress', () => {
  const s = store.sanitise({ v: 3, ink: 40, done: ['a'], haiku: { owned: ['h1'], lastShown: [] } });
  assert.equal(s.v, 5);
  assert.deepEqual(s.hunt, { cur: null, done: [] });
  assert.equal(s.ink, 40);
  assert.deepEqual(s.haiku.owned, ['h1']);
});

test('a v3 backup is accepted and gets a hunt', () => {
  const b = JSON.stringify({ app: 'gudnajtka', kind: 'backup', v: 3, savedAt: new Date().toISOString(), state: { v: 3, ink: 9 } });
  const r = store.parseBackup(b);
  assert.equal(r.ok, true);
  assert.equal(r.state.v, 5);
  assert.deepEqual(r.state.hunt, { cur: null, done: [] });
});

test('hunt state round-trips; bad cur is dropped; done is capped', () => {
  const S = store.defaults();
  S.hunt.cur = { key: 'a/0/0', found: ['ALERT'], bought: { LEARN: [1, 2] }, hints: { LEARN: { m: 1, l: 1 } }, free: true, gaveUp: false, paid: false };
  S.hunt.done = ['a/1/0'];
  const r = store.parseBackup(store.makeBackup(S));
  assert.deepEqual(r.state, S);
  for (const bad of [{ key: 5 }, { key: 'k', found: 'x', bought: {}, hints: {} }, { key: 'k', found: [], bought: [], hints: {} },
    { key: 'k', found: [], bought: { A: 'x' }, hints: {} }, { key: 'k', found: [], bought: {}, hints: {}, paid: 'yes' }, 'str']) {
    assert.equal(store.sanitise({ v: 4, hunt: { cur: bad, done: [] } }).hunt.cur, null);
  }
  const many = Array.from({ length: 900 }, (_, i) => 'a/0/' + i);
  assert.equal(store.sanitise({ v: 4, hunt: { cur: null, done: many } }).hunt.done.length, 600);
  assert.deepEqual(store.sanitise({ v: 4, hunt: 7 }).hunt, { cur: null, done: [] });
});

import { pageRelative, huntRelative } from '../js/hunt.js';

test('pageRelative: variation of a blank, bonus, extra, else miss', () => {
  const page = { text: 'A {HELP} and {STONE}.', wheel: 'HELPSTO', words: {}, bonus: { word: 'PLOT', line: 'x' }, extras: { LEST: {} } };
  assert.deepEqual(pageRelative('HELPS', page, new Set()), { kind: 'blank', word: 'HELP' });
  assert.equal(pageRelative('HELPS', page, new Set(['HELP'])).kind, 'miss');
  assert.deepEqual(pageRelative('PLOTS', page, new Set()), { kind: 'bonus', word: 'PLOT' });
  assert.deepEqual(pageRelative('LESTS', page, new Set()), { kind: 'extra', word: 'LEST' });
  assert.equal(pageRelative('ZZZ', page, new Set()).kind, 'miss');
});

test('huntRelative: variation of a target, else of another pool word', () => {
  const page = { text: '{HELP} {STONE} {PLOT} {LEST}', wheel: 'HELPSTO', words: {}, bonus: { word: 'MOON', line: 'x' }, extras: { TOP: {} } };
  assert.deepEqual(huntRelative('HELPS', { found: [] }, page), { kind: 'target', word: 'HELP' });
  assert.equal(huntRelative('HELPS', { found: ['HELP'] }, page).kind, 'also');
  assert.equal(huntRelative('ZZZZ', { found: [] }, page).kind, 'miss');
  assert.equal(huntRelative('TOPS', { found: [] }, page).kind, 'also');
});
