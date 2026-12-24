---
name: write-case
description: Write one or more new Gudnajtka mystery cases (cases/<id>.json) quickly and cheaply - plan, write nights in parallel, assemble, check, release. Use when the user asks for a new case/story, more content, or a batch of cases.
---

# Writing a Gudnajtka case

Read `docs/WRITING-CASES.md` first (story and language rules). JSON formats are in `docs/CASE-FORMAT.md`. New cases go into a **group** for now (`docs/ROADMAP.md`, Direction).

**Who does what:** the main agent coordinates and applies fixes, a Sonnet agent plans, Haiku agents write the nights, review, draw and fill the dictionary. The agent briefs are the `_brief-*.md` files in this folder: point each agent at one with the id (and night), and do not restate the rules in the prompt.

**Cost:** never read full case files or word lists; use the `wordkit` output. Drafts live in `drafts/<id>/` (git-ignored). About 8 to 10 Haiku agents at once is fine; do not run many Sonnet agents at once. One or two cases per session. All `wordkit` commands are described at the top of `tools/wordkit.mjs`.

## Fast way: one agent per case

Best for a batch. The main agent writes `drafts/<id>/idea.md` (setting, crime, 4 suspects with alibis, the twist, the fair clues per night, motive) and makes the wheels (step 1.2). One Sonnet agent per case, about 4 at a time, follows `_brief-whole.md` and writes and assembles the whole case. The main agent then reads the story, and goes on from step 3.3. The steps below are the split version with cheap agents.

## Step 1: plan

1. Pick a setting not used yet (titles and teasers in `cases/index.json`), a real crime, a selfish motive and one fair twist.
2. Make the wheels: `node tools/wordkit.mjs plan --json --id <id> > drafts/<id>/wheels.json`. Without `--json` it prints a readable plan and the suspect names already taken. Try another `--seed N` for a different set; if the target length cannot be met, lower `--avg` (5.3 works) or add common words to `tools/words.txt`. For a batch, make the wheel plans one after another: `plan` skips words in other drafts. When it runs out of words, `--only a,b,c` skips only the words of those cases (the ones in the same group).
3. One Sonnet agent per case follows `_brief-plan.md` (give it the setting idea and the taken names). It writes `case.json` and `plan.md`: the story bible, then the plan for each night.
4. Check the plan yourself: every fact in `solution.text` has a place before night 5; each other suspect is cleared by a fact; each alibi covers the whole time window. Then:
   ```
   node tools/wordkit.mjs names drafts/<id>          # repeated names
   node tools/wordkit.mjs clash drafts/a drafts/b    # after a manual word swap in a batch
   node tools/wordkit.mjs split drafts/<id>          # bible.md + night-N.plan.md
   ```

## Step 2: write the nights

One general-purpose agent per night, `model: "haiku"`: "Follow .claude/skills/write-case/_brief-night.md exactly. Case id: X. Night: N." Each works in three tool calls (`brief`, one Write, `lint`).

## Step 3: review, assemble, check

1. `node tools/wordkit.mjs lint drafts/<id>`, then one Haiku reviewer with `_brief-review.md`. It reports, you apply the fixes to the night files. Skip a fix that drops a blank word: reword around it.
2. `node tools/wordkit.mjs assemble drafts/<id> --write`. It fills the extras and lists common words with no definition yet.
3. One Haiku agent adds those words to `tools/dict.json` (`{ "WORD": { "def", "pl" } }`, short B1 definition, accurate Polish, existing entries kept), once for the whole batch. Then for each case `node tools/wordkit.mjs extras cases/<id>.json --write` and `families cases/<id>.json --write`.
4. `node tools/wordkit.mjs rare cases/<id>.json`: simplify each word, gloss it, or add it to `tools/known-words.txt` if it is plain B1 (then run `node tools/also.mjs`).
5. `node tools/check-cases.mjs cases/<id>.json` until there are no errors.
6. **Blind guess test:** one Haiku agent follows `.claude/skills/fix-case/_brief-guess.md`, then `node tools/wordkit.mjs score cases/<id>.json <guesses.txt>`. Below 80%, or a page with 2+ misses: use the `fix-case` skill.

## Step 4: the picture

1. One Haiku agent per case: "Follow .claude/skills/write-case/_brief-plate.md exactly. Case id: X." It writes `cases/<id>.plate.json` and `drafts/<id>/captions.json`.
2. Add the case to `cases/index.json`: `id`, `file`, `title`, `teaser`, and `"group"` (an id from `groups` in the same file; order = play order).
3. `node tools/add-plate.mjs <id>` joins the captions and the index entry. Run the checker and `rare` again.
4. Look at it: `node tools/serve.mjs`, then http://127.0.0.1:8765/tools/plate-sheet.html?ids=<id>. Buildings have bodies under their roofs, nothing floats, the culprit's secret is not shown too early.

## Step 5: release

1. Quick browser check at 375x812: open the case, enter one blank and one 3-letter extra, see the picture on night 1.
2. Update the number of cases in `README.md`. Release as in `CLAUDE.md`.
3. Give the user a short list of any Polish you are unsure of, in the chat only.

## Watch for

- **Often wrong:** an alibi with a time gap, a solution fact never stated on a page, a clue that names the culprit too early, present tense in past-tense pages, a bonus line without its bonus word, a blank with an unnatural partner word.
- **Many fixes at once:** a small Node script of `[file, old, new]` with exact matches (also try the curly apostrophe `’`), printing each miss.
- **Checker quirks:** "70th", "A.G." and "gran's" are split into rare fragments: reword. A glossary word must not be a core or bonus word of the case.
- **Short case:** 1 to 5 nights are allowed, with one picture layer per page. `demo` is the model.
