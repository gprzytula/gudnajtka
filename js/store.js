import { ECONOMY } from './economy.js';
import { PLACES } from './progress.js';
import { CHOICES as KIND_CHOICES, WHO } from './kind.js';

let KEY = 'nightlog.v1';
export function setKey(k) { KEY = k; }

export function defaults() {
  return {
    v: 7,
    ink: ECONOMY.start,
    case: null, night: 0, page: 0,
    screen: 'new',            // new | intro | page | theory | solution | goodnight
    found: {},                // "case/night/page": [WORD, ...]
    bought: {},               // "case/night/page": { WORD: [cell, ...] }
    hints: {},                // "case/night/page": { WORD: { m, pl, l } }
    freeUsed: {},             // "case/night/page": true (safety-net letter used)
    pageDone: {},             // "case/night/page": true
    earned: {},               // "case/night/page" or "case/night": ink earned
    extras: [],               // extra words found, ever
    lexicon: {},              // WORD: { case, night, self, t, type, def, ex, pl, due, rev, ... } (extra/practise added in v5)
    suspects: {},             // "case/night": id
    done: [],                 // finished case ids
    nightClosed: {},          // "case/night": true
    unlockAt: null,           // ms timestamp, next night opens after this
    settings: { pl: false, dim: 1, size: 1, override: false, kind: 'both', letters: false },
    closed: {},               // caseId: summary written when the case is closed (see cosmetics.js)
    cosmetics: { owned: [], ink: 'sepia', stamp: 'plain' },   // bought looks (added in v2)
    plates: {},               // caseId: how many picture pieces have already been shown (added in v3)
    facts: { owned: [], gift: 0 },   // opened postcard ids; gift = ink given back for the haiku of v3 to v6 (added in v7)
    kind: { got: [], tonight: null },   // goodnight notes: ids already read, oldest first; tonight = { key, wife, husband, open } (added in v7)
    hunt: { cur: null, done: [] },  // word hunt: the hunt under way, and page keys already hunted (added in v4)
    parked: {}                // caseId: { night, page, screen, unlockAt } of begun cases that are not the current one (added in v6)
  };
}

function kind(x) { return Array.isArray(x) ? 'array' : x === null ? 'null' : typeof x; }

const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
const strs = (a, max) => Array.isArray(a) ? a.filter(x => typeof x === 'string' && x.length < 80).slice(0, max) : [];
// The hunt under way is dropped as a whole if any field has the wrong type.
function cleanCur(c) {
  if (!isObj(c) || typeof c.key !== 'string' || !c.key || c.key.length > 120 || !Array.isArray(c.found) || !isObj(c.bought) || !isObj(c.hints)) return null;
  for (const f of ['free', 'gaveUp', 'paid']) if (f in c && typeof c[f] !== 'boolean') return null;
  const bought = {}, hints = {};
  for (const [w, cells] of Object.entries(c.bought)) {
    if (!Array.isArray(cells)) return null;
    bought[w] = [...new Set(cells.filter(i => Number.isInteger(i) && i >= 0 && i < 40))];
  }
  for (const [w, hh] of Object.entries(c.hints)) {
    if (!isObj(hh)) return null;
    hints[w] = {};
    for (const k of ['m', 'pl', 'l']) if (hh[k]) hints[w][k] = 1;
  }
  return { key: c.key, found: [...new Set(strs(c.found, 40))], bought, hints, free: !!c.free, gaveUp: !!c.gaveUp, paid: !!c.paid };
}
function cleanHunt(h) {
  const o = isObj(h) ? h : {};
  return { cur: cleanCur(o.cur), done: [...new Set(strs(o.done, 100000))].filter(k => k.length < 120).slice(-600) };
}

// A place with a wrong field is dropped; the case then finds its place from its finished pages (js/progress.js).
function cleanParked(p) {
  const out = {};
  const small = (n) => Number.isInteger(n) && n >= 0 && n < 100;
  for (const [id, x] of Object.entries(isObj(p) ? p : {}).slice(0, 500)) {
    if (!isObj(x) || !small(x.night) || !small(x.page) || !PLACES.includes(x.screen)) continue;
    out[id] = { night: x.night, page: x.page, screen: x.screen, unlockAt: Number.isFinite(x.unlockAt) ? x.unlockAt : null };
  }
  return out;
}

// Shape normalisation shared by load() and parseBackup(). Returns a clean state or null.
export const VERSION = 7;
const VERSIONS = [1, 2, 3, 4, 5, 6, 7];

const ids = (a, max = 2000) => Array.isArray(a) ? [...new Set(a.filter(x => typeof x === 'string' && x.length < 40))].slice(0, max) : [];

/** Known settings with a usable value; anything else takes its default. */
function cleanSettings(x) {
  const base = defaults().settings;
  const out = { ...base };
  for (const k of Object.keys(base)) if (isObj(x) && typeof x[k] === typeof base[k]) out[k] = x[k];
  if (![0, 1, 2].includes(out.size)) out.size = base.size;
  if (!(out.dim >= 0 && out.dim <= 1)) out.dim = base.dim;
  if (!KIND_CHOICES.includes(out.kind)) out.kind = base.kind;
  return out;
}
function cleanKind(k) {
  const o = isObj(k) ? k : {}, t = o.tonight;
  const id = (x) => typeof x === 'string' && x.length < 40 ? x : null;
  const ok = isObj(t) && typeof t.key === 'string' && t.key.length < 120;
  return { got: ids(o.got), tonight: ok ? { key: t.key, wife: id(t.wife), husband: id(t.husband), open: WHO.filter(w => Array.isArray(t.open) && t.open.includes(w)) } : null };
}

// v6 -> v7: the haiku shelf is gone. Each unsealed haiku gives its price back as ink.
const HAIKU_PRICE = 20;
function haikuRefund(d) {
  const owned = isObj(d.haiku) ? ids(d.haiku.owned) : [];
  return owned.filter(x => /^h\d{2,3}$/.test(x)).length * HAIKU_PRICE;
}

// v4 -> v5: extra words stay out of review unless the player adds them. Older entries do not say
// what they were, but only extras (and some story words, which are flagged) have no example sentence.
function markExtras(lexicon) {
  const out = {};
  for (const [w, e] of Object.entries(lexicon)) out[w] = isObj(e) && !e.story && !e.ex ? { ...e, extra: true } : e;
  return out;
}
export function sanitise(d) {
  // v1 -> v2 adds `closed` and `cosmetics`; keys missing from an old save take their defaults.
  if (!d || typeof d !== 'object' || Array.isArray(d) || !VERSIONS.includes(d.v)) return null;
  const base = defaults();
  const s = { ...base };
  for (const k of Object.keys(base)) {
    if (k in d && (kind(d[k]) === kind(base[k]) || base[k] === null || d[k] === null)) s[k] = d[k];
  }
  s.settings = cleanSettings(d.settings);
  if (!Number.isFinite(s.ink) || s.ink < 0) s.ink = base.ink;
  s.v = VERSION;
  const cz = d.cosmetics && typeof d.cosmetics === 'object' && !Array.isArray(d.cosmetics) ? d.cosmetics : {};
  s.cosmetics = {
    owned: Array.isArray(cz.owned) ? cz.owned.filter(x => typeof x === 'string') : [],
    ink: typeof cz.ink === 'string' ? cz.ink : base.cosmetics.ink,
    stamp: typeof cz.stamp === 'string' ? cz.stamp : base.cosmetics.stamp
  };
  const pl = d.plates && typeof d.plates === 'object' && !Array.isArray(d.plates) ? d.plates : {};
  s.plates = {};
  for (const [k, v] of Object.entries(pl)) if (Number.isInteger(v) && v >= 0 && v <= 99) s.plates[k] = v;
  const fc = isObj(d.facts) ? d.facts : {};
  s.facts = { owned: ids(fc.owned), gift: Number.isInteger(fc.gift) && fc.gift > 0 ? fc.gift : 0 };
  s.kind = cleanKind(d.kind);
  if (d.v < 7) { s.facts.gift = haikuRefund(d); s.ink += s.facts.gift; }
  s.hunt = cleanHunt(d.hunt);
  s.parked = cleanParked(d.parked);
  if (d.v < 5) s.lexicon = markExtras(s.lexicon);
  return s;
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaults();
    return sanitise(JSON.parse(raw)) || defaults();
  } catch (e) {
    return defaults();
  }
}

// ---- backup / restore
const MAX_BACKUP = 2 * 1024 * 1024;

export function makeBackup(S, now = new Date()) {
  return JSON.stringify({ app: 'gudnajtka', kind: 'backup', v: S.v, savedAt: now.toISOString(), state: S });
}
export function toCode(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
function fromCode(code) {
  const bin = atob(code.replace(/\s+/g, ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

// Accepts backup JSON text or a base64 backup code.
export function parseBackup(text) {
  try {
    if (typeof text !== 'string') return { ok: false, reason: 'Nothing to read.' };
    let t = text.trim();
    if (!t) return { ok: false, reason: 'Nothing to read.' };
    if (t.length > MAX_BACKUP * 1.4) return { ok: false, reason: 'That is too large to be a backup.' };
    if (t[0] !== '{') {
      try { t = fromCode(t); } catch (e) { return { ok: false, reason: 'That does not look like a backup.' }; }
    }
    if (t.length > MAX_BACKUP) return { ok: false, reason: 'That is too large to be a backup.' };
    let b;
    try { b = JSON.parse(t); } catch (e) { return { ok: false, reason: 'That does not look like a backup.' }; }
    if (!b || typeof b !== 'object' || b.app !== 'gudnajtka' || b.kind !== 'backup') return { ok: false, reason: 'This is not a Gudnajtka backup.' };
    if (!VERSIONS.includes(b.v)) return { ok: false, reason: 'This backup is from a different version of the app.' };
    const state = sanitise(b.state);
    if (!state) return { ok: false, reason: 'The progress inside this backup is damaged.' };
    const savedAt = typeof b.savedAt === 'string' && !isNaN(Date.parse(b.savedAt)) ? b.savedAt : null;
    return { ok: true, state, summary: { savedAt, words: Object.keys(state.lexicon).length, ink: state.ink, caseId: state.case } };
  } catch (e) {
    return { ok: false, reason: 'That could not be read.' };
  }
}

export function save(S) {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ }
}

export function reset() {
  try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
  return defaults();
}
