// The Ink shop (ink colour, stamp style) and the "case closed" summary. Pure logic, no DOM.
import { ECONOMY, canAfford, spend } from './economy.js';

export const CATALOG = Object.freeze({
  ink: Object.freeze([
    { id: 'sepia', name: 'Sepia', cost: 0 },
    { id: 'moon', name: 'Moon blue', cost: ECONOMY.cosmetic.ink },
    { id: 'sage', name: 'Sage green', cost: ECONOMY.cosmetic.ink },
    { id: 'plum', name: 'Plum rose', cost: ECONOMY.cosmetic.ink }
  ]),
  stamp: Object.freeze([
    { id: 'plain', name: 'Plain', cost: 0 },
    { id: 'round', name: 'Round seal', cost: ECONOMY.cosmetic.stamp },
    { id: 'double', name: 'Double frame', cost: ECONOMY.cosmetic.stamp }
  ])
});

export function item(type, id) {
  return (CATALOG[type] || []).find(x => x.id === id) || null;
}
export function owns(S, type, id) {
  const it = item(type, id);
  return !!it && (it.cost === 0 || S.cosmetics.owned.includes(type + ':' + id));
}
/** The equipped id, or the free default if what is saved is unknown or not owned. */
export function current(S, type) {
  const id = S.cosmetics[type];
  return owns(S, type, id) ? id : CATALOG[type][0].id;
}
/** Buy once. Never goes below zero ink. */
export function buy(S, type, id) {
  const it = item(type, id);
  if (!it) return { ok: false, reason: 'unknown' };
  if (owns(S, type, id)) return { ok: false, reason: 'owned' };
  if (!canAfford(S, it.cost)) return { ok: false, reason: 'ink' };
  spend(S, it.cost);
  S.cosmetics.owned.push(type + ':' + id);
  return { ok: true };
}
export function equip(S, type, id) {
  if (!owns(S, type, id)) return false;
  S.cosmetics[type] = id;
  return true;
}

/** What the "case closed" page shows. `c` is the case file; `lastGuess` is the suspect id the player named. */
export function caseSummary(S, c, lastGuess, now = Date.now()) {
  const prefix = c.id + '/';
  const ink = Object.entries(S.earned).reduce((n, [k, v]) => n + (k.startsWith(prefix) ? v : 0), 0);
  const words = Object.values(S.lexicon).filter(e => e && e.case === c.id && !e.story && !e.hidden).length;
  const who = c.suspects.find(x => x.id === lastGuess);
  return {
    nights: c.nights.length,
    words,
    ink,
    right: lastGuess === c.solution.suspect,
    named: who ? who.name : '',
    at: now
  };
}
