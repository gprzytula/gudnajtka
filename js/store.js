import { ECONOMY } from './economy.js';

let KEY = 'nightlog.v1';
export function setKey(k) { KEY = k; }

export function defaults() {
  return {
    v: 1,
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
    lexicon: {},              // WORD: { case, night, self, t, type, def, ex, pl }
    suspects: {},             // "case/night": id
    done: [],                 // finished case ids
    nightClosed: {},          // "case/night": true
    unlockAt: null,           // ms timestamp, next night opens after this
    settings: { pl: false, dim: 1, size: 1, override: false }
  };
}

function kind(x) { return Array.isArray(x) ? 'array' : x === null ? 'null' : typeof x; }

export function load() {
  const base = defaults();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    const d = JSON.parse(raw);
    if (!d || typeof d !== 'object' || d.v !== 1) return base; // future: migrate older versions here
    const s = { ...base };
    for (const k of Object.keys(base)) {
      if (k in d && (kind(d[k]) === kind(base[k]) || base[k] === null || d[k] === null)) s[k] = d[k];
    }
    s.settings = { ...base.settings, ...(d.settings && typeof d.settings === 'object' ? d.settings : {}) };
    return s;
  } catch (e) {
    return base;
  }
}

export function save(S) {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ }
}

export function reset() {
  try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
  return defaults();
}
