# Brief: rewrite the page texts of ONE case so every blank can be guessed

Gudnajtka is a calm bedtime word-wheel mystery for a Polish adult who reads plain B1 English. The player reads a page with 4 hidden words and must find them on a letter wheel. **The text around each hidden word must tell the player what the word is.** Today many blanks are decoration ("a carved {ANGEL} sat on the door", "a nine {VOLT} battery") and cannot be guessed. You fix that.

**Work in 4 tool calls or fewer:**
1. Run `node tools/wordkit.mjs story cases/<id>.json`. It prints the suspects, intros, every page (P1-P3, blanks in `{BRACES}`), the bonus lines and cliffhangers. Do not open any other file.
2. Write `drafts/rewrite/<id>.json` with ONE Write call: `{ "1.1": { "text": "..." }, "1.2": { "text": "..." }, ... }` for all pages (night.page). Add `"bonus": "..."` only if the bonus line is hard to read; it must still contain the bonus word.
3. Run `node tools/wordkit.mjs retext cases/<id>.json drafts/rewrite/<id>.json` (dry run). Fix every ERROR with Edit and run again until it says "dry run". Do not add `--write`.

## Keep

- The same 4 blanks per page, each exactly once as `{WORD}` (uppercase). Never write a blank or the page's bonus word outside its braces.
- Every story fact and clue: times, who was where, objects, names. The mystery must stay solvable. Keep the narrator's voice (past tense, "I").
- Characters, places and the order of events.

## Change

**Every blank must be guessable from its own sentence.** A reader who knows the word should be nearly sure of it. Use one of these anchors for every blank:

| Anchor | Example |
|---|---|
| Cause and effect | Nobody watered the flowers, so they began to {WITHER}. |
| Meaning said in the same sentence | A {GALE}, a very strong wind, hit the coast that night. |
| Strong fixed pair | the bus {DRIVER}, a {PAIR} of shoes, she {LOCKED} the door with a key |
| Opposite or contrast | He was not happy. He was {ANGRY}. |
| Job or use | Edith wrote the jobs in chalk on a small {SLATE} board by the door. |

- **At most ONE "meaning said in the sentence" gloss per page**, and never for a common word. Writing "the {TABLE}, a flat top on four legs" or "I {HEARD} it, the ringing sound" reads like a dictionary. Common words need only a natural sentence: "She put the cup on the kitchen {TABLE}." "I {HEARD} the clock strike nine."
- Prefer cause and effect, and actions the story needs. Bad: "A carved {ANGEL}, a figure with wings, sat on her cabin door." Good: "A small wooden {ANGEL} with white wings hung over the cabin door, for good luck at sea."
- Use the word in its normal meaning and with its normal partners. A footballer heads a ball (HEADER), a diver does not. A machine stops; nobody says it "began to {CEASE}".
- The blank sentence must be about the story (a clue, a person, the place), not a filler sentence that exists only to hold the word.
- If a blank cannot fit the story, give it a short, natural sentence of its own with a clear anchor. Clear beats clever.
- Do not make it ambiguous on purpose. "Guessable but not obvious" is wrong: make it guessable.

**Plain B1 English:**
- Short sentences, mostly 8-15 words. One idea per sentence. Subject, verb, object.
- Everyday words. No idioms, no literary or old-fashioned phrasing ("whoever left, left by boat", "on the night in question", "put on airs"). No inverted word order.
- Avoid British-only words where a common word works (path not lane, harbour wall not quay), unless the word is a blank or already part of the story.
- American spelling (color, gray, center). Page text 3-6 sentences.

Do not edit other files, do not commit. Report briefly: done, retext result, and any blank you could not anchor well (page: WORD).
