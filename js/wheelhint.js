// A short hint about how the letter wheel works, only for a new player who gets stuck with it. Pure, no DOM.
// A wrong guess never counts: entering any word of 3+ letters shows that the player knows the wheel.
export const HINTS = {
  drag: 'Slide your finger from letter to letter without lifting it. A word has 3 letters or more.',
  tap: 'Tap the letters in order, then tap Enter.'
};
/** Unsuccessful tries before a hint shows. */
export const TRIES = 2;
/** Tapped letters that wait this long (ms) without Enter get the hint. */
export const IDLE_MS = 8000;

/** known: the player has already found a word. Each method returns the hint to show, or null for none. */
export function createWheelHint(known) {
  let short = 0, cleared = 0, hint = null;
  const show = (kind) => { hint = HINTS[kind]; return hint; };
  return {
    /** A word was sent: by lifting the finger (dragged) or with Enter. */
    submitted(length, dragged) {
      if (length >= 3) known = true;
      if (known) { hint = null; return hint; }
      short += 1;
      return short >= TRIES ? show(dragged || !length ? 'drag' : 'tap') : hint;
    },
    /** The player pressed Clear on letters that were never entered. */
    cleared(length) {
      if (known || !length) return hint;
      cleared += 1;
      return cleared >= TRIES ? show('tap') : hint;
    },
    /** Letters are waiting and nothing has happened for IDLE_MS. */
    idle(length) { return known || !length ? hint : show('tap'); },
    get known() { return known; }
  };
}
