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
  assert.equal(s.v, 7);
  assert.deepEqual(s.plates, {});
  assert.deepEqual(s.facts, { owned: [], gift: 0 });
  assert.deepEqual(s.kind, { got: [], tonight: null });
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
  assert.equal(r.state.v, 7);
  assert.equal(r.state.ink, 7);
});

test('damaged cosmetics fall back to safe values', () => {
  const s = store.sanitise({ v: 2, cosmetics: { owned: ['ink:moon', 5, null], ink: 9, stamp: 'round' } });
  assert.deepEqual(s.cosmetics, { owned: ['ink:moon'], ink: 'sepia', stamp: 'round' });
  assert.deepEqual(store.sanitise({ v: 2, cosmetics: [] }).cosmetics, store.defaults().cosmetics);
});

test('a v2 save migrates to v3 and keeps cosmetics', () => {
  const s = store.sanitise({ v: 2, ink: 50, cosmetics: { owned: ['ink:moon'], ink: 'moon', stamp: 'plain' } });
  assert.equal(s.v, 7);
  assert.equal(s.ink, 50);
  assert.equal(s.cosmetics.ink, 'moon');
  assert.deepEqual(s.plates, {});
  assert.deepEqual(s.facts, { owned: [], gift: 0 });
  assert.deepEqual(s.kind, { got: [], tonight: null });
});

test('damaged plates fall back to safe values', () => {
  const s = store.sanitise({ v: 3, plates: { a: 6, b: -1, c: 'x', d: 1.5, e: 500 } });
  assert.deepEqual(s.plates, { a: 6 });
  assert.deepEqual(store.sanitise({ v: 3, plates: [] }).plates, {});
});

test('a backup round-trips plates, postcards and goodnight notes', () => {
  const S = store.defaults();
  S.plates.lighthouse = 9; S.facts.owned = ['jp01', 'pl02'];
  S.kind = { got: ['w01'], tonight: { key: 'a/0', wife: 'w01', husband: 'h01', open: ['wife'] } };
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
  assert.equal(S.v, 7);
  assert.deepEqual(S.lexicon.LAMP, before.lexicon.LAMP);
  assert.deepEqual(S.lexicon.VICAR, before.lexicon.VICAR);
  assert.deepEqual(S.lexicon.TEA, { ...before.lexicon.TEA, extra: true });
  assert.equal(store.parseBackup(store.makeBackup(before)).state.lexicon.TEA.extra, true);
  // a newer save is not touched again
  delete S.lexicon.TEA.extra;
  assert.equal(store.sanitise(S).lexicon.TEA.extra, undefined);
});

test('a v6 save turns unsealed haiku back into ink, once, and keeps everything else', () => {
  const old = { v: 6, ink: 7, case: 'a', night: 1, done: ['b'], settings: { pl: true, haiku: true, size: 2 },
    haiku: { owned: ['h01', 'h02', 'h02', 5, 'nope'], lastShown: ['h01'] } };
  const s = store.sanitise(JSON.parse(JSON.stringify(old)));
  assert.equal(s.ink, 47);
  assert.deepEqual(s.facts, { owned: [], gift: 40 });
  assert.equal('haiku' in s, false);
  assert.deepEqual(s.done, ['b']);
  assert.deepEqual(s.settings, { ...store.defaults().settings, pl: true, size: 2 });
  assert.equal(store.sanitise(JSON.parse(JSON.stringify(s))).ink, 47);   // not paid twice
  const r = store.parseBackup(JSON.stringify({ app: 'gudnajtka', kind: 'backup', v: 6, state: old }));
  assert.equal(r.state.ink, 47);
  assert.equal(store.sanitise({ v: 6, ink: 7, haiku: 'x' }).ink, 7);
});

test('damaged postcards, notes, settings and ink fall back to safe values', () => {
  const s = store.sanitise({ v: 7, ink: -5, facts: { owned: ['jp01', 'jp01', 3, 'x'.repeat(99)], gift: 'many' },
    kind: { got: 4, tonight: { key: 'a/0', wife: 9, husband: 'h01', open: ['husband', 'dog'] } },
    settings: { size: 'big one', dim: 40, kind: 'cat', pl: 'yes', evil: 1 } });
  assert.equal(s.ink, store.defaults().ink);
  assert.deepEqual(s.facts, { owned: ['jp01'], gift: 0 });
  assert.deepEqual(s.kind, { got: [], tonight: { key: 'a/0', wife: null, husband: 'h01', open: ['husband'] } });
  assert.deepEqual(s.settings, store.defaults().settings);
  assert.equal(store.sanitise({ v: 7, kind: { tonight: { key: 5 } } }).kind.tonight, null);
});
