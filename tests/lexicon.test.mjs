import test from 'node:test';
import assert from 'node:assert/strict';
import * as store from '../js/store.js';
import * as lex from '../js/lexicon.js';

const mk = () => {
  const S = store.defaults();
  lex.add(S, 'LAMP', { def: 'a light', pl: 'lampa' }, { case: 'a', night: 1 }, true);
  lex.add(S, 'BOAT', { def: 'on water', pl: 'łódź' }, { case: 'a', night: 0 }, false);
  return S;
};

test('add is idempotent and count works', () => {
  const S = mk();
  assert.equal(lex.add(S, 'LAMP', {}, { case: 'a', night: 1 }, true), false);
  assert.equal(lex.count(S), 2);
});

test('new words are due; remembered words wait; missed words return sooner', () => {
  const S = mk(), now = 1_000_000_000_000;
  assert.equal(lex.dueCount(S, now), 2);
  lex.review(S, 'LAMP', true, now);
  assert.equal(S.lexicon.LAMP.due, now + lex.GAPS[0]);
  assert.equal(lex.dueCount(S, now), 1);
  lex.review(S, 'LAMP', true, now);
  assert.ok(S.lexicon.LAMP.due >= now + lex.GAPS[1]);
  lex.review(S, 'LAMP', false, now);
  assert.equal(S.lexicon.LAMP.rev, 0);
  assert.ok(S.lexicon.LAMP.due < now + lex.GAPS[0]);
});

test('learned after enough successes, and can be undone', () => {
  const S = mk(), now = 1_000_000_000_000;
  for (let i = 0; i < lex.LEARNED_AFTER; i++) lex.review(S, 'BOAT', true, now);
  assert.equal(S.lexicon.BOAT.learned, true);
  assert.equal(lex.due(S, now + 10 * 365 * 86400000).some(r => r.word === 'BOAT'), false);
  lex.setLearned(S, 'BOAT', false);
  assert.equal(lex.dueCount(S, now), 2);
});

test('due respects the limit', () => {
  const S = mk();
  assert.equal(lex.due(S, Date.now(), 1).length, 1);
});

test('groups follow story order', () => {
  const S = mk();
  const g = lex.groups(lex.list(S), ['a']);
  assert.deepEqual(g.map(x => x.night), [0, 1]);
});

test('review data survives a backup round-trip', () => {
  const S = mk();
  lex.review(S, 'LAMP', true, 5);
  const r = store.parseBackup(store.makeBackup(S));
  assert.equal(r.state.lexicon.LAMP.rev, 1);
});

test('story words are flagged and take part in review', () => {
  const S = mk(), now = 1_000_000_000_000;
  assert.equal(lex.add(S, 'POSTMISTRESS', { def: 'x', pl: 'y' }, { case: 'a', night: 0 }, false, true), true);
  assert.equal(S.lexicon.POSTMISTRESS.story, true);
  assert.equal(S.lexicon.LAMP.story, undefined);
  assert.equal(lex.add(S, 'POSTMISTRESS', {}, { case: 'a', night: 0 }, false, true), false);
  assert.equal(lex.dueCount(S, now), 3);
  lex.review(S, 'POSTMISTRESS', true, now);
  assert.equal(S.lexicon.POSTMISTRESS.rev, 1);
});

test('a word marked too simple leaves list, count and review, and is not added again', () => {
  const S = mk();
  lex.hide(S, 'LAMP');
  assert.equal(lex.count(S), 1);
  assert.deepEqual(lex.list(S).map(r => r.word), ['BOAT']);
  assert.deepEqual(lex.due(S).map(r => r.word), ['BOAT']);
  assert.equal(lex.dueCount(S), 1);
  assert.equal(lex.add(S, 'LAMP', { def: 'again' }, { case: 'a', night: 2 }, true), false);
  assert.equal(lex.count(S), 1);
  assert.deepEqual(lex.hiddenList(S).map(r => r.word), ['LAMP']);
  lex.unhide(S, 'LAMP');
  assert.equal(lex.count(S), 2);
});
