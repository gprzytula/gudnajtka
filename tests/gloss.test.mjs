import test from 'node:test';
import assert from 'node:assert/strict';
import { glossSplit, glossKeysIn, KEY_RE } from '../js/gloss.js';

const G = {
  postmistress: { def: 'a', pl: 'b' },
  surveyor: { def: 'a', pl: 'b' },
  lobster: { def: 'a', pl: 'b' },
  'lobster pot': { def: 'a', pl: 'b' },
  post: { def: 'a', pl: 'b' }
};
const keys = (segs) => segs.filter(s => s.key).map(s => s.key);
const join = (segs) => segs.map(s => s.text).join('');

test('basic match keeps all text', () => {
  const t = 'The postmistress smiled.';
  const s = glossSplit(t, G);
  assert.deepEqual(keys(s), ['postmistress']);
  assert.equal(join(s), t);
  assert.deepEqual(s.map(x => x.text), ['The ', 'postmistress', ' smiled.']);
});

test('case-insensitive, original casing preserved', () => {
  const s = glossSplit('Surveyor Voss came.', G);
  assert.equal(s[0].text, 'Surveyor');
  assert.equal(s[0].key, 'surveyor');
});

test('plural and possessive forms match', () => {
  for (const w of ['surveyors', "surveyor's", 'surveyors’', 'surveyor’s', "surveyors'"]) {
    const s = glossSplit(`See the ${w} bag.`, G);
    assert.deepEqual(keys(s), ['surveyor'], w);
    assert.equal(s.find(x => x.key).text, w);
  }
});

test('no match inside a longer word', () => {
  assert.deepEqual(keys(glossSplit('The postmaster and the signpost', { post: G.post })), []);
  assert.deepEqual(keys(glossSplit('preposterous surveyorship', G)), []);
  assert.deepEqual(keys(glossSplit('the post office', G)), ['post']);
});

test('longest key wins', () => {
  const s = glossSplit('A lobster pot and a lobster.', G, new Set());
  assert.deepEqual(keys(s), ['lobster pot', 'lobster']);
  assert.equal(s[1].text, 'lobster pot');
});

test('only the first occurrence per seen set', () => {
  const seen = new Set();
  const a = glossSplit('The surveyor came. The surveyor left.', G, seen);
  assert.equal(keys(a).length, 1);
  assert.equal(join(a), 'The surveyor came. The surveyor left.');
  const b = glossSplit('Later the surveyor returned.', G, seen);
  assert.deepEqual(keys(b), []);
  assert.equal(b.length, 1);
  assert.ok(seen.has('surveyor'));
});

test('multi-word key with flexible spacing', () => {
  assert.deepEqual(keys(glossSplit('two lobster\n pots', G)), ['lobster pot']);
  assert.deepEqual(keys(glossSplit('a lobster-pot', { 'lobster-pot': G.post })), ['lobster-pot']);
});

test('empty or missing glossary gives one plain segment', () => {
  assert.deepEqual(glossSplit('Hello there.', undefined), [{ text: 'Hello there.' }]);
  assert.deepEqual(glossSplit('Hello there.', {}), [{ text: 'Hello there.' }]);
  assert.deepEqual(glossSplit('', G), [{ text: '' }]);
});

test('glossKeysIn and key format', () => {
  assert.deepEqual([...glossKeysIn('surveyors and a lobster pot', G)].sort(), ['lobster pot', 'surveyor']);
  assert.ok(KEY_RE.test('lobster pot') && KEY_RE.test('well-known') && !KEY_RE.test('Post') && !KEY_RE.test('a  b'));
});
