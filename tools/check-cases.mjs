#!/usr/bin/env node
// Validates every case listed in cases/index.json. Plain Node, no packages.
// Usage: node tools/check-cases.mjs [draft-case.json]  (a draft is also cross-checked against index cases)
import { readFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { glossKeysIn, KEY_RE } from "../js/gloss.js";
import { rareWords, storyFields } from "./rare.mjs";
import { validatePlate, layerCount, MAX_BYTES } from "../js/plate.js";
import { SEASONS, THEME_IDS } from "../js/haiku.js";
import { sameFamily } from "../js/family.js";
import { alsoWords, missingAlso, isSkipped } from "./also.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const casesDir = join(root, "cases");

// Difficulty table from docs/CASE-FORMAT.md: [wheel size, min blank, max blank]
const DIFFICULTY = [
  [6, 4, 6],
  [7, 4, 6],
  [7, 5, 7],
  [7, 5, 7],
  [7, 5, 7],
];

let failures = 0;
const fail = (where, msg) => { failures++; console.log(`FAIL ${where}: ${msg}`); };

function readJson(path) {
  try { return JSON.parse(readFileSync(path, "utf8")); }
  catch (e) { console.log(`FAIL ${path}: ${e.message}`); failures++; return null; }
}

function counts(s) {
  const m = {};
  for (const c of s) m[c] = (m[c] || 0) + 1;
  return m;
}
function canSpell(word, wheel) {
  const have = counts(wheel);
  for (const c of word) {
    if (!have[c]) return false;
    have[c]--;
  }
  return true;
}
const isUpper = (w) => typeof w === "string" && /^[A-Z]+$/.test(w);
const nonEmpty = (v) => typeof v === "string" && v.trim().length > 0;
const wordCount = (s) => s.trim().split(/\s+/).length;

function checkEntry(errs, label, e, fields) {
  if (!e || typeof e !== "object") { errs.push(`${label}: entry missing`); return; }
  for (const f of fields) if (!nonEmpty(e[f])) errs.push(`${label}: missing ${f}`);
}

function checkPage(c, ni, pi, page, seenWords) {
  const errs = [];
  const [wheelSize, minLen, maxLen] = DIFFICULTY[ni];
  const wheel = page.wheel;
  if (!isUpper(wheel)) errs.push("wheel must be uppercase A-Z");
  else if (wheel.length !== wheelSize) errs.push(`wheel has ${wheel.length} letters, expected ${wheelSize}`);
  if (!nonEmpty(page.text)) { errs.push("text missing"); return errs; }

  const blanks = [...page.text.matchAll(/\{([^{}]*)\}/g)].map((m) => m[1]);
  const stripped = page.text.replace(/\{[^{}]*\}/g, "");
  if (/[{}]/.test(stripped)) errs.push("stray brace in text");
  if (blanks.length !== 4) errs.push(`found ${blanks.length} blanks, expected 4`);
  const uniq = new Set(blanks);
  if (uniq.size !== blanks.length) errs.push("a blank appears more than once in text");

  const words = page.words || {};
  const wordKeys = Object.keys(words);
  for (const b of uniq) if (!(b in words)) errs.push(`blank ${b} has no entry in words`);
  for (const k of wordKeys) if (!uniq.has(k)) errs.push(`words entry ${k} is not a blank`);

  for (const b of uniq) {
    if (!isUpper(b)) { errs.push(`blank ${b} must be uppercase A-Z`); continue; }
    if (b.length < minLen || b.length > maxLen) errs.push(`blank ${b} has ${b.length} letters, expected ${minLen}-${maxLen}`);
    if (isUpper(wheel) && !canSpell(b, wheel)) errs.push(`blank ${b} cannot be spelled from wheel ${wheel}`);
    if (isUpper(wheel) && b === wheel) errs.push(`wheel is spelled in order (${b})`);
    checkEntry(errs, `word ${b}`, words[b], ["type", "def", "ex", "pl"]);
    if (seenWords.has(b)) errs.push(`blank ${b} reused elsewhere in the case (${seenWords.get(b)})`);
    seenWords.set(b, `night ${ni + 1} page ${pi + 1}`);
  }

  // At least one blank uses the whole wheel. Where the night's longest allowed blank is
  // shorter than the wheel (night 2: 7 letters, blanks 4-6), the longest allowed length counts.
  const need = Math.min(wheelSize, maxLen);
  if (![...uniq].some((b) => b.length === need)) errs.push(`no blank with ${need} letters`);

  const bonus = page.bonus;
  const used = new Set(uniq);
  if (!bonus) errs.push("bonus missing");
  else {
    checkEntry(errs, "bonus", bonus, ["word", "line", "type", "def", "ex", "pl"]);
    if (isUpper(bonus.word)) {
      if (bonus.word.length < 4) errs.push(`bonus ${bonus.word} shorter than 4 letters`);
      if (isUpper(wheel) && !canSpell(bonus.word, wheel)) errs.push(`bonus ${bonus.word} cannot be spelled from wheel`);
      if (uniq.has(bonus.word)) errs.push(`bonus ${bonus.word} is also a blank`);
      if (seenWords.has(bonus.word)) errs.push(`bonus ${bonus.word} reused elsewhere in the case (${seenWords.get(bonus.word)})`);
      seenWords.set(bonus.word, `night ${ni + 1} page ${pi + 1}`);
      used.add(bonus.word);
    } else errs.push("bonus word must be uppercase A-Z");
  }

  const extras = page.extras || {};
  const ek = Object.keys(extras);
  if (ek.length < 3 || ek.length > 20) errs.push(`${ek.length} extras, expected 3-20`);
  for (const w of ek) {
    if (!isUpper(w)) { errs.push(`extra ${w} must be uppercase A-Z`); continue; }
    if (w.length < 3) errs.push(`extra ${w} is shorter than 3 letters`);
    if (isUpper(wheel) && !canSpell(w, wheel)) errs.push(`extra ${w} cannot be spelled from wheel`);
    if (used.has(w)) errs.push(`extra ${w} is also a blank or the bonus`);
    checkEntry(errs, `extra ${w}`, extras[w], ["def", "pl"]);
  }
  // no two listed words of one page may be the same word family (HELP/HELPS, WRITE/WRITER)
  const listed = [...used, ...ek.filter((w) => isUpper(w) && !used.has(w))];
  for (let i = 0; i < listed.length; i++) for (let j = i + 1; j < listed.length; j++)
    if (sameFamily(listed[i], listed[j])) errs.push(`${listed[i]} and ${listed[j]} are the same word family: keep one (see docs/WRITING-CASES.md)`);
  const fours = listed.filter((w) => w.length >= 4).length;
  if (fours < 8) warn(`${c.id} night ${ni + 1} page ${pi + 1}`, `only ${fours} words of 4+ letters (word hunt needs 8)`);
  return errs;
}

let warnings = 0;
const warn = (where, msg) => { warnings++; console.log(`WARN ${where}: ${msg}`); };

// Checks one case object. Returns { id, stats, words } where words lists core + bonus words with locations.
function checkCase(c, entry) {
  const id = c.id || entry.id;
  const stats = { nights: 0, pages: 0, core: 0, coreLen: 0, bonus: 0, extras: 0 };
  const words = [];
  if (c.id !== entry.id) fail(id, `id "${c.id}" differs from index "${entry.id}"`);
  if (!nonEmpty(c.title)) fail(id, "title missing");
  const sus = c.suspects;
  if (!Array.isArray(sus) || sus.length < 3) fail(id, "needs at least 3 suspects");
  else {
    for (const s of sus) for (const f of ["id", "name", "line"]) if (!nonEmpty(s[f])) fail(id, `suspect missing ${f}`);
    if (!c.solution || !sus.some((s) => s.id === c.solution.suspect)) fail(id, "solution.suspect is not one of the suspects");
    if (!c.solution || !nonEmpty(c.solution.text)) fail(id, "solution.text missing");
  }
  if (!Array.isArray(c.nights) || c.nights.length < 1 || c.nights.length > 5) { fail(id, "needs 1 to 5 nights (only the demo case may have fewer than 5)"); return { id, stats, words }; }
  const seenWords = new Map();
  c.nights.forEach((n, ni) => {
    stats.nights++;
    const nerrs = [];
    if (!nonEmpty(n.intro)) nerrs.push("intro missing");
    else { const wc = wordCount(n.intro); if (wc < 80 || wc > 120) nerrs.push(`intro has ${wc} words, expected 80-120`); }
    if (!nonEmpty(n.cliffhanger)) nerrs.push("cliffhanger missing");
    if (!Array.isArray(n.pages) || n.pages.length !== 3) nerrs.push("needs exactly 3 pages");
    for (const e of nerrs) fail(`${id} night ${ni + 1}`, e);
    (n.pages || []).forEach((p, pi) => {
      const errs = checkPage(c, ni, pi, p, seenWords);
      const label = `${id} night ${ni + 1} page ${pi + 1} [${p.wheel}]`;
      if (errs.length) errs.forEach((e) => fail(label, e));
      else console.log(`OK   ${label}  blanks: ${Object.keys(p.words).join(", ")}  bonus: ${p.bonus.word}  extras: ${Object.keys(p.extras).length}`);
      stats.pages++;
      const loc = `${id} night ${ni + 1} page ${pi + 1}`;
      for (const w of Object.keys(p.words || {})) { stats.core++; stats.coreLen += w.length; words.push({ w, loc, kind: "core" }); }
      if (p.bonus && p.bonus.word) { stats.bonus++; words.push({ w: p.bonus.word, loc, kind: "bonus" }); }
      stats.extras += Object.keys(p.extras || {}).length;
    });
    if (!nerrs.length) console.log(`OK   ${id} night ${ni + 1} intro (${wordCount(n.intro)} words)`);
  });
  checkGlossary(c, id, words);
  for (const { word, loc } of rareWords(c)) fail(`${id} ${loc}`, `rare story word "${word}": simplify it, add it to the case glossary, or add it to tools/known-words.txt if it is plain B1`);
  return { id, stats, words };
}

// Optional case glossary: { "postmistress": { def, pl, type?, ex? } }. Keys must occur in the story text.
function checkGlossary(c, id, words) {
  if (c.glossary === undefined) return;
  const g = c.glossary;
  if (!g || typeof g !== "object" || Array.isArray(g)) { fail(id, "glossary must be an object"); return; }
  const text = storyFields(c).map((f) => f.text.replace(/\{([^{}]*)\}/g, (_, w) => w.toLowerCase())).join("\n");
  const core = new Set(words.map((w) => w.w.toLowerCase()));
  for (const [k, e] of Object.entries(g)) {
    const where = `${id} glossary "${k}"`;
    if (!KEY_RE.test(k)) fail(where, "key must be lowercase letters with single spaces or hyphens");
    if (!e || typeof e !== "object") { fail(where, "entry must be an object"); continue; }
    for (const f of ["def", "pl"]) if (!nonEmpty(e[f])) fail(where, `missing ${f}`);
    for (const f of ["type", "ex"]) if (e[f] !== undefined && !nonEmpty(e[f])) fail(where, `${f} is empty`);
    if (core.has(k)) fail(where, "is a core or bonus word of this case");
    if (KEY_RE.test(k) && !glossKeysIn(text, { [k]: e }).has(k)) fail(where, "does not appear in any story text of the case");
  }
}

const FILE_RE = /^[\w\-.]+\.json$/;
const index = readJson(join(casesDir, "index.json"));
// ---- case pictures (cases/<id>.plate.json) and the haiku book (data/haiku.json)
function checkPlateFile(c, entry) {
  if (!FILE_RE.test(entry.plate) || !/\.plate\.json$/.test(entry.plate)) { fail(entry.id, `plate file name "${entry.plate}" must look like <id>.plate.json`); return; }
  const path = join(casesDir, entry.plate);
  if (!existsSync(path)) { fail(entry.id, `plate file ${entry.plate} does not exist`); return; }
  if (readFileSync(path).length > MAX_BYTES) fail(entry.id, `plate file is larger than ${MAX_BYTES} bytes`);
  const p = readJson(path);
  if (p) for (const e of validatePlate(p, layerCount(c))) fail(entry.id + " plate", e);
  c.nights.forEach((n, ni) => {
    if (!n.plate) return;
    if (!nonEmpty(n.plate.title) || !nonEmpty(n.plate.text)) { fail(entry.id, `night ${ni + 1} plate needs a title and text`); return; }
    const words = n.plate.text.trim().split(/\s+/).length;
    if (words < 25 || words > 80) warn(entry.id, `night ${ni + 1} plate caption has ${words} words (aim for 40-70)`);
  });
}

function checkHaiku() {
  const path = join(root, "data", "haiku.json");
  if (!existsSync(path)) return;
  const book = readJson(path);
  if (!book) return;
  if (!Array.isArray(book.haiku) || !book.haiku.length) { fail("haiku.json", "no haiku listed"); return; }
  const ids = new Set();
  const lines3 = (a) => Array.isArray(a) && a.length === 3 && a.every(nonEmpty);
  for (const h of book.haiku) {
    const at = `haiku ${h && h.id}`;
    if (!h || !/^h\d{2,3}$/.test(h.id || "")) { fail(at, "id must look like h01"); continue; }
    if (ids.has(h.id)) fail(at, "duplicate id");
    ids.add(h.id);
    for (const f of ["ja", "romaji", "en", "pl"]) if (!lines3(h[f])) fail(at, `${f} must be 3 non-empty lines`);
    if (!SEASONS.includes(h.season)) fail(at, `season must be one of ${SEASONS.join(", ")}`);
    if (!THEME_IDS.includes(h.theme)) fail(at, `theme must be one of ${THEME_IDS.join(", ")}`);
    for (const f of ["poet", "life", "meaning"]) if (!nonEmpty(h[f])) fail(at, `missing ${f}`);
    if (nonEmpty(h.meaning)) {
      const n = h.meaning.trim().split(/\s+/).length;
      if (n > 60) fail(at, `meaning has ${n} words (max 60)`);
      const text = [...(h.en || []), h.meaning].join(" ");
      const names = new Set((h.poet + " " + (h.romaji || []).join(" ") + " haiku").toLowerCase().split(/[^\p{L}]+/u));
      const rare = rareWords({ nights: [{ intro: text }], glossary: h.glossary || {} }).filter(r => !names.has(r.word));
      if (rare.length) warn(at, `rare English words: ${[...new Set(rare.map(r => r.word))].join(", ")}`);
    }
  }
  console.log(`HAIKU: ${book.haiku.length} slips`);
}

// data/also-words.txt: ordinary words the app answers softly
function checkAlso() {
  const words = alsoWords();
  if (!words.length) { fail("also-words.txt", "missing or empty: run node tools/also.mjs"); return; }
  for (const w of words) if (!/^[a-z]{3,7}$/.test(w) || isSkipped(w)) fail("also-words.txt", `"${w}" is not a plain 3-7 letter word`);
  const miss = missingAlso(new Set(words));
  if (miss.length) fail("also-words.txt", `${miss.length} word(s) missing (${miss.slice(0, 5).join(", ")}): run node tools/also.mjs`);
  console.log(`ALSO: ${words.length} accepted words`);
}

const draftArg = process.argv[2];
const results = [];
if (index) {
  if (!Array.isArray(index.cases) || !index.cases.length) fail("index.json", "no cases listed");
  const ids = new Set();
  for (const entry of index.cases || []) {
    for (const f of ["id", "file", "title"]) if (!nonEmpty(entry[f])) fail("index.json", `case entry missing ${f}`);
    if (entry.season !== undefined) fail(entry.id, '"season" is not used any more: use "group"');
    if (entry.group !== undefined && !(index.groups || []).some((g) => g.id === entry.group && nonEmpty(g.title))) fail(entry.id, `unknown group "${entry.group}" (see "groups" in index.json)`);
    if (ids.has(entry.id)) fail("index.json", `duplicate case id "${entry.id}"`);
    ids.add(entry.id);
    if (!FILE_RE.test(entry.file || "")) { fail("index.json", `file name "${entry.file}" must match ${FILE_RE}`); continue; }
    const path = join(casesDir, entry.file);
    if (!existsSync(path)) { fail("index.json", `case file ${entry.file} does not exist`); continue; }
    const c = readJson(path);
    if (c) results.push(checkCase(c, entry));
    // the one-line teaser shown when the player chooses a case
    if (!nonEmpty(entry.teaser)) fail(entry.id, "index entry needs a teaser (one or two short sentences)");
    else {
      if (wordCount(entry.teaser) > 25) fail(entry.id, `teaser has ${wordCount(entry.teaser)} words (max 25)`);
      const loc = `night ${(c?.nights || []).length + 1} cliffhanger`;   // read the teaser as one more story line of the case
      const rare = c ? rareWords({ ...c, nights: [...(c.nights || []), { cliffhanger: entry.teaser }] }).filter((r) => r.loc === loc) : [];
      if (rare.length) fail(entry.id, `rare words in the teaser: ${rare.map((r) => r.word).join(", ")}`);
    }
    if (c && entry.plate) checkPlateFile(c, entry);
  }
}
checkHaiku();
checkAlso();
if (draftArg) {
  const c = readJson(resolve(draftArg));
  if (c) {
    console.log(`\nChecking draft ${draftArg} against the cases in index.json`);
    if ((index?.cases || []).some((e) => e.id === c.id)) fail(c.id, "draft id is already used in index.json");
    results.push(checkCase(c, { id: c.id, title: c.title }));
  }
}

// Cross-case checks: a core/bonus word may come back only REUSE_GAP or more cases later
// (in play order). Seeing an old word again months later works as review.
const REUSE_GAP = 10;   // keep in sync with tools/wordkit.mjs
const seen = new Map();
results.forEach((r, ci) => {
  const mine = new Map();
  for (const { w, loc, kind } of r.words) {
    const prev = seen.get(w);
    if (prev && ci - prev.ci < REUSE_GAP) fail("cross-case", `${kind} word ${w} at ${loc} was used as ${prev.kind} word at ${prev.loc}, only ${ci - prev.ci} case(s) earlier (needs ${REUSE_GAP})`);
    mine.set(w, { loc, kind, ci });
  }
  for (const [w, v] of mine) seen.set(w, v);
});
// Averages wobble from case to case; only a clear drop (more than this) is worth a warning.
const DIFFICULTY_SLACK = 0.15;
let prevAvg = null, prevId = null;
console.log("");
for (const r of results) {
  const s = r.stats;
  const avg = s.core ? s.coreLen / s.core : 0;
  console.log(`CASE ${r.id}: nights ${s.nights}, pages ${s.pages}, core words ${s.core}, bonus ${s.bonus}, extras ${s.extras}, avg core length ${avg.toFixed(2)}`);
  if (prevAvg !== null && avg < prevAvg - DIFFICULTY_SLACK && s.nights >= 5) warn("difficulty", `${r.id} (avg core length ${avg.toFixed(2)}) is easier than earlier case ${prevId} (${prevAvg.toFixed(2)})`);
  prevAvg = avg; prevId = r.id;
}

if (warnings) console.log(`${warnings} warning(s).`);
console.log(failures ? `\n${failures} problem(s) found.` : "\nAll checks passed.");
process.exit(failures ? 1 : 0);
