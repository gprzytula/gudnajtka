// All costs and rewards live here, so they are easy to tune.
export const ECONOMY = Object.freeze({
  start: 15,
  earn: Object.freeze({ word: 2, noHelp: 1, bonus: 4, extra: 1, page: 1, night: 4 }),
  cost: Object.freeze({ translation: 2, letter: 3, word: 8 }),
  cosmetic: Object.freeze({ ink: 20, stamp: 25 }),   // one-off prices in the Ink shop
  haiku: Object.freeze({ price: 20, table: 6 }),   // one slip costs 20 ◆; six sealed slips lie on the table
  hunt: Object.freeze({ target: 10, min: 8, word: 2, helped: 1, finish: 3 }),   // word hunt (DESIGN.md, "Word hunt")
  safetyBelow: 3    // below this balance, one letter per page is free
});

/** Add ink to the balance and remember where it came from (key = page or night). */
export function earn(S, amount, key) {
  if (!(amount > 0)) return 0;
  S.ink += amount;
  if (key) S.earned[key] = (S.earned[key] || 0) + amount;
  return amount;
}

export function canAfford(S, cost) { return S.ink >= cost; }

export function spend(S, cost) {
  if (cost <= 0) return true;
  if (S.ink < cost) return false;
  S.ink -= cost;
  return true;
}

/** Price of "Reveal a letter" for the current page, including the safety net. */
export function letterOffer(S, pageKey) {
  if (S.ink < ECONOMY.safetyBelow && !S.freeUsed[pageKey]) return { cost: 0, free: true };
  return { cost: ECONOMY.cost.letter, free: false };
}

/** Same offer for a word hunt, whose free letter is remembered in the hunt itself. */
export function letterOfferUsed(S, used) {
  if (S.ink < ECONOMY.safetyBelow && !used) return { cost: 0, free: true };
  return { cost: ECONOMY.cost.letter, free: false };
}

/** The Polish translation is free while "show Polish" is on in Settings. */
export function translationCost(S) {
  return S.settings.pl ? 0 : ECONOMY.cost.translation;
}

export function blankReward(helped) {
  return ECONOMY.earn.word + (helped ? 0 : ECONOMY.earn.noHelp);
}
