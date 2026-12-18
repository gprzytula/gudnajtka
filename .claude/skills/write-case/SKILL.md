---
name: write-case
description: Write one or more new Gudnajtka mystery cases (cases/<id>.json) quickly and cheaply - plan, write nights in parallel, assemble, check, release. Use when the user asks for a new case/story, more content, or a batch of cases.
---

# Writing Gudnajtka cases fast

Rules live in `docs/WRITING-CASES.md` (story, language, wheels, difficulty, review checklist; the JSON schema is in `DESIGN.md`). Read it first. This skill is the cheap **workflow**: the main agent coordinates and applies fixes, Sonnet agents plan and review, Haiku agents write the nights.

**Cost notes:** the main agent never reads full case JSON files or word lists. Use `wordkit story`, `wordkit rare`, `wordkit plan` and the checker output. Drafts live in `drafts/<id>/` (git-ignored).

Tools (plain Node, no packages):
- `node tools/wordkit.mjs plan [--id <id>] [--seed N] [--avg X] [--json]`: proposes all 15 wheels (anchor, 4 blanks, bonus, `[alt: ...]` swaps), already clear of every existing case and of the words in other `drafts/*/` dirs (`--id` = this case's own draft, not excluded). Re-run with another `--seed` for a different set. `--avg` lowers the length target if the default cannot be met.
- `node tools/wordkit.mjs anchors 7 30` / `spell WHEEL`: fallbacks for swapping a single page (`*` = used in the last 9 cases, extras only).
- `node tools/wordkit.mjs clash drafts/a drafts/b ...`: core/bonus words used in more than one draft (reads `wheels.json` and `night-N.json`).
- `node tools/add-plate.mjs <id>`: joins `drafts/<id>/captions.json` into the case file (one caption per night, inserted after each cliffhanger) and sets `plate` in `cases/index.json`.
- `tools/plate-sheet.html`: contact sheet of the pictures. Run `node tools/serve.mjs`, open `http://127.0.0.1:8765/tools/plate-sheet.html?ids=<id>,<id>` (no ids = all cases).
- `node tools/wordkit.mjs story <case.json | drafts/<id>>`: story text only, for read-throughs.
- `node tools/wordkit.mjs split drafts/<id>` / `brief drafts/<id> N`: `split` cuts `plan.md` into `bible.md` + `night-N.plan.md`; `brief` prints everything one night agent needs (rules, case.json, bible, that night's plan and wheels, JSON template) in one call.
- `node tools/wordkit.mjs lint drafts/<id> [N]`: mechanical checks of the night files (wheels/blanks/bonus vs `wheels.json`, each blank once, bonus in its line, intro length, def/ex/pl present, US spelling, present tense). Night agents run it themselves; run it again before the review.
- `node tools/wordkit.mjs assemble drafts/<id> --write`: joins the parts into `cases/<id>.json`, fills extras from the shared dictionary, lists undefined common words.
- `node tools/wordkit.mjs rare cases/<id>.json`, `extras cases/<id>.json --write`, `node tools/check-cases.mjs`, `node --test tests/*.test.mjs`.

## Step 1: plan

1. Pick a setting not used yet (see `cases/index.json`; ideas: night train, greenhouse, museum, ferry, observatory, bakery, theatre, canal boat, mountain hut, orchard). Gentle stakes, nobody hurt, a kind or proud reason.
2. `node tools/wordkit.mjs plan --seed N` (and `--json > drafts/<id>/wheels.json` for the one you keep). Swap single words from the `[alt]` list if a word does not fit the story; if you swap, edit `wheels.json` too (it is the machine-readable record). Keep the average at or above the printed target when you can.
3. Write `drafts/<id>/case.json`: `{ "id", "title", "suspects": [4 x { id, name, line }], "solution": { "suspect", "text" } }`, plain B1 English.
4. Write `drafts/<id>/plan.md`. It starts with the **story bible**, which every night agent must follow:
   - **Voice and tense, explicit:** intros (e.g. second person, present tense, 80-120 words); page texts (e.g. past-tense first person, the clerk's logbook); cliffhangers.
   - **Characters:** name and one-line description of every person (victim, 4 suspects, helpers). Spell names exactly.
   - **Places:** every location used, with one line each.
   - **Timeline:** night by night, what the player knows after that night.
   - **Cleared-suspect schedule:** which suspect is cleared on which night, and by what fact.
   Then, per night: the 3 pages (wheel, 4 blanks, bonus from `wheels.json`) and **the exact clue facts each page, bonus line or cliffhanger must state**. Every fact in `solution.text` is assigned to a page, intro or cliffhanger before night 5.

**Batch:** one Sonnet agent per case does Step 1 (brief: setting idea, the `plan --json` output, WRITING-CASES.md, the plan.md structure above; it writes `case.json`, `plan.md`, `wheels.json`). Main agent first makes the wheel plans **one after another**: `node tools/wordkit.mjs plan --json --id <id> > drafts/<id>/wheels.json` for each case in turn. `plan` skips every word already in other `drafts/*/` dirs, so the plans cannot clash. Then the planning agents run in parallel. After any manual swap, run `node tools/wordkit.mjs clash drafts/a drafts/b ...`. Main agent reviews each `plan.md` quickly, then runs `node tools/wordkit.mjs split drafts/<id>` (the night agents read `bible.md` and their own `night-N.plan.md`, not the whole plan).

## Step 2: write the 5 nights in parallel (Haiku subagents)

One general-purpose agent per night, `model: "haiku"`, a few at a time (finish 1-2 cases per session). Reusable agent briefs: `_brief-plan.md`, `_brief-night.md`, `_brief-review.md` in this skill's folder (point each agent at one, with the id and night). **Token rule:** each agent costs mostly per tool call (the context is re-read every turn), so the night brief makes the agent work in 3 calls: `wordkit brief` (one read), one Write, `wordkit lint`. Do not ask agents to read files one by one. Each brief contains:
- Read `docs/WRITING-CASES.md`, `drafts/<id>/case.json` and `drafts/<id>/plan.md`; **follow the story bible exactly** (voice, tense, names, places, timeline).
- "Write ONLY `drafts/<id>/night-N.json`: `{ intro, cliffhanger, pages: [3 x { wheel, text, words, bonus, extras: {} }] }`. Use exactly the planned wheels, blanks and bonus, and state every clue fact the plan gives for this night. Leave `extras` empty."
- Language: plain modern B1 English, short sentences, no idioms; cliffhanger one short gentle sentence; page text 2-5 sentences with the 4 `{BLANK}`s. British spelling.
- Each blank and the bonus: `type`, `def` (simple B1), `ex` (one natural sentence), `pl` (accurate Polish with diacritics). Bonus also `line`.
- Hard story words (a job, an object, a place word) go in a `"glossary"` object in the night file: `{ "surveyor": { "type": "noun", "def": "simple B1 meaning", "pl": "accurate Polish", "ex": "optional" } }`, lowercase singular key. Better: use a simpler word when the hard one is only decoration. Do not gloss wheel words.
- "Report any Polish you are unsure of. Do not edit other files, do not commit."

## Step 3: read-through, assemble, check

1. **Read-through:** run `node tools/wordkit.mjs lint drafts/<id>` yourself first (free), then `node tools/wordkit.mjs story drafts/<id>`. For a batch, give each case to one Sonnet reviewer agent (`story` output + the story bible) with this checklist: plain B1 English; every fact in the solution stated earlier; every other suspect cleared; consistent with the story bible (names, tense, timeline); gentle. It **reports** issues with exact quotes and does NOT edit. The main agent applies the fixes (Edit on the night files).
2. `node tools/wordkit.mjs assemble drafts/<id> --write` (each case).
3. **Missing extras:** after assembling all cases of the batch, collect the common spellable words `assemble` listed as undefined. One Sonnet agent writes a short B1 `def` + accurate Polish `pl` for all of them at once (across all cases) into `tools/dict.json` (`{ "WORD": { "def", "pl" } }`, keep existing entries, valid JSON). Then re-run `extras cases/<id>.json --write` for each case: it fills extras from that shared dictionary. The dictionary grows with each batch, so later cases need fewer new definitions.
4. `node tools/wordkit.mjs rare cases/<id>.json`: simplify each rare word in the text, or add it to the case `glossary` (night glossaries are merged by `assemble`). Then `node tools/check-cases.mjs cases/<id>.json` until no errors and no difficulty warning.
5. Collect the uncertain Polish into one short list for the user.

## Step 3b: the picture (every case gets one)

Each case has a picture that grows by one layer per page (DESIGN.md section 9); a case with no picture skips the Plate step but should not ship without one. `cases/lighthouse.plate.json` is the quality bar. The reusable agent brief is `_brief-plate.md` (it holds the file format, composition rules and caption rules).

1. Plan 15 layers as a story of what appears: ground and water first, then the main building, then the details that matter to the solution last. Keep every shape inside `viewBox` `0 0 300 200`; use `ink` for outlines, `ink2` for dark solid shapes, `wash` for faint areas, `glow` for light. Layers 13 to 15 should hold the detail that matches the solution.
2. Write `cases/<id>.plate.json` and five night captions (`"plate": { "title", "text" }` in each night of the case file, 40 to 70 words, plain B1, only what the player already knows by that night).
3. Delegate the drawing: one Haiku agent per case ("Follow .claude/skills/write-case/_brief-plate.md exactly. Case id: X."), 3 or 4 at a time. It writes `cases/<id>.plate.json` and `drafts/<id>/captions.json`. With the composition rules in the brief, Haiku pictures were good enough for cases 2 to 12 and the demo.
4. Run `node tools/add-plate.mjs <id>` to join the captions and the index entry, then `node tools/check-cases.mjs` and `node tools/wordkit.mjs rare cases/<id>.json`.
5. **Look at it.** Open `tools/plate-sheet.html` for the picture (check that buildings have bodies under their roofs, nothing floats, the culprit's secret is not shown too early), then play the Plate screen at 375x812 for night 1 and night 5.

**Short demo case:** a case may have 1 to 5 nights (the checker accepts it). The first case, `demo` ("The Garden Cup"), has 1 night, 3 pages, 3 suspects' worth of clues and a 3-layer picture (so 1 layer per page and one caption). Use it as the model if a short case is ever wanted again. A short case is exempt from the rising-difficulty WARN, but its words still follow the 10-case reuse gap, so plan its wheels with `wordkit plan` like any other case.

## Step 4: release

1. Add `{ "id", "file", "title" }` to `cases/index.json` (order = play order).
2. Quick browser check: `node tools/serve.mjs`, set the previous case as done in localStorage, open Cases, "Open this case", enter one blank and one 3-letter extra.
3. Bump `APP_VERSION` in `sw.js`, update `docs/ROADMAP.md`, commit. Push only when the user says so.

## Practical notes

Workflow that works: per case, 5 Haiku night agents (prompt = "Follow .claude/skills/write-case/_brief-night.md exactly. Case id: X. Night: N."), then 1 Haiku review agent (`_brief-review.md`), then fixes, assemble, extras, check. About 8-10 agents at once is fine for Haiku; each night agent cost ~80k tokens before the `brief`/`lint` change (most of it was repeated reads and several tool calls; the inputs are only ~7k tokens), so a case cost roughly 680k in total. The 3-call night brief should bring that down; measure the next case and note the figure here. Do not run dozens of Sonnet agents at once: ~55 of them used a whole 5-hour usage limit.

- **Apply review fixes with a small Node script** of `[file, old, new]` triples (exact match once, also try the curly apostrophe `’`), printing ok/MISS. Re-read any MISS; after a replace, grep the sentence (an edit once left a doubled "and and" / duplicated clause).
- **Skip review fixes that drop a blank word** (the wheel plan needs it). Reword around it instead.
- **Review catches that recur:** alibi time gaps (windows not fully covered), solution facts never stated on a page, a signed note that names the culprit too early, present tense in past-tense pages, bonus line missing its bonus word, blank used with an unnatural collocation.
- **Checker quirks:** "70th", "A.G.", "gran's" are tokenised into rare fragments ("th", "g", "gran's"); reword or add the token to `tools/known-words.txt`. A glossary entry must not be a core/bonus word of the case (delete it from the night file, then re-assemble). Duplicate glossary keys across nights are harmless.
- **Order of finishing a case:** `assemble` -> `extras --write` -> `check-cases` -> add plain B1 words to `tools/known-words.txt` or glossary -> collect missing extras words (output of `extras`) into one file -> ONE Haiku agent adds them to `tools/dict.json` for all cases -> `extras --write` again. Pages with fewer than 3 extras fail until the dict is filled.
- **Names:** `node tools/wordkit.mjs plan` now prints the suspect names already used by cases and other drafts (give that list to the planning agent). After the planner writes `case.json`, run `node tools/wordkit.mjs names drafts/<id>`: it reports repeated first names or surnames (exit code 1). Narrator and helper names are not in `case.json`; grep `plan.md` for them.
- **Index order:** keep average core length non-decreasing (the checker WARNs otherwise, harmless). Finish the highest-average cases last.
- **Do before pushing:** check the diff (`git show HEAD`) for personal data, secrets and local paths.
