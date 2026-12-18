# Roadmap

Status as of 2026-12-18: **v1.10.0**, twelve cases live (5 nights each, plain B1 English, 3-letter extras). In play order:

1. The Lighthouse Keeper
2. The Snowbound Bookshop
3. The Paper Crown (theatre)
4. The Name Board of the Dolly Gray (canal boats)
5. The Music Box on the Snowline Sleeper (night train)
6. The Moon Orchid (greenhouse)
7. The Empty Case at the Harbour Museum
8. The Evening Ferry
9. The Hut Guest Book (mountain hut)
10. The Harvest Loaf Card (bakery)
11. The Brass Eyepiece (observatory)
12. The Apples of Old Bess (orchard)

The app itself is feature-complete for now: wheel, ink economy, Help sheet, word cards, story glossary, Lexicon with spaced-repetition review, case shelf, backup/restore, offline install, unit tests and CI checks. Tick items off here when done, and add new findings.

## Next up

1. **Native-speaker Polish check** (list in "Polish to check" below). One short pass by a native speaker.
2. **Plan the next batch of cases (13+).** Target is about 30 cases (roughly six months of nights). Use the `write-case` skill and run `node tools/wordkit.mjs plan` for fresh wheel plans. Cost: use Haiku night agents, a few cases at a time (details in the skill). The word pool is no longer a limit: a planning test produced 40 cases in a row at full difficulty. Core and bonus words may return 10 or more cases later (`REUSE_GAP` in `tools/check-cases.mjs` and `tools/wordkit.mjs`).
3. **A real bedtime playthrough on the phone**, of a case other than the lighthouse (The Snowbound Bookshop has only been played in a desktop browser). Note word difficulty, ink balance, story length, and whether it makes you sleepy.

## To verify on a real Android device

- [ ] The good-night fade (about 10 s), page curl and ink-drop animations feel calm.
- [ ] Story glossary: tapping a dotted word feels right and the underline is visible. On the good-night screen, tapping a glossed word must not restart the fade (not tested in a browser).
- [ ] Clue strip height with long definitions on small screens (it scrolls after about 5 lines). Long pages with the Large text size.
- [ ] Backup: file download, "Copy backup code" and the restore file picker.
- [ ] With reduced motion on (Android: Settings, Accessibility, Remove animations), everything is instant.
- [ ] Case-closed page (1.11.0): the stamp animation feels calm, the stamp and ledger fit small screens, and the Ink shop previews are readable in the dark. Only checked in a desktop browser at 375x812 so far.

## Content

### Polish to check

Words whose Polish translation should get a native-speaker look.

- **Lighthouse extras:** SIR, ARE, HER, LED, ELSE, NOTE.
- **Bookshop:** MASTER "mistrzowski", HEALER "uzdrowiciel", RESENT "mieć za złe", TRADES "zawody, rzemiosła", STARING "wpatrując się". Glossary: vicar "proboszcz, pastor", paste "klej (papierowy), pasta", canoe "kajak, kanu", plough "pług (śnieżny)", logbook.
- **Cases 3-12, core and bonus words:** PIERCE, SPORE, SLIDE "szkiełko", WHINE, vicar, sachet, reels, taped, planted, HAVE, DENT, URGES, SLAB, BAT, LIVEN, TEENS, SHINGLE, RAVE "impreza", GOWN, STOLE, SPITE "przekora", PLAID, flask, DISPLAY, HEIST, TASTE, LINED, LADEN, SHARP, SPEAR, VENTS, STEED "rumak, wierzchowiec", TRUDGE "wlec się, brnąć", LODGE, SNARED "zaczepił się", RALLY, RETAIL "detaliczny", stagehand "pracownik techniczny sceny", lockside "brzeg przy śluzie".
- **Shared extras in `tools/dict.json`:** ACE, GLEN, TUNER, CAPE, SLUMP, TUCKS, RIOT, FONDEST, rouge, ACRE, LEASE, STUB "ogryzek", CRAFT "łódź".

### Smaller items

- [ ] Optionally drop the least common extras (DEMO, TERSE, SLEET) if they feel odd.
- [ ] Lighthouse night 1 page 1 has the anagram blanks GARDEN and DANGER. The text separates them, but check it does not confuse.
- [ ] A few lighthouse pages are at the 20-extras cap and still miss common words (night 2 p3: DATE, LATE, TIDE; night 4 p1: GATE, STAR, NEAR; night 4 p2: CARE, CASE, RACE).
- [ ] The ferry case's core average (5.53) gives a harmless checker WARN about rising difficulty.

## Engineering

- [ ] Check the GitHub Actions versions once a year (currently checkout v7, configure-pages v6, upload-pages-artifact v5, deploy-pages v5, set Dec 2026).
- Screen-reader testing (TalkBack) was considered and dropped as not needed. Wheel letters are keyboard-focusable and the Help sheet traps focus.

## Ideas for later (not planned)

- More Ink shop looks if the first two sell: logbook covers on the title screen, and "save a letter" (buy one free letter hint for later).
- Check after a few weeks of play whether 20 to 25 ink per look feels right (see `ECONOMY.cosmetic`).

- A very soft haptic tick when a word is found (Vibration API, off by default).
- More translation languages via a `tr` map instead of only `pl`.
