import test from 'node:test';
import assert from 'node:assert/strict';
import * as store from '../js/store.js';
import { placeOf, isWaiting, switchTo, choices, canOpen, shelves } from '../js/progress.js';
import { notes } from '../js/notebook.js';

const mk = (id, group) => ({ id, group, suspects: [{ id: 'ann', name: 'Ann', line: 'A baker.' }],
  nights: Array.from({ length: 5 }, () => ({ pages: Array.from({ length: 3 }, (_, i) => ({ bonus: { word: 'CLUE' + 'ABC'[i], line: 'Line ' + i } })) })) });
const cases = [mk('demo'), mk('a'), mk('b'), mk('c'), mk('d'), mk('w', 'christmas'), mk('e')];
const by = (id) => cases.find(c => c.id === id);
const at = (o) => Object.assign(store.defaults(), o);
const ids = (l) => l.map(c => c.id);

test('switching cases keeps the place, the screen and the 5:00 lock of the case left behind', () => {
  const S = at({ case: 'a', night: 2, page: 1, screen: 'goodnight', unlockAt: 777 });
  switchTo(S, by('w'));
  assert.deepEqual([S.case, S.night, S.page, S.screen, S.unlockAt], ['w', 0, 0, 'intro', null]);
  assert.equal(isWaiting(S, by('a')), true);
  S.night = 1; S.page = 2; S.screen = 'page';
  switchTo(S, by('a'));
  assert.deepEqual([S.case, S.night, S.page, S.screen, S.unlockAt], ['a', 2, 1, 'goodnight', 777]);
  assert.deepEqual(S.parked, { w: { night: 1, page: 2, screen: 'page', unlockAt: null } });
  assert.deepEqual(store.sanitise(JSON.parse(JSON.stringify(S))).parked, S.parked);
});

test('a finished or not yet begun case is not parked', () => {
  const S = at({ case: 'a', screen: 'goodnight', done: ['a'] });
  switchTo(S, by('b'));
  assert.deepEqual(S.parked, {});
  const N = at({ case: 'demo' });
  switchTo(N, by('w'));
  assert.deepEqual(N.parked, {});
  assert.equal(isWaiting(N, by('demo')), false);
});

test('a case left before v6 is found again from its finished pages', () => {
  const S = at({ case: 'w', screen: 'intro', nightClosed: { 'a/0': true, 'a/1': true } });
  assert.deepEqual(placeOf(S, by('a')), { night: 2, page: 0, screen: 'intro', unlockAt: null });
  S.found['a/2/0'] = ['X']; S.pageDone['a/2/0'] = true;
  assert.deepEqual(placeOf(S, by('a')), { night: 2, page: 1, screen: 'page', unlockAt: null });
  S.pageDone['a/2/1'] = S.pageDone['a/2/2'] = true;
  assert.equal(placeOf(S, by('a')).screen, 'theory');
  assert.equal(placeOf(S, by('b')), null);
});

test('a parked place outside the case file is moved inside it', () => {
  const S = at({ case: 'w', parked: { a: { night: 9, page: 9, screen: 'page', unlockAt: null } } });
  assert.deepEqual(placeOf(S, by('a')), { night: 4, page: 2, screen: 'page', unlockAt: null });
});

test('choices: the next cases in order, then skipped ones, then cases from the groups', () => {
  const S = at({ case: 'a', screen: 'goodnight', done: ['a'] });
  assert.deepEqual(ids(choices(S, cases)), ['b', 'c', 'd']);
  S.case = 'c'; S.done = ['a', 'c'];
  assert.deepEqual(ids(choices(S, cases)), ['d', 'e', 'demo']);
  assert.deepEqual(ids(choices(S, cases, 9)), ['d', 'e', 'demo', 'b', 'w']);
});

test('finishing a case from a group does not move the regular order forward', () => {
  const S = at({ case: 'w', screen: 'goodnight', done: ['demo', 'w'] });
  assert.deepEqual(ids(choices(S, cases)), ['a', 'b', 'c']);
});

test('what can be opened from the shelf', () => {
  const S = at({ case: 'a', screen: 'page', done: ['demo'] });
  const open = () => ids(cases.filter(c => canOpen(S, cases, c)));
  assert.deepEqual(open(), ['w']);
  S.done.push('a');
  assert.deepEqual(open(), ['b', 'c', 'd', 'w']);
  S.case = 'd'; S.screen = 'page';
  S.parked.b = { night: 1, page: 0, screen: 'intro', unlockAt: null };
  assert.deepEqual(open(), ['b', 'w']);
  S.done.push('d');
  assert.deepEqual(open(), ['b', 'c', 'w', 'e']);
});

test('damaged parked places are dropped; older saves get an empty list', () => {
  const ok = { night: 1, page: 2, screen: 'page', unlockAt: 5 };
  const s = store.sanitise({ v: 6, parked: { a: ok, b: { ...ok, night: -1 }, c: { ...ok, screen: 'shelf' }, d: 4, e: { ...ok, unlockAt: 'x' }, f: { ...ok, page: 1.5 } } });
  assert.deepEqual(s.parked, { a: ok, e: { ...ok, unlockAt: null } });
  assert.deepEqual(store.sanitise({ v: 6, parked: [] }).parked, {});
  const old = store.sanitise({ v: 5, ink: 9, case: 'a', night: 3 });
  assert.deepEqual([old.v, old.ink, old.night, old.parked], [6, 9, 3, {}]);
});

test('notebook: only clues that were found and suspicions from earlier nights', () => {
  const S = at({ case: 'a', found: { 'a/0/1': ['CLUEB', 'X'], 'a/1/0': ['CLUEA'], 'a/2/0': ['CLUEA'], 'b/0/0': ['CLUEA'] },
    suspects: { 'a/0': 'unsure', 'a/1': 'ann', 'a/2': 'ann' } });
  const n = notes(S, by('a'), 1);
  assert.deepEqual(n.clues, [{ night: 0, page: 1, line: 'Line 1' }, { night: 1, page: 0, line: 'Line 0' }]);
  assert.deepEqual(n.suspicions, [{ night: 0, name: 'Not sure yet' }]);
  assert.deepEqual(notes(S, by('a'), 2).suspicions, [{ night: 0, name: 'Not sure yet' }, { night: 1, name: 'Ann' }]);
  assert.deepEqual(n.suspects, [{ name: 'Ann', line: 'A baker.' }]);
});

test('the shelves: main cases first, then the groups in index order, without empty ones', () => {
  const groups = [{ id: 'office', title: 'Office' }, { id: 'christmas', title: 'Christmas' }];
  assert.deepEqual(shelves(groups, cases).map(g => [g.id, ids(g.cases)]),
    [['', ['demo', 'a', 'b', 'c', 'd', 'e']], ['christmas', ['w']]]);
});
