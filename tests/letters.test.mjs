import test from 'node:test';
import assert from 'node:assert/strict';
import { usedLetters } from '../js/letters.js';

test('marks the letters the word needs', () => {
  assert.deepEqual(usedLetters('ANGLSE', 'LEG'), [false, false, true, true, false, true]);
});

test('an anagram uses every letter', () => {
  assert.ok(usedLetters('ANGEL', 'ANGLE').every(Boolean));
});

test('repeated letters are matched one for one', () => {
  assert.deepEqual(usedLetters('EEXTRA', 'EXTRA'), [true, false, true, true, true, true]);
  assert.deepEqual(usedLetters('EEXTRA', 'EEL'), [true, true, false, false, false, false]);
});
