// When does the next night open? Pure, no DOM.
/** A new "day" starts at this local hour, so a night finished after midnight still counts as the evening before. */
export const DAY_START = 5;

/** Local time (ms) when the next night opens, for a night finished at `now`: the first 5:00 after it. */
export function nextOpening(now = new Date()) {
  const day = now.getDate() + (now.getHours() >= DAY_START ? 1 : 0);
  return new Date(now.getFullYear(), now.getMonth(), day, DAY_START, 0, 0).getTime();
}
