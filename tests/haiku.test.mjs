import test from 'node:test';
import assert from 'node:assert/strict';
import * as store from '../js/store.js';
import { ECONOMY } from '../js/economy.js';
import { seasonOf, table, buy, goodnightPick, recordShown } from '../js/haiku.js';

const data = [
  ...['spring', 'summer', 'autumn', 'winter'].flatMap((s, i) => [1, 2, 3].map(n => ({ id: `${s[0]}${n}`, season: s })))
];

test('seasons follow the month', () => {
  assert.equal(seasonOf(new Date(2026, 0, 5)), 'winter');
  assert.equal(seasonOf(new Date(2026, 2, 1)), 'spring');
  assert.equal(seasonOf(new Date(2026, 6, 1)), 'summer');
  assert.equal(seasonOf(new Date(2026, 10, 30)), 'autumn');
  assert.equal(seasonOf(new Date(2026, 11, 1)), 'winter');
});

test('the table shows six sealed slips, current season first, same every time', () => {
  const S = store.defaults();
  const t = table(S, new Date(2026, 11, 18), data);
  assert.equal(t.length, ECONOMY.haiku.table);
  assert.deepEqual(t.slice(0, 3).map(h => h.id), ['w1', 'w2', 'w3']);
  assert.deepEqual(t.map(h => h.id), table(S, new Date(2026, 11, 18), data).map(h => h.id));
});

test('bought slips leave the table and the next one slides in', () => {
  const S = store.defaults(); S.ink = 40;
  assert.equal(buy(S, data, 'w1').ok, true);
  assert.equal(S.ink, 40 - ECONOMY.haiku.price);
  assert.deepEqual(S.haiku.owned, ['w1']);
  const t = table(S, new Date(2026, 11, 18), data);
  assert.ok(!t.some(h => h.id === 'w1'));
  assert.equal(t.length, 6);
});

test('buying is safe: no debt, no double charge, no unknown ids', () => {
  const S = store.defaults(); S.ink = 14;
  assert.deepEqual(buy(S, data, 'w1'), { ok: false, reason: 'ink' });
  assert.equal(S.ink, 14);
  S.ink = 100;
  buy(S, data, 'w1');
  assert.deepEqual(buy(S, data, 'w1'), { ok: false, reason: 'owned' });
  assert.deepEqual(buy(S, data, 'zzz'), { ok: false, reason: 'unknown' });
  assert.equal(S.ink, 100 - ECONOMY.haiku.price);
});

test('good-night haiku rotate and avoid the last seven', () => {
  const S = store.defaults();
  assert.equal(goodnightPick(S, data), null);
  S.haiku.owned = ['w1', 'w2'];
  const a = goodnightPick(S, data); recordShown(S, a.id);
  const b = goodnightPick(S, data); recordShown(S, b.id);
  assert.notEqual(a.id, b.id);
  assert.equal(goodnightPick(S, data).id, a.id);   // fewer than 8 owned: the one shown longest ago
  S.haiku.owned = data.map(h => h.id);
  S.haiku.lastShown = [];
  const seen = [];
  for (let i = 0; i < 7; i++) { const p = goodnightPick(S, data); seen.push(p.id); recordShown(S, p.id); }
  assert.equal(new Set(seen).size, 7);
  assert.ok(S.haiku.lastShown.length <= 7);
});
