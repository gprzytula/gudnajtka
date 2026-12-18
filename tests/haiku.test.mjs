import test from 'node:test';
import assert from 'node:assert/strict';
import * as store from '../js/store.js';
import { ECONOMY } from '../js/economy.js';
import { THEME_IDS, themeName, table, buy, goodnightPick, recordShown } from '../js/haiku.js';

const data = THEME_IDS.flatMap(t => [1, 2, 3].map(n => ({ id: `${t}${n}`, theme: t })));

test('the table shows one sealed slip of each theme, in book order, same every time', () => {
  const S = store.defaults();
  const t = table(S, data);
  assert.equal(t.length, ECONOMY.haiku.table);
  assert.deepEqual(t.map(h => h.theme), THEME_IDS);
  assert.deepEqual(t.map(h => h.id), THEME_IDS.map(x => x + '1'));
  assert.deepEqual(t.map(h => h.id), table(S, data).map(h => h.id));
  assert.ok(t.every(h => themeName(h.theme)));
});

test('a theme with nothing left is skipped and its place goes to another theme', () => {
  const S = store.defaults();
  S.haiku.owned = ['still1', 'still2', 'still3'];
  const t = table(S, data);
  assert.equal(t.length, ECONOMY.haiku.table);
  assert.ok(!t.some(h => h.theme === 'still'));
  assert.deepEqual(t.map(h => h.id), ['roads1', 'creatures1', 'kind1', 'sky1', 'last1', 'roads2']);
  S.haiku.owned = data.map(h => h.id);
  assert.deepEqual(table(S, data), []);
});

test('bought slips leave the table and the next one slides in', () => {
  const S = store.defaults(); S.ink = 40;
  assert.equal(buy(S, data, 'roads1').ok, true);
  assert.equal(S.ink, 40 - ECONOMY.haiku.price);
  assert.deepEqual(S.haiku.owned, ['roads1']);
  const t = table(S, data);
  assert.ok(!t.some(h => h.id === 'roads1'));
  assert.equal(t.length, 6);
});

test('buying is safe: no debt, no double charge, no unknown ids', () => {
  const S = store.defaults(); S.ink = 14;
  assert.deepEqual(buy(S, data, 'roads1'), { ok: false, reason: 'ink' });
  assert.equal(S.ink, 14);
  S.ink = 100;
  buy(S, data, 'roads1');
  assert.deepEqual(buy(S, data, 'roads1'), { ok: false, reason: 'owned' });
  assert.deepEqual(buy(S, data, 'zzz'), { ok: false, reason: 'unknown' });
  assert.equal(S.ink, 100 - ECONOMY.haiku.price);
});

test('good-night haiku rotate and avoid the last seven', () => {
  const S = store.defaults();
  assert.equal(goodnightPick(S, data), null);
  S.haiku.owned = ['roads1', 'roads2'];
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
