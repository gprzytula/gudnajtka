// The Haiku shelf: sealed slips bought with ink. Pure logic, no DOM, no randomness.
import { ECONOMY, canAfford, spend } from './economy.js';

export const SEASONS = Object.freeze(['spring', 'summer', 'autumn', 'winter']);

/** Season of a date in the northern hemisphere (the poems' own calendar, simplified). */
export function seasonOf(date) {
  const m = date.getMonth();   // 0 = January
  if (m >= 2 && m <= 4) return 'spring';
  if (m >= 5 && m <= 7) return 'summer';
  if (m >= 8 && m <= 10) return 'autumn';
  return 'winter';
}

export const byId = (data, id) => data.find(h => h.id === id) || null;
export const owns = (S, id) => S.haiku.owned.includes(id);

/** The sealed slips on the table: not yet owned, current season first, then book order. */
export function table(S, today, data) {
  const now = seasonOf(today);
  const sealed = data.filter(h => !owns(S, h.id));
  return sealed.filter(h => h.season === now).concat(sealed.filter(h => h.season !== now)).slice(0, ECONOMY.haiku.table);
}

/** Unseal one slip. Never goes below zero ink, never charges twice. */
export function buy(S, data, id) {
  if (!byId(data, id)) return { ok: false, reason: 'unknown' };
  if (owns(S, id)) return { ok: false, reason: 'owned' };
  if (!canAfford(S, ECONOMY.haiku.price)) return { ok: false, reason: 'ink' };
  spend(S, ECONOMY.haiku.price);
  S.haiku.owned.push(id);
  return { ok: true };
}

/** An owned haiku for the Good night screen: not one of the last 7 shown. With fewer than 8 owned, the one shown longest ago. */
export function goodnightPick(S, data) {
  const owned = S.haiku.owned.filter(id => byId(data, id));
  if (!owned.length) return null;
  const fresh = owned.filter(id => !S.haiku.lastShown.includes(id));
  const id = fresh.length ? fresh[0] : S.haiku.lastShown.find(x => owned.includes(x));
  return byId(data, id);
}

export function recordShown(S, id) {
  S.haiku.lastShown = S.haiku.lastShown.filter(x => x !== id).concat(id).slice(-7);
}
