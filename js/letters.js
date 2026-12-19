// Which wheel letters a word uses (pure). Repeated letters are matched one for one,
// so a wheel with two Es lights two only if the word has two.
export function usedLetters(wheel, word) {
  const left = {};
  for (const ch of String(word).toUpperCase()) left[ch] = (left[ch] || 0) + 1;
  return String(wheel).toUpperCase().split('').map(ch => {
    if (left[ch] > 0) { left[ch] -= 1; return true; }
    return false;
  });
}
