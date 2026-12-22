---
name: fix-case
description: Make one existing Gudnajtka case easier to read and solve - rewrite its page texts so every blank word can be guessed from its sentence, in plain B1 English, using cheap Haiku agents and a blind guess test. Use when the user asks to fix, simplify, test or make a case easier.
---

# Fix one case: guessable blanks, plain English

**Target:** blind guess test with the first letter shown (`blind --first`, close to real play) at **80% or more, no page with 2+ misses**, and text that still reads like a story.

**What changes:** only page `text` (and a bonus `line` when hard to read). Wheels, blanks, bonus words, definitions, extras, intros and cliffhangers stay, so saved progress is safe. Rules: `docs/WRITING-CASES.md` (Story rules).

**Cost rule:** the main agent coordinates and reads only short outputs. Writing, guessing and reviewing is done by `model: "haiku"` agents with the briefs in this folder. One case per run. Guess files go in the session scratchpad, drafts in `drafts/rewrite/` (git-ignored).

## Steps (case `<id>`)

1. **Baseline test.** One Haiku agent: "Working directory: <repo>. Follow .claude/skills/fix-case/_brief-guess.md exactly. Case: cases/<id>.json. Guess file: <scratchpad>/guess0-<id>.txt". Then `node tools/wordkit.mjs score cases/<id>.json <file>`. Already on target: tell the user and stop.
2. **Rewrite.** One Haiku agent: "Working directory: <repo>. Read .claude/skills/fix-case/_brief-rewrite.md and follow it exactly for case id <id> (cases/<id>.json, output drafts/rewrite/<id>.json)."
3. **Review.** One fresh Haiku agent: "Working directory: <repo>. Follow .claude/skills/fix-case/_brief-polish.md exactly for case id <id>." It reports and edits nothing.
4. **Apply fixes yourself** with Edit on `drafts/rewrite/<id>.json` (keep each `{BLANK}` once), including the weak anchors the rewriter reported.
5. **Write and check:**
   ```
   node tools/wordkit.mjs retext cases/<id>.json drafts/rewrite/<id>.json --write
   node tools/wordkit.mjs rare cases/<id>.json
   node tools/check-cases.mjs
   ```
   Simplify each rare word, or add it to the case `glossary`.
6. **Re-test** with a NEW Haiku guesser (never one that saw the text). Still below target: rewrite only the missed sentences, retext, and test once more with another fresh guesser. Then stop and report what is weak.
7. Remove the case from the blind-test item in `docs/ROADMAP.md` if it is listed. Release when the user says so (`CLAUDE.md`).

## Watch for

- Haiku likes to gloss every blank ("the {TABLE}, a flat top on four legs"). At most one gloss per page, never on a common word.
- The reviewer tends to "fix" a gloss by deleting the hint, which undoes the work. Turn it into a natural detail instead ("the old {STABLE}, where horses once lived").
- A blank in a wrong meaning, a lost time or clue.
- A blank that is hard to place gets a natural sentence of its own. Changing a blank word is out of scope (it touches the wheel and the Lexicon): list such words for the user.
