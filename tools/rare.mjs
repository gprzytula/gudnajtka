// Finds rare story words: words in a case's story text that a B1 learner may not know and that the
// case neither simplifies nor glosses. Shared by check-cases.mjs and `wordkit.mjs rare`. Plain Node.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { glossKeysIn } from "../js/gloss.js";

const here = dirname(fileURLToPath(import.meta.url));
let KNOWN = null;
export function knownWords() {
  if (!KNOWN) {
    KNOWN = new Set();
    for (const line of readFileSync(join(here, "known-words.txt"), "utf8").split("\n")) {
      if (line.trim().startsWith("#")) continue;
      for (const w of line.toLowerCase().split(/\s+/)) if (w) KNOWN.add(w);
    }
  }
  return KNOWN;
}

/** Every story text field of a case as [{ loc, text }]. loc is e.g. "night 2 page 1 text". */
export function storyFields(c) {
  const out = [];
  (c.suspects || []).forEach((s) => { if (s.name) out.push({ loc: `suspect ${s.id} name`, text: s.name }); if (s.line) out.push({ loc: `suspect ${s.id} line`, text: s.line }); });
  if (c.solution && c.solution.text) out.push({ loc: "solution text", text: c.solution.text });
  (c.nights || []).forEach((n, ni) => {
    if (n.intro) out.push({ loc: `night ${ni + 1} intro`, text: n.intro });
    if (n.cliffhanger) out.push({ loc: `night ${ni + 1} cliffhanger`, text: n.cliffhanger });
    (n.pages || []).forEach((p, pi) => {
      if (p.text) out.push({ loc: `night ${ni + 1} page ${pi + 1} text`, text: p.text });
      if (p.bonus && p.bonus.line) out.push({ loc: `night ${ni + 1} page ${pi + 1} bonus line`, text: p.bonus.line });
    });
  });
  return out;
}

// Candidate base forms of an inflected word.
function bases(w) {
  const b = [w];
  const cut = (suf, add = "") => { if (w.length > suf.length + 1 && w.endsWith(suf)) b.push(w.slice(0, -suf.length) + add); };
  cut("s"); cut("es"); cut("ies", "y"); cut("ed"); cut("d"); cut("ied", "y");
  cut("ing"); cut("ing", "e"); cut("er"); cut("er", "e"); cut("est"); cut("est", "e"); cut("ly"); cut("ily", "y"); cut("ier", "y"); cut("iest", "y");
  cut("ly", "le"); cut("ves", "f"); cut("en"); cut("ness"); cut("ful"); cut("less"); cut("y"); cut("ish");
  // doubled consonant: stopped -> stop, running -> run, bigger -> big
  for (const pre of ["un", "re", "over", "under"]) if (w.startsWith(pre) && w.length > pre.length + 3) b.push(...bases(w.slice(pre.length)));
  const m = /^(.*?)([^aeiou])\2(ed|ing|er|est|y)$/.exec(w);
  if (m) b.push(m[1] + m[2]);
  return b;
}

export function isKnownWord(w, known, extra) {
  w = w.toLowerCase();
  if (known.has(w) || extra.has(w)) return true;
  return bases(w).some((x) => known.has(x) || extra.has(x));
}

// Words of a text with positions. Apostrophes inside a word stay in it.
const TOKEN = /[A-Za-z\u00C0-\u024F]+(?:['\u2019][A-Za-z]+)*/g;
const CONTR = /(?:n['\u2019]t|['\u2019](?:ll|re|ve|d|m|s))$/i;

function sentenceInitial(text, idx) {
  const before = text.slice(0, idx).replace(/[\s"'\u201C\u201D\u2018\u2019(\u2014\u2013-]+$/, "");
  return before === "" || /[.!?:]$/.test(before) || /\n\s*$/.test(text.slice(0, idx));
}

/**
 * Returns [{ word, loc }] of unknown words in the case's story text.
 * Known: common list, glossary keys and their parts, the case's own blank/bonus/extra words,
 * suspect name tokens, and capitalised words that are not sentence-initial (proper nouns).
 */
export function rareWords(c, known = knownWords()) {
  const extra = new Set();
  const gl = c.glossary && typeof c.glossary === "object" ? c.glossary : {};
  for (const k of Object.keys(gl)) for (const part of k.toLowerCase().split(/[\s-]+/)) extra.add(part);
  for (const s of c.suspects || []) for (const t of String(s.name || "").toLowerCase().match(TOKEN) || []) extra.add(t);
  for (const n of c.nights || []) for (const p of n.pages || []) {
    for (const w of Object.keys(p.words || {})) extra.add(w.toLowerCase());
    if (p.bonus && p.bonus.word) extra.add(p.bonus.word.toLowerCase());
    for (const w of Object.keys(p.extras || {})) extra.add(w.toLowerCase());
  }
  const out = [], seen = new Set();
  const fields = storyFields(c);
  const names = new Set();   // capitalised mid-sentence words anywhere in the case: names of people and places
  for (const { text } of fields) {
    const t = text.replace(/\{([^{}]*)\}/g, (_, w) => w.toLowerCase());
    for (const m of t.matchAll(TOKEN)) if (/^[A-Z]/.test(m[0]) && !sentenceInitial(t, m.index)) names.add(m[0].toLowerCase().replace(CONTR, ""));
  }
  for (const { loc, text } of fields) {
    // blanks {WORD} are known words; make them plain lowercase so they are not read as names
    const t = text.replace(/\{([^{}]*)\}/g, (_, w) => w.toLowerCase());
    // glossed words are fine; blank them out (keep length so positions stay right)
    let masked = t;
    if (Object.keys(gl).length) {
      const keys = glossKeysIn(t, gl);
      if (keys.size) for (const k of keys) masked = masked.replace(new RegExp("\\b" + k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+") + "(?:['\u2019]s?|\\w*)", "gi"), (m) => " ".repeat(m.length));
    }
    for (const m of masked.matchAll(TOKEN)) {
      let w = m[0];
      const lower = w.toLowerCase().replace(/\u2019/g, "'");
      if (extra.has(lower) || names.has(lower.replace(CONTR, ""))) continue;
      let stem = lower.replace(CONTR, "");
      if (stem === "ca" || stem === "wo" || stem === "sha") continue;   // can't, won't, shan't
      if (/^[A-Z]/.test(w) && !sentenceInitial(masked, m.index)) continue;   // proper noun
      stem = stem.replace(/s'$/, "s");
      if (isKnownWord(stem, known, extra)) continue;
      if (seen.has(loc + "|" + stem)) continue;
      seen.add(loc + "|" + stem);
      out.push({ word: lower, loc });
    }
  }
  return out;
}
