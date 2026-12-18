# Brief: write ONE night of a Gudnajtka case (Step 2 of the write-case skill)

Gudnajtka is a calm bedtime word-wheel mystery for a Polish adult who reads plain B1 English.

Read: `docs/WRITING-CASES.md`, `drafts/<id>/case.json`, `drafts/<id>/plan.md`, `drafts/<id>/wheels.json`. For the JSON shape of one night, look at the first night of `cases/bookshop.json` (read only ~80 lines). **Follow the story bible exactly** (voice, tense, names, places, timeline).

Write ONLY `drafts/<id>/night-<N>.json`:
```json
{
  "intro": "...",
  "cliffhanger": "...",
  "pages": [
    { "wheel": "XXXXXXX", "text": "... {WORD} ...",
      "words": { "WORD": { "type": "noun", "def": "...", "ex": "...", "pl": "..." } },
      "bonus": { "word": "BONUS", "line": "...", "type": "...", "def": "...", "ex": "...", "pl": "..." },
      "extras": {} }
  ],
  "glossary": { "word": { "type": "noun", "def": "...", "pl": "..." } }
}
```
- Use exactly the planned wheel, 4 blanks and bonus of each of your 3 pages (from `wheels.json`), and state every clue fact the plan gives for this night. Leave `extras` empty.
- Each blank appears exactly once in its page text as `{WORD}` (uppercase, exact form). Do not use any of the page's blank words elsewhere in that text.
- Intro: 80-120 words, second person, present tense, calm, ends settled. Cliffhanger: one short gentle sentence.
- Page text: 2-5 short sentences with the 4 `{BLANK}`s; each blank guessable from context but not obvious. Bonus `line`: one short sentence with a small clue or detail.
- Language: plain modern B1 English, short sentences (mostly under 15 words), everyday words, no idioms, no literary or old-fashioned phrasing, no inverted word order. British spelling.
- Each blank and the bonus: `type`, `def` (simple B1, short, no harder words than the word itself; the sense used in the text), `ex` (one natural sentence, NOT copied from the page), `pl` (accurate Polish with diacritics, the sense used; two short options with a comma when helpful).
- Hard story words (a job, object, place word) that are not plain B1 go in `glossary` (lowercase singular key, `type`, `def`, `pl`). Better: use a simpler word when the hard one is only decoration. Do not gloss wheel words. Omit `glossary` if empty.
- Validate: the file must be valid JSON (run `node -e "JSON.parse(require('fs').readFileSync('drafts/<id>/night-<N>.json','utf8'))"`).

Do not edit other files, do not commit. Report in under 60 words: done, and any Polish you are unsure of (word: your translation).
