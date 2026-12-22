# Brief: retell ONE case in the new voice, with its new twist

Gudnajtka is a bedtime mystery word game. The player is a Polish adult who reads plain B1 English. The old story is too British, too stiff, and the culprit is too kind. You retell all of its text. The puzzle words stay.

**Work in 5 tool calls or fewer:**
1. In one step: run `node tools/wordkit.mjs story cases/<id>.json` (old story) and read `drafts/twists/<id>.md` (the new plot: it wins over the old story). Open no other file.
2. Write `drafts/retell/<id>.json` with ONE Write call, in this shape, complete:
```
{ "title": "...", "solution": "...",
  "suspects": { "<id>": { "name": "...", "line": "..." } },
  "nights": { "1": { "intro": "...", "cliffhanger": "...", "caption": { "title": "...", "text": "..." } }, ... "5" },
  "glossary": { "rare word": { "type": "noun", "def": "...", "pl": "..." } },
  "1.1": { "text": "...", "bonus": "..." }, ... "5.3" }
```
3. Run `node tools/wordkit.mjs retext cases/<id>.json drafts/retell/<id>.json` (dry run, never `--write`). Fix all errors and rare words with Edits in one step, and run it again.

## Voice
The narrator is calm, tired and funny, and says "I". Plain facts, then a dry joke. Sample:

> Someone hit Brad on the head with a heavy glass {STAR}, his company's Employee of the Year award. His {SMART} watch recorded his last heartbeat at 9:12 PM. Then it told him to stand up and move more. The door to the fourth floor was locked, so the guard opened it with the {MASTER} key, which opens every room. "We're not just a {TEAM}," he told me sadly. "We're a family." He started on Monday.

> Kevin has a {REMOTE} job, so he works from home. "He does {MORE} work than all of us together," Linda said, and she gave me a cookie. I asked people when I could {MEET} him. Tyler said Kevin was as tall as a {TREE}, with a beard. Dana said he was short and bald.

- Modern American English and spelling. First names only, no Mr or Mrs. Contractions and short dialogue. Write times like 10:15.
- Short sentences, 5-15 words, everyday words. No idioms, no slang, no poetic descriptions, no lists of cozy things.
- People do and say odd, specific things. At most two jokes a page. Never explain a joke.

## Blanks
- Each page keeps its 4 blanks, each exactly once as `{WORD}`. The blanks and the page's bonus word never appear outside the braces, in any form of capitals. The bonus line contains the bonus word, without braces.
- **A reader who sees only the first letter and the length must be able to guess the blank from its sentence.** Use cause and effect, a strong pair ("the bus {DRIVER}"), a contrast, or what the thing is for.
- **Never explain a word like a dictionary** ("a {SPEAR}, a long pointed stick"). Build the hint into the action instead.
- Text is 4-6 sentences a page.

## Lengths and rest
- Intro 80-120 words, "you", present tense. It says where we are in the case, with a joke, and ends quietly. Cliffhanger: one or two short sentences with something new.
- Caption 40-70 words, present tense. Keep what the old caption says is in the picture (the drawing does not change), and never name the culprit.
- Suspect line: one sentence, with a reason to be suspected. Solution: 150-220 words.
- **Every fact in the twist sheet must be on the page it names.** Do not hint at the culprit more than the sheet does.
- Glossary only for words a B1 reader may not know. `pl` is correct Polish with diacritics.

Report in 3 lines or fewer: retext result, and any blank you could not make guessable.
