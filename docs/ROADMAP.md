# Gudnajtka roadmap

Status as of 2026-12-17: **v1.0.2 is live** and verified installed on an Android phone. Updates work, and Settings shows the version. There is one complete case, "The Lighthouse Keeper" (5 nights). The icon is a sleepy owl.

Tick items off here as they are done, and add new findings.

## 0. Next: make the app ready for months of content

Goal: improve the app before writing more stories. The target is a few months of nightly play: many cases and thousands of words. One case is 5 nights, 15 pages, 60 blank words, 15 bonus words and about 100 extras. So about 90 nights means about 18 cases and over 1,000 core words. That shapes the work below.

1. ✅ (1.1.0, check on the phone) **Animations, calmer and richer.** Replace the plain fades with a small, shared motion language: ink that soaks into the paper when a word is written, a slow page turn between pages, the wheel letters settling gently, a candle flicker that slowly dims through the night, and the owl on the title blinking slowly. Keep opacity/transform only, 400–1200 ms, and instant under reduced motion.
2. ✅ (1.1.0, check file save and clipboard on the phone) **Protect progress:** backup/restore (export a file or code, import it). Do this before anything that might need a reinstall.
3. **Many cases:** a case shelf (finished, current and coming cases), a calm "next case" start after a solution, and an end-of-all-cases screen.
4. **Lexicon at scale:** group by case and night, a "learned" mark, and a short optional review before a night, with spaced repetition (words you missed return sooner). No streaks or scores.
5. ✅ (1.1.0) **Content pipeline:** run the checker in CI, a cross-case check (no core word repeated across cases, difficulty rising from case to case), and `docs/WRITING-CASES.md` so a case can be drafted, checked and reviewed quickly.
6. **Known UI issues** (section 3). The title screen now shows the owl (1.1.0).

## 1. Verify on a real Android device

- [x] Offline: airplane mode → close the app fully → open. It should load and play. (Works.)
- [x] Finger drag across the wheel feels smooth, with no accidental page scroll. (Works.)
- [ ] The home-screen icon changed to the owl. Still the old icon on 2026-12-17. Chrome refreshes an installed app's icon only when it rechecks the manifest, which can take a few days of opening the app. Reinstalling would force it, but wait for backup/restore first so no progress is lost.
- [ ] Play nights 1–5 of the lighthouse case. Only page 1 of night 1 was played in a browser. Nights 2–5 passed the content checker but were never played.
- [ ] The good-night fade (about 10 s) and the page curl / ink-drop animations look calm on the phone. First feedback: animations work but "can be better". See section 0.
- [ ] With reduced motion on (Android: Settings → Accessibility → Remove animations), everything is instant.
- [ ] Notes from real bedtime use: word difficulty, ink balance, story length, does it make you sleepy?

## 2. Content fixes

- [x] Native-speaker review of 4 uncertain Polish translations (checked: fine) in `cases/lighthouse.json`: RANGE "kuchnia (piec kuchenny)", AIRS "wyniosłe maniery", LANTERN "komora latarni morskiej", COASTER "statek żeglugi przybrzeżnej".
- [ ] Optionally drop the least common extras (DEMO, TERSE, SLEET) if they feel odd.
- [ ] Night 1 page 1 has the anagram blanks GARDEN/DANGER. The text separates them, but check it doesn't confuse.

## 3. Known UI issues

- [ ] Long pages scroll inside the paper box once the bonus line or the completion block appears. Try a tighter layout or a smaller font before scrolling.
- [ ] The bonus stamp (top-right of the page box) can overlap the first line of text.
- [ ] Buy-a-letter cells are about 40–50 px wide on 7-letter words at 360 px, under the 48 px target.
- [x] (owl since 1.1.0) The title screen still shows the lighthouse drawing (`lampSvg()` in `js/app.js`). Decide: the owl on the title (app identity), or keep a per-case picture.

## 4. Missing parts (from DESIGN.md or found since)

- [ ] **A second case** (and a third). Different setting, same schema, passes the checker. Only one case exists, so what happens after the final night is untested in practice.
- [ ] **End of all cases:** a calm "more cases coming" screen and/or replay with Lexicon review.
- [x] **Backup / restore** (built; file download, clipboard and file picker still to verify on Android) of progress (Settings → copy backup code / paste to restore). Progress lives only in the browser storage on the device, and reinstalling the app erases it.
- [ ] **Lexicon review** (optional): 2-minute warm-up of 5 found words before a night.
- [ ] Lexicon entries for extra words have no type or example. Add `type`/`ex` to extras in the schema, or accept it.
- [ ] Decide: should the "no help" +1 ◆ bonus also be lost when viewing the free Meaning? (Currently not.)
- [ ] Decide: should the final night offer "Not sure yet"? (Currently not.)

## 5. Engineering hygiene

- [x] Run `node tools/check-cases.mjs` in the deploy workflow before uploading, so a broken case can't go live.
- [x] Add `.gitattributes` (`* text=auto eol=lf`) to stop the LF/CRLF warnings on Windows.
- [ ] Small `node --test` tests for `js/economy.js` and `js/store.js` (no packages, built-in test runner).
- [ ] Accessibility pass: labels on the wheel letters and the blanks for screen readers, focus order in the Help sheet.
- [ ] Watch the GitHub Actions versions once a year (updated to checkout v7, configure-pages v6, upload-pages-artifact v5, deploy-pages v5 in Dec 2026).

## 6. Ideas for later (not planned)

- A very soft haptic tick when a word is found (Vibration API, off by default).
- More translation languages via a `tr` map instead of only `pl`.
- A "case generator" workflow: Claude writes a case JSON, the checker validates it, a native speaker reviews the Polish, then commit.
