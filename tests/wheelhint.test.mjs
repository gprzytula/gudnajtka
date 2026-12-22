import test from 'node:test';
import assert from 'node:assert/strict';
import { createWheelHint, HINTS } from '../js/wheelhint.js';

test('two short drags bring the drag hint; one does not', () => {
  const w = createWheelHint(false);
  assert.equal(w.submitted(2, true), null);
  assert.equal(w.submitted(1, true), HINTS.drag);
});

test('short words sent with Enter bring the tap hint; an empty Enter the drag hint', () => {
  const w = createWheelHint(false);
  w.submitted(2, false);
  assert.equal(w.submitted(2, false), HINTS.tap);
  const e = createWheelHint(false);
  e.submitted(0, false);
  assert.equal(e.submitted(0, false), HINTS.drag);
});

test('letters tapped but never entered: cleared twice, or left waiting', () => {
  const w = createWheelHint(false);
  assert.equal(w.cleared(0), null);
  assert.equal(w.cleared(4), null);
  assert.equal(w.cleared(3), HINTS.tap);
  assert.equal(createWheelHint(false).idle(3), HINTS.tap);
  assert.equal(createWheelHint(false).idle(0), null);
});

test('a wrong guess of 3+ letters hides the hint and shows the player knows the wheel', () => {
  const w = createWheelHint(false);
  w.idle(3);
  assert.equal(w.submitted(4, false), null);
  for (let i = 0; i < 5; i++) { w.submitted(2, true); w.cleared(2); }
  assert.equal(w.idle(5), null);
});

test('a player who has found a word never sees a hint', () => {
  const w = createWheelHint(true);
  for (let i = 0; i < 5; i++) assert.equal(w.submitted(2, true), null);
  assert.equal(w.idle(3), null);
});
