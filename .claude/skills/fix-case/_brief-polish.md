# Brief: review a rewritten case (read only)

A Haiku agent rewrote the page texts of one Gudnajtka case so each hidden word `{BLANK}` can be guessed from its sentence. You check the rewrite. The reader is a Polish adult reading plain B1 English at bedtime. **Do not edit any file.**

**Work in 2 tool calls:**
1. Run `node tools/wordkit.mjs story cases/<id>.json` (the OLD text, for the facts).
2. Read `drafts/rewrite/<id>.json` (the NEW page texts, keys "night.page").

Report only problems, one line each, as `page | exact quote | problem | suggested new sentence`:
- **Facts lost or changed**: a time, place, person, object or clue in the old page that is missing or different in the new one.
- **Dictionary glosses**: more than one "word, meaning" gloss on a page, or a gloss on a common word ("the {TABLE}, a flat top on four legs"). Your fix must keep a hint: turn the gloss into a natural detail ("the old {STABLE}, where horses once lived" is GOOD, keep it). **Never suggest a sentence that removes the hint**: the whole point of the rewrite is that each blank can be guessed. "Brigid sewed sails in the old {STABLE}" is the old, unguessable text.
- **Wrong use**: the blank used in a wrong meaning or with an unnatural partner word ("a diver doing a {HEADER}", "began to {CEASE}").
- **Not guessable**: a blank whose sentence does not point to it.
- **Hard English**: a sentence over 20 words, an idiom, literary or old-fashioned phrasing, a rare word.

The suggested sentence must keep the `{BLANK}` exactly once, in braces. End with `OK` if you found nothing.
