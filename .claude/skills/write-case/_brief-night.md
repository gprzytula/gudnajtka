# Brief: write ONE night of a Gudnajtka case (Step 2 of the write-case skill)

Gudnajtka is a calm bedtime word-wheel mystery for a Polish adult who reads plain B1 English.

**Work in exactly 3 tool calls (this keeps the job cheap):**
1. Run `node tools/wordkit.mjs brief drafts/<id> <N>`. It prints everything you need: the writing rules, case.json, the story bible, this night's plan, this night's wheels and a JSON template. Do not open any other file.
2. Write `drafts/<id>/night-<N>.json` with ONE Write call (valid JSON, shaped like the template). **Follow the story bible exactly** (voice, tense, names, places, timeline).
3. Run `node tools/wordkit.mjs lint drafts/<id> <N>`. Fix every ERROR (use Edit) and re-run until it prints 0 errors. Warnings about present tense: page texts and bonus lines are past tense (the intro and cliffhanger are present); fix them unless the word is inside quoted speech. "bonus != planned" means you deviated from wheels.json: avoid that, but say so in the report.

Rules in short (the printed WRITING-CASES.md wins):
- Use exactly the planned wheel, 4 blanks and bonus of each of your 3 pages, and state every clue fact the night plan gives. Leave `extras` empty. Do not put a relative of a blank or the bonus word in the text as another listed word (no HELP next to HELPS): if the plan holds such a pair, swap one from its `alt` list.
- Each blank appears exactly once in its page text as `{WORD}` (uppercase). Do not use a blank word, or the bonus word, anywhere else in that page text. The bonus word must be in the bonus `line`.
- Intro 80-120 words, second person, present tense, a little funny, ends settled. Cliffhanger one short sentence, new information (not a repeat of a page).
- Page text 3-6 short sentences, past tense. **Each blank must be guessable from its own sentence**: cause and effect, its meaning said in the sentence, a strong fixed pair ("the bus {DRIVER}"), a contrast. No filler sentences that only hold a blank. See the anchor table in `.claude/skills/fix-case/_brief-rewrite.md`. Bonus `line`: one short past-tense sentence with a small clue.
- Plain modern B1 English, short sentences, everyday words, no idioms, no literary phrasing. **American spelling and words** (tire, color, gray, center, flashlight). Read the story rules and the style sample in `docs/WRITING-CASES.md`.
- Alibis must cover the whole time window of the theft, not just part of it.
- Each blank and the bonus: `type`, `def` (simple B1, the sense used), `ex` (a new natural sentence, not copied), `pl` (accurate Polish with diacritics; "broda" is a beard, not a chin: check false friends).
- Hard story words (a job, object, place) that are not plain B1 go in `glossary` (lowercase singular key). Better: use a simpler word. Do not gloss wheel words.

Do not edit other files, do not commit. Report briefly: done, lint result, and any Polish you are unsure of (word: your translation).
