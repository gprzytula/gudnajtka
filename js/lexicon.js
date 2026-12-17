// Personal word list. Data only; the screen is drawn in app.js.

/** Adds a word. Returns true if it is new to the Lexicon. */
export function add(S, word, info, meta, self) {
  if (S.lexicon[word]) return false;
  info = info || {};
  S.lexicon[word] = {
    case: meta.case, night: meta.night, self: !!self, t: Date.now(),
    type: info.type || '', def: info.def || '', ex: info.ex || '', pl: info.pl || ''
  };
  return true;
}

export function count(S) { return Object.keys(S.lexicon).length; }

/** sort: "new" (newest first) or "az". q matches word, meaning and Polish. */
export function list(S, { q = '', sort = 'new' } = {}) {
  const needle = q.trim().toLowerCase();
  let rows = Object.entries(S.lexicon).map(([word, e]) => ({ word, ...e }));
  if (needle) {
    rows = rows.filter(r =>
      r.word.toLowerCase().includes(needle) ||
      r.def.toLowerCase().includes(needle) ||
      r.pl.toLowerCase().includes(needle));
  }
  if (sort === 'az') rows.sort((a, b) => a.word.localeCompare(b.word));
  else rows.sort((a, b) => (b.t || 0) - (a.t || 0));
  return rows;
}
