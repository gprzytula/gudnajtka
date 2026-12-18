// Story glossary: finds hard words in story text so the app can make them tappable.
// Pure functions, no DOM. The glossary is { "postmistress": { def, pl, type?, ex? }, ... }.

const SUFFIX = "(?:'s|’s|s'|s’|es|s)?";
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const norm = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim();

const cache = new WeakMap();
function matcher(glossary) {
  if (cache.has(glossary)) return cache.get(glossary);
  const keys = Object.keys(glossary).map(norm).filter(Boolean).sort((a, b) => b.length - a.length);
  let re = null;
  if (keys.length) {
    const alt = keys.map(k => esc(k).replace(/ /g, '\\s+')).join('|');
    re = new RegExp("(?<![\\p{L}\\p{N}])(" + alt + ")" + SUFFIX + "(?![\\p{L}\\p{N}])", 'giu');
  }
  const m = { re, keys };
  cache.set(glossary, m);
  return m;
}

/**
 * Splits text into [{ text }, { text, key }]. A segment with a key is the first occurrence
 * (per `seen`) of a glossary word, including simple inflections (plural, possessive).
 * `seen` is a Set shared by every call for one screen; keys are added when marked.
 */
export function glossSplit(text, glossary, seen = new Set()) {
  text = String(text == null ? '' : text);
  if (!glossary || typeof glossary !== 'object') return [{ text }];
  const { re } = matcher(glossary);
  if (!re) return [{ text }];
  const out = [];
  let last = 0;
  re.lastIndex = 0;
  for (const m of text.matchAll(re)) {
    const key = norm(m[1]);
    if (seen.has(key)) continue;
    seen.add(key);
    if (m.index > last) out.push({ text: text.slice(last, m.index) });
    out.push({ text: m[0], key });
    last = m.index + m[0].length;
  }
  if (last < text.length || !out.length) out.push({ text: text.slice(last) });
  return out;
}

/** The glossary entry for a normalised key (keys in the file may differ in case/spacing). */
export function glossEntry(glossary, key) {
  if (!glossary) return null;
  if (glossary[key]) return glossary[key];
  for (const k of Object.keys(glossary)) if (norm(k) === key) return glossary[k];
  return null;
}

/** Keys of `glossary` that occur in `text` (ignores `seen`). */
export function glossKeysIn(text, glossary) {
  return new Set(glossSplit(text, glossary, new Set()).filter(s => s.key).map(s => s.key));
}

export const KEY_RE = /^[a-z]+(?:[ -][a-z]+)*$/;
