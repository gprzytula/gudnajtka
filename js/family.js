// Word families: are two words forms of the same word (HELP/HELPS, WRITE/WRITER)? Pure, no DOM.
// No dictionary: regular endings are stripped to candidate stems and two words are "the same family" when
// one is a regular form of the other, or both are forms of one shared stem (3+ letters).
// OWN_WORDS lists words that only look like forms but are words of their own (FLOWER is not FLOW + ER).

/** Words that look like a form of a shorter word but are not: they have no stem. Their own -S forms still count. */
export const OWN_WORDS = new Set((
  'NEWS EASTER MASTER FLOWER SHOWER WITHER LETTER LITTER PUTTER PATTER LEDGER LAYER SHEER METER INNER COVER SEWER ' +
  'LIVER COASTER SLIPPER CORNER RIVER TREATY WEARY ARMY PARTY LADY READY EARLY BEARD SEED FEED HERD SHED PLEAD ' +
  'GRIND CROWD FOREST EARNEST RAGGED RAFTER POSTER THING SIREN LADEN LISTEN LIGHTEN CLOTHES ' +
  'NEED WEED DEED HEED REED BREED SPEED GREED CREED TWEED STEED BEER DEER PEER ' +
  'NUMBER SUMMER WINTER DINNER BUTTER BITTER MATTER OFFER CENTER ORDER UNDER SILVER TEMPER CAREER ' +
  'BETTER HAMMER LADDER TENDER BANNER PEPPER COPPER BOTHER MOTHER BROTHER TOWER POWER HUNGER ANGER DANGER SUPPER AFTER ' +
  'EVENING MORNING CEILING STORY TIDY MANY TINY PENNY BUNNY CARRY HAPPY BELLY JELLY SILLY FORTY EIGHTY ' +
  'APPLY SUPPLY HONEST MODEST WICKED RUGGED NAKED ' +
  'ARCHER ARCHERY BATTER BATTERY BEARING CASHIER FLICKER HEADER LAWYER PEARLY TEASING BADGER BEAKER BARRIER CHARTER ' +
  'COPY COUNTY COUNTER DRAWER FACTORY FAIRY GRAVY GRAVELY HARDY HEAVY HOLY MANNER MUGGY NAMELY OUTER OUTING PONDER POKER ' +
  'PUTTY RANGER RUDDER RUDDY SAUCER SPANNER STEADY TACKY TALLY UNITY WAGER WANDER WHISKER WICKER CRAZY GROCERY SNEAKER SKIER'
).split(/\s+/));

// Participles that just add an ending to the base word (vowel-changed ones like ATE, TOOK, WROTE are not here).
const PARTICIPLES = {
  GIVEN: 'GIVE', TAKEN: 'TAKE', EATEN: 'EAT', RISEN: 'RISE', DRIVEN: 'DRIVE', WRITTEN: 'WRITE', HIDDEN: 'HIDE',
  FALLEN: 'FALL', BEATEN: 'BEAT', GROWN: 'GROW', SHOWN: 'SHOW', KNOWN: 'KNOW', THROWN: 'THROW', DRAWN: 'DRAW',
  BLOWN: 'BLOW', SEWN: 'SEW', SEEN: 'SEE', BITTEN: 'BITE', RIDDEN: 'RIDE', SHAKEN: 'SHAKE', MISTAKEN: 'MISTAKE',
  FORGIVEN: 'FORGIVE', FORBIDDEN: 'FORBID', WOODEN: 'WOOD', GOLDEN: 'GOLD', WOOLEN: 'WOOL', SILKEN: 'SILK',
  OAKEN: 'OAK', NOSEY: 'NOSE', EIGHTH: 'EIGHT', FOURTH: 'FOUR', FIFTH: 'FIVE', SIXTH: 'SIX', SEVENTH: 'SEVEN', NINTH: 'NINE', TENTH: 'TEN', ELEVENTH: 'ELEVEN', TWELFTH: 'TWELVE', RIPEN: 'RIPE', WIDEN: 'WIDE', DARKEN: 'DARK', SOFTEN: 'SOFT', DEEPEN: 'DEEP'
};

// Short stems that end consonant-vowel-consonant but do not double before an ending (OPEN/OPENED).
const NO_DOUBLE = new Set(['OPEN', 'EDIT', 'EVEN', 'OVEN']);

const isV = (c) => 'AEIOU'.includes(c);
const cvc = (s) => s.length >= 3 && !isV(s[s.length - 1]) && !'WXY'.includes(s[s.length - 1]) && isV(s[s.length - 2]) && !isV(s[s.length - 3]);
const cvcLike = (s) => cvc(s) || /QUI[A-Z]$/.test(s);

/**
 * Candidate stems of w (one step); they need not be real words.
 * `deep` marks stems of a plural that are worth reducing again (WRITERS -> WRITER -> WRITE).
 */
function stems(w) {
  const out = [], deep = new Set();
  if (OWN_WORDS.has(w)) return { out, deep };
  const add = (s, d) => { if (s.length >= 3) { out.push(s); if (d) deep.add(s); } };
  // a plain stem of a short CVC base would have doubled (HATED is HATE, not HAT)
  const plain = (s) => { if (!(cvc(s) && s.length <= 4 && !NO_DOUBLE.has(s))) add(s); };
  const doubled = (s) => {   // s = word minus ending; STOPP -> STOP
    const n = s.length, c = s[n - 1];
    if (n < 4 || c !== s[n - 2] || isV(c) || 'SFZ'.includes(c)) return;
    const st = s.slice(0, -1);
    if (c === 'L' && st.length < 5) return;
    if (cvcLike(st)) add(st);
  };
  const e = (x) => w.endsWith(x);
  const cut = (k) => w.slice(0, w.length - k);

  if (PARTICIPLES[w]) add(PARTICIPLES[w]);

  if (e('S') && !e('SS') && !e('US') && !e('IS')) {
    add(cut(1), true);
    if (e('IES')) add(cut(3) + 'Y');
    if (e('VES')) { add(cut(3) + 'F'); add(cut(3) + 'FE'); }
    if (e('ES') && /(S|X|Z|CH|SH|O)$/.test(cut(2))) add(cut(2), true);
  }
  if (e('ED')) {
    if (e('IED')) add(cut(3) + 'Y');
    if (!e('EED')) { plain(cut(2)); doubled(cut(2)); }
    if (!e('EED') || w.length >= 6) add(cut(1));
  }
  if (e('ING')) {
    plain(cut(3));
    const s = cut(3);
    if (s.length && !isV(s[s.length - 1])) add(s + 'E');
    if (e('YING')) add(cut(4) + 'IE');
    doubled(s);
  }
  if (e('ER') && !e('EER')) {
    if (e('IER') && w.length >= 6) add(cut(3) + 'Y');
    plain(cut(2));
    if (cut(1).length >= 4) add(cut(1));
    doubled(cut(2));
  }
  if (e('EST')) {
    if (e('IEST')) add(cut(4) + 'Y');
    plain(cut(3));
    if (cut(2).length >= 4) add(cut(2));
    doubled(cut(3));
  }
  if (e('LY')) {
    if (e('ILY')) add(cut(3) + 'Y');
    add(cut(2));
    if (e('LLY')) add(cut(1));
    else if (/[BPT]LY$/.test(w)) add(cut(1) + 'E');   // GENTLY -> GENTLE
  }
  if (e('Y') && !e('LY') && w.length >= 4 && !isV(w[w.length - 2])) {
    plain(cut(1));
    add(cut(1) + 'E');
    doubled(cut(1));
  }
  return { out: [...new Set(out)], deep };
}

const cache = new Map();
/** w itself plus the stems it can be reduced to. */
function closure(w, depth = 0) {
  if (cache.has(w)) return cache.get(w);
  const set = new Set([w]);
  const { out, deep } = stems(w);
  for (const s of out) {
    set.add(s);
    if (deep.has(s) && depth < 3) for (const x of closure(s, depth + 1)) set.add(x);
  }
  cache.set(w, set);
  return set;
}

/** True when a and b are different words of one family (HELP/HELPS, WRITES/WRITER, SAD/SADLY). */
export function sameFamily(a, b) {
  a = String(a).toUpperCase(); b = String(b).toUpperCase();
  if (a === b) return false;
  const ca = closure(a);
  for (const x of closure(b)) if (ca.has(x)) return true;
  return false;
}
