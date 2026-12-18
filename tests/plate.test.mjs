import test from 'node:test';
import assert from 'node:assert/strict';
import * as store from '../js/store.js';
import { validatePlate, piecesEarned, newPieces, markShown, layerCount } from '../js/plate.js';

const caseData = { nights: [{ pages: [1, 2, 3] }, { pages: [1, 2, 3] }] };
const good = (n = 6) => ({ viewBox: '0 0 300 200', layers: Array.from({ length: n }, () => [{ t: 'circle', cx: 10, cy: 10, r: 4, c: 'ink' }]) });

test('layerCount counts pages', () => assert.equal(layerCount(caseData), 6));

test('a good plate has no problems', () => {
  assert.deepEqual(validatePlate(good(), 6), []);
  const p = good();
  p.layers[0] = [{ t: 'path', d: 'M10 10 L20 20 Q30 5 40 40Z', c: 'wash' }, { t: 'rect', x: 1, y: 2, w: 3, h: 4, c: 'glow', w2: undefined }];
  assert.equal(validatePlate(p, 6).length, 1);   // w2 is not allowed even when undefined
});

test('bad plates are rejected', () => {
  assert.ok(validatePlate(null, 6).length);
  assert.ok(validatePlate(good(5), 6).length);
  const bad = [
    { t: 'script', c: 'ink' },
    { t: 'circle', cx: 'x', cy: 1, r: 1, c: 'ink' },
    { t: 'circle', cx: 1, cy: 1, r: 1, c: 'red' },
    { t: 'circle', cx: 1, cy: 1, r: 1, c: 'ink', onload: 'x()' },
    { t: 'path', d: 'M0 0 <script>', c: 'ink' },
    { t: 'polygon', points: 'a b', c: 'ink' },
    { t: 'line', x1: 0, y1: 0, x2: 1, y2: 1, c: 'ink', sw: 99 }
  ];
  for (const sh of bad) { const p = good(); p.layers[2] = [sh]; assert.ok(validatePlate(p, 6).length, JSON.stringify(sh)); }
  const p = good(); p.viewBox = '0 0 300 200" onload="x'; assert.ok(validatePlate(p, 6).length);
  const e = good(); e.layers[1] = []; assert.ok(validatePlate(e, 6).length);
});

test('pieces follow finished pages and the shown count', () => {
  const S = store.defaults();
  assert.deepEqual(newPieces(S, 'a', caseData), { from: 0, to: 0 });
  ['a/0/0', 'a/0/1', 'a/0/2', 'a/1/0'].forEach(k => { S.pageDone[k] = true; });
  assert.equal(piecesEarned(S, 'a', caseData), 4);
  assert.deepEqual(newPieces(S, 'a', caseData), { from: 0, to: 4 });
  markShown(S, 'a', 3);
  assert.deepEqual(newPieces(S, 'a', caseData), { from: 3, to: 4 });
  markShown(S, 'a', 1);
  assert.equal(S.plates.a, 3);   // never goes backwards
  assert.equal(piecesEarned(S, 'b', caseData), 0);
});
