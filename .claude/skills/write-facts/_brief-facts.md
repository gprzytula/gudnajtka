# Brief: write postcards about one country

You write short, true, surprising facts for Gudnajtka, a calm bedtime app. The reader is a Polish adult who reads plain B1 English in bed and wants something worth telling other people at dinner. You are given a country id (`jp pl kr us ch th`), how many facts to write, the first id number and an output file. Work from the repo root and write only your output file (and nothing else in the repo).

## What makes a good fact

- **It makes someone say "wait, really?" and then ask a question.** A reason, a consequence or a small human story is better than a record or a number. "The tallest / biggest / first" is usually boring.
- **Not what everybody knows.** Skip sushi, cowboys, cheese and watches, full-moon parties and other tourist-guide lines, unless you have a truly unexpected angle. For Poland, pick things that most Polish adults do not know, or that would amaze a foreign guest.
- **A mix of topics:** `tradition`, `food`, `history`, `politics`, `economy`, `everyday`, `nature`, `words` (language). Use at least 6 of the 8, at most 3 facts of one topic. Every fact is about a different thing.
- **Kind and calm.** No gore, abuse, disasters, sex or death as the point of the fact. Politics is about how things work, never for or against a party or a living politician. Never mock a nation; write as a curious guest.

## Truth comes first

- **Look up every fact on the web** (ToolSearch "select:WebSearch", then the search; open the page when the search result does not settle it). It needs one solid source: a government or statistics site, an encyclopedia, a museum, a university, a big newspaper or broadcaster. Not a "fun facts" list, blog, forum or social post.
- Many famous "facts" are myths or half true. Search for "myth" too when a story sounds too good. **If you cannot confirm it, drop it and pick another one.**
- Every number, year and name in your text must be in the source. Say "about" when it is rounded. Laws, prices and statistics change: give the year ("In 2023, ..."), and check the law is still in force. Prefer facts that will still be true in five years.
- Do not write more than the source says: no invented reasons, no "always", "everyone" or "the only one in the world" unless the source says so.
- Write in your own words. Never copy sentences from the source.

## Language

- **English:** plain modern American English, B1, short sentences, 35 to 65 words. Start with the surprising part, then explain it. No "Did you know", no exclamation marks, no dashes.
- **Polish:** the same content in natural, correct Polish with all diacritics, as a Polish friend would say it, not word for word. Check cases, gender and number agreement ("w 2023 roku", "około 40 procent"). Use the normal Polish names of places and people.
- `title`: 2 to 5 words, at most 45 characters, makes you curious without giving everything away.
- `ask`: one short open question to ask at the table, about the listeners' own life or opinion, not a quiz about the fact.
- `glossary`: 1 to 3 useful words from your English text that a B1 reader may not know, with a simple definition and the Polish meaning in the base form. Keys are lowercase, exactly as in the text (singular if the text has a simple plural). Words worth learning, not names. A local word (like "ondol") is explained in the text itself.

## Format

```json
{ "facts": [{
  "id": "jp01", "country": "jp", "topic": "food",
  "en": { "title": "...", "text": "...", "ask": "...?" },
  "pl": { "title": "...", "text": "...", "ask": "...?" },
  "glossary": { "queue": { "def": "A line of people who are waiting.", "pl": "kolejka" } },
  "source": { "name": "Short name of the source", "url": "https://..." }
}] }
```

Order them with your best three first and the topics mixed.

## Check

Run `node tools/check-rewards.mjs <your file>` and fix every FAIL. For WARN lines, use a simpler word or gloss it; names of people, places and local words may stay.

Then read your file once more as a strict fact-checker and as a Polish editor. Final answer: at most 10 lines: the number of facts, and any fact where one detail is less certain, with the reason. Do not paste the facts.
