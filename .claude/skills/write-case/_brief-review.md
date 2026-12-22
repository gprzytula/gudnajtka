# Brief: read-through review of one Gudnajtka case (Step 3 of the write-case skill)

Run `node tools/wordkit.mjs lint drafts/<id>` first (mechanical problems are already listed there; do not repeat them), then `node tools/wordkit.mjs story drafts/<id>` and read `drafts/<id>/bible.md` and `drafts/<id>/case.json`. Open a night file only to check a definition or Polish.

The reader is a Polish adult with B1 English, at bedtime. Check:
1. Plain B1 English: short sentences, no idioms, no literary/old-fashioned phrasing, no hard words outside the {BLANKS}.
2. Every fact in `solution.text` is stated earlier (page text, bonus line, intro, cliffhanger). Every other suspect is clearly cleared by a fact before night 5 page 3, and each alibi covers the WHOLE time window of the theft.
3. Consistent with the story bible: names (exact spelling), tense, voice, days, timeline, places, habits (e.g. when a character arrives). Watch for names from other stories.
4. A real crime, a selfish culprit and one fair twist; no gore. Cliffhangers add new information and do not clear or accuse too early.
5. Each `{BLANK}` is guessable from its sentence and used naturally.
6. Any clearly wrong Polish (`pl`, watch false friends) or wrong definition you notice.

Do NOT edit any file. Report a numbered list of concrete problems, each with: night/page or field, the exact quote, and your exact replacement text. Max 15 items, most important first. If something is fine, don't mention it.
