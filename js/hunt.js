// Word hunt: guess the words of one logbook page from its wheel alone (pure, no DOM).
import { ECONOMY } from './economy.js';
import { usedLetters } from './letters.js';
import { sameFamily } from './family.js';

const KIND_RANK = { blank: 0, bonus: 1, extra: 2 };

/** Every word a page can give: { WORD: { word, kind, type, def, ex, pl } }. */
export function pool(page) {
  const out = {};
  const add = (word, kind, info) => {
    const w = String(word).toUpperCase();
    if (out[w]) return;
    info = info || {};
    out[w] = { word: w, kind, type: info.type || '', def: info.def || '', ex: info.ex || '', pl: info.pl || '' };
  };
  for (const m of String(page.text || '').matchAll(/\{(\w+)\}/g)) add(m[1], 'blank', (page.words || {})[m[1].toUpperCase()] || (page.words || {})[m[1]]);
  if (page.bonus && page.bonus.word) add(page.bonus.word, 'bonus', page.bonus);
  for (const [w, info] of Object.entries(page.extras || {})) add(w, 'extra', info);
  return out;
}

/** Up to n target words (4+ letters), shown sorted by length, then A-Z. */
export function targets(page, n = ECONOMY.hunt.target) {
  const wheel = String(page.wheel || '');
  const cand = Object.values(pool(page)).filter(e => e.word.length >= 4);
  const rank = (e) => [
    usedLetters(wheel, e.word).every(Boolean) && e.word.length === wheel.length ? 0 : 1,
    KIND_RANK[e.kind],
    e.kind === 'extra' ? -e.word.length : 0
  ];
  cand.sort((a, b) => {
    const ra = rank(a), rb = rank(b);
    for (let i = 0; i < ra.length; i++) if (ra[i] !== rb[i]) return ra[i] - rb[i];
    return a.word < b.word ? -1 : a.word > b.word ? 1 : 0;
  });
  return cand.slice(0, n).map(e => e.word)
    .sort((a, b) => a.length - b.length || (a < b ? -1 : a > b ? 1 : 0));
}

export const pageKey = (caseId, night, page) => `${caseId}/${night}/${page}`;

/** Page keys a hunt may use: only pages already read (closed nights or closed cases) that give enough targets. */
export function eligible(cases, S) {
  const keys = [];
  for (const c of cases) {
    const caseDone = S.done.includes(c.id);
    c.nights.forEach((night, ni) => {
      if (!caseDone && !S.nightClosed[`${c.id}/${ni}`]) return;
      night.pages.forEach((p, pi) => {
        if (targets(p).length >= ECONOMY.hunt.min) keys.push(pageKey(c.id, ni, pi));
      });
    });
  }
  return keys;
}

/** Keys not yet hunted; when every key has been hunted, the list starts over. */
export function unhunted(keys, S) {
  const done = new Set(S.hunt.done);
  const left = keys.filter(k => !done.has(k));
  return left.length ? left : keys;
}

export function pickNext(keys, S, rnd = Math.random) {
  const list = unhunted(keys, S);
  if (!list.length) return null;
  return list[Math.min(list.length - 1, Math.floor(rnd() * list.length))];
}

/** 'target' = a new target word; 'also' = a pool word that earns nothing; 'miss' = anything else. */
export function check(word, hunt, page) {
  const w = String(word).toUpperCase();
  const found = (hunt && hunt.found) || [];
  const t = targets(page);
  if (t.includes(w)) return found.includes(w) ? 'miss' : 'target';
  return pool(page)[w] && w.length >= 3 ? 'also' : 'miss';
}

/** Typed word with no exact match on a page: the listed word it is a variation of.
 *  { kind: 'blank'|'bonus'|'extra'|'miss', word }; found = Set or array of found words. */
export function pageRelative(word, page, found) {
  const w = String(word).toUpperCase();
  const f = found instanceof Set ? found : new Set(found || []);
  const blanks = [...String(page.text || '').matchAll(/\{(\w+)\}/g)].map(m => m[1].toUpperCase());
  const b = blanks.find(x => !f.has(x) && sameFamily(w, x));
  if (b) return { kind: 'blank', word: b };
  const bonus = page.bonus && page.bonus.word ? String(page.bonus.word).toUpperCase() : '';
  if (bonus && !f.has(bonus) && sameFamily(w, bonus)) return { kind: 'bonus', word: bonus };
  const ex = Object.keys(page.extras || {}).find(x => sameFamily(w, x.toUpperCase()));
  if (ex) return { kind: 'extra', word: ex };
  return { kind: 'miss', word: w };
}

/** Hunt, no exact match: 'target' = variation of an unfound target, 'also' = of another pool word. */
export function huntRelative(word, cur, page) {
  const w = String(word).toUpperCase();
  const found = (cur && cur.found) || [];
  const t = targets(page).find(x => !found.includes(x) && sameFamily(w, x));
  if (t) return { kind: 'target', word: t };
  const a = Object.keys(pool(page)).find(x => x.length >= 3 && sameFamily(w, x));
  if (a) return { kind: 'also', word: a };
  return { kind: 'miss', word: w };
}

export function reward(helped) {
  return helped ? ECONOMY.hunt.helped : ECONOMY.hunt.word;
}

/** Ink earned in a hunt so far (derived from its saved state). */
export function inkEarned(cur) {
  if (!cur) return 0;
  let n = 0;
  for (const w of cur.found) {
    const given = (cur.bought[w] || []).length >= w.length;
    const hh = cur.hints[w] || {};
    if (!given) n += reward(!!(hh.pl || hh.l));
  }
  return n + (cur.paid ? ECONOMY.hunt.finish : 0);
}
