#!/usr/bin/env node
// Keeps data/also-words.txt up to date: ordinary words that the app answers softly with "Also a word"
// when a page does not list them. Plain Node, no packages.
// Usage: node tools/also.mjs   adds the 3-7 letter words of tools/words.txt and tools/known-words.txt.
// Words added to data/also-words.txt by hand stay there. check-cases.mjs fails when the file is out of date.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { knownWords } from "./rare.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const ALSO_PATH = join(root, "data", "also-words.txt");

// Entries of the two lists that are not words to teach: names, sounds, and short forms without their apostrophe.
const SKIP = new Set((
  "abraham hale hobday lila prosser pym tess hmm shh oms mrs " +
  "dont doesnt didnt cant couldnt wont wouldnt isnt arent wasnt werent hasnt havent hadnt ive youre youve youd youll " +
  "hes shes theyre theyve theyd theyll weve thats theres heres whats whos oclock"
).split(" "));

const read = (path) => readFileSync(path, "utf8").toLowerCase().split(/\s+/).filter(Boolean);

/** The words data/also-words.txt holds now. */
export const alsoWords = () => (existsSync(ALSO_PATH) ? read(ALSO_PATH) : []);
export const isSkipped = (w) => SKIP.has(w);

/** Words of the two lists that data/also-words.txt should hold but does not. */
export function missingAlso(have = new Set(alsoWords())) {
  const all = new Set([...read(join(root, "tools", "words.txt")), ...knownWords()]);
  return [...all].filter((w) => /^[a-z]{3,7}$/.test(w) && !SKIP.has(w) && !have.has(w));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const have = alsoWords(), add = missingAlso(new Set(have));
  const all = [...new Set([...have, ...add])].sort();
  writeFileSync(ALSO_PATH, all.join("\n") + "\n");
  console.log(`${add.length} word(s) added, ${all.length} in data/also-words.txt.`);
}
