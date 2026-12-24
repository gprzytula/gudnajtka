// Postcards: true facts about six countries, opened with ink. Pure logic, no DOM, no randomness.
import { ECONOMY, canAfford, spend } from './economy.js';
import { KEY_RE } from './gloss.js';

/** The tiles, in the order they lie on the table. */
export const COUNTRIES = Object.freeze([
  { id: 'jp', name: 'Japan' },
  { id: 'pl', name: 'Poland' },
  { id: 'kr', name: 'South Korea' },
  { id: 'us', name: 'USA' },
  { id: 'ch', name: 'Switzerland' },
  { id: 'th', name: 'Thailand' }
]);
export const TOPICS = Object.freeze({ tradition: 'Tradition', food: 'Food', history: 'History', politics: 'Politics',
  economy: 'Money and work', everyday: 'Everyday life', nature: 'Nature', words: 'Language' });

export const byId = (data, id) => data.find(f => f.id === id) || null;
export const owns = (S, id) => S.facts.owned.includes(id);
export const countryName = (id) => (COUNTRIES.find(c => c.id === id) || { name: '' }).name;

/** One tile per country: how many postcards there are, how many are open, and the next one (null when all are open). */
export function table(S, data) {
  return COUNTRIES.map(c => {
    const all = data.filter(f => f.country === c.id);
    return { ...c, total: all.length, open: all.filter(f => owns(S, f.id)).length, next: all.find(f => !owns(S, f.id)) || null };
  }).filter(t => t.total > 0);
}

/** Opened postcards, newest first; of one country if `country` is given. */
export function mine(S, data, country) {
  return S.facts.owned.map(id => byId(data, id)).filter(f => f && (!country || f.country === country)).reverse();
}

/** Open one postcard. Never goes below zero ink, never charges twice. */
export function buy(S, data, id) {
  if (!byId(data, id)) return { ok: false, reason: 'unknown' };
  if (owns(S, id)) return { ok: false, reason: 'owned' };
  if (!canAfford(S, ECONOMY.postcard)) return { ok: false, reason: 'ink' };
  spend(S, ECONOMY.postcard);
  S.facts.owned.push(id);
  return { ok: true };
}

// ---- the file format, checked by tools/check-cases.mjs and again when the app loads (a broken entry is left out)
export const LIMITS = Object.freeze({ title: 45, text: [25, 75], ask: 25 });
const str = (x) => typeof x === 'string' && x.trim().length > 0;
const words = (x) => x.trim().split(/\s+/).length;

/** Problems of one entry as a list of short texts; empty means fine. */
export function validate(f) {
  if (!f || typeof f !== 'object') return ['not an object'];
  const out = [];
  if (!COUNTRIES.some(c => c.id === f.country)) out.push('unknown country');
  if (typeof f.id !== 'string' || !/^[a-z]{2}\d{2,3}$/.test(f.id) || f.id.slice(0, 2) !== f.country) out.push('id must be the country and a number, like jp01');
  if (!Object.hasOwn(TOPICS, f.topic)) out.push('topic must be one of ' + Object.keys(TOPICS).join(', '));
  for (const lang of ['en', 'pl']) {
    const t = f[lang];
    if (!t || !str(t.title) || !str(t.text) || !str(t.ask)) { out.push(`${lang} needs title, text and ask`); continue; }
    if (t.title.length > LIMITS.title) out.push(`${lang} title is longer than ${LIMITS.title} characters`);
    const n = words(t.text);
    if (n < LIMITS.text[0] || n > LIMITS.text[1]) out.push(`${lang} text has ${n} words, expected ${LIMITS.text.join('-')}`);
    if (words(t.ask) > LIMITS.ask) out.push(`${lang} ask is longer than ${LIMITS.ask} words`);
    if (!t.ask.trim().endsWith('?')) out.push(`${lang} ask must be a question`);
  }
  if (!f.source || !str(f.source.name) || !str(f.source.url) || !/^https:\/\/[^\s]+$/.test(f.source.url)) out.push('source needs a name and an https url');
  if (f.glossary !== undefined) {
    if (!f.glossary || typeof f.glossary !== 'object' || Array.isArray(f.glossary)) out.push('glossary must be an object');
    else for (const [k, e] of Object.entries(f.glossary)) {
      if (!KEY_RE.test(k) || !e || !str(e.def) || !str(e.pl)) out.push(`glossary "${k}" needs a lowercase key, def and pl`);
    }
  }
  return out;
}
