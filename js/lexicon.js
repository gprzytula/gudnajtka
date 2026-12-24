// Personal word list. Data only; the screen is drawn in app.js.
import { nextOpening } from './night.js';

/** Adds a word. Returns true if it is new to the Lexicon. New words are first due for review the next day (5:00).
 *  story = tapped in the story text (not a wheel word); card = tapped on a postcard; hunt = found in a word hunt;
 *  extra = an extra word of a page: listed, but reviewed only if the player asks (setPractise). */
export function add(S, word, info, meta, self, { story, card, hunt, extra, now = Date.now() } = {}) {
  info = info || {};
  const texts = { type: info.type || '', def: info.def || '', ex: info.ex || '', pl: info.pl || '' };
  const old = S.lexicon[word];
  if (old) {
    // first met as an extra, now as a word of the story: it joins the review, with the fuller entry
    if (old.extra && !extra) {
      if (!old.practise) old.due = nextOpening(new Date(now));
      delete old.extra;
      delete old.practise;
      Object.assign(old, texts);
    }
    return false;
  }
  const e = S.lexicon[word] = { case: meta.case, night: meta.night, self: !!self, t: now, ...texts };
  if (story) e.story = true;   // a hard word met in the story text, not a puzzle word
  if (card) e.card = true;
  if (hunt) e.hunt = true;
  if (extra) e.extra = true;
  else e.due = nextOpening(new Date(now));
  return true;
}

/** Put an extra word into the review (first due the next day), or take it out again. */
export function setPractise(S, word, on, now = Date.now()) {
  const e = S.lexicon[word];
  if (!e || !e.extra) return;
  if (on) { e.practise = true; e.due = nextOpening(new Date(now)); }
  else delete e.practise;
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

const inReview = (e) => !e.hidden && !e.learned && (!e.extra || !!e.practise);

/** Words due for review: not learned, not an extra left out of review, due now. Oldest due first. */
export function due(S, now = Date.now(), limit = 5) {
  return Object.entries(S.lexicon)
    .filter(([, e]) => inReview(e) && (e.due || 0) <= now)
    .sort((a, b) => (a[1].due || a[1].t || 0) - (b[1].due || b[1].t || 0))
    .slice(0, limit)
    .map(([word, e]) => ({ word, ...e }));
}

export function dueCount(S, now = Date.now()) {
  return Object.values(S.lexicon).filter(e => inReview(e) && (e.due || 0) <= now).length;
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

// What a review shows first, by how many times in a row the word was remembered:
// first recognise it (English to meaning), then recall it from the Polish or from a sentence with a gap.
const PROMPTS = ['word', 'pl', 'gap', 'pl', 'gap'];

const wordRe = (word) => new RegExp('(?<![\\p{L}])' + word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}])', 'giu');

/** The example sentence cut where the word stands (["The ", " lay open."]), or null if the word is not in it. */
export function gapParts(word, ex) {
  const parts = String(ex || '').split(wordRe(word));
  return parts.length > 1 ? parts : null;
}

/** How to ask for a word: { kind: 'word' } | { kind: 'pl' } | { kind: 'gap', parts }.
 *  Falls back when the sentence does not hold the word, or the Polish is missing or gives the word away. */
export function prompt(word, e) {
  const parts = gapParts(word, e.ex);
  const pl = !!e.pl && !wordRe(word).test(e.pl);
  const want = PROMPTS[Math.min(e.rev || 0, PROMPTS.length - 1)];
  if (want === 'word' || (!pl && !parts)) return { kind: 'word' };
  return parts && (want === 'gap' || !pl) ? { kind: 'gap', parts } : { kind: 'pl' };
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
