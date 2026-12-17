#!/usr/bin/env node
// Validates every case listed in cases/index.json. Plain Node, no packages.
// Usage: node tools/check-cases.mjs
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const casesDir = join(root, "cases");

// Difficulty table from DESIGN.md section 3: [wheel size, min blank, max blank]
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
  if (ek.length < 3 || ek.length > 10) errs.push(`${ek.length} extras, expected 3-10`);
  for (const w of ek) {
    if (!isUpper(w)) { errs.push(`extra ${w} must be uppercase A-Z`); continue; }
    if (w.length < 3) errs.push(`extra ${w} is shorter than 3 letters`);
    if (isUpper(wheel) && !canSpell(w, wheel)) errs.push(`extra ${w} cannot be spelled from wheel`);
    if (used.has(w)) errs.push(`extra ${w} is also a blank or the bonus`);
    checkEntry(errs, `extra ${w}`, extras[w], ["def", "pl"]);
  }
  return errs;
}

const index = readJson(join(casesDir, "index.json"));
if (index) {
  if (!Array.isArray(index.cases) || !index.cases.length) fail("index.json", "no cases listed");
  for (const entry of index.cases || []) {
    for (const f of ["id", "file", "title"]) if (!nonEmpty(entry[f])) fail("index.json", `case entry missing ${f}`);
    const c = readJson(join(casesDir, entry.file || ""));
    if (!c) continue;
    const id = c.id || entry.id;
    if (c.id !== entry.id) fail(id, `id "${c.id}" differs from index "${entry.id}"`);
    if (!nonEmpty(c.title)) fail(id, "title missing");
    const sus = c.suspects;
    if (!Array.isArray(sus) || sus.length < 3) fail(id, "needs at least 3 suspects");
    else {
      for (const s of sus) for (const f of ["id", "name", "line"]) if (!nonEmpty(s[f])) fail(id, `suspect missing ${f}`);
      if (!c.solution || !sus.some((s) => s.id === c.solution.suspect)) fail(id, "solution.suspect is not one of the suspects");
      if (!c.solution || !nonEmpty(c.solution.text)) fail(id, "solution.text missing");
    }
    if (!Array.isArray(c.nights) || c.nights.length !== 5) { fail(id, "needs exactly 5 nights"); continue; }
    const seenWords = new Map();
    c.nights.forEach((n, ni) => {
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
      });
      if (!nerrs.length) console.log(`OK   ${id} night ${ni + 1} intro (${wordCount(n.intro)} words)`);
    });
  }
}

console.log(failures ? `\n${failures} problem(s) found.` : "\nAll checks passed.");
process.exit(failures ? 1 : 0);
