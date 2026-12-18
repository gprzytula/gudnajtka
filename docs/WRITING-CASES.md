# Writing a new case

A case is one mystery: 5 nights, 3 pages per night, 4 core words per page. Target: about 18 cases, 1,000+ words. Cases are plain JSON in `cases/<id>.json`, listed in `cases/index.json`. Full schema: `DESIGN.md`.

The fast workflow is the `write-case` skill: `.claude/skills/write-case/SKILL.md`. Tools in `tools/wordkit.mjs`: `plan` (proposes all 15 wheels with blanks and bonus, clear of existing cases), `story` (story text only, for read-throughs), `clash` (word overlap between draft cases), `assemble`, `extras`, `rare`.

## Story rules

- Gentle and non-violent. Cosy stakes: a missing person who turns out safe, a lost object, a secret kept out of pride or kindness. No death, weapons, gore or cruelty.
- 4 suspects, each with a motive and an alibi. Exactly one is the answer; `solution.text` explains it and why the other three are cleared.
- Fair, deducible clues. Every fact needed to solve it must appear in the page text or bonus lines before the end. Do not rely on a surprise fact first stated in the solution.
- 5 nights, one chapter each. Each night has an `intro` (80-120 words, calm, second person, ends with a settled mood) and a `cliffhanger` (one sentence, a small hook, not a scare).
- Each page's text is 2-4 sentences with exactly 4 `{BLANKS}` that fit the context. The context must make each blank guessable but not obvious.
- Night 5 must let the player name the culprit; the reveal comes after.
- Bedtime tone: slow, sensory, no urgency. The story gets quieter toward the end of each night.
- **Plain modern English (B1) for all story text**: page text, intros, cliffhangers, bonus lines, suspect lines and the solution. The reader is a non-native speaker who should follow the whole story, not only the blank words. Short sentences (mostly under 20 words), everyday vocabulary, no idioms, no old-fashioned or literary phrasing ("whoever left, left by boat", "took its news"), no inverted word order. The blank words are where the harder vocabulary lives; the words around them should be easy.
- **Every rare story word is either simplified or glossed.** The checker fails on story words that are not common B1 (`tools/known-words.txt`), not wheel words and not in the case `glossary`. Prefer simplifying words that are just decoration (say "boat" instead of "canoe" if nothing depends on it). Gloss words that add flavour or matter for the clues ("surveyor", "postmistress"). Glossary entry: `def` in simple B1 English, `pl` accurate Polish with diacritics, optional `type` and `ex`. Keys are lowercase; the word is matched with plural and possessive forms. Only add a word to `known-words.txt` if it is plain B1.
- Settings should differ between cases (lighthouse, train, bookshop, greenhouse...).

## Schema (minimal)

```json
{
  "id": "greenhouse",
  "title": "The Greenhouse Key",
  "suspects": [{ "id": "ada", "name": "Ada Finch", "line": "The gardener, who talks to her plants." }],
  "solution": { "suspect": "ada", "text": "Why it was Ada, and why the others are cleared." },
  "nights": [
    {
      "intro": "80-120 words...",
      "cliffhanger": "One sentence.",
      "pages": [
        {
          "wheel": "RENGAD",
          "text": "The {GARDEN} lay flat after rain. He knew every {DANGER} here. A kettle sat on the {RANGE}, and an {AGED} clock ticked.",
          "words": { "GARDEN": { "type": "noun", "def": "A piece of land near a house where flowers grow.", "ex": "She grows beans in her garden.", "pl": "ogród" } },
          "bonus": { "word": "GEAR", "line": "An extra clue line shown when found.", "type": "noun", "def": "...", "ex": "...", "pl": "sprzęt" },
          "extras": { "DEAR": { "def": "Loved by someone.", "pl": "drogi" } }
        }
      ]
    }
  ]
}
```

Extras may also carry optional `type` and `ex` (example); the Lexicon shows them if present.

`words` needs all 4 blanks (the example shows one). `solution` and `suspects` are required, and `nights` must be 5 long with 3 pages each. Copy `cases/lighthouse.json` for a complete example. Then add `{ "id", "file", "title" }` to `cases/index.json` (file name must match `^[\w\-.]+\.json$`).

## Wheels and words

- Wheel: 6 letters on night 1, 7 letters on nights 2-5, uppercase, a scramble (never a blank spelled in order).
- Pick a 7-letter word or a letter set with many anagrams and sub-words (for example LANTERN gives ALERT, LEARNT, LATER, LEARN). One blank should use the whole wheel (night 2: the longest blank is 6 letters).
- Blanks: 4 per page, all different within the case. Letters can be reused only as the wheel allows (a letter used twice in the word needs it twice on the wheel).
- Bonus: 1 per page, 4+ letters, spellable from the wheel, not a blank. It carries a clue line.
- Extras: 3-20 common words per page (3-letter words included) that can be spelled from the wheel and are not blanks or the bonus. Short definition and Polish only. List every common word the wheel allows, so players are not rejected for valid words.
- British spelling. `def` in simple B1 English (short, no harder words than the word being defined). `ex` is one natural sentence. `type` is noun, verb, adjective, adverb...
- Polish (`pl`): accurate, with diacritics, the sense used in the sentence. Give two short options with a comma when helpful. Flag any doubtful translation for a native speaker.
- A core or bonus word may come back only 10 or more cases later (in play order; the checker enforces it, and seeing an old word again works as review). Extras may repeat freely.

## Difficulty across cases

| Night | Wheel | Blank length | Rarity |
|---|---|---|---|
| 1 | 6 | 4-6 | Everyday |
| 2 | 7 | 4-6 | Everyday + 1 less common |
| 3-5 | 7 | 5-7 | Mixed, rising |

Across cases, aim for gently rising difficulty: later cases use somewhat longer, less common words (the checker warns when a later case's average core word length is below an earlier one's). Case 1 is the easiest; keep the first night of every case approachable.

## Run the checker

```
node tools/check-cases.mjs                      # all cases in index.json
node tools/check-cases.mjs path/to/draft.json   # a draft, cross-checked against the index cases
```

Errors give a non-zero exit code, and CI runs the checker before deploying. It checks structure, spellability, blank counts and lengths, duplicates inside a case and core words reused within 10 cases, and prints a per-case summary line. Rare story words are listed by `node tools/wordkit.mjs rare cases/<id>.json`. It cannot judge story quality, Polish or definitions: review those yourself.

## Review checklist

- [ ] Checker passes with no errors; warnings understood. No rare story word is left unglossed; glossary Polish checked.
- [ ] Story is gentle, solvable, and every clue is stated before the solution.
- [ ] 4 suspects, culprit not guessable from night 1; others genuinely cleared.
- [ ] Every blank is deducible from its sentence; wording is natural, no stuffing.
- [ ] Definitions are B1 and accurate; examples are natural; British spelling.
- [ ] Polish checked for sense, diacritics, part of speech.
- [ ] Extras cover the obvious common words of the wheel.
- [ ] Added to `cases/index.json`; `APP_VERSION` in `sw.js` bumped on release; `docs/ROADMAP.md` updated.
- [ ] No personal data or secrets.

## Prompt template

```
Write a new case for Gudnajtka, a calm bedtime word-wheel mystery. Follow docs/WRITING-CASES.md and the schema in DESIGN.md; use cases/lighthouse.json as the format example.

Setting: <place and era>
Tone: <for example cosy, wistful, a little funny>
Culprit idea (optional): <suspect and gentle motive>
Difficulty: case number <N> of ~18; core words should average slightly longer than the previous case (<avg length>).
Words used as core or bonus in the last 9 cases may not be reused: `node tools/wordkit.mjs plan` already avoids them, and the checker reports any clash.

Requirements: 4 suspects, 5 nights x 3 pages, 4 {BLANKS} per page, 80-120 word intros, one-sentence cliffhangers, fair clues, no violence. British spelling, B1 definitions, accurate Polish with diacritics.

Write it to cases/<id>.json, add it to cases/index.json, run `node tools/check-cases.mjs`, and fix every error. Then list the Polish translations you are least sure about.
```
