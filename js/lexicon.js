// Personal word list. Data only; the screen is drawn in app.js.

/** Adds a word. Returns true if it is new to the Lexicon. story = tapped in the story text (not a wheel word); hunt = found in a word hunt. */
export function add(S, word, info, meta, self, story, hunt) {
  if (S.lexicon[word]) return false;
  info = info || {};
  S.lexicon[word] = {
    case: meta.case, night: meta.night, self: !!self, t: Date.now(),
    type: info.type || '', def: info.def || '', ex: info.ex || '', pl: info.pl || ''
  };
  if (story) S.lexicon[word].story = true;   // a hard word met in the story text, not a puzzle word
  if (hunt) S.lexicon[word].hunt = true;
  return true;
}

export function count(S) { return Object.values(S.lexicon).filter(e => !e.hidden).length; }

/** Mark a word as too simple: it leaves the list and the review, and is never added again.
 *  The entry stays (with hidden: true) so add() still sees it. */
export function hide(S, word) {
  const e = S.lexicon[word];
  if (e) e.hidden = true;
}
export function unhide(S, word) {
  const e = S.lexicon[word];
  if (e) delete e.hidden;
}
export function hiddenList(S) {
  return Object.entries(S.lexicon).filter(([, e]) => e.hidden).map(([word, e]) => ({ word, ...e }))
    .sort((a, b) => a.word.localeCompare(b.word));
}

/** sort: "new" (newest first) or "az". q matches word, meaning and Polish. */
export function list(S, { q = '', sort = 'new' } = {}) {
  const needle = q.trim().toLowerCase();
  let rows = Object.entries(S.lexicon).filter(([, e]) => !e.hidden).map(([word, e]) => ({ word, ...e }));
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

// ---- review (spaced repetition, no scores). Review data lives on each entry:
// rev = times in a row remembered, due = ms timestamp, learned = true/false.
const DAY = 24 * 60 * 60 * 1000;
export const GAPS = [1, 3, 7, 14, 30].map(d => d * DAY);   // gap after 1st, 2nd... success
export const LEARNED_AFTER = GAPS.length;                   // remembered this many times in a row

/** Words due for review: not learned, due now or never reviewed. Oldest due first. */
export function due(S, now = Date.now(), limit = 5) {
  return Object.entries(S.lexicon)
    .filter(([, e]) => !e.hidden && !e.learned && (e.due || 0) <= now)
    .sort((a, b) => (a[1].due || a[1].t || 0) - (b[1].due || b[1].t || 0))
    .slice(0, limit)
    .map(([word, e]) => ({ word, ...e }));
}

export function dueCount(S, now = Date.now()) {
  return Object.values(S.lexicon).filter(e => !e.hidden && !e.learned && (e.due || 0) <= now).length;
}

/** Record a review. Remembered words wait longer; a missed word comes back in a few hours. */
export function review(S, word, knew, now = Date.now()) {
  const e = S.lexicon[word];
  if (!e) return;
  if (knew) {
    e.rev = (e.rev || 0) + 1;
    e.due = now + GAPS[Math.min(e.rev, GAPS.length) - 1];
    if (e.rev >= LEARNED_AFTER) e.learned = true;
  } else {
    e.rev = 0;
    e.due = now + 6 * 60 * 60 * 1000;
  }
}

export function setLearned(S, word, learned) {
  const e = S.lexicon[word];
  if (!e) return;
  e.learned = !!learned;
  if (!learned) { e.rev = 0; e.due = 0; }
}

/** Rows grouped for the Lexicon: [{ caseId, night, rows }] in story order. */
export function groups(rows, caseOrder = []) {
  const map = new Map();
  for (const r of rows) {
    const k = r.case + '/' + r.night;
    if (!map.has(k)) map.set(k, { caseId: r.case, night: r.night, rows: [] });
    map.get(k).rows.push(r);
  }
  const ci = (id) => { const i = caseOrder.indexOf(id); return i < 0 ? 999 : i; };
  return [...map.values()].sort((a, b) => ci(a.caseId) - ci(b.caseId) || a.night - b.night);
}
