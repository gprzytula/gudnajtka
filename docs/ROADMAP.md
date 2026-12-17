# Gudnajtka roadmap

Status as of 2026-12-17: **v1.0.2 is live** and verified installed on an Android phone. Updates work, and Settings shows the version. There is one complete case, "The Lighthouse Keeper" (5 nights). The icon is a sleepy owl.

Tick items off here as they are done, and add new findings.

## 1. Verify on a real Android device

- [ ] Offline: airplane mode → close the app fully → open. It should load and play.
- [ ] Finger drag across the wheel feels smooth, with no accidental page scroll.
- [ ] The home-screen icon changed to the owl (Android refreshes it on its own within about a day).
- [ ] Play nights 1–5 of the lighthouse case. Only page 1 of night 1 was played in a browser. Nights 2–5 passed the content checker but were never played.
- [ ] The good-night fade (about 10 s) and the page curl / ink-drop animations look calm on the phone.
- [ ] With reduced motion on (Android: Settings → Accessibility → Remove animations), everything is instant.
- [ ] Notes from real bedtime use: word difficulty, ink balance, story length, does it make you sleepy?

## 2. Content fixes

- [ ] Native-speaker review of 4 uncertain Polish translations in `cases/lighthouse.json`: RANGE "kuchnia (piec kuchenny)", AIRS "wyniosłe maniery", LANTERN "komora latarni morskiej", COASTER "statek żeglugi przybrzeżnej".
- [ ] Optionally drop the least common extras (DEMO, TERSE, SLEET) if they feel odd.
- [ ] Night 1 page 1 has the anagram blanks GARDEN/DANGER. The text separates them, but check it doesn't confuse.

## 3. Known UI issues

- [ ] Long pages scroll inside the paper box once the bonus line or the completion block appears. Try a tighter layout or a smaller font before scrolling.
- [ ] The bonus stamp (top-right of the page box) can overlap the first line of text.
- [ ] Buy-a-letter cells are about 40–50 px wide on 7-letter words at 360 px, under the 48 px target.
- [ ] The title screen still shows the lighthouse drawing (`lampSvg()` in `js/app.js`). Decide: the owl on the title (app identity), or keep a per-case picture.

## 4. Missing parts (from DESIGN.md or found since)

- [ ] **A second case** (and a third). Different setting, same schema, passes the checker. Only one case exists, so what happens after the final night is untested in practice.
- [ ] **End of all cases:** a calm "more cases coming" screen and/or replay with Lexicon review.
- [ ] **Backup / restore** of progress (Settings → copy backup code / paste to restore). Progress lives only in the browser storage on the device, and reinstalling the app erases it.
- [ ] **Lexicon review** (optional): 2-minute warm-up of 5 found words before a night.
- [ ] Lexicon entries for extra words have no type or example. Add `type`/`ex` to extras in the schema, or accept it.
- [ ] Decide: should the "no help" +1 ◆ bonus also be lost when viewing the free Meaning? (Currently not.)
- [ ] Decide: should the final night offer "Not sure yet"? (Currently not.)

## 5. Engineering hygiene

- [ ] Run `node tools/check-cases.mjs` in the deploy workflow before uploading, so a broken case can't go live.
- [ ] Add `.gitattributes` (`* text=auto eol=lf`) to stop the LF/CRLF warnings on Windows.
- [ ] Small `node --test` tests for `js/economy.js` and `js/store.js` (no packages, built-in test runner).
- [ ] Accessibility pass: labels on the wheel letters and the blanks for screen readers, focus order in the Help sheet.
- [ ] Watch the GitHub Actions versions once a year (updated to checkout v7, configure-pages v6, upload-pages-artifact v5, deploy-pages v5 in Dec 2026).

## 6. Ideas for later (not planned)

- A very soft haptic tick when a word is found (Vibration API, off by default).
- More translation languages via a `tr` map instead of only `pl`.
- A "case generator" workflow: Claude writes a case JSON, the checker validates it, a native speaker reviews the Polish, then commit.
