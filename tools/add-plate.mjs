// Dev tool (plain Node). Joins a drawn picture into a case:
//   node tools/add-plate.mjs <id>
// Needs cases/<id>.plate.json and drafts/<id>/captions.json (an array of one {title, text} per night).
// It inserts a "plate" caption line after each night's "cliffhanger" in cases/<id>.json (text insert, so the
// file's own layout is kept) and sets "plate" on the case's entry in cases/index.json. Then run
// node tools/check-cases.mjs. Refuses to run twice on the same case.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const id = process.argv[2];
if (!id) { console.error("usage: node tools/add-plate.mjs <case id>"); process.exit(2); }
const indexPath = join(root, "cases", "index.json");
const index = JSON.parse(readFileSync(indexPath, "utf8"));
const entry = index.cases.find((e) => e.id === id);
const capPath = join(root, "drafts", id, "captions.json");
const platePath = join(root, "cases", `${id}.plate.json`);
if (!entry) { console.error(`no case "${id}" in cases/index.json`); process.exit(1); }
if (!existsSync(capPath) || !existsSync(platePath)) { console.error(`need drafts/${id}/captions.json and cases/${id}.plate.json`); process.exit(1); }
const caseFile = join(root, "cases", entry.file);
let raw = readFileSync(caseFile, "utf8");
if (raw.includes('"plate"') || entry.plate) { console.error(`${id} already has a picture or captions`); process.exit(1); }
const caps = JSON.parse(readFileSync(capPath, "utf8"));
let n = 0;
raw = raw.replace(/^([ \t]*"cliffhanger": .*,)$/gm, (line) => {
  const c = caps[n++];
  const indent = line.match(/^[ \t]*/)[0];
  return `${line}\n${indent}"plate": ${JSON.stringify({ title: c.title, text: c.text })},`;
});
if (n !== caps.length) { console.error(`case has ${n} nights but captions.json has ${caps.length}`); process.exit(1); }
JSON.parse(raw);
writeFileSync(caseFile, raw);
entry.plate = `${id}.plate.json`;
writeFileSync(indexPath, JSON.stringify(index, null, 2) + "\n");
console.log(`Added ${n} captions to ${entry.file} and set plate on the index entry. Now run: node tools/check-cases.mjs`);
