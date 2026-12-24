#!/usr/bin/env node
// Checks the postcards (data/facts.json) and the goodnight notes (data/kind.json). Plain Node, no packages.
// Usage: node tools/check-rewards.mjs [draft.json]   (a draft has the shape of facts.json)
// Also run by tools/check-cases.mjs, so CI covers it.
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as facts from "../js/facts.js";
import * as kind from "../js/kind.js";
import { rareWords } from "./rare.mjs";
import { glossKeysIn } from "../js/gloss.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
// Names and local words of the postcards: fine as they are, but not words for the puzzles (so not in known-words.txt).
const NAMES = new Set(("america american americans bern cervelat de jeonse japan japanese kelly kimchi korea korean koreans lithuanians " +
  "oll korrect oscypek gołka poland polish romansh sopot supai switzerland swiss thailand thai unesco baht yen złoty hertz euros pad ao sake fondue absinthe guinea s uri " +
  "tokyo sushi tofu ikura ikra polska ogurek gherkin konik łowicz pucheroki barszcz hogweed goguma koko imo lg bette bunk dord nebraska " +
  "ibex büsingen francs yodeling putsch moutier cellophane khao farang khun bangkok bermuda monitor british nostalgia").split(" "));
const rareIn = (text, glossary) => [...new Set(rareWords({ nights: [{ intro: text }], glossary: glossary || {} }).map((r) => r.word))].filter((w) => !NAMES.has(w.replace(/'s$/, "")));
const POLISH = /[ąćęłńóśźż]/i;

export function checkFacts(book, { fail, warn }, { draft = false } = {}) {
  if (!book || !Array.isArray(book.facts) || !book.facts.length) { fail("facts", "no facts listed"); return; }
  const ids = new Set(), titles = new Set();
  for (const f of book.facts) {
    const at = `fact ${f && f.id}`;
    const errs = facts.validate(f);
    errs.forEach((e) => fail(at, e));
    if (errs.length) continue;
    if (ids.has(f.id)) fail(at, "duplicate id");
    if (titles.has(f.en.title.toLowerCase())) fail(at, "duplicate title");
    ids.add(f.id); titles.add(f.en.title.toLowerCase());
    if (!POLISH.test(f.pl.text)) warn(at, "the Polish text has no Polish letters");
    const text = [f.en.title + ".", f.en.text, f.en.ask].join(" ");
    for (const k of Object.keys(f.glossary || {})) if (!glossKeysIn(text, { [k]: f.glossary[k] }).size) fail(at, `glossary word "${k}" is not in the English text`);
    const rare = rareIn(text, f.glossary);
    if (rare.length) warn(at, `words above B1, simplify or add to the glossary: ${rare.join(", ")}`);
  }
  for (const c of facts.COUNTRIES) {
    const n = book.facts.filter((f) => f.country === c.id).length;
    if (!n && !draft) fail("facts", `no facts about ${c.name}`);
    if (n) console.log(`FACTS ${c.name}: ${n}`);
  }
}

export function checkKind(book, { fail, warn }) {
  if (!book || !Array.isArray(book.notes) || !book.notes.length) { fail("kind", "no notes listed"); return; }
  const ids = new Set();
  for (const n of book.notes) {
    const at = `note ${n && n.id}`;
    const errs = kind.validate(n);
    errs.forEach((e) => fail(at, e));
    if (errs.length) continue;
    if (ids.has(n.id)) fail(at, "duplicate id");
    ids.add(n.id);
    const rare = rareIn(n.en);
    if (rare.length) warn(at, `words above B1: ${rare.join(", ")}`);
  }
  const per = kind.WHO.map((w) => `${w} ${book.notes.filter((n) => n.to === w).length}`);
  for (const w of kind.WHO) if (!book.notes.some((n) => n.to === w)) fail("kind", `no notes for the ${w}`);
  console.log(`KIND WORDS: ${per.join(", ")}`);
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) {
  let bad = 0;
  const report = { fail: (w, m) => { bad++; console.log(`FAIL ${w}: ${m}`); }, warn: (w, m) => console.log(`WARN ${w}: ${m}`) };
  try {
    const read = (p) => JSON.parse(readFileSync(p, "utf8"));
    checkFacts(read(resolve(process.argv[2] || join(root, "data", "facts.json"))), report, { draft: !!process.argv[2] });
    if (!process.argv[2]) checkKind(read(join(root, "data", "kind.json")), report);
  } catch (e) { report.fail("file", e.message); }
  console.log(bad ? `${bad} problem(s) found.` : "All checks passed.");
  process.exit(bad ? 1 : 0);
}
