// The Haiku shelf: sealed slips bought with ink. Pure logic, no DOM, no randomness.
import { ECONOMY, canAfford, spend } from './economy.js';

export const SEASONS = Object.freeze(['spring', 'summer', 'autumn', 'winter']);

/** The moods a slip can have. The shelf shows one sealed slip of each. Order = order on the table. */
export const THEMES = Object.freeze([
  { id: 'roads', name: 'Roads and journeys' },
  { id: 'still', name: 'Stillness' },
  { id: 'creatures', name: 'Small creatures' },
  { id: 'kind', name: 'Kind and funny' },
  { id: 'sky', name: 'Moon, rain and sky' },
  { id: 'last', name: 'Last things' }
]);
export const THEME_IDS = Object.freeze(THEMES.map(t => t.id));
export const themeName = id => (THEMES.find(t => t.id === id) || { name: '' }).name;

export const byId = (data, id) => data.find(h => h.id === id) || null;
export const owns = (S, id) => S.haiku.owned.includes(id);

/** The sealed slips on the table: the next unowned slip of each theme, in book order.
 *  A theme with nothing left is skipped, and the freed places go to a second slip of the others. */
export function table(S, data) {
  const left = THEME_IDS.map(t => data.filter(h => h.theme === t && !owns(S, h.id)));
  const out = [];
  for (let round = 0; out.length < ECONOMY.haiku.table; round++) {
    const before = out.length;
    for (const list of left) if (list[round] && out.length < ECONOMY.haiku.table) out.push(list[round]);
    if (out.length === before) break;
  }
  return out;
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
