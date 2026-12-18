---
name: write-case
description: Write one or more new Gudnajtka mystery cases (cases/<id>.json) quickly - plan, write nights in parallel, assemble, check, release. Use when the user asks for a new case/story, more content, or a batch of cases.
---

# Writing Gudnajtka cases fast

The rules live in `docs/WRITING-CASES.md` (story, language, schema, wheels, difficulty, review checklist). Read it first, every time. This skill is the fast **workflow**. The slow way (one agent writing a whole 50 KB case in one go) took about 18 minutes per case. This way splits the work so the long parts run in parallel and the extras come from a shared dictionary.

Tools (plain Node, no packages):
- `node tools/wordkit.mjs anchors 7 30`: wheel ideas (7-letter words with the most sub-words; already used core words are left out). Use `anchors 6` for night 1.
- `node tools/wordkit.mjs spell WHEEL ...`: every common word a wheel can spell. `*` marks words already used as core/bonus in a case (only allowed as extras).
- `node tools/wordkit.mjs assemble drafts/<id> --write`: joins the draft parts into `cases/<id>.json` in the house JSON style, and fills every page's extras (up to 20) from the dictionary of all words already defined in earlier cases. It lists common spellable words that still have no definition.
- `node tools/wordkit.mjs extras cases/<id>.json --write`: re-fill extras for a finished case.
- `node tools/check-cases.mjs`: the validator (also runs in CI). `node --test tests/*.test.mjs`: unit tests.
- `tools/words.txt`: the common-word list. Add good words to it as you find them.

Drafts go in `drafts/<id>/` (git-ignored, never deployed).

## Step 1: plan (you, the main agent, about 5 minutes per case)

1. Pick a setting not used yet (see `cases/index.json`; ideas: night train, greenhouse, museum, ferry, observatory, bakery, theatre, canal boat, mountain hut, orchard). Gentle stakes, nobody hurt, a kind or proud reason.
2. Pick 15 wheels with `wordkit anchors` / `spell`: night 1 = 6 letters, nights 2-5 = 7 letters. For each page choose 4 blanks (night 1: 4-6 letters, night 2: 4-6, nights 3-5: 5-7; one blank per page at the maximum length) and 1 bonus (4+ letters). No `*` words. Aim for an average core length at or above the previous case (the checker prints it).
3. Write `drafts/<id>/case.json`: `{ "id", "title", "suspects": [4 x { id, name, line }], "solution": { "suspect", "text" } }`, all in plain B1 English.
4. Write `drafts/<id>/plan.md`: for each night, the 3 pages with wheel, 4 blanks, bonus word, and **the exact clue facts each page or bonus line must state**. Every fact in `solution.text` must be assigned to a page, intro or cliffhanger before night 5. Note who is cleared where.

For a batch, plan all cases first (in parallel planning agents if there are many). Then check that no core/bonus word is planned twice across the batch before writing.

## Step 2: write the 5 nights in parallel (Sonnet subagents)

Spawn 5 general-purpose agents with `model: "sonnet"` at once, one per night (for a batch, run one case's 5 nights at a time, or several cases as long as each agent gets a single night). Each brief contains:
- the path to `docs/WRITING-CASES.md` (read it), `drafts/<id>/case.json` and `drafts/<id>/plan.md`;
- "Write ONLY `drafts/<id>/night-N.json`: one night object `{ intro, cliffhanger, pages: [3 x { wheel, text, words, bonus, extras: {} }] }`. Use exactly the planned wheels, blanks and bonus, and state every clue fact the plan gives for this night. Leave `extras` empty (a script fills them)."
- Language: plain modern B1 English, short sentences, no idioms or old-fashioned phrasing; intro 80-120 words, second person; cliffhanger one short gentle sentence; page text 2-5 sentences with the 4 `{BLANK}`s. British spelling.
- Each blank and the bonus: `type`, `def` (simple B1), `ex` (one natural sentence), `pl` (accurate Polish with diacritics). Bonus also needs `line` (a clue or colour line).
- Hard story words: if you use a word a B1 learner may not know (a job, an object, a place word), add it to a `"glossary"` object in your night file: `{ "surveyor": { "type": "noun", "def": "simple B1 meaning", "pl": "accurate Polish", "ex": "optional example" } }`, lowercase key, singular form. Better still, use a simpler word when the hard one is only decoration. Do not gloss wheel words (blanks, bonus).
- "Report any Polish you are unsure of. Do not edit other files, do not commit."

## Step 3: assemble and check (you)

1. `node tools/wordkit.mjs assemble drafts/<id> --write`
2. For pages with few extras, add definitions for common words it lists (short B1 `def` + Polish `pl`) to that page's `extras` by hand, then run `extras ... --write` again.
3. `node tools/wordkit.mjs rare cases/<id>.json` lists story words that are not common B1 and not glossed; simplify them in the text or add them to the case `glossary` (night glossaries are merged by `assemble`). Then `node tools/check-cases.mjs cases/<id>.json` until there are no errors and no difficulty warning.
4. Read the whole story once as a non-native reader: plain English? Every solution fact stated earlier? Each other suspect cleared? Tense and logic consistent across nights (the night agents did not see each other's text)? Fix it directly.
5. Collect the uncertain Polish into one short list for the user.

## Step 4: release

1. Add `{ "id", "file", "title" }` to `cases/index.json` (order = play order).
2. Quick browser check: `node tools/serve.mjs`, set the previous case as done in localStorage, then open Cases, "Open this case", enter one blank and one 3-letter extra.
3. Bump `APP_VERSION` in `sw.js`, update `docs/ROADMAP.md` (status line, the case, the Polish to check), commit. Push only when the user says so.
