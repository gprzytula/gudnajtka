import test from 'node:test';
import assert from 'node:assert/strict';
import * as store from '../js/store.js';
import { ECONOMY } from '../js/economy.js';
import { COUNTRIES, table, mine, buy, validate } from '../js/facts.js';
import { STAMPS, ENVELOPE } from '../js/stamps.js';

const data = COUNTRIES.flatMap(c => [1, 2, 3].map(n => ({ id: c.id + '0' + n, country: c.id })));

test('one tile per country, with the next postcard in book order', () => {
  const S = store.defaults(); S.ink = 100;
  assert.deepEqual(table(S, data).map(t => t.id), COUNTRIES.map(c => c.id));
  assert.ok(table(S, data).every(t => t.open === 0 && t.total === 3 && t.next.id === t.id + '01'));
  buy(S, data, 'jp01');
  assert.equal(table(S, data)[0].next.id, 'jp02');
  assert.equal(table(S, data)[0].open, 1);
  S.facts.owned = data.map(f => f.id);
  assert.ok(table(S, data).every(t => t.next === null));
  assert.deepEqual(table(S, data.filter(f => f.country === 'th')).map(t => t.id), ['th']);
});

test('opened postcards: newest first, by country, unknown ids left out', () => {
  const S = store.defaults();
  S.facts.owned = ['jp01', 'gone1', 'pl01', 'jp02'];
  assert.deepEqual(mine(S, data).map(f => f.id), ['jp02', 'pl01', 'jp01']);
  assert.deepEqual(mine(S, data, 'jp').map(f => f.id), ['jp02', 'jp01']);
});

test('buying is safe: no debt, no double charge, no unknown ids', () => {
  const S = store.defaults(); S.ink = ECONOMY.postcard - 1;
  assert.deepEqual(buy(S, data, 'jp01'), { ok: false, reason: 'ink' });
  S.ink = 100;
  assert.equal(buy(S, data, 'jp01').ok, true);
  assert.deepEqual(buy(S, data, 'jp01'), { ok: false, reason: 'owned' });
  assert.deepEqual(buy(S, data, 'zz9'), { ok: false, reason: 'unknown' });
  assert.equal(S.ink, 100 - ECONOMY.postcard);
});

test('a broken entry is found', () => {
  const text = 'word '.repeat(30).trim();
  const good = { id: 'jp01', country: 'jp', topic: 'food', en: { title: 'A', text, ask: 'Why?' }, pl: { title: 'B', text, ask: 'Czemu?' }, source: { name: 'X', url: 'https://example.org/a' } };
  assert.deepEqual(validate(good), []);
  const bad = [null, { ...good, id: 'pl01' }, { ...good, country: 'xx' }, { ...good, topic: 'constructor' }, { ...good, en: { ...good.en, text: 'short' } }, { ...good, pl: undefined },
    { ...good, source: { name: 'X', url: 'javascript:alert(1)' } }, { ...good, glossary: { Word: { def: 'x', pl: 'y' } } }, { ...good, en: { ...good.en, ask: 'No question.' } }];
  for (const b of bad) assert.ok(validate(b).length, JSON.stringify(b));
});

test('every country has a stamp, drawn with known shapes only', () => {
  const ATTRS = { path: ['d'], circle: ['cx', 'cy', 'r'], rect: ['x', 'y', 'w', 'h'] };
  for (const shapes of [...COUNTRIES.map(c => STAMPS[c.id]), ENVELOPE]) {
    assert.ok(Array.isArray(shapes) && shapes.length);
    for (const s of shapes) {
      assert.ok(['ink', 'ink2', 'wash', 'glow'].includes(s.c));
      for (const a of ATTRS[s.t]) assert.ok(s[a] !== undefined && s[a] !== '', s.t + ' ' + a);
    }
  }
});
