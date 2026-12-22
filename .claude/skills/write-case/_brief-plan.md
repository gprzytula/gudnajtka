# Brief: plan one Gudnajtka case (Step 1 of the write-case skill)

Gudnajtka is a calm bedtime word-wheel mystery app for a Polish adult who reads plain B1 English. One case = 5 nights x 3 pages. Each page has a letter wheel; the 4 blank words of the page are found on the wheel and fill `{BLANK}`s in a short logbook text. Each page also has a bonus word whose `line` gives an extra clue.

Read first:
- `docs/WRITING-CASES.md` (all story and language rules; follow them strictly).
- `.claude/skills/write-case/SKILL.md`, section "Step 1: plan" (the plan.md structure).
- `drafts/<id>/wheels.json` (YOUR wheels: 15 pages, each with wheel, 4 blanks, bonus, alt). Do not open other drafts or full case files.
- For format only, glance at the first ~40 lines of `cases/bookshop.json` (suspects and solution).

Write exactly three things in `drafts/<id>/`:
1. `case.json`: `{ "id", "title", "suspects": [4 x { "id", "name", "line" }], "solution": { "suspect", "text" } }`. Suspect `id` = lowercase first name. `line` = one short plain sentence. `solution.text` = 4-7 short plain sentences: why it was the culprit, and one fact clearing each of the other three.
2. `plan.md`: the story bible, then night-by-night page plans (see below).
3. `wheels.json`: only if you swap a word. You may swap a blank or bonus ONLY with a word from that page's `alt` list (keep it a valid wheel word); update `wheels.json` and say so in your report. Prefer to make the story fit the words.

## Story rules (summary; WRITING-CASES.md wins)
- Gentle, cosy, non-violent. No death, injury, weapons, crime against people, fear. A missing object or a small secret, and the "culprit" had a kind, proud, shy or funny reason. Nobody is punished; the ending is warm.
- 4 suspects with a motive and an alibi each. Exactly one did it. The culprit must not be obvious on night 1. Each other suspect is cleared by a concrete fact on a specific night (nights 2-4 ideally; the last one by night 5 page 1 or 2).
- Fair: every fact in `solution.text` appears earlier in a page text, bonus line, intro or cliffhanger. Assign each fact to a place.
- Plain modern B1 English, short sentences, no idioms, no old-fashioned phrasing. Avoid rare words; if a rare word matters (a job, an object), list it in the bible as a glossary word.
- British spelling everywhere, also in hints: if a planned word is US-only (e.g. TIRE), pick one from its `alt` list. If a blank has a harsh or idiom-only use (e.g. SLAVE), plan a plain everyday sense and say so in the report. Names: easy to read, varied (not all English; can include one Polish or other European name).

## plan.md structure
```
# <Title> — story bible
## Voice and tense
- Intros: second person ("You ..."), present tense, 80-120 words, calm, end settled.
- One word family per page: no two of the 4 blanks and the bonus may be relatives (WRITE/WRITER, NEAR/NEAREST, TAKE/TAKEN); `wheels.json` from `wordkit plan` already avoids them, keep it so when you swap a word.
- Page texts: <who writes the logbook>, first person, past tense, 2-5 short sentences with the 4 {BLANKS}.
- Bonus lines: one short sentence, past tense, a small extra clue or detail.
- Cliffhangers: one short gentle sentence, present tense.
## Characters   (name — one line; the "victim"/owner, the 4 suspects, any helpers)
## Places       (each location — one line)
## The mystery  (what is missing/strange, what really happened, the culprit's kind reason)
## Timeline     (night 1..5: what the player knows after that night)
## Cleared-suspect schedule  (suspect — night/page — clearing fact)
## Glossary words (hard story words the night writers may need, with a B1 meaning)
# Night plans
## Night N  — intro idea (2 lines); cliffhanger idea
### Page 1 — wheel XXXXXX — blanks: A, B, C, D — bonus: E
- Scene: one line.
- Must state: the exact clue facts (one per bullet), and how each blank word is used (one short hint each, so the blank is guessable from context).
- Bonus line must state: ...
(pages 2 and 3 the same)
```
Night 5 page 3 should let the player name the culprit; the reveal is only in `solution.text`.

Each blank must fit naturally in a sentence of this story. Plan how each of the 60 blanks and 15 bonus words is used (one short hint per word). Words with a sad or harsh sense (e.g. CURSE, CRASH, SHAME) should be used in a mild everyday sense ("the wind cursed" no; "a little crash of plates" yes).

Do not commit, do not edit files outside `drafts/<id>/`. Report briefly: title, culprit, any swapped words, anything you were unsure about.
