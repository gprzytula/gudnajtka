import test from 'node:test';
import assert from 'node:assert/strict';
import * as store from '../js/store.js';
import * as lex from '../js/lexicon.js';

const FOUND = new Date(2026, 11, 22, 22, 0).getTime();        // an evening
const NEXT = new Date(2026, 11, 23, 5, 0).getTime();          // the next day starts at 5:00
const LATER = new Date(2026, 11, 23, 22, 0).getTime();

const mk = () => {
  const S = store.defaults();
  lex.add(S, 'LAMP', { def: 'a light', pl: 'lampa' }, { case: 'a', night: 1 }, true, { now: FOUND });
  lex.add(S, 'BOAT', { def: 'on water', pl: 'łódź' }, { case: 'a', night: 0 }, false, { now: FOUND });
  return S;
};

test('add is idempotent and count works', () => {
  const S = mk();
  assert.equal(lex.add(S, 'LAMP', {}, { case: 'a', night: 1 }, true), false);
  assert.equal(lex.count(S), 2);
});

test('new words are due the next day, not at once', () => {
  const S = mk();
  assert.equal(lex.dueCount(S, FOUND), 0);
  assert.equal(lex.dueCount(S, NEXT - 1), 0);
  assert.equal(lex.dueCount(S, NEXT), 2);
});

test('extras stay out of review unless the player adds them', () => {
  const S = mk();
  assert.equal(lex.add(S, 'TEA', { def: 'a drink', pl: 'herbata' }, { case: 'a', night: 0 }, true, { extra: true, now: FOUND }), true);
  assert.equal(lex.count(S), 3);
  assert.equal(lex.dueCount(S, LATER), 2);
  lex.setPractise(S, 'TEA', true, FOUND);
  assert.equal(lex.dueCount(S, FOUND), 0);
  assert.ok(lex.due(S, LATER).some(r => r.word === 'TEA'));
  lex.setPractise(S, 'TEA', false);
  assert.equal(lex.dueCount(S, LATER), 2);
  lex.setPractise(S, 'LAMP', true, LATER);   // only extras have the switch
  assert.equal(S.lexicon.LAMP.practise, undefined);
  assert.equal(S.lexicon.LAMP.due, NEXT);
});

test('an extra met again as a story word joins the review; the other way round changes nothing', () => {
  const S = mk(), m = { case: 'b', night: 3 };
  lex.add(S, 'TEA', { def: 'a drink' }, { case: 'a', night: 0 }, true, { extra: true, now: FOUND });
  assert.equal(lex.add(S, 'TEA', { type: 'noun', def: 'a hot drink', ex: 'I drink tea.', pl: 'herbata' }, m, true, { now: FOUND }), false);
  assert.equal(S.lexicon.TEA.extra, undefined);
  assert.equal(S.lexicon.TEA.ex, 'I drink tea.');
  assert.equal(S.lexicon.TEA.case, 'a');
  assert.equal(S.lexicon.TEA.due, NEXT);
  const lamp = { ...S.lexicon.LAMP };
  lex.add(S, 'LAMP', { def: 'other' }, m, true, { extra: true });
  assert.deepEqual(S.lexicon.LAMP, lamp);
  // an extra already in review keeps its place in it
  lex.add(S, 'CUP', {}, m, true, { extra: true, now: FOUND });
  lex.setPractise(S, 'CUP', true, FOUND);
  lex.review(S, 'CUP', true, LATER);
  const due = S.lexicon.CUP.due;
  lex.add(S, 'CUP', { ex: 'A cup.' }, m, true, { now: LATER });
  assert.equal(S.lexicon.CUP.due, due);
  assert.equal(S.lexicon.CUP.rev, 1);
});

test('review asks for the meaning first, then for the word', () => {
  const e = { ex: 'The lamp is on.', pl: 'światło' };
  assert.deepEqual([0, 1, 2, 3, 4, 9].map(rev => lex.prompt('LAMP', { ...e, rev }).kind), ['word', 'pl', 'gap', 'pl', 'gap', 'gap']);
  assert.deepEqual(lex.prompt('LAMP', { ...e, rev: 2 }).parts, ['The ', ' is on.']);
  assert.equal(lex.prompt('LAMP', { ...e, ex: 'Two lamps.', rev: 2 }).kind, 'pl');     // the word is not in the sentence
  assert.equal(lex.prompt('LAMP', { ...e, pl: 'lampa, lamp', rev: 1 }).kind, 'gap');   // the Polish gives it away
  assert.equal(lex.prompt('LAMP', { ex: '', pl: '', rev: 3 }).kind, 'word');
});

test('the gap hides every use of the word, but not parts of other words', () => {
  assert.deepEqual(lex.gapParts('ART', "Art is in the party's art room."), ['', " is in the party's ", ' room.']);
  assert.deepEqual(lex.gapParts('MINCE PIE', 'She ate a mince pie.'), ['She ate a ', '.']);
  assert.equal(lex.gapParts('LAMP', undefined), null);
});

test('remembered words wait; missed words return sooner', () => {
  const S = mk(), now = LATER;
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
  const S = mk(), now = LATER;
  for (let i = 0; i < lex.LEARNED_AFTER; i++) lex.review(S, 'BOAT', true, now);
  assert.equal(S.lexicon.BOAT.learned, true);
  assert.equal(lex.due(S, now + 10 * 365 * 86400000).some(r => r.word === 'BOAT'), false);
  lex.setLearned(S, 'BOAT', false);
  assert.equal(lex.dueCount(S, now), 2);
});

test('due respects the limit', () => {
  const S = mk();
  assert.equal(lex.due(S, LATER, 1).length, 1);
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
  const S = mk(), now = LATER;
  assert.equal(lex.add(S, 'POSTMISTRESS', { def: 'x', pl: 'y' }, { case: 'a', night: 0 }, false, { story: true, now: FOUND }), true);
  assert.equal(S.lexicon.POSTMISTRESS.story, true);
  assert.equal(S.lexicon.LAMP.story, undefined);
  assert.equal(lex.add(S, 'POSTMISTRESS', {}, { case: 'a', night: 0 }, false, { story: true }), false);
  assert.equal(lex.dueCount(S, now), 3);
  lex.review(S, 'POSTMISTRESS', true, now);
  assert.equal(S.lexicon.POSTMISTRESS.rev, 1);
});

test('a word marked too simple leaves list, count and review, and is not added again', () => {
  const S = mk();
  lex.hide(S, 'LAMP');
  assert.equal(lex.count(S), 1);
  assert.deepEqual(lex.list(S).map(r => r.word), ['BOAT']);
  assert.deepEqual(lex.due(S, LATER).map(r => r.word), ['BOAT']);
  assert.equal(lex.dueCount(S, LATER), 1);
  assert.equal(lex.add(S, 'LAMP', { def: 'again' }, { case: 'a', night: 2 }, true), false);
  assert.equal(lex.count(S), 1);
  assert.deepEqual(lex.hiddenList(S).map(r => r.word), ['LAMP']);
  lex.unhide(S, 'LAMP');
  assert.equal(lex.count(S), 2);
});
