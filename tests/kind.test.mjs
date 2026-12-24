import test from 'node:test';
import assert from 'node:assert/strict';
import * as store from '../js/store.js';
import { readers, prepare, open, isOpen, kept, validate } from '../js/kind.js';

const data = ['w01', 'w02', 'h01', 'h02'].map(id => ({ id, to: id[0] === 'w' ? 'wife' : 'husband' }));

test('the setting decides who gets a note', () => {
  const S = store.defaults();
  assert.deepEqual(readers(S), ['wife', 'husband']);
  S.settings.kind = 'husband'; assert.deepEqual(readers(S), ['husband']);
  S.settings.kind = 'off'; assert.deepEqual(readers(S), []);
});

test('one note each per finished night; the same night never gives a second one', () => {
  const S = store.defaults();
  prepare(S, data, 'a/0');
  assert.equal(open(S, data, 'wife').id, 'w01');
  prepare(S, data, 'a/0');
  assert.equal(isOpen(S, 'wife'), true);
  assert.equal(isOpen(S, 'husband'), false);
  assert.equal(open(S, data, 'wife').id, 'w01');
  assert.deepEqual(S.kind.got, ['w01']);
});

test('an unopened note comes back the next night', () => {
  const S = store.defaults();
  prepare(S, data, 'a/0'); open(S, data, 'wife');
  prepare(S, data, 'a/1');
  assert.equal(open(S, data, 'wife').id, 'w02');
  assert.equal(open(S, data, 'husband').id, 'h01');
  assert.deepEqual(kept(S, data, 'wife').map(n => n.id), ['w02', 'w01']);
});

test('when every note is read, the one read longest ago returns, closed again', () => {
  const S = store.defaults();
  for (const k of ['a/0', 'a/1']) { prepare(S, data, k); open(S, data, 'wife'); }
  prepare(S, data, 'a/2');
  assert.equal(isOpen(S, 'wife'), false);
  assert.equal(open(S, data, 'wife').id, 'w01');
  prepare(S, data, 'a/3');
  assert.equal(open(S, data, 'wife').id, 'w02');
  assert.equal(S.kind.got.length, 2);
});

test('nothing breaks without notes', () => {
  const S = store.defaults();
  assert.equal(open(S, data, 'wife'), null);
  prepare(S, [], 'a/0');
  assert.equal(open(S, [], 'wife'), null);
  assert.equal(open(S, data, 'dog'), null);
});

test('a broken note is found', () => {
  const t = 'word '.repeat(15).trim();
  assert.deepEqual(validate({ id: 'w01', to: 'wife', en: t, pl: t }), []);
  for (const b of [null, { id: 'h01', to: 'wife', en: t, pl: t }, { id: 'w01', to: 'wife', en: t }, { id: 'w01', to: 'wife', en: 'short', pl: t }]) assert.ok(validate(b).length);
});
