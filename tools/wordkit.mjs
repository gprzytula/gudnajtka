#!/usr/bin/env node
// Helpers for writing cases fast. Plain Node, no packages. Not part of the app.
//
//   node tools/wordkit.mjs anchors <len> [count]   wheel ideas: words of <len> letters with the most sub-words
//   node tools/wordkit.mjs spell <WHEEL> [...]      common words spellable from a wheel (* = already used as core/bonus)
//   node tools/wordkit.mjs extras <case.json> [--write]
//        fills each page's extras (up to 20) from the dictionary of every word already defined in
//        cases/*.json and tools/dict.json, keeps existing extras, and lists spellable common words that still need a def/pl
//   node tools/wordkit.mjs assemble <draftDir> [--write]
//        joins <draftDir>/case.json (id, title, suspects, solution, optional glossary) and night-1.json ... night-5.json
//        into cases/<id>.json in the house JSON style, then fills extras as above. A night file may carry a
//        "glossary" object of hard story words; all of them are merged into the case's top-level "glossary".
//   node tools/wordkit.mjs plan [--seed N] [--avg X] [--json]
//        proposes 15 wheels (anchor word scrambled, 4 blanks, bonus, alternatives) for one new case: all spellable,
//        within the night's length range, unused in existing cases, no anagram pairs on a page. New --seed = new set.
//        --json prints it as JSON: save it as drafts/<id>/wheels.json. Words in other drafts/*/ are excluded
//        too (pass --id <id> so a case's own draft is not excluded), so batch plans don't clash.
//        --only a,b,c avoids only the words of these cases and drafts: for a case in a group, name the other cases of
//        that group (the reuse rule does not compare different groups). Without it a big batch runs out of words.
//   node tools/wordkit.mjs names [--id <id>] [<draftDir>]
//        lists the suspect names already used by cases/*.json and drafts/*/case.json (other than --id). With a draftDir,
//        checks that draft's case.json suspects against them and reports repeated first names or surnames. `plan` prints
//        the taken-names list too. (Narrator and helper names are not in case.json: grep plan.md yourself.)
//   node tools/wordkit.mjs story <case.json | draftDir>
//        prints only the story text (no definitions/extras) for a read-through; draftDir = case.json + night-N.json
//   node tools/wordkit.mjs clash <dir> <dir> ...
//        lists core/bonus words used in more than one draft dir (reads wheels.json, night-N.json in each)
//   node tools/wordkit.mjs split <draftDir>
//        cuts drafts/<id>/plan.md into bible.md (everything before "# Night plans") and night-N.plan.md (one file per
//        night). Night agents then read only bible.md + their own night plan, not the other four nights.
//   node tools/wordkit.mjs brief <draftDir> <N>
//        prints everything a night agent needs in ONE call: the writing rules, case.json, bible.md, night-N.plan.md,
//        this night's wheels and a JSON template. Runs split first if needed. Saves the agent several read calls.
//   node tools/wordkit.mjs lint <draftDir> [N]
//        cheap mechanical checks of night-N.json (all nights, or only N) against wheels.json: JSON, wheels/blanks/bonus,
//        each blank once, bonus in its line and not in the text, intro length, def/ex/pl present, US spellings,
//        present tense in page texts. Run it before a night agent reports and before the review. Exit 1 on errors.
//   node tools/wordkit.mjs blind <case.json | draftDir> [--first]
//        prints every page text with the blanks hidden (length only; --first also shows the first letter, close to
//        real play where the wheel letters rule out synonyms) for a blind guess test (see fix-case/_brief-guess.md)
//   node tools/wordkit.mjs score <case.json | draftDir> <guesses.txt>
//        scores a guess file (lines "1.1 WORD WORD WORD WORD") against the real blanks, lists the weak pages
//   node tools/wordkit.mjs retext <case.json> <rewrite.json> [--write]
//        replaces page texts / bonus lines from { "1.1": { "text", "bonus" } }, keeping every blank, word and extra;
//        checks each blank is used once and no blank or bonus word leaks into the text. Writes nothing on error.
//        Optional whole-story keys: "title", "solution": "text",
//        "suspects": { "<id>": { "name", "line" } }, "nights": { "1": { "intro", "cliffhanger", "caption": { "title", "text" } } },
//        "glossary": { "word": { "type", "def", "pl" } } (added to the old one). Prints rare words and length problems of the result.
//   node tools/wordkit.mjs bones <case.json>...
//        what a retell must keep (suspect ids, blanks with meanings, pictures, old solution), without the old page texts
//   node tools/wordkit.mjs american <case.json> [--write]
//        British to American spelling in every English text (not Polish, not the puzzle words; those are only reported).
//   node tools/wordkit.mjs families <case.json> [--write]
//        word families: no page may list two words of one family (HELP/HELPS, WRITE/WRITER; see js/family.js).
//        Removes extras related to a core or bonus word, and among related extras keeps the base (shortest). Then, only if a
//        page has fewer than 3 extras or fewer than 8 words of 4+ letters in all (the word hunt needs 8), tops the extras up from
//        the dictionary, never adding a family member. Prints what it removed/added; core/bonus pairs are only reported (fix by hand).
//   node tools/wordkit.mjs rare <case.json>
//        lists story words that are neither common, glossed, nor part of the puzzle (the checker fails on these)
//
// Word list: tools/words.txt (common words, 3-7 letters). Add words to it when you find good ones.
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { rareWords, storyFields } from "./rare.mjs";
import { glossKeysIn } from "../js/gloss.js";
import { sameFamily } from "../js/family.js";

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
// "used" holds only words of the last REUSE_GAP-1 cases in cases/index.json: older core words may come back.
const REUSE_GAP = 10;   // keep in sync with tools/check-cases.mjs
function recentIds() {
  try {
    const ids = JSON.parse(readFileSync(join(casesDir, "index.json"), "utf8")).cases.map(e => e.id);
    return new Set(ids.slice(-(REUSE_GAP - 1)));
  } catch { return null; }
}
function loadCases(skipId) {
  const dict = {}, used = new Map(), recent = recentIds();
  for (const f of readdirSync(casesDir).filter(f => f.endsWith(".json") && f !== "index.json")) {
    let c;
    try { c = JSON.parse(readFileSync(join(casesDir, f), "utf8")); } catch { continue; }
    if (!c.nights) continue;
    const mine = c.id === skipId || (recent && !recent.has(c.id));
    c.nights.forEach((n, ni) => n.pages.forEach((p, pi) => {
      for (const [w, e] of Object.entries(p.words || {})) { if (!dict[w]) dict[w] = { def: e.def, pl: e.pl }; if (!mine) used.set(w, `${c.id} n${ni + 1}p${pi + 1}`); }
      if (p.bonus) { const b = p.bonus; if (!dict[b.word]) dict[b.word] = { def: b.def, pl: b.pl }; if (!mine) used.set(b.word, `${c.id} n${ni + 1}p${pi + 1}`); }
      for (const [w, e] of Object.entries(p.extras || {})) if (!dict[w] && e.def && e.pl) dict[w] = { def: e.def, pl: e.pl };
    }));
  }
  // tools/dict.json: shared definitions for common words no case has defined yet ({ WORD: { def, pl } })
  const df = join(root, "tools", "dict.json");
  if (existsSync(df)) {
    try { for (const [w, e] of Object.entries(JSON.parse(readFileSync(df, "utf8")))) if (!dict[w] && e.def && e.pl) dict[w] = { def: e.def, pl: e.pl }; }
    catch (e) { console.log("tools/dict.json is not valid JSON: " + e.message); }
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
  if (key === "plate" && v && typeof v === "object") return JSON.stringify(v);   // add-plate.mjs writes it compact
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
    const onPage = () => [...taken, ...Object.keys(ex)];
    const pool = [...new Set([...WORDS, ...Object.keys(dict)])].filter(w => w.length >= 3 && canSpell(w, p.wheel) && !taken.has(w) && !ex[w]
      && ![...taken].some(t => sameFamily(t, w)));
    // dictionary words first (already defined and reviewed), shorter and listed-common first
    const known = pool.filter(w => dict[w]).sort((a, b) => (WORDS.includes(b) - WORDS.includes(a)) || a.length - b.length || a.localeCompare(b));
    for (const w of known) { if (Object.keys(ex).length >= MAX_EXTRAS) break; if (onPage().some(t => sameFamily(t, w))) continue; ex[w] = { def: dict[w].def, pl: dict[w].pl }; }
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


// Rewrites only the "extras" blocks of a case file whose extras changed, in the style the file already uses
// (cases were written by different tools: entries on one line or spread over several). Everything else stays byte for byte.
function writeExtrasOnly(c, path, write) {
  const old = readFileSync(path, "utf8");
  const before = JSON.parse(old);
  const pages = [], oldPages = [];
  c.nights.forEach(n => n.pages.forEach(p => pages.push(p)));
  before.nights.forEach(n => n.pages.forEach(p => oldPages.push(p)));
  const multi = /"extras": \{\r?\n\s+"[A-Z]+": \{\r?\n/.test(old);
  const eol = old.includes("\r\n") ? "\r\n" : "\n";
  let out = "", pos = 0, i = 0, changed = 0;
  const re = /"extras": \{/g;
  let m;
  while ((m = re.exec(old))) {
    let d = 0, j = m.index + m[0].length - 1, inStr = false;
    for (; j < old.length; j++) {
      const ch = old[j];
      if (inStr) { if (ch === "\\") j++; else if (ch === '"') inStr = false; }
      else if (ch === '"') inStr = true;
      else if (ch === "{") d++;
      else if (ch === "}" && --d === 0) break;
    }
    const page = pages[i], was = oldPages[i];
    i++;
    re.lastIndex = j + 1;
    if (!page || JSON.stringify(page.extras || {}) === JSON.stringify(was.extras || {})) continue;
    const lineStart = old.lastIndexOf("\n", m.index) + 1, ind = old.slice(lineStart, m.index);
    const ents = Object.entries(page.extras || {});
    const body = ents.map(([w, e]) => multi
      ? ind + "  " + JSON.stringify(w) + ": {" + eol + Object.entries(e).map(([k, x]) => ind + "    " + JSON.stringify(k) + ": " + JSON.stringify(x)).join("," + eol) + eol + ind + "  }"
      : ind + "  " + JSON.stringify(w) + ": { " + Object.entries(e).map(([k, x]) => JSON.stringify(k) + ": " + JSON.stringify(x)).join(", ") + " }");
    out += old.slice(pos, m.index) + '"extras": ' + (ents.length ? "{" + eol + body.join("," + eol) + eol + ind + "}" : "{}");
    pos = j + 1; changed++;
  }
  if (i !== pages.length) { console.log(`${path}: found ${i} extras blocks for ${pages.length} pages; nothing written`); return; }
  out += old.slice(pos);
  const check = JSON.parse(out);   // must still parse, and only extras may differ
  check.nights.forEach((n, a) => n.pages.forEach((p, b) => { if (JSON.stringify(p.extras || {}) !== JSON.stringify(c.nights[a].pages[b].extras || {})) throw new Error("extras mismatch"); }));
  if (write) { writeFileSync(path, out); console.log(`Wrote ${path} (${changed} page(s) changed)`); }
  else console.log(`(dry run: add --write to save ${path}; ${changed} page(s) would change)`);
}

/* ---- plan ---- */
// Same table as DIFFICULTY in check-cases.mjs: [wheel size, min blank, max blank] per night.
const DIFFICULTY = [[6, 4, 6], [7, 4, 6], [7, 5, 7], [7, 5, 7], [7, 5, 7]];
const rngFrom = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const keyOf = (w) => [...w].sort().join("");
// SKATE/SKATER, CANDLE/CANDLES: too alike to sit on one page
const related = (a, b) => { const [x, y] = a.length <= b.length ? [a, b] : [b, a]; return (y.startsWith(x) && y.length - x.length <= 2) || sameFamily(a, b); };
const shuffled = (arr, rng) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function caseAvgs() {
  const out = [];
  for (const f of readdirSync(casesDir).filter(f => f.endsWith(".json") && f !== "index.json")) {
    let c; try { c = JSON.parse(readFileSync(join(casesDir, f), "utf8")); } catch { continue; }
    if (!c.nights) continue;
    let n = 0, len = 0;
    for (const nt of c.nights) for (const p of nt.pages) for (const w of Object.keys(p.words || {})) { n++; len += w.length; }
    if (n) out.push(len / n);
  }
  return out;
}

function planOnce(rng, used, anchorSubs, target) {
  const taken = new Set(), keys = new Set(), wheelKeys = new Set(), pages = [];
  for (let ni = 0; ni < 5; ni++) {
    const [size, minL, maxL] = DIFFICULTY[ni];
    for (let pi = 0; pi < 3; pi++) {
      const top = shuffled(anchorSubs[size], rng).slice(0, 200);
      let page = null, found = 0;
      for (const { a, subs } of top) {
        if (wheelKeys.has(keyOf(a))) continue;
        const pool = subs.filter(w => !used.has(w) && !taken.has(w) && !keys.has(keyOf(w)));
        const byKey = new Map();
        for (const w of shuffled(pool, rng)) if (!byKey.has(keyOf(w))) byKey.set(keyOf(w), w);
        const uniq = [...byKey.values()];
        const inRange = uniq.filter(w => w.length >= minL && w.length <= maxL);
        const atMax = inRange.filter(w => w.length === maxL);
        if (!atMax.length) continue;
        const blanks = [atMax[0]];
        const ks = new Set([keyOf(atMax[0])]);
        for (const w of inRange.map(w => [w, w.length + rng() * 0.6]).sort((x, y) => y[1] - x[1]).map(x => x[0])) {
          if (blanks.length >= 4) break;
          if (!ks.has(keyOf(w)) && !blanks.some(b => related(b, w))) { blanks.push(w); ks.add(keyOf(w)); }
        }
        if (blanks.length < 4) continue;
        const bpool = uniq.filter(w => w.length >= 4 && w.length <= 5 && !ks.has(keyOf(w)) && !blanks.some(b => related(b, w)));
        const bonus = bpool[0] || uniq.find(w => w.length >= 4 && !ks.has(keyOf(w)) && !blanks.some(b => related(b, w)));
        if (!bonus) continue;
        let wheel = a;
        for (let t = 0; t < 50 && (wheel === a || blanks.includes(wheel)); t++) wheel = shuffled([...a], rng).join("");
        if (wheel === a || blanks.includes(wheel)) continue;
        const cand = { night: ni + 1, page: pi + 1, wheel, anchor: a, blanks, bonus, range: [minL, maxL], pool: uniq, score: -Math.abs(blanks.reduce((t, w) => t + w.length, 0) / 4 - target) + rng() * 0.3 };
        // aim at the target length, not above it: long words are scarce and later cases need them
        if (!page || cand.score > page.score) page = cand;
        if (++found >= 12) break;
      }
      if (!page) return null;
      pages.push(page);
      for (const w of [...page.blanks, page.bonus]) { taken.add(w); keys.add(keyOf(w)); }
      wheelKeys.add(keyOf(page.anchor));
    }
  }
  const all = new Set(pages.flatMap(p => [...p.blanks, p.bonus]));
  for (const p of pages) {
    const pk = new Set([...p.blanks, p.bonus].map(keyOf));
    const mine = [...p.blanks, p.bonus];
    p.alt = p.pool.filter(w => !all.has(w) && w.length >= p.range[0] && w.length <= p.range[1] && !pk.has(keyOf(w)) && !mine.some(b => related(b, w)))
      .sort((a, b) => b.length - a.length).slice(0, 3);
    delete p.pool; delete p.score;
  }
  return pages;
}

function makePlan(seed, minAvg, selfId, only) {
  const { used } = loadCases();
  if (only) for (const [w, at] of used) if (!only.has(at.split(" ")[0])) used.delete(w);
  // words already planned in other drafts of this batch are taken too
  const dd = join(root, "drafts");
  if (existsSync(dd)) for (const d of readdirSync(dd)) {
    if (only && !only.has(d)) continue;
    if (d === selfId || !existsSync(join(dd, d, "wheels.json")) && !existsSync(join(dd, d, "night-1.json"))) continue;
    for (const w of wordsOfDir(join(dd, d))) if (!used.has(w)) used.set(w, "drafts/" + d);
  }
  const anchorSubs = {};
  for (const size of [6, 7]) anchorSubs[size] = WORDS.filter(w => w.length === size)
    .map(a => ({ a, subs: WORDS.filter(w => w.length >= 4 && w !== a && canSpell(w, a)).concat([a]) }))
    .filter(x => x.subs.length >= 8).sort((x, y) => y.subs.length - x.subs.length);
  const rng = rngFrom(seed);
  let best = null;
  for (let t = 0; t < 300; t++) {
    const pages = planOnce(rng, used, anchorSubs, minAvg + 0.05);
    if (!pages) continue;
    const core = pages.flatMap(p => p.blanks);
    const avg = core.reduce((s, w) => s + w.length, 0) / core.length;
    if (!best || (best.avg < minAvg && avg > best.avg)) best = { pages, avg };
    if (avg >= minAvg) break;
  }
  return best;
}

/* ---- story ---- */
function readDraft(path) {
  if (!existsSync(path)) { console.log(`Not found: ${path}`); process.exit(1); }
  if (!path.endsWith(".json")) {
    const c = JSON.parse(readFileSync(join(path, "case.json"), "utf8"));
    c.nights = [];
    for (let i = 1; i <= 5; i++) { const f = join(path, `night-${i}.json`); if (existsSync(f)) c.nights.push(JSON.parse(readFileSync(f, "utf8"))); }
    return c;
  }
  return JSON.parse(readFileSync(path, "utf8"));
}
function storyText(c) {
  const L = [c.title || c.id, "", "SUSPECTS"];
  for (const s of c.suspects || []) L.push(`${s.name}: ${s.line}`);
  (c.nights || []).forEach((n, i) => {
    L.push("", `== NIGHT ${i + 1} ==`, `Intro: ${n.intro}`);
    (n.pages || []).forEach((p, j) => {
      L.push(`P${j + 1}: ${p.text}`);
      if (p.bonus) L.push(`  bonus ${p.bonus.word}: ${p.bonus.line}`);
    });
    L.push(`Cliffhanger: ${n.cliffhanger}`);
    if (n.plate) L.push(`Caption "${n.plate.title}": ${n.plate.text}`);
  });
  if (c.solution) L.push("", `== SOLUTION (${c.solution.suspect}) ==`, c.solution.text);
  return L.join("\n");
}

/* ---- american ---- */
// Spelling only. Words that differ (torch, biscuit) depend on the sentence, so the retell step handles them.
const US = [
  [/(col|fav|hon|neighb|harb|flav|rum|hum|lab|od|parl|arm|vap|behavi)our/gi, "$1or"],
  [/\bgrey/gi, (m) => m.slice(0, 2) + (m[2] === "E" ? "A" : "a") + m[3]],
  [/\b(theat|cent|lit|fib|(?:kilo|centi|milli)?met)re(s?)\b/gi, "$1er$2"],
  [/\b(travel|cancel|label|model|signal|marvel|quarrel|tunnel)l(ed|ing|ers?)\b/gi, "$1$2"],
  [/\b(apolog|organ|real|recogn|memor|critic|special|emphas|final|author|minim|maxim)is(e|es|ed|ing|ation|ations)\b/gi, "$1iz$2"],
  [/\blorry\b/g, "truck"], [/\blorries\b/g, "trucks"], [/\btrousers\b/g, "pants"],
  [/\bjewellery\b/gi, "jewelry"], [/\btyre/g, "tire"], [/\bTyre/g, "Tire"], [/\bcosy\b/g, "cozy"], [/\bCosy\b/g, "Cozy"],
  [/\bmould/g, "mold"], [/\bMould/g, "Mold"], [/\bplough/g, "plow"], [/\bcheque/g, "check"], [/\bpyjamas/g, "pajamas"],
  [/\bdraught/g, "draft"], [/\bkerb/g, "curb"], [/\bwhilst\b/g, "while"], [/\bwoollen/g, "woolen"], [/\bcatalogue/g, "catalog"],
  [/\bprogramme/g, "program"], [/\bmum\b/g, "mom"], [/\bMum\b/g, "Mom"], [/\byoghurt/g, "yogurt"], [/\b(def|off)ence/gi, "$1ense"],
];
const american = (t) => t.split(/(\{[A-Z]+\})/).map((p) => p[0] === "{" ? p : US.reduce((x, [a, b]) => x.replace(a, b), p)).join("");   // blanks stay

/* ---- clash ---- */
const readJsonSafe = (f) => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return {}; } };
function wordsOfDir(dir) {
  const out = new Set();
  const wf = join(dir, "wheels.json");
  if (existsSync(wf)) for (const p of readJsonSafe(wf).pages || []) for (const w of [...p.blanks, p.bonus]) out.add(w);
  for (let i = 1; i <= 5; i++) {
    const f = join(dir, `night-${i}.json`);
    if (!existsSync(f)) continue;
    for (const p of readJsonSafe(f).pages || []) { for (const w of Object.keys(p.words || {})) out.add(w); if (p.bonus) out.add(p.bonus.word); }
  }
  return out;
}


/* ---- names ---- */
const TITLES = new Set(["mr", "mrs", "ms", "miss", "dr", "captain", "pastor", "old", "the"]);
function nameTokens(full) { return String(full).split(/[\s.]+/).filter(t => t && !TITLES.has(t.toLowerCase())); }
function takenNames(excludeId) {
  const taken = new Map(); // lowercase token -> "Full Name (source)"
  const add = (suspects, src) => { for (const sp of suspects || []) for (const t of nameTokens(sp.name)) { const k = t.toLowerCase(); if (!taken.has(k)) taken.set(k, sp.name + " (" + src + ")"); } };
  for (const f of readdirSync(casesDir)) {
    if (!f.endsWith(".json") || f === "index.json" || f === excludeId + ".json") continue;
    try { add(JSON.parse(readFileSync(join(casesDir, f), "utf8")).suspects, "cases/" + f); } catch {}
  }
  const dd = join(root, "drafts");
  if (existsSync(dd)) for (const d of readdirSync(dd)) {
    if (d === excludeId || !existsSync(join(dd, d, "case.json"))) continue;
    try { add(JSON.parse(readFileSync(join(dd, d, "case.json"), "utf8")).suspects, "drafts/" + d); } catch {}
  }
  return taken;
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
  writeExtrasOnly(c, pos[0], write);
} else if (cmd === "families" && pos[0]) {
  const c = JSON.parse(readFileSync(pos[0], "utf8"));
  const { dict } = loadCases(c.id);
  let removed = 0, added = 0, pairs = 0;
  c.nights.forEach((n, ni) => n.pages.forEach((p, pi) => {
    const at = `${c.id} ${ni + 1}.${pi + 1}`;
    const fixed = [...Object.keys(p.words || {}), ...(p.bonus ? [p.bonus.word] : [])];
    for (let a = 0; a < fixed.length; a++) for (let b = a + 1; b < fixed.length; b++)
      if (sameFamily(fixed[a], fixed[b])) { pairs++; console.log(`${at}  CORE/BONUS PAIR (fix by hand): ${fixed[a]} ${fixed[b]}`); }
    const ex = p.extras || {};
    const kept = {};
    for (const w of Object.keys(ex).sort((x, y) => x.length - y.length || x.localeCompare(y))) {
      const clash = fixed.find(t => t === w || sameFamily(t, w)) || Object.keys(kept).find(t => sameFamily(t, w));
      if (clash) { removed++; console.log(`${at}  - ${w} (related to ${clash})`); } else kept[w] = ex[w];
    }
    // keep the original order of the surviving extras
    const out = {};
    for (const w of Object.keys(ex)) if (kept[w]) out[w] = ex[w];
    const fours = () => [...fixed, ...Object.keys(out)].filter(w => w.length >= 4).length;
    if (Object.keys(out).length < 3 || fours() < 8) {
      const taken = new Set(fixed);
      const pool = Object.keys(dict).filter(w => w.length >= 3 && canSpell(w, p.wheel) && !taken.has(w) && !out[w])
        .sort((a, b) => ((b.length >= 4) - (a.length >= 4)) || (WORDS.includes(b) - WORDS.includes(a)) || a.length - b.length || a.localeCompare(b));
      for (const w of pool) {
        if (Object.keys(out).length >= 3 && fours() >= 8) break;
        if (fixed.some(t => sameFamily(t, w))) continue;
        const rel = Object.keys(out).filter(t => sameFamily(t, w));
        if (rel.length) {   // a 4+ letter word may replace its 3-letter base (LOW -> LOWER) when the page is short
          if (w.length < 4 || fours() >= 8 || rel.some(t => t.length >= 4)) continue;
          for (const t of rel) { delete out[t]; console.log(`${at}  - ${t} (replaced by ${w})`); }
        }
        if (Object.keys(out).length >= MAX_EXTRAS) {   // full: a 4+ letter word replaces a 3-letter one
          const short = Object.keys(out).filter(x => x.length < 4).pop();
          if (w.length < 4 || !short) continue;
          delete out[short]; console.log(`${at}  - ${short} (room for a longer word)`);
        }
        out[w] = { def: dict[w].def, pl: dict[w].pl }; added++;
        console.log(`${at}  + ${w}`);
      }
      if (Object.keys(out).length < 3 || fours() < 8) console.log(`${at}  still short: ${Object.keys(out).length} extras, ${fours()} words of 4+ letters`);
    }
    p.extras = out;
  }));
  console.log(`${c.id}: removed ${removed} extra(s), added ${added}, core/bonus pairs left: ${pairs}`);
  writeExtrasOnly(c, pos[0], write);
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
} else if (cmd === "plan") {
  const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
  const seed = +(opt("--seed") ?? 1);
  const avgs = caseAvgs();
  const minAvg = opt("--avg") !== undefined ? +opt("--avg") : (avgs.length ? Math.max(...avgs) : 0);
  const best = makePlan(seed, minAvg, opt("--id"), opt("--only") !== undefined ? new Set(opt("--only").split(",")) : null);
  if (!best) { console.log("No plan found; try another --seed."); process.exit(1); }
  const avg = +best.avg.toFixed(2);
  if (args.includes("--json")) {
    const rows = best.pages.map(({ night, page, wheel, blanks, bonus, alt }) => "  " + JSON.stringify({ night, page, wheel, blanks, bonus, alt }));
    console.log(`{ "seed": ${seed}, "avg": ${avg}, "pages": [\n${rows.join(",\n")}\n] }`);
  } else {
    console.log(`plan seed ${seed}: avg core length ${avg} (target ${minAvg.toFixed(2)}${avg >= minAvg ? ", met" : ", NOT met: try another --seed or lower --avg"})`);
    for (const p of best.pages) console.log(`N${p.night} P${p.page}  wheel ${p.wheel}  blanks: ${p.blanks.join(" ")}  bonus: ${p.bonus}  [alt: ${p.alt.join(" ")}]`);
    console.log("Wheel = scrambled anchor word. --json output goes to drafts/<id>/wheels.json.");
    const tk = [...takenNames(opt("--id")).keys()].sort();
    console.log("Suspect names already used (do not reuse): " + tk.join(", "));
  }
} else if (cmd === "names") {
  const i = args.indexOf("--id");
  const dir = pos[0];
  const own = i >= 0 ? args[i + 1] : (dir ? resolve(dir).split(/[\\/]/).pop() : undefined);
  const taken = takenNames(own);
  if (!dir) { console.log([...taken.keys()].sort().join(", ")); }
  else {
    const c = JSON.parse(readFileSync(join(dir, "case.json"), "utf8"));
    let bad = 0;
    for (const sp of c.suspects || []) for (const t of nameTokens(sp.name)) { const hit = taken.get(t.toLowerCase()); if (hit) { bad++; console.log(sp.name + ": '" + t + "' is already used by " + hit); } }
    console.log(bad ? bad + " name clash(es)." : "No name clashes.");
    process.exitCode = bad ? 1 : 0;
  }
} else if (cmd === "split" && pos[0]) {
  const plan = readFileSync(join(pos[0], "plan.md"), "utf8");
  const i = plan.search(/^# Night plans/m);
  if (i < 0) { console.log('plan.md has no "# Night plans" heading'); process.exitCode = 1; }
  else {
    writeFileSync(join(pos[0], "bible.md"), plan.slice(0, i).trimEnd() + "\n");
    const parts = plan.slice(i).split(/^(?=## Night \d)/m).slice(1);
    for (const p of parts) { const n = p.match(/^## Night (\d)/)[1]; writeFileSync(join(pos[0], `night-${n}.plan.md`), p.trimEnd() + "\n"); }
    console.log(`bible.md + ${parts.length} night plan file(s) written in ${pos[0]}`);
  }
} else if (cmd === "brief" && pos[0] && pos[1]) {
  const dir = pos[0], n = pos[1];
  if (!existsSync(join(dir, "bible.md")) || !existsSync(join(dir, `night-${n}.plan.md`))) {
    const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), "split", dir], { encoding: "utf8" }); process.stderr.write(r.stdout);
  }
  const rd = (f) => readFileSync(f, "utf8").trim();
  const wf = join(dir, "wheels.json");
  const wheels = existsSync(wf) ? JSON.parse(readFileSync(wf, "utf8")).pages.filter(x => String(x.night) === n) : [];
  const tpl = { intro: "80-120 words, second person, present tense", cliffhanger: "one short gentle sentence, present tense",
    pages: [{ wheel: "WHEEL", text: "Past-tense logbook text with {BLANK1} {BLANK2} {BLANK3} {BLANK4}.",
      words: { BLANK1: { type: "noun", def: "simple B1 meaning", ex: "a new natural sentence", pl: "polskie tłumaczenie" } },
      bonus: { word: "BONUS", line: "one short past-tense sentence containing BONUS", type: "noun", def: "...", ex: "...", pl: "..." }, extras: {} }],
    glossary: { "hardword": { type: "noun", def: "simple B1 meaning", pl: "polskie tłumaczenie" } } };
  console.log("=== WRITING RULES (docs/WRITING-CASES.md) ===\n" + rd(join(root, "docs", "WRITING-CASES.md")));
  console.log("\n=== case.json ===\n" + rd(join(dir, "case.json")));
  console.log("\n=== STORY BIBLE ===\n" + rd(join(dir, "bible.md")));
  console.log("\n=== NIGHT PLAN ===\n" + rd(join(dir, `night-${n}.plan.md`)));
  console.log("\n=== WHEELS FOR THIS NIGHT (use exactly) ===\n" + wheels.map(w => JSON.stringify(w)).join("\n"));
  console.log("\n=== JSON TEMPLATE (3 pages; omit glossary if empty; leave extras {}) ===\n" + JSON.stringify(tpl, null, 1));
} else if (cmd === "lint" && pos[0]) {
  const dir = pos[0], only = pos[1];
  const wf = join(dir, "wheels.json");
  const wheels = existsSync(wf) ? JSON.parse(readFileSync(wf, "utf8")).pages : [];
  const US = /\b(tire|tires|color|colors|colored|gray|center|centers|neighbor|neighbors|favorite|honor|theater|harbor|flavor|labor|mom|realize|organize|apologize|program|check|cozy|pajamas|aluminum|curb|jewelry|mold|plow|skeptical|travelling|traveled|gotten)\b/gi;
  const PRES = /\b(comes|sees|is|are|has|hangs|sits|lies|stands|looks|smells|feels|says|tells|takes|gives|goes|holds|sign|signs|see|find|finds)\b/g;
  let errs = 0, warns = 0;
  const E = (m) => { errs++; console.log("ERROR " + m); }, W = (m) => { warns++; console.log("warn  " + m); };
  for (let n = 1; n <= 5; n++) {
    if (only && String(n) !== only) continue;
    const f = join(dir, `night-${n}.json`);
    if (!existsSync(f)) { if (only) E(`night-${n}.json missing`); continue; }
    let d; try { d = JSON.parse(readFileSync(f, "utf8")); } catch (e) { E(`night ${n}: invalid JSON (${e.message})`); continue; }
    const iw = String(d.intro || "").trim().split(/\s+/).length;
    if (iw < 80 || iw > 120) E(`night ${n} intro is ${iw} words (80-120)`);
    if (!d.cliffhanger) E(`night ${n} has no cliffhanger`);
    if ((d.pages || []).length !== 3) E(`night ${n} needs 3 pages`);
    (d.pages || []).forEach((p, i) => {
      const at = `night ${n} page ${i + 1}`, plan = wheels.find(x => x.night === n && x.page === i + 1);
      if (plan) {
        if (p.wheel !== plan.wheel) E(`${at} wheel ${p.wheel} != planned ${plan.wheel}`);
        if ([...Object.keys(p.words || {})].sort().join() !== [...plan.blanks].sort().join()) E(`${at} blanks differ from wheels.json`);
        if (p.bonus?.word !== plan.bonus) W(`${at} bonus ${p.bonus?.word} != planned ${plan.bonus} (update wheels.json if intended)`);
      }
      const text = String(p.text || "");
      for (const b of Object.keys(p.words || {})) {
        const c = text.split("{" + b + "}").length - 1;
        if (c !== 1) E(`${at} {${b}} appears ${c} times`);
        const w = (p.words[b] || {}); for (const k of ["type", "def", "ex", "pl"]) if (!w[k]) E(`${at} ${b} has no ${k}`);
        const bare = text.replace(/\{[A-Z]+\}/g, " ");
        if (new RegExp("\\b" + b + "\\b", "i").test(bare)) E(`${at} blank word ${b} also appears as plain text`);
      }
      const bw = p.bonus?.word;
      if (!bw) E(`${at} has no bonus`);
      else {
        if (!new RegExp("\\b" + bw + "\\b", "i").test(p.bonus.line || "")) E(`${at} bonus line does not contain ${bw}`);
        if (new RegExp("\\b" + bw + "\\b", "i").test(text)) E(`${at} bonus word ${bw} appears in the page text`);
        const wc = count(p.wheel || ""), bc = count(bw);
        if (Object.keys(bc).some(k => (bc[k] || 0) > (wc[k] || 0))) E(`${at} bonus ${bw} is not spellable from wheel ${p.wheel}`);
        for (const k of ["type", "def", "ex", "pl", "line"]) if (!p.bonus[k]) E(`${at} bonus has no ${k}`);
      }
      const listed = [...Object.keys(p.words || {}), ...(bw ? [bw] : [])];
      for (let a = 0; a < listed.length; a++) for (let b = a + 1; b < listed.length; b++)
        if (sameFamily(listed[a], listed[b])) E(`${at} ${listed[a]} and ${listed[b]} are the same word family: pick another word`);
      const all = [text, p.bonus?.line || ""].join(" ");
      for (const m of all.matchAll(US)) W(`${at} US spelling? "${m[0]}"`);
      const bare = text.replace(/"[^"]*"|“[^”]*”/g, "");
      const pres = [...bare.matchAll(PRES)].map(m => m[0]);
      if (pres.length) W(`${at} present tense? ${[...new Set(pres)].join(", ")}`);
    });
    for (const k of Object.keys(d.glossary || {})) {
      const blanks = (d.pages || []).flatMap(p => [...Object.keys(p.words || {}), p.bonus?.word || ""]).map(x => x.toLowerCase());
      if (blanks.includes(k.toLowerCase())) E(`night ${n} glossary "${k}" is a core/bonus word`);
    }
  }
  console.log(`lint: ${errs} error(s), ${warns} warning(s)`);
  process.exitCode = errs ? 1 : 0;
} else if (cmd === "blind" && pos[0]) {
  // Page texts with every blank hidden (only its length shown), for a blind guess test.
  const c = readDraft(pos[0]);
  (c.nights || []).forEach((n, ni) => (n.pages || []).forEach((p, pi) => {
    let k = 0;
    const t = p.text.replace(/\{([A-Z]+)\}/g, (_, w) => `[${"abcd"[k++] || "?"}: ${w.length} letters${args.includes("--first") ? ", starts with " + w[0] : ""}]`);
    console.log(`${ni + 1}.${pi + 1}: ${t}\n`);
  }));
  console.log("Answer format, one line per page, guesses in order a b c d (use ? if you have no idea):\n1.1 WORD WORD WORD WORD");
} else if (cmd === "score" && pos[0] && pos[1]) {
  // Scores a blind guess file (lines "1.1 WORD WORD WORD WORD") against the case blanks.
  const c = readDraft(pos[0]);
  const guesses = new Map(readFileSync(pos[1], "utf8").split(/\r?\n/).map(l => l.trim().split(/\s+/)).filter(a => /^\d+\.\d+$/.test(a[0])).map(a => [a[0], a.slice(1).map(w => w.toUpperCase())]));
  let hit = 0, all = 0; const weak = [];
  (c.nights || []).forEach((n, ni) => (n.pages || []).forEach((p, pi) => {
    const key = `${ni + 1}.${pi + 1}`, real = [...p.text.matchAll(/\{([A-Z]+)\}/g)].map(m => m[1]), g = guesses.get(key) || [];
    const ok = real.filter((w, i) => g[i] === w).length;
    hit += ok; all += real.length;
    const miss = real.map((w, i) => g[i] === w ? null : `${w} (guessed ${g[i] || "-"})`).filter(Boolean);
    console.log(`${key}  ${ok}/${real.length}${miss.length ? "  missed: " + miss.join(", ") : ""}`);
    if (ok < real.length - 1) weak.push(key);
  }));
  console.log(`\nTotal ${hit}/${all} (${Math.round(100 * hit / (all || 1))}%). Pages with 2+ misses: ${weak.join(" ") || "none"}`);
} else if (cmd === "retext" && pos[0] && pos[1]) {
  // Replaces page texts (and optionally bonus lines) of a case from { "1.1": { "text": "...", "bonus": "..." } }.
  // Blanks, wheels, words and extras stay exactly as they are. Nothing is written if any page fails.
  const c = JSON.parse(readFileSync(pos[0], "utf8"));
  const rw = JSON.parse(readFileSync(pos[1], "utf8"));
  let errs = 0; const err = (k, m) => { errs++; console.log(`ERROR ${k}: ${m}`); };
  const { title, solution, suspects = {}, nights = {}, glossary = {}, ...pages } = rw;
  const wc = (t) => t.trim().split(/\s+/).length;
  if (title) c.title = title;
  if (solution) c.solution.text = solution;
  for (const [id, v] of Object.entries(suspects)) {
    const s = c.suspects.find((x) => x.id === id);
    if (!s) { err(id, "no such suspect id"); continue; }
    if (v.name) s.name = v.name;
    if (v.line) s.line = v.line;
  }
  for (const [k, v] of Object.entries(nights)) {
    const n = c.nights[k - 1];
    if (!n) { err("night " + k, "no such night"); continue; }
    if (v.intro) { n.intro = v.intro; const w = wc(v.intro); if (w < 80 || w > 120) err("night " + k, `intro has ${w} words, expected 80-120`); }
    if (v.cliffhanger) n.cliffhanger = v.cliffhanger;
    if (v.caption && n.plate) { Object.assign(n.plate, v.caption); const w = wc(n.plate.text); if (w < 25 || w > 80) err("night " + k, `caption has ${w} words, expected 40-70`); }
  }
  c.glossary = { ...c.glossary, ...glossary };
  // With a full retell ("nights" given), drop glossary words the new story no longer uses.
  c._drop = Object.keys(nights).length > 0;
  for (const [k, v] of Object.entries(pages)) {
    const [ni, pi] = k.split(".").map(x => +x - 1), p = c.nights?.[ni]?.pages?.[pi];
    if (!p) { err(k, "no such page"); continue; }
    const blanks = Object.keys(p.words);
    if (v.text != null) {
      const inText = [...v.text.matchAll(/\{([A-Z]+)\}/g)].map(m => m[1]);
      for (const b of blanks) if (inText.filter(w => w === b).length !== 1) err(k, `{${b}} must appear exactly once`);
      for (const w of inText) if (!blanks.includes(w)) err(k, `{${w}} is not a blank of this page`);
      const plain = v.text.replace(/\{[A-Z]+\}/g, " ");
      for (const w of [...blanks, p.bonus.word]) if (new RegExp(`\\b${w}\\b`, "i").test(plain)) err(k, `${w} must not appear outside its blank`);
      if (!errs) p.text = v.text;
    }
    // "words": { "OLIVE": { "type", "def", "ex", "pl" } }: new meaning of a blank or the bonus word
    for (const [w, d] of Object.entries(v.words || {})) {
      const o = p.words[w] || (p.bonus.word === w ? p.bonus : null);
      if (o) Object.assign(o, d); else err(k, `${w} is not a word of this page`);
    }
    if (v.bonus != null) {
      if (!new RegExp(`\\b${p.bonus.word}\\b`, "i").test(v.bonus)) err(k, `bonus line must contain ${p.bonus.word}`);
      else p.bonus.line = v.bonus;
    }
  }
  if (c._drop) { 
    // the same rules as check-cases: used in the story, and not a puzzle word
    const used = glossKeysIn(storyFields(c).map((f) => f.text).join("\n"), c.glossary);
    const puzzle = new Set(c.nights.flatMap((n) => n.pages.flatMap((p) => [...Object.keys(p.words), p.bonus.word])).map((w) => w.toLowerCase()));
    for (const k of Object.keys(c.glossary)) if (!new Set(used).has(k) || puzzle.has(k)) delete c.glossary[k];
  }
  delete c._drop;
  const rare = [...new Set(rareWords(c).map((r) => `${r.word} (${r.loc})`))];
  if (rare.length) console.log("Rare words, simplify or add to glossary:\n  " + rare.join("\n  "));
  if (errs) { console.log(`retext: ${errs} error(s), nothing written`); process.exitCode = 1; }
  else writeCase(c, pos[0], write);
} else if (cmd === "bones" && pos.length) {
  // What a retell must keep: ids, culprit, blanks with meanings, pictures. Not the old page texts.
  for (const f of pos) {
    const c = readDraft(f);
    console.log(`\n### ${c.id}: ${c.title}\n` + c.suspects.map((x) => `${x.id}${x.id === c.solution.suspect ? "*" : ""} = ${x.name}: ${x.line}`).join("\n"));
    console.log("SOLUTION " + c.solution.text);
    c.nights.forEach((n, i) => {
      n.pages.forEach((p, j) => console.log(`${i + 1}.${j + 1} ` + Object.entries(p.words).map(([w, o]) => `${w} (${o.type?.slice(0, 4)}: ${o.def})`).join(" ") + ` *${p.bonus.word}`));
      if (n.plate) console.log(`   PICTURE ${n.plate.text}`);
    });
  }
} else if (cmd === "american" && pos[0]) {
  const c = JSON.parse(readFileSync(pos[0], "utf8"));
  let n = 0;
  const walk = (o) => {
    for (const k of Object.keys(o)) {
      if (/^[A-Z]{3,}$/.test(k) && american(k) !== k) console.log(`puzzle word ${k}: change by hand`);
      if (k === "pl" || k === "id" || k === "wheel" || k === "word") continue;
      if (typeof o[k] === "string") { const t = american(o[k]); if (t !== o[k]) { o[k] = t; n++; } }
      else if (o[k] && typeof o[k] === "object") walk(o[k]);
    }
  };
  walk(c);
  console.log(`${n} text(s) changed`);
  writeCase(c, pos[0], write);
} else if (cmd === "story" && pos[0]) {
  console.log(storyText(readDraft(pos[0])));
} else if (cmd === "clash" && pos.length) {
  const seen = new Map();
  for (const d of pos) for (const w of wordsOfDir(d)) seen.set(w, [...(seen.get(w) || []), d]);
  const bad = [...seen].filter(([, ds]) => ds.length > 1).sort((a, b) => a[0].localeCompare(b[0]));
  for (const [w, ds] of bad) console.log(`${w}: ${ds.join(", ")}`);
  console.log(bad.length ? `${bad.length} clash(es).` : "No clashes across the given drafts.");
} else if (isMain) {
  console.log(readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1).join("\n").split(/\n(?!\/\/)/)[0].split("\n").map(l => l.replace(/^\/\/ ?/, "")).join("\n"));
}
