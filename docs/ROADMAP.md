# Roadmap

Status as of 2026-12-22: **v1.38.0**, thirty-six cases live (including four winter cases that can be opened out of order, see below): a one-night demo, then thirty-one cases of 5 nights each (plain B1 English, 3-letter extras). In play order:

0. The Pumpkin Cup (demo, 1 night: finish a whole case in one sitting)
1. The Lighthouse Keeper
2. The Snowbound Bookstore
3. The Paper Crown (theatre)
4. The Name Board of the Dolly Gray (canal boats)
5. The Music Box on the Snowline Train (night train)
6. The Moon Orchid (greenhouse)
7. The Empty Case at the Harbor Museum
8. The Evening Ferry
9. The Cabin Guest Book (mountain hut)
10. The Harvest Loaf Card (bakery)
11. The Brass Eyepiece (observatory)
12. The Apples of Old Bess (orchard)
13. The Silent Post Office Bell (village post office)
14. The Moon Jug (village pottery studio)
15. The Bird Quilt (village quilt show)
16. The Otter of Saltwick Pier (seaside pier)
17. The Last Bell of Larkwell (village bell tower)
18. The Badger of Thistleby School (village school)
19. The Silver Mouthpiece (village brass band)
20. The Bell of Tram Nine (heritage tram depot)
21. The Miracle of Heron Mill (windmill)
22. The Big Wheel of Hollin Farm (farm dairy)
23. The Barometer of Saltmere (harbour lifeboat station)
24. The Bell of Prosser's Hardware (hardware shop)
25. The Giant Zucchini Cup (allotment show)
26. The Smokehouse Papers (seaside smokehouse)
27. The Clock That Lost Its Song (village clock shop)
28. The Library Van (mobile library)
29. The Copper Urn (cricket pavilion)
30. The Honey Jar (village beekeepers' honey show; `apiary`, 1.25.0)
31. The Boat to Portugal (boatyard, regatta; `boatyard`, 1.25.0)

Dev tools for pictures: `tools/plate-sheet.html` (contact sheet) and `tools/add-plate.mjs` (joins captions). Skills: `write-case` (with `_brief-plate.md`) and `write-haiku`.

The app itself is feature-complete for now: wheel, ink economy, word hunt mode (1.28.0, DESIGN.md section 11; not yet checked on a device), Help sheet, word cards, story glossary, Lexicon with spaced-repetition review, case shelf, backup/restore, offline install, unit tests and CI checks. Tick items off here when done, and add new findings.

**Winter cases (1.24.0)**, flagged `"season": "winter"` in `cases/index.json`, in the list after case 29 (cases 30 and 31 come after them in the file, so the 10-case word gap in the checker counts the winter cases as positions): The Star of Pennyfold Market (`xmasmarket`), The Bell of Frostmere Pond (`icepond`), The Carol Book (`carolchoir`), and since 1.34.0 Per My Last Email (`office`, the last entry in the list). A winter case shows a "Winter case" label and can be opened from the Cases shelf at any time, whatever the play order (1.24.1; since 1.38.0 the other case keeps its place). To verify on a device.

## Player experience plan (review of 1.34.0, Dec 2026)

From reading the code and playing the demo as a new player in a phone-size browser (not on a real phone). The aim is less friction, not more content. Releases in order; All four releases are built.

**Release 1: fix what hurts now (1.35.0)**
- [x] **Night unlock:** a night finished at 00:20 locked the whole next evening (it opened at the following midnight). The next night now opens at 5:00 (`js/night.js`).
- [x] **Ordinary words rejected as wrong:** LOVE fails on the first demo page; 247 of 528 pages reject at least one word from `tools/known-words.txt` (TEAR, RATE, SEAT, READ, TEA). Now answered with a soft "Also a word", as in Word hunt, with no ink or Lexicon entry. Built with one shared list (`data/also-words.txt`) instead of a list per page.
- [x] **Android Back button:** the app never used browser history, so Back closed it. Back now closes the card or Help sheet first, then goes to the menu (`js/back.js`). Tested in a desktop browser only; see the device list below.
- [x] **Last cliffhanger after the solution:** the final night's hook now shows at the top of the accusation screen, and the good-night screen of a solved case ends on a calm closing line.

**Release 2: a smoother page (1.36.0)**
- [x] **Teach the wheel only when needed:** one short hint after two tries of one or two letters, two Clears without Enter, or tapped letters left waiting for 8 seconds, and only until the player has sent a word of 3+ letters (DESIGN.md section 4, `js/wheelhint.js`).
- [x] **Lighter word card:** full card for blanks and the hidden word, one small line for extras (tap it for the card), and a tap outside closes the card.
- [x] **More room for the story:** on screens up to 700 px high the four buttons sit beside the wheel, and the clue strip is smaller. The wheel keeps its size. At 360x640 with Large text the story area grew from 203 to about 305 px.
- [x] **Pinch zoom** on the reading screens (not on the page and word hunt, because of the wheel).

**Release 3: learning that sticks (1.37.0)**
- [x] **Review backlog:** every found word was due at once (13 after the demo), five per review. New words are now first due the next day at 5:00, and extras stay out of review unless the player taps "Add to review" (word card or Lexicon). Old saves are upgraded: their extras leave the review (state v5).
- [x] **Practise recall:** the first review asks for the meaning; after that the Polish and a sentence with a gap take turns, with the first letter given (DESIGN.md section 5). About 5% of example sentences use another form of the word (SEALS: "a red wax seal"), so those words are asked from the Polish.
- [ ] Still to do, planned for before this release: watch one or two new players do the demo night without help.

**Release 4: a better detective story (1.38.0)**
- [x] **Reread closed cases:** "Reread the logbook" on the shelf and on the case-closed page. Clues the player missed are shown too.
- [x] **Case notebook:** "Notes" on the page and the theory screen: clues found, earlier suspicions, suspects (`js/notebook.js`).
- [x] **Keep your place when switching cases:** each case keeps its night, page and 5:00 lock (state v6, `js/progress.js`). Cases left before this version find their place from their finished pages.
- [x] **Choice of next case:** up to three new cases, each with a one-line teaser (`teaser` in `cases/index.json`, checked by the checker).
- [x] Found on the way: on small screens with Large text, tall centred screens cut off their top (part of the last clue before the accusation could not be reached). Fixed.

**Held back:** more regular cases, more Ink shop looks (until ink is seen to pile up), more languages, and streaks, reminders or scores.

## Next up

0. [x] **1.34.0**: new case, Per My Last Email (`office`): an office holiday party murder, the approved style sample as a full case. Flagged as a winter case. Blind test (first letter): 45/48 on 12 pages; pages 3.3, 4.3 and 5.1 were rewritten after the test started and are not tested. Polish to check: RESENT, TERMS, TRADE, TRACED, LINES, NICHE.
0. [x] **1.33.0**: the last five cases retold. All 35 cases now have the new American voice. Blind tests (first letter given) on six of them: 77% to 90%; the weak pages of the 77% case (tram depot) were edited after the test. Still to do: a native-speaker check of the Polish glossary words added in 1.30.0 to 1.33.0.
0. [x] **1.32.0**: ten more cases retold (tram depot to cricket pavilion). Five are left: the three winter cases, apiary and boatyard.
0. [x] **1.31.0**: ten more cases retold (bakery to brass band). Fifteen are left.
0. [x] **1.30.0**: the first ten cases retold in modern American English, with real crimes and twists (`fix-case` skill, "Retell a case").
0. [x] **1.29.0**: word meanings are always shown (no "Show the meaning" button, no Meaning option in Help), and a typed variation of a listed word counts as that word (`js/family.js`).
1. [x] **Native-speaker Polish check** done (Dec 2026): the full "Polish to check" list was reviewed by the player, no changes needed. The haiku (Japanese, romaji, Polish) check is separate (see the haiku section).
2. **Next cases (14+).** Case 15, The Bird Quilt, shipped in 1.17.0 (Polish to check: SLAVE "harować", AGED, PLOVER, POLAR). Case 16, The Otter of Saltwick Pier, shipped in 1.18.0. Case 17, The Last Bell of Larkwell, shipped in 1.19.0 (Polish to check: TREBLE, SCORES, RIOTS, SENATE, TUFT, BLIND, PLEASE). Case 18, The Badger of Thistleby School, shipped in 1.20.0 (word pool is thin: avg core length 5.53, so the difficulty WARN is expected; longer-word plans may need a lower --avg or fewer reuse gaps). Cases 19 and 20 shipped in 1.21.0, cases 21 to 25 in 1.22.0 (planned at --avg 5.3, so avg core length is 5.37 to 5.47 and the difficulty WARN is expected; written as five cases in parallel with Haiku agents). The wheel planner ran out of words after case 20, so about 380 more common words were added to tools/words.txt (plans work again at --avg 5.3 to 5.4). Expect to add words again after a few more cases. Target is about 30 cases (roughly six months of nights). Use the `write-case` skill and run `node tools/wordkit.mjs plan` for fresh wheel plans. Cost: use Haiku night agents, a few cases at a time (details in the skill). The word pool is no longer a limit: a planning test produced 40 cases in a row at full difficulty. Core and bonus words may return 10 or more cases later (`REUSE_GAP` in `tools/check-cases.mjs` and `tools/wordkit.mjs`).
3. [x] **Bedtime playthrough** done (Dec 2026). Finding: the words are a little hard to guess, so 1.26.0 adds the "Light the letters" setting. Still to check on the phone: does it help?

4. **Guessability fix, case by case** (from the Dec 2026 playthrough: the text often does not point to the blank word, and the English is too literary). Blind guess test (word length only) on four cases before the fix: demo 50%, lighthouse 48%, boatyard 25%, xmasmarket 25%. The skill measures with the first letter shown (`blind --first`, close to real play). Use the `fix-case` skill: Haiku agents rewrite the page texts only (blanks, wheels and saved progress unchanged), a fresh Haiku guesser re-tests, target 80%+. Rules now in `docs/WRITING-CASES.md` and the night brief, so new cases are written this way. Done (before → after):
   - demo (strict 50% → 92%); **retold**, Dec 2026 (not blind-tested)
   - boatyard (strict 25% → 57%; first letter 63% → 87%); **retold**, Dec 2026
   - lighthouse (first letter 85% → 85%, page 5.1 repaired; already good, 3 sentences edited); **retold**, Dec 2026 (85%)
   - bookshop (first letter 82% → 88%); **retold**, Dec 2026 (not blind-tested)
   - canalboat (first letter 83% → 83%; pages 2.2 and 4.1 edited after, not retested); **retold**, Dec 2026
   - nighttrain (first letter 67% → 82%, weak pages edited after); **retold** in the new American voice with a new twist, Dec 2026 (85%; 3.1 edited after).
   - greenhouse (first letter 73% → 90%); **retold**, Dec 2026
   - museum (first letter 62% → 83%); **retold**, Dec 2026
   - ferry (first letter 75% → 90%); **retold**, Dec 2026
   - mountainhut (first letter 78% → 82%); **retold**, Dec 2026
   - bakery (first letter 60% → 80%); **retold**, Dec 2026
   - observatory (first letter 68% → 87%); **retold**, Dec 2026
   - orchard (first letter 80% → 90%); **retold**, Dec 2026
   - postoffice (first letter 77% → 80%); **retold**, Dec 2026
   - pottery (first letter 73% → 78%); **retold**, Dec 2026
   - quilt (first letter 68% → 82%); **retold**, Dec 2026
   - pier (first letter 72% → 87%); **retold**, Dec 2026
   - chimes (first letter 73% → 87%); **retold**, Dec 2026
   - badger (first letter 73% → 92%); **retold**, Dec 2026
   - brassband (first letter 77% → 87%); **retold**, Dec 2026
   - tramdepot (first letter 70% → 90%); **retold**, Dec 2026
   - windmill (first letter 75% → 87%); **retold**, Dec 2026
   - dairy (first letter 68% → 87%); **retold**, Dec 2026
   - lifeboat (first letter 63% → 88%); **retold**, Dec 2026
   - ironmonger (first letter 58% → 85%); **retold**, Dec 2026
   - allotment (first letter 65% → 90%); **retold**, Dec 2026
   - smokehouse (first letter 68% → 87%); **retold**, Dec 2026
   - clockshop (first letter 67% → 83%); **retold**, Dec 2026
   - mobilelibrary (first letter 70% → 83%); **retold**, Dec 2026
   - cricketpavilion (first letter 73% → 93%); **retold**, Dec 2026
   - xmasmarket (first letter 65% → 83%); **retold**, Dec 2026
   - icepond (first letter 68% → 88%); **retold**, Dec 2026
   - carolchoir (first letter 58% → 83%); **retold**, Dec 2026
   - apiary (first letter 68% → 78%); **retold**, Dec 2026
   - theatre (first letter 63% → 78%, weak pages edited after); **retold**, Dec 2026

## Planned features (specs in DESIGN.md sections 9 and 10)

Two features, built in this order. Each phase ends with tests, checker, `APP_VERSION` bump and a push.

**A. Case picture and Plate page (shipped in 1.12.0)**
1. [x] **State v3 + plumbing.** `plates` in `js/store.js` (migration, test), `js/plate.js` with tests, `validatePlate` in the checker, `sw.js` precaches `c.plate`, `pages.yml` unchanged (`cases/` already copied).
2. [x] **Plate screen.** Render shapes with `createElementNS`, fade the new pieces, caption under it, "Turn the page" to Theory. Test on `tests/dev-case.json` with a small test picture.
3. [x] **Lighthouse picture (quality bar).** The main agent draws 15 layers and 5 captions. Look at it on a phone-size screen; decide who draws the rest.
4. [x] **Shelf thumbnail and case-closed picture.**
5. [x] **`write-case` skill step "picture"** (`_brief-plate.md`), and pictures for all 13 cases (cases 2 to 12 and the demo drawn in 1.13.0). Still to do: a look at each picture on a phone, and a check that no picture shows the culprit's secret too early.

**B. Haiku shelf (shipped in 1.12.0)**
1. [x] **Engine.** `js/haiku.js` + tests, `ECONOMY.haiku`, `haiku` in state v3 (done with A1), checker for `data/haiku.json`.
2. [x] **Shelf and slip screens** with 6 sample haiku; title link; ink and unseal animation.
3. [x] **Themes (1.16.0):** each slip has a mood theme (6 themes); the shelf shows one slip per theme instead of the current season. Check on a phone that the theme names fit the slips.
3. [x] **Content: 58 haiku written** (23 added in 1.13.0, winter now has 12). A few more are welcome but not needed.
4. [x] **Good-night haiku** setting.
5. [ ] **Checks before release:** Japanese and romaji against a reliable source, Polish by a native speaker, interpretations kept plain B1. The Japanese text, romaji, and Polish readings of all 58 haiku need a native-speaker check before they are called verified.

**Open questions:** the haiku price (20 ◆, raised from 15 in 1.23.1 along with about 12% lower ink rewards) and the number of pieces (15) may change after a real-phone playthrough; a second ink tier (tiered cosmetics) is held back until we see if ink still piles up.

Releases A and B shipped together as 1.12.0.

## To verify on a real Android device

- [ ] 1.38.0: the update keeps the current case and page; opening a winter case and coming back continues at the same place; "Notes" fits the top bar and is easy to read at bedtime; Back closes Notes, and leads from a reread case to the shelf.
- [ ] 1.37.1, new icon (G moon with a flame): the round crop looks right on the home screen. An already installed app may keep the old icon for a while, until Chrome updates it.
- [ ] 1.37.0, review: the questions from Polish and from a sentence feel calm and not too hard, the first letter is enough help, and "Add to review" on the word card is easy to understand. After the update, an existing save keeps its words and its extras are no longer in the review.
- [ ] 1.36.0, pinch zoom: works on the intro, solution and Lexicon, is off on the page screen, and a zoomed-in screen goes back to normal size on the next screen.
- [ ] 1.36.0: tapping outside the word card closes it without surprises, the line for extras is easy to tap, and on a small phone the buttons beside the wheel are not hit while dragging.
- [ ] 1.35.0, Back button in the installed app: it closes the Help sheet, then the word card, then goes to the menu, and closes the app only from the title screen. Also try it right after opening the app into a half-done page, before touching anything: Chrome may ignore history entries made before the first tap, so Back may close the app there (no progress is lost).
- [ ] 1.35.0: "Also a word" is easy to notice but calm, at bedtime brightness.
- 1.29.0: meanings always visible (clue strip and lines under the page text, tap a line to choose a word); typed variations (HELPS for HELP) count as the listed word. Check on a phone. To do: `docs/screenshots/help.png` in the README still shows the old Meaning option.
- Word card (1.27.0): stays until "Got it"; check it does not get in the way of the wheel, and that "Too simple, skip Lexicon" and the Lexicon "Hidden simple words" list work.
- Rereading pages (1.15.1): "Previous page" on the page screen and "Reread the pages" on the suspects screen; check no ink is granted twice.

- [ ] The good-night fade (about 10 s), page curl and ink-drop animations feel calm.
- [ ] Story glossary: tapping a dotted word feels right and the underline is visible. On the good-night screen, tapping a glossed word must not restart the fade (not tested in a browser).
- [ ] Clue strip height with long definitions on small screens (it scrolls after about 5 lines). Long pages with the Large text size.
- [ ] Backup: file download, "Copy backup code" and the restore file picker.
- [ ] With reduced motion on (Android: Settings, Accessibility, Remove animations), everything is instant.
- [ ] Case-closed page (1.11.0): the stamp animation feels calm, the stamp and ledger fit small screens, and the Ink shop previews are readable in the dark. Only checked in a desktop browser at 375x812 so far.
- [ ] Plate screen (1.12.0): the new pieces fade in slowly and the picture reads well on a phone at bedtime.
- [ ] Haiku shelf (1.12.0) on a phone at bedtime: the sealed slips, the ink unseal, and the Japanese, romaji, English and Polish text all fit small screens.

## Content

### Polish to check

Words whose Polish translation should get a native-speaker look. **All reviewed by the player in Dec 2026, no changes needed.** The list stays as a record of what was checked.

- **Lighthouse extras:** SIR, ARE, HER, LED, ELSE, NOTE.
- **Bookshop:** MASTER "mistrzowski", HEALER "uzdrowiciel", RESENT "mieć za złe", TRADES "zawody, rzemiosła", STARING "wpatrując się". Glossary: vicar "proboszcz, pastor", paste "klej (papierowy), pasta", canoe "kajak, kanu", plough "pług (śnieżny)", logbook.
- **Postoffice (case 13):** WHITER, THREW, EARTHS, PEARLS, SCOOP, TONIC, SAGE, MINCE, CHAIN, regal, galley, tissue.
- **Quilt (case 15):** SLAVE "harować", AGED "w wieku", THRUST, PEER "rówieśnik", PLOVER, caretaker, newcomer, vicar, committee.
- **Pier (case 16):** SMASH "rozbijać się", MARSHES "mokradła", SAINT, TEASING, FINDER, FORMAL, SLOTH, SIEGE, SURLY; glossary canvas, chestnut, gadget, mechanic, trolley.
- **Chimes (case 17):** TREBLE "najwyższy dzwon", SCORES "mnóstwo", RIOTS "feeria barw", BEER (ginger beer in the text), PLEASE, PALED, CRANE, RIDGE, BLIND "roleta", STERN, TUFT, sally.
- **School (case 18):** WILDER, WIRED, ROOST, MOST, SODA "chleb sodowy", BEARD, DIET, MORALLY, STAID, SENT, ROLL, MATCH, STOMACH, RAID, PLANE, MEANT, ROARED, HEATER, BORDER, boarder "wychowanek internatu".
- **Brassband (case 19):** TRAMPS, SPAR, SPRITE, LUNAR, FLING, JACKS (the game), SKATE, PUTTER, TEMPT, RAVING, FEVER, BELLOWS "miech", harmonium.
- **Cases 21-25 (1.22.0):** windmill GLOBE "klosz", FEELS, MERIT, STANDBY, LATTER, canes; dairy DOLLARS (odd in a British village), MASKED, MADNESS, SPREE, DOCTORS (vets); lifeboat BEING, SALOON, LOANS, FORMATS, STEM "rurka", MATES; ironmonger RATES, MICRO, CLIMATE, NORMS, READS, thee; allotment LEST, SNEAKER (gloss as trainer), SNIPE, SEWER, CADETS, MARBLE, RAILS.
- **Cases 30-31 (1.25.0):** apiary YOGHURT/YOGURT (both are blanks on night 5 page 1), STARVED "pozbawiony" (figurative), LEAPED, PALED, DEALS, CATCH "zdążyć na", GEARS, SNARE, OUGHT, STARED, PANELS, RATHER, TURNED, TUNED, TRUE, hive, bunting; boatyard FILTER "sączek", RIDERS, RIDGE, ACTING, GAINS, CEASE, SLANG, BELTS, HEARD, PLANE "strug", RANCH "ranczo", MANOR, REAP, RAISE, regatta, sailmaker, stern, loft, lathe, staging, quay "nabrzeże, keja".
- **Winter cases (1.24.0):** xmasmarket cutter "foremka", TIED, SHOT, TILE, RACING, MALLS, REALMS, LACED, CLEAR, LIVER; icepond OBLIGED, BOILED, THOUGH, SEDAN, TUTORS "instruktorzy", SNIPPED, PACE, LEANED, GRADE, PECAN, SPLICE; carolchoir STAMP, TRAMPS, PASTE, SPLAT, TREBLE "dyskant", SLASH, ACRE, TRASH, SPEAR, RATTLE, RAIDED, BRAIDED, mince pie.
- **Cases 26-29 (1.23.0):** smokehouse PRICKED, CRIED, CURRENT, NODES, FONTS, GROWN, OWING, RATE, SMART, TAPED, PANEL, TONIC, CREEP, ERECT, THINKS, GRIEF, ELDERS, flask, gull, hinges; clockshop TAILED, DELTA, STAKE, TUCKS, STARK, TONICS, FLORA, FORUM, HUNTERS, USHER, CLEARS, barrel "bęben", chime "kurant", vicar, earful, flair; mobilelibrary ROTATE, TREATS, TIER, SUPPORT, PROPS, SPROUT, RATIO, LADEN, LEAN, SNARED, ROPED, RANGE, CRUDE, DROP, GLENS, RINGS, BEATS, SALES, CASES; cricketpavilion SWORE, PLEAS, MULES, OUNCE, CURVE, GENES, SEEING, BLADE, TREAD, CHATTER, STEAD, RING, GRIND, urn "bojler".
- **Tramdepot (case 20):** ITCHES, CLOTHE, BRAY, TREATY, TERM, TRIM, ROBE, PATCHED, COSTUME, CUSTOM, TOKEN, FINED, WHILST, WHITES, DIVERS, SLIPPER, PERIL, FEASTS, bowler, curator.
- **Cases 3-12, core and bonus words:** PIERCE, SPORE, SLIDE "szkiełko", WHINE, vicar, sachet, reels, taped, planted, HAVE, DENT, URGES, SLAB, BAT, LIVEN, TEENS, SHINGLE, RAVE "impreza", GOWN, STOLE, SPITE "przekora", PLAID, flask, DISPLAY, HEIST, TASTE, LINED, LADEN, SHARP, SPEAR, VENTS, STEED "rumak, wierzchowiec", TRUDGE "wlec się, brnąć", LODGE, SNARED "zaczepił się", RALLY, RETAIL "detaliczny", stagehand "pracownik techniczny sceny", lockside "brzeg przy śluzie".
- **Shared extras in `tools/dict.json`:** ACE, GLEN, TUNER, CAPE, SLUMP, TUCKS, RIOT, FONDEST, rouge, ACRE, LEASE, STUB "ogryzek", CRAFT "łódź".

### Smaller items

- [x] Odd extras (1.24.2): DEMO dropped from lighthouse night 1 page 2. TERSE and SLEET kept (real words that fit their cases).
- [x] Lighthouse night 1 page 1 anagram blanks GARDEN and DANGER reread (1.24.2): each sentence fits only one word, so no change.
- [x] Lighthouse pages at the 20-extras cap (1.24.2): DATE, LATE, TIDE (night 2 p3), GATE, STAR, NEAR (night 4 p1) and CARE, CASE, RACE (night 4 p2) swapped in for LID, SAD, SIT, GAS, ANT, NET, CAT, OAR, RAT.
- [x] xmasmarket night 5 (1.24.2): the TIED bonus line no longer names Nadia (now "the ribbons on the candle stall").
- [x] Picture captions checked (1.24.2): no case names its culprit in the night 1-4 captions (the museum caption on night 4 mentions Ida's sister Rose, but the story reveals that on the same night). The drawn shapes were also looked at for all cases up to layer 12 on the contact sheet (`tools/plate-sheet.html?layers=12`): they show places and objects, not the culprit or the motive, so no early reveal. How they look on a phone is still open.
- [x] Difficulty WARN (this release): the checker now warns only when a case's average core length is more than 0.15 below an earlier case's (`DIFFICULTY_SLACK` in `tools/check-cases.mjs`). The six small drops (ferry, pier, badger, brassband, windmill, icepond, all under 0.15) no longer warn.
- [x] Cases 30-31 checked in a 375x812 browser (blank, 3-letter extra, both listed in the index with working pictures), and the windmill, dairy and lifeboat pictures reviewed at layer 15: fine.

## Engineering

- [ ] Check the GitHub Actions versions once a year (checked 19 Dec 2026: checkout v7, configure-pages v6, upload-pages-artifact v5, deploy-pages v5 are all the latest majors; next check Dec 2027).
- Screen-reader testing (TalkBack) was considered and dropped as not needed. Wheel letters are keyboard-focusable and the Help sheet traps focus.

## Ideas for later (not planned)
- [x] Word difficulty (playtest, Dec 2026: "a little hard to guess"): shipped the Settings option "Light the letters of a word" (1.26.0): tapping a blank fades the wheel letters it does not use. Still open: easier early words, or a free first letter, if the player still finds it hard.

- More Ink shop looks if the first two sell: logbook covers on the title screen, and "save a letter" (buy one free letter hint for later).
- Check after a few weeks of play whether 20 to 25 ink per look feels right (see `ECONOMY.cosmetic`).

- A very soft haptic tick when a word is found (Vibration API, off by default).
- More translation languages via a `tr` map instead of only `pl`.
