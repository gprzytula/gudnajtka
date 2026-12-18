# Gudnajtka roadmap

Status as of 2026-12-18: **v1.10.0**. Twelve cases: "The Lighthouse Keeper", "The Snowbound Bookshop", "The Paper Crown" (theatre), "The Name Board of the Dolly Gray" (canal boats), "The Music Box on the Snowline Sleeper" (night train), "The Moon Orchid" (greenhouse), "The Empty Case at the Harbour Museum", "The Evening Ferry", "The Hut Guest Book", "The Harvest Loaf Card", "The Brass Eyepiece" and "The Apples of Old Bess" (5 nights each, plain B1 English, 3-letter extras). Lexicon review, case shelf, unit tests and CI checks are in. New cases are written with the `write-case` skill.

## Done on 2026-12-18 (v1.2.0 to v1.6.0)

- 1.2.0: case shelf, next-case note, end-of-all-cases message.
- 1.3.0: Lexicon "By night" grouping, learned mark, optional "Review words" (spaced repetition); UI fixes (stamp, spacing, buy-a-letter cells); keyboard access for wheel and Help sheet; unit tests in CI.
- 1.3.1: lighthouse story rewritten in plain B1 English after the first playthrough; 3-letter extras (cap raised to 20).
- 1.4.0: second case, The Snowbound Bookshop.
- 1.5.0: story glossary. Hard words in story text (intros, pages, bonus lines, cliffhangers, suspect lines, solution) get a dotted underline; tapping one shows meaning + Polish and adds it to the Lexicon as "From the story". The checker fails any rare story word that isn't glossed (`tools/known-words.txt` = plain B1 list; `node tools/wordkit.mjs rare <case>` lists them). Both cases glossed. **Check on the phone:** tap feel and underline visibility; on the good-night screen a tap on a word must not restart the fade (not tested in the browser); Polish: vicar "proboszcz, pastor", paste "klej (papierowy), pasta", canoe "kajak, kanu", plough "pług (śnieżny)", logbook.
- 1.6.0: clue strip. A strip between the page and the wheel always shows the chosen blank (highlighted; first open blank by default): a one-tap "Show the meaning of the N-letter word · free" button, then the type, definition and (if bought) Polish. No scrolling and no Help menu needed for the free hint. Meanings of other open words stay as lines in the page. **Check on the phone:** strip height with long definitions on small screens (it scrolls after ~5 lines).
- Tooling: `tools/wordkit.mjs` (wheel ideas, spellable words, extras filled from a dictionary of every word already defined, draft assembler) and the `write-case` skill (plan, 5 nights in parallel, assemble, check). Target: a case in well under 18 minutes, batches of ~6.

## Next session: start here

Note (write-case tooling, 2026-12-18): `wordkit plan` proposes all 15 wheels and skips words used in other drafts, `story` prints story text only, `clash` checks a batch, and `tools/dict.json` holds shared extras definitions. `tools/words.txt` grew to about 5,800 words. **Capacity:** core and bonus words may come back 10 or more cases later (checker and planner, `REUSE_GAP` in both tools). A test planned 40 cases in a row at full difficulty (avg 5.55), so the word pool is no longer a limit.

1. **Native-speaker Polish check, then plan the next batch.** All twelve planned cases are live (1.10.0 added mountainhut, bakery, observatory, orchard; ferry core avg 5.53 gives a harmless checker WARN). The `drafts/` plans are used up: for case 13+ run `wordkit plan` again. **Cost lesson:** use Haiku agents (`.claude/skills/write-case/_brief-*.md`), a few at a time; ~55 Sonnet agents at once used the whole 5-hour limit. Haiku nights needed a few continuity fixes from the review but were fine. Polish to check (1.7.0-1.9.0): PIERCE, SPORE, SLIDE "szkiełko", WHINE, vicar, sachet, reels, taped, planted, HAVE, DENT, URGES, SLAB, BAT, LIVEN, TEENS, SHINGLE, RAVE "impreza", GOWN, STOLE, SPITE "przekora", PLAID, flask, DISPLAY, HEIST, TASTE, LINED, LADEN, SHARP, SPEAR, VENTS, STEED "rumak, wierzchowiec", TRUDGE "wlec się, brnąć", LODGE, SNARED "zaczepił się", RALLY, RETAIL "detaliczny", stagehand "pracownik techniczny sceny", lockside "brzeg przy śluzie", and the new shared extras in `tools/dict.json` (ACE, GLEN, TUNER, CAPE). Also check: SLUMP, TUCKS, RIOT, TEENS, FONDEST, rouge, ACRE, TUNER, LEASE, STUB "ogryzek", CRAFT "łódź" (extras in tools/dict.json).
2. **Waiting on the user's phone:** a playthrough of The Snowbound Bookshop, and a native check of the uncertain Polish listed in section 2 and section 4.
3. Small open items: section 1 (bedtime notes, optional reduced motion), section 2 (GARDEN/DANGER, odd extras), section 5 (yearly Actions check).

Tick items off here as they are done, and add new findings.

## 0. Done: make the app ready for months of content

Goal: improve the app before writing more stories. The target is a few months of nightly play: many cases and thousands of words. One case is 5 nights, 15 pages, 60 blank words, 15 bonus words and about 100 extras. So about 90 nights means about 18 cases and over 1,000 core words. That shapes the work below.

1. ✅ (1.1.0, check on the phone) **Animations, calmer and richer.** Replace the plain fades with a small, shared motion language: ink that soaks into the paper when a word is written, a slow page turn between pages, the wheel letters settling gently, a candle flicker that slowly dims through the night, and the owl on the title blinking slowly. Keep opacity/transform only, 400–1200 ms, and instant under reduced motion.
2. ✅ (1.1.0, check file save and clipboard on the phone) **Protect progress:** backup/restore (export a file or code, import it). Do this before anything that might need a reinstall.
3. ✅ (1.2.0, tested with a temporary second case) **Many cases:** a case shelf (Cases on the title screen once there are 2+ cases), a calm "next case" note on the good-night screen, and an end-of-all-cases message. Switching between unfinished cases is deliberately not allowed (one position is saved).
4. ✅ (1.3.0) **Lexicon at scale:** "By night" grouping, a "learned" mark (manual, or after 5 correct reviews in a row), and an optional "Review words" warm-up on the title screen (5 due words; remembered words wait 1/3/7/14/30 days, missed words return after 6 hours). No streaks or scores.
5. ✅ (1.1.0) **Content pipeline:** run the checker in CI, a cross-case check (no core word repeated across cases, difficulty rising from case to case), and `docs/WRITING-CASES.md` so a case can be drafted, checked and reviewed quickly.
6. ✅ (1.3.0) **Known UI issues** (section 3): fixed, check on the phone.

## 1. Verify on a real Android device

- [x] Offline: airplane mode → close the app fully → open. It should load and play. (Works.)
- [x] Finger drag across the wheel feels smooth, with no accidental page scroll. (Works.)
- [x] (2026-12-18) The owl shows and looks nice. Earlier note: still the old icon on 2026-12-17. Chrome refreshes an installed app's icon only when it rechecks the manifest, which can take a few days of opening the app. Reinstalling would force it, but wait for backup/restore first so no progress is lost.
- [x] (2026-12-18) First full playthrough of the lighthouse case on the phone. Feedback is in section 2.
- [ ] The good-night fade (about 10 s) and the page curl / ink-drop animations look calm on the phone. First feedback: animations work but "can be better". See section 0.
- [ ] (optional, only if you use it) With reduced motion on (Android: Settings → Accessibility → Remove animations), everything is instant.
- [ ] Notes from real bedtime use: word difficulty, ink balance, story length, does it make you sleepy?

## 2. Content fixes

- [x] Native-speaker review of 4 uncertain Polish translations (checked: fine) in `cases/lighthouse.json`: RANGE "kuchnia (piec kuchenny)", AIRS "wyniosłe maniery", LANTERN "komora latarni morskiej", COASTER "statek żeglugi przybrzeżnej".
- [x] (1.3.1) **Story language is too old-fashioned** (playthrough 2026-12-18): even knowing the blank words, a non-native reader does not always follow the whole story. Rewrite page text, intros, cliffhangers and the solution in plain modern B1 English (short sentences, no idioms or archaic phrasing), keeping every blank, bonus and clue. Add the rule to `docs/WRITING-CASES.md`.
- [x] (1.3.1) **3-letter words are rejected** (playthrough 2026-12-18): blanks are 4+ letters by design, but no page lists any 3-letter extras, so common words like ARE or SEA give nothing. Add common 3-letter extras (the checker already allows them; raise the 10-extras cap if needed). Done: 133 three-letter and 22 other extras added; cap raised to 20. A few pages are at the cap and still miss some common words (night 2 p3: DATE, LATE, TIDE; night 4 p1: GATE, STAR, NEAR; night 4 p2: CARE, CASE, RACE). Native-speaker check of a few Polish extras: SIR, ARE, HER, LED, ELSE, NOTE.
- [ ] Optionally drop the least common extras (DEMO, TERSE, SLEET) if they feel odd.
- [ ] Night 1 page 1 has the anagram blanks GARDEN/DANGER. The text separates them, but check it doesn't confuse.

## 3. Known UI issues

- [x] (1.3.0, check on phone) Long pages: tighter spacing and line height. They can still scroll on small phones with the large text size.
- [x] (1.3.0) Bonus stamp is smaller and sits in the page-number row; no overlap.
- [x] (1.3.0, fine on the phone) Buy-a-letter cells: gaps removed so each tap target is about 48 px (7 letters at 360 px); 8+ letters are still a little narrower.
- [x] (owl since 1.1.0) The title screen still shows the lighthouse drawing (`lampSvg()` in `js/app.js`). Decide: the owl on the title (app identity), or keep a per-case picture.

## 4. Missing parts (from DESIGN.md or found since)

- [x] (1.4.0) **A second case:** "The Snowbound Bookshop" (avg core length 5.55). Played only in a browser (night 1 page 1); play it through on the phone. Polish to check: MASTER "mistrzowski", HEALER "uzdrowiciel", RESENT "mieć za złe", TRADES "zawody, rzemiosła", STARING "wpatrując się".
- [ ] **Content pace:** about 30 cases for 6 months. Use the `write-case` skill in batches of ~6 (one setting and difficulty step each), then one short list of uncertain Polish for a native check. Next: first batch (cases 3-8).
- [x] (1.2.0) **End of all cases:** a calm "more cases coming" screen and/or replay with Lexicon review.
- [x] **Backup / restore** (built; file download, clipboard and file picker still to verify on Android) of progress (Settings → copy backup code / paste to restore). Progress lives only in the browser storage on the device, and reinstalling the app erases it.
- [x] (1.3.0) **Lexicon review**.
- [x] Extras may optionally have `type` and `ex`; the Lexicon shows them when present. Not required (see docs/WRITING-CASES.md).
- [x] Decided: viewing the free Meaning does NOT cost the "no help" +1 ◆ bonus (only Polish or letters do).
- [x] Decided: the final night has no "Not sure yet"; the accusation must name someone.

## 5. Engineering hygiene

- [x] Run `node tools/check-cases.mjs` in the deploy workflow before uploading, so a broken case can't go live.
- [x] Add `.gitattributes` (`* text=auto eol=lf`) to stop the LF/CRLF warnings on Windows.
- [x] (1.3.0) `node --test tests/*.test.mjs` covers economy, store and lexicon; also run in CI.
- [x] (1.3.0, partly) Wheel letters are keyboard-focusable and the wheel has a group label; the Help sheet traps focus and returns it to the Help button. Screen-reader (TalkBack) testing dropped: not needed.
- [ ] Watch the GitHub Actions versions once a year (updated to checkout v7, configure-pages v6, upload-pages-artifact v5, deploy-pages v5 in Dec 2026).

## 6. Ideas for later (not planned)

- A very soft haptic tick when a word is found (Vibration API, off by default).
- More translation languages via a `tr` map instead of only `pl`.
- A "case generator" workflow: Claude writes a case JSON, the checker validates it, a native speaker reviews the Polish, then commit.
