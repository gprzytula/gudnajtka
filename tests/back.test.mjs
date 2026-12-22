import test from 'node:test';
import assert from 'node:assert/strict';
import { createBack } from '../js/back.js';

// A small stand-in for window: go() is asynchronous, as in a browser. Entry 0 has no state.
function setup(levels = []) {
  const entries = [null];
  let i = 0, onpop = null, left = false;
  const pending = [];
  const win = {
    history: {
      get state() { return entries[i]; },
      pushState(s) { entries.splice(i + 1); entries.push(s); i++; },
      go(n) { pending.push(n); }
    },
    addEventListener(type, fn) { onpop = fn; }
  };
  const move = (n) => { if (i + n < 0) { left = true; return; } i += n; onpop(); };
  const back = createBack(win, { depth: () => levels.length, closeTop: () => levels.pop() });
  return { levels, back, settle() { while (pending.length) move(pending.shift()); }, press() { move(-1); }, forward() { move(1); },
    index: () => i, left: () => left };
}

test('Back closes the card, then the screen, then leaves the app', () => {
  const t = setup();
  t.levels.push('page'); t.back.sync();
  t.levels.push('card'); t.back.sync();
  assert.equal(t.index(), 2);
  t.press(); assert.deepEqual(t.levels, ['page']);
  t.press(); assert.deepEqual(t.levels, []);
  assert.equal(t.left(), false);
  t.press(); assert.equal(t.left(), true);
});

test('closing something with its own button takes its history step away', () => {
  const t = setup(['page', 'card']);
  t.back.sync();
  t.levels.pop(); t.back.sync(); t.settle();
  assert.equal(t.index(), 1);
  assert.deepEqual(t.levels, ['page']);
});

test('a card opened while the last one is still closing stays open', () => {
  const t = setup(['page', 'card']);
  t.back.sync();
  t.levels.pop(); t.back.sync();
  t.levels.push('sheet'); t.back.sync();
  t.settle();
  assert.deepEqual(t.levels, ['page', 'sheet']);
  assert.equal(t.index(), 2);
});

test('Forward does not leave the history out of step', () => {
  const t = setup(['page']);
  t.back.sync();
  t.press();
  t.forward(); t.settle();
  assert.deepEqual(t.levels, []);
  assert.equal(t.index(), 0);
});
