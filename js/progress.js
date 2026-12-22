// Where the player is in each case, and which cases can be opened next. Pure, no DOM.
// The case being played has its place in S.case / S.night / S.page / S.screen / S.unlockAt.
// Every other case that was begun but not finished keeps its place in S.parked[caseId].

export const PLACES = Object.freeze(['intro', 'page', 'plate', 'theory', 'solution', 'closed', 'goodnight']);

const isDone = (S, c) => S.done.includes(c.id);

/** A place that exists in this case file (a case may have changed since it was saved). */
function fit(p, c) {
  const night = Math.min(p.night, c.nights.length - 1);
  return { night, page: Math.min(p.page, c.nights[night].pages.length - 1), screen: p.screen, unlockAt: p.unlockAt };
}

/** The place to come back to, or null if the case was never begun. A case left before places were
 *  kept (state v5 and older) has no parked entry: its place is worked out from the finished pages. */
export function placeOf(S, c) {
  if (S.parked[c.id]) return fit(S.parked[c.id], c);
  const begun = c.nights.some((n, ni) => S.nightClosed[`${c.id}/${ni}`] || n.pages.some((_, pi) => (S.found[`${c.id}/${ni}/${pi}`] || []).length));
  if (!begun) return null;
  const open = c.nights.findIndex((_, ni) => !S.nightClosed[`${c.id}/${ni}`]);
  const night = open < 0 ? c.nights.length - 1 : open;
  const pages = c.nights[night].pages.map((_, pi) => `${c.id}/${night}/${pi}`);
  const at = { night, page: 0, screen: 'intro', unlockAt: null };
  if (!pages.some(k => (S.found[k] || []).length)) return at;
  const page = pages.findIndex(k => !S.pageDone[k]);
  return page < 0 ? { ...at, screen: 'theory' } : { ...at, page, screen: 'page' };
}

/** Begun, not finished, and not the case being played now. */
export function isWaiting(S, c) {
  return c.id !== S.case && !isDone(S, c) && placeOf(S, c) !== null;
}

/** Makes `c` the current case. The case left behind keeps its place; `c` starts at night 1 or goes on where it was. */
export function switchTo(S, c) {
  if (S.case === c.id) return;
  if (S.case && !S.done.includes(S.case) && PLACES.includes(S.screen)) {
    S.parked[S.case] = { night: S.night, page: S.page, screen: S.screen, unlockAt: S.unlockAt };
  }
  const p = placeOf(S, c) || { night: 0, page: 0, screen: 'intro', unlockAt: null };
  delete S.parked[c.id];
  S.case = c.id;
  S.night = p.night; S.page = p.page; S.screen = p.screen; S.unlockAt = p.unlockAt;
}

/** Index of the furthest regular case the player has begun or finished, or -1. Winter cases do not count. */
function furthest(S, cases) {
  let at = -1;
  cases.forEach((c, i) => {
    if (!c.season && (isDone(S, c) || placeOf(S, c) || (c.id === S.case && S.screen !== 'new'))) at = i;
  });
  return at;
}

/** Up to n cases never begun, to choose from: the next regular ones in play order, then skipped earlier ones, then winter cases. */
export function choices(S, cases, n = 3) {
  const at = furthest(S, cases);
  const fresh = (c) => c.id !== S.case && !isDone(S, c) && !placeOf(S, c);
  const regular = (c) => !c.season;
  return [...cases.slice(at + 1).filter(regular), ...cases.slice(0, at + 1).filter(regular), ...cases.filter(c => c.season)]
    .filter(fresh).slice(0, n);
}

/** May this case be opened from the shelf now? A winter case or one already begun: always. Any other: once the
 *  current case is closed, if it is one of the choices or was skipped earlier. */
export function canOpen(S, cases, c) {
  if (c.id === S.case || isDone(S, c)) return false;
  if (c.season || isWaiting(S, c)) return true;
  if (!S.done.includes(S.case)) return false;
  return cases.indexOf(c) < furthest(S, cases) || choices(S, cases).includes(c);
}
