---
name: write-haiku
description: Add classic Japanese haiku to the Gudnajtka haiku book (data/haiku.json) - choose real poems, write romaji, English, Polish and a plain B1 interpretation, run the checker. Use when the user asks for more haiku or to fix a haiku.
---

# Adding haiku to the haiku book

The haiku shelf (DESIGN.md section 10) draws from `data/haiku.json`. The book is real classic poetry, so **accuracy matters more than volume**. Currently 58 haiku; the plan is about 60 to 80 with every season well covered (the checker prints the count).

## Rules

- **Only real, well-known haiku by named poets** (Bashō, Buson, Issa, Shiki, Chiyo-ni, Onitsura, Ransetsu and similar), poets who died long ago so the poems are public domain. Never invent a poem and never attribute one you are not sure of. If unsure of the Japanese or the poet, leave it out and say so.
- Give every poem one **theme** (the mood shown on the sealed slip): roads (journeys), still (quiet single image), creatures, kind (people, children, gentle jokes), sky (moon, rain, snow, sea), last (endings, gentle only). Keep the six themes roughly balanced.
- Keep the **season balance** (spring, summer, autumn, winter). Winter and spring are the thinnest; prefer poems that are calm, small and bedtime-friendly. Avoid grief, war and anything harsh.
- **No duplicates.** Check the existing `en` first lines: `node -e "require('./data/haiku.json').haiku.forEach(h=>console.log(h.id,h.season,h.poet,'|',h.en.join(' / ')))"`.
- Do the work with the main agent or one careful agent. Haiku (the model) agents are fine for drafting English and Polish, but the Japanese, romaji and poet attribution must be checked by the main agent.

## The entry

```json
{
  "id": "h59", "season": "spring|summer|autumn|winter", "theme": "roads|still|creatures|kind|sky|last",
  "ja": ["5 mora line", "7 mora line", "5 mora line"],
  "romaji": ["...", "...", "..."],
  "en": ["...", "...", "..."], "pl": ["...", "...", "..."],
  "poet": "Matsuo Bashō", "life": "1644 to 1694",
  "kigo": "short English note on the season word (season)",
  "meaning": "at most 60 words, plain B1 English, calm, what it may mean",
  "glossary": { "word": { "def": "simple B1", "pl": "Polish" } }
}
```

- Ids are `h` plus two or three digits, unique and in order. Three non-empty lines in each of `ja`, `romaji`, `en`, `pl`. `poet`, `life`, `kigo`, `meaning` are required.
- `en` is a faithful, simple reading (B1), not a poetic rewrite. `pl` is accurate natural Polish with diacritics. Poet names and romaji are exempt from the rare-word check.
- Hard English words in `en` or `meaning` go in the entry's `glossary` (the app shows them as tap-to-define on the slip); plain words are added to `tools/known-words.txt` instead. The glossary never adds words to the Lexicon.
- Use a small Node script to append entries (keeps the JSON valid and formatted with 2 spaces), then run `node tools/check-cases.mjs`: it checks structure, seasons, duplicates by id, meaning length and rare words (warnings are fine to fix or gloss).

## After adding

1. Update the counts in `docs/ROADMAP.md`, `README.md` (haiku shelf row) and DESIGN.md section 10 / the economy note (60 haiku cost about 900 ◆).
2. Bump `APP_VERSION` in `sw.js` (`data/haiku.json` is cached cache-first).
3. Add the new Japanese and Polish to the native-speaker check list in the roadmap (they are still unverified until a native speaker reads them).
4. Quick browser check: Haiku shelf at 375x812, unseal one, read the slip.
