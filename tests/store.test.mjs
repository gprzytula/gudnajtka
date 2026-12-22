import test from 'node:test';
import assert from 'node:assert/strict';
import * as store from '../js/store.js';

const sample = () => {
  const S = store.defaults();
  S.ink = 42; S.case = 'dev';
  S.lexicon.ŻÓŁW = { case: 'dev', night: 0, self: true, t: 1, type: 'noun', def: 'x', ex: 'y', pl: 'żółw, ąęśćźż' };
  return S;
};

test('JSON round-trip', () => {
  const S = sample();
  const r = store.parseBackup(store.makeBackup(S));
  assert.equal(r.ok, true);
  assert.deepEqual(r.state, S);
  assert.equal(r.summary.words, 1);
  assert.equal(r.summary.ink, 42);
  assert.equal(r.summary.caseId, 'dev');
});

test('code round-trip keeps Polish letters', () => {
  const S = sample();
  const r = store.parseBackup(' ' + store.toCode(store.makeBackup(S)) + '\n');
  assert.equal(r.ok, true);
  assert.equal(r.state.lexicon['ŻÓŁW'].pl, 'żółw, ąęśćźż');
});

test('bad input is rejected', () => {
  const good = JSON.parse(store.makeBackup(sample()));
  const bad = [
    '', '   ', 'hello world', '{not json', '[]', 'null', '12',
    JSON.stringify({ ...good, app: 'other' }),
    JSON.stringify({ ...good, kind: 'state' }),
    JSON.stringify({ ...good, v: 9 }),
    JSON.stringify({ ...good, state: null }),
    JSON.stringify({ ...good, state: { v: 9 } }),
    '{"a":"' + 'x'.repeat(3 * 1024 * 1024) + '"}',
  ];
  for (const t of bad) assert.equal(store.parseBackup(t).ok, false, t.slice(0, 40));
  assert.equal(store.parseBackup(undefined).ok, false);
});

test('wrongly typed fields fall back to defaults', () => {
  const good = JSON.parse(store.makeBackup(sample()));
  good.state.ink = 'lots'; good.state.settings = 5;
  const r = store.parseBackup(JSON.stringify(good));
  assert.equal(r.ok, true);
  assert.equal(r.state.ink, store.defaults().ink);
  assert.deepEqual(r.state.settings, store.defaults().settings);
});

test('sanitise keeps the story flag on Lexicon entries', () => {
  const S = store.defaults();
  S.lexicon.POSTMISTRESS = { case: 'a', night: 0, self: false, t: 1, type: 'noun', def: 'x', ex: '', pl: 'y', story: true };
  assert.equal(store.sanitise(JSON.parse(JSON.stringify(S))).lexicon.POSTMISTRESS.story, true);
});

test('a v1 save migrates to v2 and keeps its progress', () => {
  const old = { v: 1, ink: 33, case: 'a', night: 2, done: ['a'], settings: { pl: true } };
  const s = store.sanitise(old);
  assert.equal(s.v, 6);
  assert.deepEqual(s.plates, {});
  assert.deepEqual(s.haiku, { owned: [], lastShown: [] });
  assert.equal(s.ink, 33);
  assert.deepEqual(s.done, ['a']);
  assert.equal(s.settings.pl, true);
  assert.deepEqual(s.closed, {});
  assert.deepEqual(s.cosmetics, { owned: [], ink: 'sepia', stamp: 'plain' });
});

test('a v1 backup is accepted', () => {
  const b = JSON.stringify({ app: 'gudnajtka', kind: 'backup', v: 1, savedAt: new Date().toISOString(), state: { v: 1, ink: 7 } });
  const r = store.parseBackup(b);
  assert.equal(r.ok, true);
  assert.equal(r.state.v, 6);
  assert.equal(r.state.ink, 7);
});

test('damaged cosmetics fall back to safe values', () => {
  const s = store.sanitise({ v: 2, cosmetics: { owned: ['ink:moon', 5, null], ink: 9, stamp: 'round' } });
  assert.deepEqual(s.cosmetics, { owned: ['ink:moon'], ink: 'sepia', stamp: 'round' });
  assert.deepEqual(store.sanitise({ v: 2, cosmetics: [] }).cosmetics, store.defaults().cosmetics);
});

test('a v2 save migrates to v3 and keeps cosmetics', () => {
  const s = store.sanitise({ v: 2, ink: 50, cosmetics: { owned: ['ink:moon'], ink: 'moon', stamp: 'plain' } });
  assert.equal(s.v, 6);
  assert.equal(s.ink, 50);
  assert.equal(s.cosmetics.ink, 'moon');
  assert.deepEqual(s.plates, {});
  assert.deepEqual(s.haiku, { owned: [], lastShown: [] });
});

test('damaged plates and haiku fall back to safe values', () => {
  const s = store.sanitise({ v: 3, plates: { a: 6, b: -1, c: 'x', d: 1.5, e: 500 }, haiku: { owned: ['h01', 5, 'h01', null], lastShown: 'no' } });
  assert.deepEqual(s.plates, { a: 6 });
  assert.deepEqual(s.haiku, { owned: ['h01'], lastShown: [] });
  assert.deepEqual(store.sanitise({ v: 3, plates: [], haiku: 7 }).haiku, { owned: [], lastShown: [] });
});

test('a v3 backup round-trips plates and haiku', () => {
  const S = store.defaults();
  S.plates.lighthouse = 9; S.haiku.owned = ['h01', 'h02'];
  const r = store.parseBackup(store.makeBackup(S));
  assert.equal(r.ok, true);
  assert.deepEqual(r.state, S);
});

test('a v4 save marks its extras, so they leave the review; everything else is kept', () => {
  const old = store.defaults();
  old.v = 4;
  old.lexicon = {
    LAMP: { case: 'a', night: 0, self: true, t: 1, type: 'noun', def: 'x', ex: 'A lamp.', pl: 'y', rev: 2, due: 5 },
    TEA: { case: 'a', night: 0, self: true, t: 1, type: '', def: 'x', ex: '', pl: 'y', rev: 1, due: 5 },
    VICAR: { case: 'a', night: 0, self: false, t: 1, type: '', def: 'x', ex: '', pl: 'y', story: true }
  };
  const before = JSON.parse(JSON.stringify(old));
  const S = store.sanitise(old);
  assert.equal(S.v, 6);
  assert.deepEqual(S.lexicon.LAMP, before.lexicon.LAMP);
  assert.deepEqual(S.lexicon.VICAR, before.lexicon.VICAR);
  assert.deepEqual(S.lexicon.TEA, { ...before.lexicon.TEA, extra: true });
  assert.equal(store.parseBackup(store.makeBackup(before)).state.lexicon.TEA.extra, true);
  // a newer save is not touched again
  delete S.lexicon.TEA.extra;
  assert.equal(store.sanitise(S).lexicon.TEA.extra, undefined);
});
