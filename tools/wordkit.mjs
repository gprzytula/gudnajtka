#!/usr/bin/env node
// Helpers for writing cases fast. Plain Node, no packages. Not part of the app.
//
//   node tools/wordkit.mjs anchors <len> [count]   wheel ideas: words of <len> letters with the most sub-words
//   node tools/wordkit.mjs spell <WHEEL> [...]      common words spellable from a wheel (* = already used as core/bonus)
//   node tools/wordkit.mjs extras <case.json> [--write]
//        fills each page's extras (up to 20) from the dictionary of every word already defined in
//        cases/*.json, keeps existing extras, and lists spellable common words that still need a def/pl
//   node tools/wordkit.mjs assemble <draftDir> [--write]
//        joins <draftDir>/case.json (id, title, suspects, solution, optional glossary) and night-1.json ... night-5.json
//        into cases/<id>.json in the house JSON style, then fills extras as above. A night file may carry a
//        "glossary" object of hard story words; all of them are merged into the case's top-level "glossary".
//   node tools/wordkit.mjs rare <case.json>
//        lists story words that are neither common, glossed, nor part of the puzzle (the checker fails on these)
//
// Word list: tools/words.txt (common words, 3-7 letters). Add words to it when you find good ones.
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { rareWords } from "./rare.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const casesDir = join(root, "cases");
const MAX_EXTRAS = 20;

const WORDS = [...new Set(readFileSync(join(root, "tools", "words.txt"), "utf8").toUpperCase().split(/\s+/).filter(w => /^[A-Z]{3,7}$/.test(w)))];

const count = (s) => { const m = {}; for (const c of s) m[c] = (m[c] || 0) + 1; return m; };
export function canSpell(word, wheel) {
  const h = count(wheel);
  for (const c of word) { if (!h[c]) return false; h[c]--; }
  return true;
}

// Every word defined in an existing case, as a dictionary { WORD: { def, pl, type?, ex? } },
// plus the set of core/bonus words (these may not be core/bonus again in a new case).
function loadCases(skipId) {
  const dict = {}, used = new Map();
  for (const f of readdirSync(casesDir).filter(f => f.endsWith(".json") && f !== "index.json")) {
    let c;
    try { c = JSON.parse(readFileSync(join(casesDir, f), "utf8")); } catch { continue; }
    if (!c.nights) continue;
    const mine = c.id === skipId;
    c.nights.forEach((n, ni) => n.pages.forEach((p, pi) => {
      for (const [w, e] of Object.entries(p.words || {})) { if (!dict[w]) dict[w] = { def: e.def, pl: e.pl }; if (!mine) used.set(w, `${c.id} n${ni + 1}p${pi + 1}`); }
      if (p.bonus) { const b = p.bonus; if (!dict[b.word]) dict[b.word] = { def: b.def, pl: b.pl }; if (!mine) used.set(b.word, `${c.id} n${ni + 1}p${pi + 1}`); }
      for (const [w, e] of Object.entries(p.extras || {})) if (!dict[w] && e.def && e.pl) dict[w] = { def: e.def, pl: e.pl };
    }));
  }
  return { dict, used };
}

// House style: small objects and plain arrays on one line, everything else indented by 2.
export function ser(v, ind = 0, key) {
  const pad = " ".repeat(ind);
  if (Array.isArray(v)) {
    if (v.every(x => x === null || typeof x !== "object")) return JSON.stringify(v);
    return "[\n" + v.map(x => pad + "  " + ser(x, ind + 2)).join(",\n") + "\n" + pad + "]";
  }
  if (v && typeof v === "object") {
    const e = Object.entries(v);
    if (key !== "solution" && e.length && e.every(([, x]) => x === null || typeof x !== "object"))
      return "{ " + e.map(([k, x]) => JSON.stringify(k) + ": " + JSON.stringify(x)).join(", ") + " }";
    return "{\n" + e.map(([k, x]) => pad + "  " + JSON.stringify(k) + ": " + ser(x, ind + 2, k)).join(",\n") + "\n" + pad + "}";
  }
  return JSON.stringify(v);
}

function fillExtras(c, dict) {
  const missing = [];
  c.nights.forEach((n, ni) => n.pages.forEach((p, pi) => {
    const taken = new Set([...Object.keys(p.words || {}), p.bonus && p.bonus.word]);
    const ex = { ...(p.extras || {}) };
    for (const w of Object.keys(ex)) if (taken.has(w)) delete ex[w];
    const pool = [...new Set([...WORDS, ...Object.keys(dict)])].filter(w => w.length >= 3 && canSpell(w, p.wheel) && !taken.has(w) && !ex[w]);
    // dictionary words first (already defined and reviewed), shorter and listed-common first
    const known = pool.filter(w => dict[w]).sort((a, b) => (WORDS.includes(b) - WORDS.includes(a)) || a.length - b.length || a.localeCompare(b));
    for (const w of known) { if (Object.keys(ex).length >= MAX_EXTRAS) break; ex[w] = { def: dict[w].def, pl: dict[w].pl }; }
    const need = pool.filter(w => !dict[w] && WORDS.includes(w));
    if (need.length && Object.keys(ex).length < MAX_EXTRAS) missing.push(`night ${ni + 1} page ${pi + 1} (${p.wheel}, ${Object.keys(ex).length} extras): ${need.join(" ")}`);
    p.extras = ex;
  }));
  return missing;
}

function writeCase(c, path, write) {
  const text = ser(c) + "\n";
  if (write) { writeFileSync(path, text); console.log(`Wrote ${path}`); }
  else console.log(`(dry run: add --write to save ${path})`);
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
const [cmd, ...args] = isMain ? process.argv.slice(2) : ["--none"];
const write = args.includes("--write");
const pos = args.filter(a => !a.startsWith("--"));

if (cmd === "anchors") {
  const len = +pos[0] || 7, n = +pos[1] || 30;
  const { used } = loadCases();
  const rows = WORDS.filter(w => w.length === len && !used.has(w))
    .map(a => ({ a, subs: WORDS.filter(w => w.length >= 4 && w !== a && canSpell(w, a)) }))
    .sort((x, y) => y.subs.length - x.subs.length).slice(0, n);
  for (const r of rows) console.log(`${r.a} ${r.subs.length}: ${r.subs.join(" ")}`);
} else if (cmd === "spell") {
  const { dict, used } = loadCases();
  for (const wh of pos.map(x => x.toUpperCase())) {
    const r = [...new Set([...WORDS, ...Object.keys(dict)])].filter(w => canSpell(w, wh)).sort((a, b) => b.length - a.length || a.localeCompare(b));
    console.log(`${wh} (${r.length}): ` + r.map(w => w + (used.has(w) ? "*" : "")).join(" "));
  }
  console.log("* = already a core or bonus word in a case: allowed only as an extra.");
} else if (cmd === "extras" && pos[0]) {
  const c = JSON.parse(readFileSync(pos[0], "utf8"));
  const { dict } = loadCases(c.id);
  const missing = fillExtras(c, dict);
  if (missing.length) { console.log("Common words with no def/pl yet (add them to the page's extras by hand if wanted):"); missing.forEach(m => console.log("  " + m)); }
  writeCase(c, pos[0], write);
} else if (cmd === "rare" && pos[0]) {
  const c = JSON.parse(readFileSync(pos[0], "utf8"));
  const found = new Map();
  for (const { word, loc } of rareWords(c)) found.set(word, [...(found.get(word) || []), loc]);
  if (!found.size) console.log("No rare story words.");
  for (const [w, locs] of [...found].sort((a, b) => a[0].localeCompare(b[0]))) console.log(`${w}  (${locs.join("; ")})`);
  console.log(`${found.size} rare word(s). Simplify each, add it to the glossary, or add it to tools/known-words.txt if it is plain B1.`);
} else if (cmd === "assemble" && pos[0]) {
  const dir = pos[0];
  const head = JSON.parse(readFileSync(join(dir, "case.json"), "utf8"));
  const nights = [];
  const glossary = {};
  const addGloss = (g, from) => {
    for (const [k, e] of Object.entries(g || {})) {
      const key = k.toLowerCase().trim().replace(/\s+/g, " ");
      if (glossary[key]) console.log(`Glossary word "${key}" given twice (${from}); keeping the first`);
      else glossary[key] = e;
    }
  };
  addGloss(head.glossary, "case.json");
  for (let i = 1; i <= 5; i++) {
    const f = join(dir, `night-${i}.json`);
    if (!existsSync(f)) { console.log(`Missing ${f}`); process.exit(1); }
    const n = JSON.parse(readFileSync(f, "utf8"));
    addGloss(n.glossary, `night ${i}`);
    delete n.glossary;
    nights.push(n);
  }
  const c = { id: head.id, title: head.title, suspects: head.suspects, solution: head.solution, nights };
  if (Object.keys(glossary).length) c.glossary = glossary;
  const { dict } = loadCases(c.id);
  const missing = fillExtras(c, dict);
  if (missing.length) { console.log("Common words with no def/pl yet:"); missing.forEach(m => console.log("  " + m)); }
  writeCase(c, join(casesDir, c.id + ".json"), write);
} else if (isMain) {
  console.log(readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1).filter(l => l.startsWith("//")).map(l => l.replace(/^\/\/ ?/, "")).join("\n"));
}
