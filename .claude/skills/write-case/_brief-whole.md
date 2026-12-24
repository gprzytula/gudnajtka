# Brief: write ONE whole Gudnajtka case from an outline

Gudnajtka is a calm bedtime word-wheel mystery for a Polish adult who reads plain B1 English. You write all five nights yourself, so the story keeps one voice. **A funny, clever story that hangs together is the goal**; the checks only catch mechanical mistakes.

Work only in the repository folder named in your prompt, with absolute paths. Do not commit. Edit nothing outside `drafts/<id>/` and `cases/<id>.json`. Other agents write other cases at the same time.

## 1. Read (nothing else)
- `docs/WRITING-CASES.md`: all story and language rules.
- `drafts/<id>/idea.md`: the plot, the twist, the clues. It is a sketch by the main agent. Keep the crime, culprit, twist, suspects and clearing facts. Where it offers two versions ("a / b"), pick one. Fix small holes and say so in the report.
- `drafts/<id>/wheels.json`: 15 wheels with 4 blanks, 1 bonus, and `alt` words.
- `node tools/wordkit.mjs story cases/office.json`: the approved model for voice, humor, clue density and length. Match its quality, do not copy its jokes or sentences.

## 2. Plan briefly, for yourself
Decide where each clue goes and which planned word carries which sentence. A word that is ugly, rare or cannot fit the story: swap it for another word of the same wheel (`node tools/wordkit.mjs spell <WHEEL>`, words marked `*` are taken). Rules for the swap: lengths night 1: 4-6 letters, night 2: 4-6, nights 3-5: 5-7; at least one blank uses all letters of the wheel (night 2: one blank has 6 letters); bonus 4+ letters; no word twice in the case; no two words of one family on a page (HELP/HELPS). Update `wheels.json` too.

## 3. Write
- `drafts/<id>/case.json`: `{ "id", "title", "suspects": [4 x { "id", "name", "line" }], "solution": { "suspect", "text" }, "glossary": {} }`. Suspect `id` = lowercase first name. Solution: 5-9 short sentences: what really happened, how the old clue must be read, why the others are clear, then one dry last line.
- `drafts/<id>/night-1.json` to `night-5.json`: `{ "intro", "cliffhanger", "plate": { "title", "text" }, "pages": [3 x { "wheel", "text", "words": { "WORD": { "type", "def", "ex", "pl" } }, "bonus": { "word", "line", "type", "def", "ex", "pl" }, "extras": {} }] }`.
- Intro 80-120 words, "you", present tense. Page text 60-100 words, "I", past tense. Bonus line one sentence, past tense. Cliffhanger one or two short sentences.
- `plate`: caption under the case picture, title 2-5 words, text 40-70 words, present tense, calm. **All five captions show the SAME single view of ONE place** (for example the motel from the road), and each night exactly 3 new simple, big things appear in it. No other rooms or places, nothing that cannot be drawn with a few lines, no secret of the culprit. Another agent draws the picture from these captions.
- `drafts/<id>/teaser.txt`: one or two short sentences, at most 25 words, only what night 1 tells.
- **Every blank must be guessable from its own sentence** (the reader sees only its length, first letter and meaning): cause and effect, a strong fixed pair, a contrast. No sentence that exists only to hold a word. **At most one "the WORD, its meaning" explanation in two pages**: it reads like a dictionary ("a {SUNDIAL}, a clock that needs the sun"). Swap a word that needs one.
- The clue that carries the twist is told lightly, as a joke or a complaint, and never explained before the solution. All facts of the solution stand somewhere on nights 1-5. Night 5 page 3 gives enough to accuse; the last cliffhanger does not name the culprit.
- American English, spellings and things. Nothing British.
- Polish: accurate, natural, with diacritics, the sense used in the sentence.

## 4. Check
1. `node tools/wordkit.mjs lint drafts/<id>` until 0 errors.
2. `node tools/wordkit.mjs assemble drafts/<id> --write`, `node tools/wordkit.mjs extras cases/<id>.json --write`, `node tools/wordkit.mjs families cases/<id>.json --write`.
3. `node tools/wordkit.mjs rare cases/<id>.json`: use a simpler word, or add it to `glossary` in case.json (`{ "word": { "type", "def", "pl" } }`). Do not edit `tools/known-words.txt`; list plain words it lacks in your report.
4. Assemble again after each edit of a draft file; the draft is the source. `node tools/check-cases.mjs cases/<id>.json`: no errors for this case ("already used in index.json" and missing picture do not matter).
5. Read your story once from start to end with `node tools/wordkit.mjs story cases/<id>.json`, as a reader who wants to solve it. Fix what is unclear, contradictory or not funny.

Report in under 150 words: done, checker result, changes to the outline, words with no definition that `extras` listed, plain words for the known list, doubtful Polish.
