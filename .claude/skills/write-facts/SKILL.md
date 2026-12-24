---
name: write-facts
description: Add or fix Gudnajtka postcards (true country facts, data/facts.json) and goodnight notes for the wife and the husband (data/kind.json) - research, write in B1 English and Polish, fact-check independently, run the checker. Use when the user asks for more facts, a new country, more kind words, or to correct one.
---

# Postcards and goodnight notes

What they are in the app: DESIGN.md, section 10. File formats: `docs/CASE-FORMAT.md`.

## Postcards (`data/facts.json`)

Truth matters more than volume: people repeat these at dinner.

1. **Write.** One agent per country, `model: "sonnet"`: "Follow .claude/skills/write-facts/_brief-facts.md exactly. Country: X. Write N facts, ids after the last one (xx33 and on). Output file: drafts/facts/xx.json." List the titles that exist, so nothing repeats: `node -e "require('./data/facts.json').facts.forEach(f=>console.log(f.id,f.topic,f.en.title))"`.
2. **Edit.** The main agent reads every draft: is it really interesting, kind, not repeated in another country, natural in Polish?
3. **Fact-check.** A fresh agent for every two countries follows `_brief-check.md`, with the doubts that the writer reported. Never the agent that wrote them.
4. **Add** the entries to `data/facts.json` after the last one of that country, 2-space JSON. Titles in sentence case.

A new country also needs an entry in `COUNTRIES` (`js/facts.js`) and a stamp in `js/stamps.js`.

**Old facts age.** Laws, prices and "still" sentences: check them again when you add new ones.

## Goodnight notes (`data/kind.json`)

The main agent writes these: cheap agents make them sweet and empty.

- 2 to 4 short sentences to "you", warm and concrete (a lamp, the keys in the door, a stolen blanket), a little humor. It must work read alone and read aloud by the partner, so no "I" beyond a plain thank you.
- Promise nothing about the day, children, health, work or money: the reader may have had a bad day. No advice, no guilt, no clichés about roles.
- Polish is written fresh, not translated, with the right gender forms (`wife`: "zrobiłaś", `husband`: "zrobiłeś").

## After

1. `node tools/check-rewards.mjs`: fix every FAIL. WARN lines name words above B1: simplify, gloss, or add plain ones to `tools/known-words.txt` (then `node tools/also.mjs`) and names to `NAMES` in the checker.
2. The number of postcards in `README.md`, `APP_VERSION` in `sw.js`, a look at one new postcard in the browser at 375x812.
3. Tell the user which facts rest on one source only.
