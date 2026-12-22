# Writing a case

The rules for every case: story, language, words, wheels and review. A case is one mystery: 5 nights, 3 pages per night, 4 core words per page, plain JSON in `cases/<id>.json` and listed in `cases/index.json`. Target: about 30 cases.

- **Schema:** `DESIGN.md`, section "Case file format". For a full example, read the first ~80 lines of `cases/bookshop.json`.
- **Workflow:** the `write-case` skill (`.claude/skills/write-case/SKILL.md`) plans, writes in parallel, assembles and checks.
- **Tools:** `tools/wordkit.mjs` (`plan`, `story`, `clash`, `names`, `assemble`, `extras`, `families`, `rare`, `spell`, `anchors`) and `tools/check-cases.mjs`.

## Story rules

- **Real crimes, real twists.** Theft, fraud, blackmail, sometimes murder. Alcohol is fine. Violence happens off the page or in one plain sentence: no gore, no cruelty in detail, nothing against children or animals.
- **The culprit did something bad for a selfish reason** (money, jealousy, fear of being caught) and lies about it. "They only wanted to help" is a lie the culprit tells, not the ending. Keep a truly kind ending for about one case in six, so the player cannot count on either.
- **One twist that changes what an earlier clue meant** (the alibi is a man who does not exist; the wrong note is caused by what is hidden inside the box). The player can work it out from the pages.
- **Dry, deadpan humor.** People are a bit ridiculous and say funny things in plain words. One or two jokes a page at most, never at the cost of a clue.
- **Modern America.** First names, phones, coffee, security cameras. No Mr and Mrs, no vicars, kettles or village fairs.
- 4 suspects, each with a motive and an alibi. Exactly one is the answer; `solution.text` explains it and why the other three are cleared.
- Fair, deducible clues. Every fact needed to solve it must appear in the page text or bonus lines before the end. Do not rely on a surprise fact first stated in the solution.
- 5 nights, one chapter each (the first case, the short demo, has just 1 night and 3 pages; the checker accepts 1 to 5 nights). Each night has an `intro` (80-120 words, second person, a little funny, ends with a settled mood) and a `cliffhanger` (one sentence, a small hook, not a scare).
- Each page's text is 3-6 short sentences with exactly 4 `{BLANKS}`. **Every blank must be guessable from its own sentence**: a reader who knows the word should be nearly sure of it. Anchor each one with cause and effect ("nobody watered the flowers, so they began to {WITHER}"), its meaning in the same sentence ("a {GALE}, a very strong wind"), a strong fixed pair ("the bus {DRIVER}"), a contrast or its use. No decorative sentences that exist only to hold a blank ("a carved {ANGEL} sat on the door"). Test it with a blind guess test: `node tools/wordkit.mjs blind --first` (first letter shown, close to real play), a Haiku guesser (`.claude/skills/fix-case/_brief-guess.md`), then `score`. Aim for 80% or more and no page with 2+ misses.
- Night 5 must let the player name the culprit; the reveal comes after. The last night's `cliffhanger` is shown on the accusation screen, just before the player chooses: write it as a final clue or a tense moment, and never let it name the culprit or assume the case is solved.
- Bedtime tone: a crime story told by a calm, tired, funny detective. No chases, no panic, no jump scares. Each night ends quietly.
- **Plain modern English (B1) for all story text**: page text, intros, cliffhangers, bonus lines, suspect lines and the solution. The reader is a non-native speaker who should follow the whole story, not only the blank words. Short sentences (mostly under 20 words), everyday vocabulary, no idioms, no old-fashioned or literary phrasing ("whoever left, left by boat", "took its news"), no inverted word order. The blank words are where the harder vocabulary lives; the words around them should be easy.
- **Every rare story word is either simplified or glossed.** The checker fails on story words that are not common B1 (`tools/known-words.txt`), not wheel words and not in the case `glossary`. Prefer simplifying words that are just decoration (say "boat" instead of "canoe" if nothing depends on it). Gloss words that add flavour or matter for the clues ("surveyor", "postmistress"). Glossary entry: `def` in simple B1 English, `pl` accurate Polish with diacritics, optional `type` and `ex`. Keys are lowercase; the word is matched with plural and possessive forms. Only add a word to `known-words.txt` if it is plain B1.
- Settings should differ between cases (see `cases/index.json` for what exists).

### Style sample (approved): "Per My Last Email", night 1

> Someone hit Brad on the head with a heavy glass {STAR}, his company's Employee of the Year award. His {SMART} watch recorded his last heartbeat at 9:12 PM. Then it told him to stand up and move more. The door to the fourth floor was locked, so the guard opened it with the {MASTER} key, which opens every room. "We're not just a {TEAM}," he told me sadly. "We're a family." He started on Monday.

> Kevin has a {REMOTE} job, so he works from home. "He does {MORE} work than all of us together," Linda said, and she gave me a cookie. I asked people when I could {MEET} him. Tyler said Kevin was as tall as a {TREE}, with a beard. Dana said he was short and bald.

## Picture captions

Every case has a picture (`cases/<id>.plate.json`) and a caption on each night (`"plate": { "title", "text" }` after the cliffhanger). Captions are story text: plain B1, calm, present tense, 40 to 70 words (the checker warns outside 25 to 80), only what the player already knows by that night, no culprit named early. See `.claude/skills/write-case/_brief-plate.md`.

## Wheels and words

- Wheel: 6 letters on night 1, 7 letters on nights 2-5, uppercase, a scramble (never a blank spelled in order).
- Pick a 7-letter word or a letter set with many anagrams and sub-words (for example LANTERN gives ALERT, LEARNT, LATER, LEARN). One blank should use the whole wheel (night 2: the longest blank is 6 letters).
- Blanks: 4 per page, all different within the case. Letters can be reused only as the wheel allows (a letter used twice in the word needs it twice on the wheel).
- Bonus: 1 per page, 4+ letters, spellable from the wheel, not a blank. It carries a clue line.
- Extras: 3-20 common words per page (3-letter words included) that can be spelled from the wheel and are not blanks or the bonus. Required: short `def` and `pl`; `type` and `ex` are optional (the Lexicon shows them if present). `tools/wordkit.mjs extras` fills them from the shared `tools/dict.json`. List every common word the wheel allows, so players are not rejected for valid words, except relatives of a listed word (one family per page; `wordkit families <case.json> --write` removes them and keeps the base form). Aim for at least 8 listed words of 4+ letters per page (the word hunt needs them; the checker warns below that).
- American spelling and words (color, gray, flashlight, cookie, apartment). Cases not yet retold are still British. `def` in simple B1 English (short, no harder words than the word being defined). `ex` is one natural sentence. `type` is noun, verb, adjective, adverb...
- Polish (`pl`): accurate, with diacritics, the sense used in the sentence. Give two short options with a comma when helpful. Flag any doubtful translation for a native speaker.
- **One word family per page.** No page may list two words of the same family: not HELP and HELPS, not WRITE, WRITES and WRITER, not NEAR and NEAREST, SMOKE and SMOKY, TAKE and TAKEN (core, bonus and extras together; the app counts a typed relative as the listed word, so such pairs are no fun to guess). Different words that only look alike are fine (FLOW and FLOWER, EAR and EARN). Vowel-changed pasts (EAT/ATE, TAKE/TOOK) are separate words. The rules are in `js/family.js` (`sameFamily`, with an `OWN_WORDS` list for look-alikes); `wordkit lint` and the checker fail on a pair, and `wordkit plan` avoids them. Plain page text may contain a relative of a blank ("still dances" next to {DANCER}); it only must not be on the wheel list.
- A core or bonus word may come back only 10 or more cases later (in play order; the checker enforces it, and seeing an old word again works as review). Extras may repeat freely.

## Difficulty

Per-night wheel size, blank length and rarity are in `DESIGN.md`, section 3. Across cases, aim for gently rising difficulty: later cases use somewhat longer, less common words (the checker warns when a later case's average core word length is more than 0.15 below an earlier one's). Keep the first night of every case approachable.

## Run the checker

```
node tools/check-cases.mjs                      # all cases in index.json
node tools/check-cases.mjs path/to/draft.json   # a draft, cross-checked against the index cases
```

Errors give a non-zero exit code, and CI runs the checker before deploying. It checks structure, spellability, blank counts and lengths, word families on a page, duplicates inside a case, rare story words and core words reused within 10 cases, and prints a per-case summary line. List rare words with `node tools/wordkit.mjs rare cases/<id>.json`. It cannot judge story quality, Polish or definitions: review those yourself.

## Review checklist

- [ ] Checker passes with no errors; warnings understood. No rare story word is left unglossed; glossary Polish checked.
- [ ] The culprit has a selfish motive and a lie (or it is one of the few kind endings). The twist is fair, and every clue is stated before the solution.
- [ ] 4 suspects, culprit not guessable from night 1; others genuinely cleared.
- [ ] Every blank is deducible from its sentence; blind guess test 80%+; wording is natural, no stuffing.
- [ ] Definitions are B1 and accurate; examples are natural; American spelling.
- [ ] Polish checked for sense, diacritics, part of speech.
- [ ] Extras cover the obvious common words of the wheel.
- [ ] Added to `cases/index.json`; `APP_VERSION` in `sw.js` bumped on release; `docs/ROADMAP.md` updated.
- [ ] No personal data or secrets.
