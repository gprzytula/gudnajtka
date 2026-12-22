---
name: fix-case
description: Make one existing Gudnajtka case easier to read and solve - rewrite its page texts so every blank word can be guessed from its sentence, in plain B1 English, using cheap Haiku agents and a blind guess test. Use when the user asks to fix, simplify or make a case easier, or to continue the case-by-case fix.
---

# Fix one case: guessable blanks, plain English

**The problem it fixes:** cases were written wheel-first, so many blanks are decoration that the text does not point to ("a carved {ANGEL} sat on the door", "a nine {VOLT} battery"). A blind test with only the word length guessed 25-50% of blanks. The skill's measure is the blind test with the first letter shown (`blind --first`), which is close to real play: the wheel letters rule out synonyms. Target after the fix: **80%+ with `--first`, no page with 2+ misses**, and text that still reads like a story.

**What changes:** only page `text` (and a bonus `line` when hard to read). Wheels, blanks, bonus words, definitions, extras, intros and cliffhangers stay. So saved progress is safe and no migration is needed. Rules: `docs/WRITING-CASES.md` (Story rules).

**Cost rule:** the main agent coordinates and reads only short outputs. All writing, guessing and reviewing is done by `model: "haiku"` agents with the briefs in this folder; each works in 2-4 tool calls. One case per run; do the next case only if the user asks. Scratch files go in the session scratchpad; drafts in `drafts/rewrite/` (git-ignored).

## Steps (one case, id `<id>`)

Find the next case: the first row marked "to fix" in the local log `drafts/fix-case-log.md` (git-ignored; one row per case in play order, with the fixed / to-fix counts at the top). If the log is missing, rebuild it from `cases/index.json` and the "Guessability fix" list in `docs/ROADMAP.md`.

1. **Baseline test.** One Haiku agent: "Working directory: <repo>. Follow .claude/skills/fix-case/_brief-guess.md exactly. Case: cases/<id>.json. Guess file: <scratchpad>/guess0-<id>.txt". Then run `node tools/wordkit.mjs score cases/<id>.json <file>`. Note the %. (Already 80%+ with no weak page: tell the user and only polish what they point to.)
2. **Rewrite.** One Haiku agent: "Working directory: <repo>. Read .claude/skills/fix-case/_brief-rewrite.md and follow it exactly for case id <id> (cases/<id>.json, output drafts/rewrite/<id>.json)." Its report lists weak anchors.
3. **Review.** One fresh Haiku agent: "Working directory: <repo>. Follow .claude/skills/fix-case/_brief-polish.md exactly for case id <id>." It reports problems with suggested sentences and edits nothing.
4. **Apply fixes yourself** with Edit on `drafts/rewrite/<id>.json` (keep each `{BLANK}` once). Also fix the agent's own weak anchors. Read only the lines you change. Typical misses to watch: dictionary glosses on common words, a blank in a wrong meaning, a lost time or clue.
5. **Write and check:**
   ```
   node tools/wordkit.mjs retext cases/<id>.json drafts/rewrite/<id>.json --write
   node tools/check-cases.mjs
   node tools/wordkit.mjs rare cases/<id>.json
   ```
   Simplify any rare word in the new text (or add it to the case `glossary` with B1 `def` and accurate Polish `pl`).
6. **Re-test** with a NEW Haiku guesser (never one that saw the text): guess file `<scratchpad>/guess1-<id>.txt`, then `score`. Below 80% or a page with 2+ misses: rewrite only the missed sentences yourself or send the misses (`page: WORD, guessed X`) to the rewrite agent with SendMessage, retext, and test once more with another fresh guesser. Stop after that and report what is still weak.
7. **Record:** in `drafts/fix-case-log.md` set the case row to "fixed" with its scores and date, and update the "Fixed: X of N. To fix: Y." line. Add `<id> (before% → after%)` to the "Guessability fix" list in `docs/ROADMAP.md`. Tell the user the new counts. Commit: `<id>: guessable blanks, plainer page text (blind test X% → Y%)`.
8. **Release** (per batch of fixed cases, when the user says so): bump `APP_VERSION` in `sw.js` (patch), `node --test tests/*.test.mjs`, `node tools/check-cases.mjs`, commit, push to `main`.

## Retell a case (new voice and twist)

The plan since Dec 2026: every old case gets modern American English and a real twist. Keep the culprit, the clue objects, the wheels, the blanks and the picture; change the motive.

1. Read `node tools/wordkit.mjs story cases/<id>.json` and write a short twist sheet, `drafts/twists/<id>.md` (motive, the lie, the clue that exposes it, alibis). Do not name or accuse the culprit in the night 5 pages or cliffhanger: the player guesses after them.
2. **The main agent writes `drafts/retell/<id>.json` itself** (one Write call per case; `wordkit bones <case>...` prints the ids, blanks, meanings and captions it must keep), by the rules and the format in `_brief-retell.md`. Pilot result: a Haiku agent only swapped names in the old sentences, lost the humor and used far more tokens.
3. `node tools/wordkit.mjs retext cases/<id>.json drafts/retell/<id>.json --write`, then `node tools/wordkit.mjs american cases/<id>.json --write`.
4. Read the 60 definitions against the new sentences: a word may have a new meaning (SPEAR: beam of light, now a weapon). Update the title in `cases/index.json`.
5. Checker, tests, one Haiku blind test, then fix the misses.

## Tools (in `tools/wordkit.mjs`)

- `blind <case>`: page texts with blanks hidden (`[a: 6 letters]`), for the guesser.
- `score <case> <guesses.txt>`: hits per page, misses, total %, weak pages.
- `retext <case> <rewrite.json> [--write]`: puts new page texts in, checking every blank is used once and no blank or bonus word leaks. Writes nothing on error.

## Lessons from the pilot

- Pilot results: demo 50% → 92% (strict, length only). Boatyard strict 25% → 57%, with `--first` 63% → 87%; its remaining misses were synonyms (WILTED for WITHER, SEAGULL for SEABIRD), which the wheel settles in play.
- Haiku's first instinct is to gloss every blank ("the {TABLE}, a flat top on four legs"). The brief now limits that to one per page; the review step catches the rest.
- The Haiku reviewer is useful for long sentences, lost facts and wrong word use, but it tends to "fix" glosses by deleting the hint, which undoes the work. Apply only suggestions that keep the blank guessable; turn a gloss into a natural detail yourself ("the old {STABLE}, where horses once lived").
- Rare-word check after retext usually finds 2-4 new words (wetsuits, gull, informal): simplify them.
- Some old blanks are very hard to place (MONARCH, RANCH, HEADER in a boatyard). A natural sentence with a clear anchor is fine even if it is a small side detail. Changing a blank word is out of scope here (it touches the wheel plan and the Lexicon): list such words for the user instead.
