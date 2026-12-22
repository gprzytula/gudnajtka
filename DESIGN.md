# Gudnajtka: design

The spec for the app: flow, economy, screens, data and security. A calm bedtime word-puzzle mystery for Android, installed as a PWA. Each night you solve letter wheels to fill the torn pages of a detective case, learn the words you find, and end on a cliffhanger. It has no ads, no account, no server and no npm packages.

Other docs: [README](README.md) (overview, install), [docs/WRITING-CASES.md](docs/WRITING-CASES.md) (story and language rules), [docs/ROADMAP.md](docs/ROADMAP.md) (what is next).

---

## 1. Goals and rules

| Goal | What it means in the app |
|---|---|
| Helps you fall asleep | No timers, scores against others, streaks, sounds or flashing. The screen gets dimmer as the night goes on. |
| Feels productive | Every word comes with its meaning, an example and a Polish translation. Words you find go into your personal Lexicon. |
| Not repetitive | Each case is a new story with its own words. Difficulty rises over the 5 nights of a case. A new player begins with a short one-night demo case. |
| Has an ending | One chapter per night. After the last page there's a good-night screen, and the app doesn't offer "one more". |
| Low maintenance and secure | Plain HTML, CSS and JS with 0 dependencies. A static site on GitHub Pages. No network calls at runtime besides loading its own files. |
| Fair for non-native speakers | Free meaning hints, letters you can buy, and a safety net so you are never stuck. |

---

## 2. One night

```
Intro scene ─► Page 1 ─► Page 2 ─► Page 3 ─► Theory ─► Good night (fade out)
  ~1 min          (~3–4 min each)            ~1 min      ~10 s
```

1. **Intro**: a short scene (80–120 words) that recaps the previous night's cliffhanger.
2. **Pages 1–3**: each torn logbook page has 4 blanks, 1 hidden bonus word and one 7-letter wheel.
3. **Theory**: pick a suspect or "Not sure yet". Night 5 is the final accusation, followed by the solution. That night's cliffhanger is shown at the top of the accusation screen, as the last clue.
4. **Good night**: a one-line cliffhanger, the ink earned tonight, then the screen fades to black. Once the case is solved, a fixed calm closing line takes the cliffhanger's place.

After the final night's solution there is one extra step, the **case-closed page**, before Good night (see section 4).

*Built in 1.12.0 (section 9):* a quiet read-only **Plate** screen between page 3 and Theory, where the case's picture grows by three pieces each night.

Progress is saved after every word, so closing the app mid-page is fine.

---

## 3. Words and difficulty

- English words; the meaning, example sentence and **Polish translation** are shown for each.
- **Wheel**: 7 letters (6 on night 1).
- **Blanks**: 4 per page, 4–7 letters each. At least one blank uses every wheel letter, except on night 2, where the longest blank is 6 letters.
- **Bonus word**: 1 per page, 4+ letters. Finding it reveals an extra clue line.
- **One word per family on a page**: no wheel lists both HELP and HELPS; a typed variation counts as the listed word (when there is no exact match, `js/family.js` `sameFamily` finds the relative: an unfound blank first, then the bonus, then an extra). Irregular past forms with a changed vowel (EAT/ATE, TAKE/TOOK) stay separate words.
- **Extra words**: other common English words made from the wheel, 3 letters and up. They are accepted, earn a little ink, and go into the Lexicon. Each page lists its accepted extras in the case file (`extras`, 3 to 20 per page, with short definitions and Polish), so no large word list has to be downloaded or bundled.
- **Other ordinary words**: a word that the page does not list but `data/also-words.txt` holds is not "wrong". "Also a word: LOVE" appears softly where the typed letters were, until the next letter. It earns no ink and does not go into the Lexicon. The check comes last, after listed words and their variations. The list is one shared file (about 6,700 words of 3 to 7 letters, so no per-page data): `node tools/also.mjs` fills it from `tools/words.txt` and `tools/known-words.txt`, words added by hand stay, and the checker fails if it is out of date. If the file cannot be loaded, such words count as a miss.

Difficulty over a case:

| Night | Wheel | Blank lengths | Word rarity |
|---|---|---|---|
| 1 | 6 | 4–6 | Everyday |
| 2 | 7 | 4–6 | Everyday + 1 less common |
| 3 | 7 | 5–7 | Mixed |
| 4 | 7 | 5–7 | Mixed, 2 less common |
| 5 | 7 | 5–7 | Hardest, the case vocabulary (e.g. *ledger*, *alibi*) |

---

## 4. Rewards and the ink currency

The currency is **ink drops** (◆). It fits the logbook and works for any case.

### Earning

| Action | Ink |
|---|---|
| Find a blank word | +2 |
| Find a blank word with no help (no hint, no bought letters) | +1 extra |
| Find the bonus word | +4 |
| Find an extra word (first time ever) | +1 |
| Finish a page | +1 |
| Finish the night | +4 |

A typical night earns about 44 ◆. You start with **15 ◆**.

### The small reward after each word

Each reward is soft and short (under 1.5 s). There are no sounds or bright flashes, and with `prefers-reduced-motion` they become an instant change.

1. The word **writes itself into the blank**, letter by letter in ink (about 60 ms per letter).
2. A small **ink drop floats** from the blank to the ◆ counter, which ticks up with a gentle glow.
3. The **word card** slides up: word, word type, meaning, example and Polish translation, with a small "★ new in your Lexicon" mark the first time. It stays until the player taps "Got it" or anywhere outside the card (that tap still counts, so a drag on the wheel can start at once), so there is time to read the meaning and the Polish. **Extra words get no card**: one small line above the wheel shows the word, its Polish and a "★" if it is new, until the next letter; tapping the line opens the full card, with an "Add to review" switch (section 5). A second button, "Too simple, skip Lexicon", marks the word as too simple: it leaves the Lexicon list, count and review, and is never added again (the entry stays with `hidden: true`, so no state migration). The Lexicon screen has a "Too simple, hide" button per word and a "Hidden simple words" list with "Bring back".
4. Bonus word: the extra clue line fades in under the page, and the logbook gets a "stamped" mark in the corner.
5. Finished page: the page curls slightly and the summary line reads "Page complete · +9 ◆".

### Hint for the wheel

There is no tutorial. A hint shows above the wheel only when a player who has never found a word gets stuck with the wheel itself (`js/wheelhint.js`):

| What happens | Hint |
|---|---|
| Two tries of one or two letters by dragging, or two empty Enters | "Slide your finger from letter to letter without lifting it. A word has 3 letters or more." |
| Two tries of one or two letters with Enter; letters cleared twice without Enter; or tapped letters left waiting for 8 seconds | "Tap the letters in order, then tap Enter." |

A wrong guess never counts. Sending any word of 3 or more letters, right or wrong, shows that the player knows the wheel: the hint goes and does not come back. Nothing is saved for this.

### Story glossary (tap to define)

Hard words in the story text (suspect lines, intros, page text, bonus lines, cliffhangers, solution) that are not wheel words are listed in the case's optional `glossary`. In the story the first occurrence of each glossary word on a screen gets a dotted underline. Tapping it (or Enter/Space) opens the same word card as for puzzle words, and adds the word to the Lexicon marked "From the story". No ink is earned or spent. Inside the suspect buttons on the theory screen the word is a plain underlined span (no nested button): tapping it shows the card and does not select the suspect. Matching lives in `js/gloss.js` (case-insensitive, whole word, plural/possessive forms, longest key first).

### Case closed (the stamp)

After the final night's solution, "Close the logbook" opens a **case file page** (screen `closed`, saved so a reload returns to it): the case title, a short ledger that fades in line by line (nights, new Lexicon words from this case, ink earned on this case, who you named and whether you were right), then a rust-red **CASE CLOSED** stamp with the date fading and scaling in over about 1.2 s (instant under `prefers-reduced-motion`). Below it: "Well read, detective." or, after a wrong accusation, "The clues pointed the other way this time. The whole truth is in the logbook." The button "Put it on the shelf" continues to Good night. The summary is written once into `S.closed[caseId]` by `caseSummary()` in `js/cosmetics.js`. Closed cases on the case shelf carry a small stamp in the player's chosen style.

### The Ink shop (Settings)

Spare ink buys how the logbook looks. It never changes the puzzles, hints or difficulty, and each look is bought once.

| Look | Options | Price |
|---|---|---|
| Ink colour (the letters you write into blanks) | Sepia (free, default), Moon blue, Sage green, Plum rose | 20 ◆ each |
| Stamp style (case-closed page and shelf) | Plain (free, default), Round seal, Double frame | 25 ◆ each |

Tapping a look you own equips it. Tapping one you do not own shows a preview (sample text, or a small stamp) and a "Buy ... for N ◆" button, disabled with "You need N more ◆" when short. Prices live in `ECONOMY.cosmetic`, the catalogue and buy/equip rules in `js/cosmetics.js`.

There are no level-ups, chests or random loot. The rewards are the story moving forward, the Lexicon growing, a stamped case file and ink to spend.

*Built in 1.12.0 (section 10):* a second, bigger sink: unsealing **haiku slips** (20 ◆ each) that show a classic Japanese haiku with an English and Polish reading and a short interpretation.

### Spending (the Help sheet)

Tap **Help** to open a bottom sheet. You choose a blank first, by tapping it in the text; with no blank chosen, the first open blank is used. The chosen blank is highlighted.

**Clue strip:** between the page and the wheel, always in view. For the chosen blank it always shows the length, word type and definition (no tap needed), plus the Polish translation if bought. Meanings of the other open words are always shown as lines under the page text; tapping a line chooses that word, like tapping its blank. Meanings never count as help and are never saved (old saves may carry an `m` hint field, which is ignored).

| Help | Cost | What it does |
|---|---|---|
| Polish translation | 2 ◆ | Shows the Polish word. Often enough for non-native speakers. |
| Reveal a letter | 3 ◆ | You tap one empty cell in the blank, and that letter is written in. |
| Reveal the word | 8 ◆ | Fills the whole word and shows the card. Earns no ink for that word. |

Rules:
- Revealed letters stay after reloads. Bought letters show in a lighter ink, so you can see what you found yourself.
- The bonus word cannot be bought. It stays a reward.
- **Safety net:** if you have less than 3 ◆, "Reveal a letter" is free once per page. You are never stuck at night.
- Costs and rewards live in one `ECONOMY` object, so they are easy to tune.

---

## 5. Lexicon

A screen reached from the title screen, listing every word you have found:

- Word, meaning, Polish translation, the case and night it came from.
- Sort by newest, A–Z or "By night" (grouped by case and night), with a search field.
- Marks for "found yourself", "helped" or "From the story" (words tapped in the story text; shown quieter, same review rules), and a "learned" mark (manual, or automatic after 5 correct reviews in a row).
- **Review words** (title screen, only when words are due): an optional warm-up of up to 5 words. After the answer: "I remembered" or "Not yet". Remembered words return after 1, 3, 7, 14, 30 days; a missed word returns after 6 hours. No scores or streaks. Review data (`rev`, `due`, `learned`) lives on each Lexicon entry.
  - **When a word starts:** a new word is first due the next day at 5:00 (`nextOpening()`), never on the evening it was found.
  - **Extras stay out:** extra words are listed in the Lexicon but not reviewed, unless the player taps "Add to review" on the word card or in the Lexicon (tap again to take it out). An extra that is found later as a blank, a bonus word or a tapped story word joins the review by itself, with the fuller entry.
  - **What is asked** (`prompt()` in `js/lexicon.js`) depends on how many times in a row the word was remembered: first the English word (think of the meaning), then in turn the Polish translation and the example sentence with a gap (think of the English word, first letter given). After "Not yet" it starts again with the English word. If the sentence does not hold the exact word, or the Polish is the same as the English, the other question is used.

---

## 6. Screens

| Screen | Contents |
|---|---|
| Title | Owl, current case and night, "Begin" / "Continue", Lexicon, Review words (when due), Word hunt (section 11), Cases, Settings, ◆ balance. |
| Case shelf | All cases with their state. A new regular case opens only after the current one is closed: the three choices of the "next case" screen, and any case skipped earlier (`canOpen()` in `js/progress.js`). An index entry with `"season": "winter"` is a seasonal case: it shows a "Winter case" label, can be opened at any time, and does not move the play order. A case that was begun and left shows "Go on with this case" and continues at the same place, with its own 5:00 lock. Closed cases have "Reread the logbook". A new player starts with `cases[0]`, the one-night demo. |
| Next case | "Choose the next case" on the title screen, once a case is closed: first the cases already begun, then up to 3 new ones, each with a one-line teaser. The new ones are the next regular cases after the furthest one begun, then skipped earlier ones, then winter cases (`choices()` in `js/progress.js`). |
| Reread | A closed case, read-only, from the shelf or the case-closed page: one part per night (intro, the pages with their words filled in, the clue of each page, the cliffhanger) and "The answer". Clues the player did not find are marked "A clue you missed". Story words can be tapped. Nothing is earned, and the place is not saved. |
| Notes | The case notebook, a sheet like Help, opened from the page and the theory screen: clues found so far (bonus lines, with night and page), whom the player suspected on earlier nights, and the suspects (`js/notebook.js`). It never says which clues are missing. |
| Intro | Scene text, "Open the logbook". |
| Page | Page number, page text with blanks, bonus line, ◆ counter (top right), current word, wheel, buttons: Clear · Shuffle · Enter · Help. From page 2 on, a "Previous page" link lets the player reread earlier pages (read-only: finished pages show their words filled in, rewards are keyed per page so nothing is granted twice). |
| Help sheet | The 4 options from section 4, with costs and the balance. |
| Word card | As in section 4. |
| Theory | Suspects, choice saved. Night 5 is the final accusation (no "Not sure yet"). A "Reread the pages" link returns to page 1 of the night. |
| Solution | After the accusation: who it was and why. |
| Plate | After page 3, when the case has a picture: the picture, the 3 new pieces fading in, a short caption, "Turn the page" (section 9). Saved as screen `plate`. |
| Haiku shelf / Slip | Section 10. Reached from the title screen. |
| Case closed | Final night only, after the solution: case file ledger and the CASE CLOSED stamp (section 4). |
| Good night | Cliffhanger (after the solution: the closing line), ink earned tonight, fade. "Next chapter tomorrow." |
| Lexicon / Review | See section 5. |
| Word hunt | Section 11: wheel, word slots, clue strip, Help, word card. |
| Settings | Show Polish while solving (on/off), text size, dimming strength, "Light the letters of a word" (default off: tapping a blank fades the wheel letters it does not use), "Haiku at good night" (default off), "I am not sleeping, play next", Ink shop (ink colour, stamp style), backup / restore of progress, reset progress (two taps), installed version. |

### Back button

Android's Back closes the Help sheet or word card first, then goes to the menu (a haiku slip or a reread case goes back to the screen it came from first), and leaves the app only from the title screen. `js/back.js` keeps one browser history entry per open level (title 0, a screen 1, a slip or a reread case 2, plus 1 for a card or sheet); the app's own buttons take those entries away again. Progress is saved after every word, so Back never loses anything.

### Next night

A new night unlocks at the first **5:00 in the morning, local time**, after the finished night (`nextOpening()` in `js/night.js`), so you can't binge. A night finished at 00:20 still belongs to the evening before, and the coming evening is not locked. An "I'm not sleeping, play next" override sits in Settings, off by default.

---

## 7. Visual design

- Near-black background (`#0b0a08`), amber/sepia ink (`#e8c48a`), slightly lighter paper for pages, and a serif font stack (Georgia).
- Big tap targets (48 px or more), and the wheel fits a 360 px wide screen.
- Each page dims about 8% more than the last. A setting controls this.
- Keeps working when the phone's system font size is large.
- **Short screens** (up to 700 px high): Clear and Shuffle sit left of the wheel, Enter and Help right of it, the clue strip is smaller, and its "Tap a blank" note goes after the first finished page. At 360x640 with Large text the story area is about 305 px high (203 px before). Screens narrower than 340 px keep the buttons in one row.
- **Pinch zoom** works on every screen except the page and the word hunt, where it is locked so that a drag on the wheel never moves the page. Each new screen starts at normal size (`setZoom()` in `js/app.js` changes the viewport tag).
- Full screen when installed (`display: standalone`, dark `theme_color`), and the status bar matches the background.
- App icon: a G that is also a crescent moon, with its crossbar as a candle holder and a lit flame above it, amber on near-black. Source: `icons/icon.svg`. The maskable PNG uses a smaller scale (see the comment in the SVG) so a round crop never cuts it. The sleepy owl stays as the mascot on the title screen.

---

## 8. Technology

**Plain PWA, no framework, no build step, 0 npm packages.** It is hosted on GitHub Pages and deployed by GitHub Actions, with no packages to update and no security alerts.

### Files

```
index.html            app shell and CSP (all screens are rendered by JS)
css/app.css
js/app.js             screens, navigation, rewards, Help sheet, backup UI, SW registration
js/wheel.js           letter wheel input (tap + drag, pointer events, keyboard)
js/economy.js         ECONOMY constants, earn/spend logic
js/cosmetics.js       Ink shop catalogue, buy/equip rules, case-closed summary
js/plate.js           case picture: validation, pieces earned (pure)
js/letters.js         which wheel letters a word uses (pure)
js/family.js          sameFamily(a, b): word variations (HELP/HELPS/HELPER) (pure)
js/night.js           when the next night opens (pure)
js/wheelhint.js       hint for a new player who is stuck with the wheel (pure)
js/back.js            Android Back button: history in step with the open screen, card or sheet
js/progress.js        the place in each case, switching cases, choices for the next case (pure)
js/notebook.js        what the Notes sheet shows (pure)
js/haiku.js           haiku shelf: table, buy, good-night pick (pure)
js/store.js           localStorage save/load, migrations, backup parsing
js/lexicon.js         Lexicon list and spaced-repetition review
js/gloss.js           story glossary matching
sw.js                 service worker: precache, cache-first, APP_VERSION
manifest.webmanifest
icons/                icon.svg (source), 192, 512 and maskable PNGs
cases/index.json      list of cases, in play order (id, file, title, teaser, optional plate and season)
cases/<id>.json       one file per case (5 nights; the demo case has 1)
cases/<id>.plate.json optional picture for a case (section 9)
data/haiku.json       the haiku book (section 10)
data/also-words.txt   ordinary words accepted softly (section 3)

tools/                dev only, plain Node, no packages
  check-cases.mjs     content validator (also run in CI)
  wordkit.mjs         case-writing helper (plan, spell, extras, assemble, story, clash, names, rare, split, brief, lint, anchors)
  also.mjs            updates data/also-words.txt from the two word lists
  add-plate.mjs       joins a case picture's captions into the case file and the index
  plate-sheet.html    contact sheet to look at the pictures (open via serve.mjs)
  rare.mjs            rare-story-word finder shared by the checker and wordkit
  serve.mjs           static dev server
  words.txt           word list (about 5,800 words)
  dict.json           shared definitions and Polish for extras
  known-words.txt     plain B1 words allowed in story text
tests/                node:test unit tests, dev-case.json (small test case, not deployed)
.github/workflows/pages.yml
```

### Case file format

```json
{
  "id": "lighthouse",
  "title": "The Lighthouse Keeper",
  "suspects": [{ "id": "mara", "name": "Mara Venn", "line": "The supply boat captain." }],
  "solution": { "suspect": "mara", "text": "..." },
  "glossary": { "postmistress": { "def": "A woman who runs a small post office.", "pl": "naczelniczka poczty", "type": "noun", "ex": "..." } },
  "nights": [{
    "intro": "...",
    "cliffhanger": "...",
    "pages": [{
      "wheel": "TLEDGRE",
      "text": "The {LEDGER} lay open ...",
      "words": {
        "LEDGER": { "type": "noun", "def": "A book of records or accounts.", "ex": "...", "pl": "księga rachunkowa" }
      },
      "bonus": { "word": "GREET", "line": "...", "type": "verb", "def": "...", "ex": "...", "pl": "..." },
      "extras": { "TREE": { "def": "A tall plant with a trunk.", "pl": "drzewo" } }
    }]
  }]
}
```

A case has 4 suspects and 5 nights of 3 pages (the first case, `demo` "The Pumpkin Cup", is a short one-night case of 3 pages so a new player can reach the end in one sitting; the checker accepts 1 to 5 nights, the Plate has 3 layers, and it is exempt from the rising-difficulty warning), each page with 4 blanks, 1 bonus word and 3 to 20 extras. Extras may also carry optional `type` and `ex`; the Lexicon shows them when present.

`teaser` in `cases/index.json` is required: one or two short sentences (at most 25 words, plain B1), taken from the first night only, shown when the player chooses a case.

`glossary` is optional. Keys are lowercase letters with single spaces or hyphens (multi-word allowed); `def` and `pl` are required, `type` and `ex` optional. A key must occur in the story text and must not be a core or bonus word.

### Saved data (localStorage key `nightlog.v1`)

Abridged example; the full shape and defaults are in `defaults()` in `js/store.js`.

```json
{ "v": 6, "ink": 15, "case": "lighthouse", "night": 0, "page": 0,
  "found": { "lighthouse/0/0": ["ALERT"] }, "bought": { "lighthouse/0/0": { "TALE": [0, 2] } },
  "extras": ["RATE"], "lexicon": { "ALERT": { "case": "lighthouse", "night": 0, "self": true } },
  "suspects": {}, "unlockAt": null, "settings": { "pl": false, "dim": 1 },
  "closed": { "lighthouse": { "nights": 5, "words": 38, "ink": 240, "right": true, "named": "Mara", "at": 1797596205506 } },
  "cosmetics": { "owned": ["stamp:round"], "ink": "sepia", "stamp": "round" },
  "plates": { "lighthouse": 6 }, "haiku": { "owned": ["h01"], "lastShown": [] },
  "parked": { "office": { "night": 1, "page": 2, "screen": "page", "unlockAt": null } } }
```

The `v` field allows migrations. **v2** (1.11.0) added `closed` and `cosmetics`; `sanitise()` upgrades a v1 save or backup by filling those with defaults, and v1 backups are still accepted. **v3** (1.12.0) added `plates` and `haiku` (and `settings.haiku`); v1 and v2 saves and backups upgrade the same way. **v4** (1.28.0) added `hunt` (section 11). **v5** (1.37.0) added `extra` (an extra word, left out of review) and `practise` (the player added it) to Lexicon entries; for older saves, entries with no example sentence that are not story words are marked `extra`, because only extras have none. **v6** (1.38.0) added `parked`: the place of every case that was begun and left (`case`, `night`, `page`, `screen` and `unlockAt` always describe the current case). A case left before v6 has no entry; `placeOf()` in `js/progress.js` works out its place from the finished pages. On Android, an installed PWA's storage is not cleared automatically. **Backup / restore** (Settings → Your progress): "Save a backup file" downloads `gudnajtka-backup-YYYY-MM-DD.json` (`{app, kind:"backup", v, savedAt, state}`); "Copy backup code" copies the same JSON as base64 (UTF-8), or shows it in a read-only box if the clipboard is unavailable. Restore takes a file or pasted code (JSON also accepted), validated by `parseBackup()` in `js/store.js` (app/kind/version, 2 MB limit, same `sanitise()` as `load()`), shows a summary, and replaces progress only after confirmation. Uses the current storage key, so dev mode works.

### Offline and updates

- The service worker caches all files on install (cache name includes `APP_VERSION`). It serves cache-first, and on a new version it updates in the background and applies on the next launch, so the app never reloads mid-page.
- Releasing an update = bump `APP_VERSION` in `sw.js` and push (also for content-only changes, since cases are cache-first). Settings shows the installed version.

### Security

- No backend, login, analytics or third-party scripts and fonts. Nothing leaves the phone.
- Strict CSP in a `<meta>` tag: `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'`.
- All text from case files goes in with `textContent`, never `innerHTML`.
- **No AI API key in the app.** New cases are written ahead of time (by Claude) as JSON files and committed.
- The GitHub Actions workflow only uploads files (`actions/upload-pages-artifact` + `actions/deploy-pages`, versions pinned) with minimal permissions (`pages: write`, `id-token: write`).

### Content checks (`tools/check-cases.mjs`)

Run before committing a case (`node tools/check-cases.mjs`, CI runs it too):
- every blank and bonus word can be spelled from its wheel
- every blank appears exactly once in the page text
- every word has `type`, `def`, `ex`, `pl`
- word lengths and wheel size match the difficulty table
- every `extras` word can be spelled from its wheel and is not a blank or the bonus
- `glossary` entries are well formed, occur in the story text and are not core or bonus words
- **rare story words**: every word in the story text must be common (`tools/known-words.txt`, plus inflections), a glossary word, a wheel word of the case, a suspect name or a proper noun. Anything else fails, so each hard word is either simplified or glossed. `node tools/wordkit.mjs rare <case.json>` lists them
- **across cases**: a core or bonus word may come back only 10 or more cases later; a later case whose average core word length is below an earlier one's gets a harmless WARN

---

## 9. The case picture (Plates)

**Status: built in 1.12.0**, every case has a picture (all 13 since 1.13.0, and each new case ships with one). Gives each case a calm read-only moment and a visible sense of progress, and breaks the "same wheel, 15 times" feel without adding a new puzzle.

### What the player sees

Each case has one small line-art picture (a jetty, a bakery window, a night train), drawn in the logbook's amber ink on dark paper. It starts blank. Finishing a puzzle page earns one **piece** of it (15 pieces per case, 3 per night).

**The Plate screen** is a new read-only step after page 3 of every night, before Theory:

1. The picture appears with the pieces from earlier nights already drawn.
2. The 3 new pieces fade in one after another (about 900 ms each, opacity only, instant under `prefers-reduced-motion`).
3. A title and a short caption (40 to 70 words, plain B1) sit below, tied to tonight's story. Glossary words in it work as in the story. Nothing to solve, no ink, no timer. One button: "Turn the page".

The picture also appears: on the case shelf (a small thumbnail of the pieces so far), and under the stamp on the case-closed page (complete).

A case with no `plate` file skips the Plate step, so old cases keep working until they get a picture.

### Case files

`cases/index.json` entries gain an optional `"plate": "<id>.plate.json"`. The picture lives in its own file so the case file stays small:

```json
{
  "viewBox": "0 0 300 200",
  "layers": [
    [ { "t": "path", "d": "M0 150 L300 150", "c": "ink" } ],
    [ { "t": "circle", "cx": 240, "cy": 40, "r": 14, "c": "wash" } ]
  ]
}
```

- Exactly **15 layers**, in reveal order (layer 1 = night 1 page 1). Each layer is a list of shapes.
- Shapes are only `path`, `circle`, `ellipse`, `rect`, `line`, `polyline`, `polygon`, with numeric attributes. `c` names a class: `ink` (bright stroke, no fill), `ink2` (dim solid fill), `wash` (faint fill), `glow` (bright warm fill). An optional `"sw"` sets the stroke width of an `ink` shape (default 1.8, up to 20). A `rect` uses `x`, `y`, `w`, `h` (width and height). The classes are in `css/app.css`, so the files hold no colours, no `style=""`, no scripts and no text.
- The app builds the picture with `document.createElementNS` from this list. It never parses or inserts markup, so the CSP and the `textContent`/DOM rule hold.
- Size limit: 8 KB per picture.

Each night in the case file gains an optional `"plate": { "title": "...", "text": "..." }` (the caption). Night captions are checked like story text (rare-word check, glossary).

### Code

| File | Job |
|---|---|
| `js/plate.js` (new, pure) | `piecesEarned(S, caseId, caseData)` counts finished pages (a page is finished when all 4 blanks are found); `validatePlate(obj)`; no DOM. |
| `js/app.js` | Plate screen, thumbnails, shelf and case-closed placement, the DOM builder for shapes. |
| `css/app.css` | `.plate`, `.ink`, `.ink2`, `.wash`, `.glow`, fade classes. |
| `tools/check-cases.mjs` | Validates plate file and captions (layer count, whitelist, size, caption length and rare words). |
| `sw.js` | The plate file is precached with its case (the existing case loop also adds `c.plate`). |

### Saved data

State version **3** adds `plates: { "<caseId>": <number of pieces already shown> }`. It is only for the fade-in: which pieces are new tonight. The pieces themselves are derived from `found`, so nothing can get out of sync. `sanitise()` fills `plates: {}` for v1 and v2 saves and backups (migration and test required).

### Authoring

Pictures are drawn once per case by a model and checked by eye. The `write-case` skill gets a "picture" step after assembly; plan the 15 layers as a story of what appears (ground, building, light, door, boat...), so the last pieces are the detail that matches the solution. The first picture (lighthouse) is made by the main agent as a quality bar before any cheaper agent is asked to draw (SVG shapes from Haiku may need a retry). Cases 2 to 12 and the demo were backfilled in 1.13.0.

---

## 10. The Haiku shelf

**Status: built in 1.12.0** with 35 haiku, 58 since 1.13.0 (the Japanese and Polish still need a native check). A long-term ink sink that is also learning: a collection of classic Japanese haiku, each with its meaning, so spare ink turns into something to read at bedtime.

### What it is

About 60 haiku slips. Each is a small sealed strip of paper. Spend **20 ◆** to unseal one (`ECONOMY.haiku.price`; tune after real play). A slip, once unsealed, shows:

1. The haiku in Japanese (`lang="ja"`, system font), and its romaji.
2. A natural **English** reading in 3 lines.
3. A **Polish** reading in 3 lines.
4. **What it may mean**: a short interpretation (2 to 4 sentences, plain B1) and the season word (kigo) if there is one.
5. The poet and a one-line note about them (for example "Matsuo Bashō, 1644 to 1694").

Hard words in the English reading and interpretation work as tap-to-define, the same as the story glossary (`js/gloss.js`, a `glossary` per haiku or a shared one).

### Rules

- **Never required.** Haiku have no effect on puzzles, hints, difficulty or the story. They are only for spending and reading.
- **No randomness, no pressure.** Six sealed slips are on the table at a time: the next unowned slip of each of the six themes, in the file's order. Buying one brings the next slip of the same theme into its place. A theme with nothing left is skipped and its place goes to a second slip of another theme. The season and the phone's date play no part. No timers, no "daily slip", no limited offers.
- **Sealed slips show only the theme** ("Stillness"), so the player chooses by mood, not by looking up a poem. The six themes (`THEMES` in `js/haiku.js`): Roads and journeys, Stillness, Small creatures, Kind and funny, Moon, rain and sky, Last things (gentle endings only).
- **Bought once.** Owning a slip means it can be read again at any time.
- **Not enough ink:** the button reads "You need N more ◆" (same pattern as the Ink shop).
- **Optional good-night haiku (setting "Haiku at good night", default off):** the Good night screen shows one owned haiku, English only, under the cliffhanger. It rotates and never repeats within 7 nights; with fewer than 8 owned, the one shown longest ago comes back (so the line is never empty once a haiku is owned). It does not restart the fade.

### Screens

| Screen | Contents |
|---|---|
| Haiku shelf (new `haiku`) | Reached from the title screen (quiet link, shown from the start) and from the Ink shop. Top: the ◆ balance. Middle: up to 6 sealed slips. Below: "Your haiku" list of unsealed ones, newest first. |
| Slip view | The unsealed slip as in "What it is". A soft unseal animation (the seal fades, about 900 ms, opacity only; instant under `prefers-reduced-motion`). |

### Data

`data/haiku.json`, deployed and precached:

```json
{ "haiku": [{
  "id": "h01", "season": "spring", "theme": "still",
  "ja": ["古池や", "蛙飛びこむ", "水の音"],
  "romaji": ["furuike ya", "kawazu tobikomu", "mizu no oto"],
  "en": ["An old pond.", "A frog jumps in.", "The sound of water."],
  "pl": ["Stary staw.", "Żaba wskakuje.", "Plusk wody."],
  "poet": "Matsuo Bashō", "life": "1644 to 1694",
  "kigo": "frog (spring)",
  "meaning": "The pond is still and silent. One small sound makes the silence feel deeper. ...",
  "glossary": { "pond": { "def": "A small area of still water.", "pl": "staw" } }
}] }
```

- Only haiku by poets who died long ago (Bashō, Buson, Issa, Shiki and similar) are used, so the Japanese originals are in the public domain. **The English and Polish readings and the interpretations are written for this app**, never copied from a published translation.
- Japanese text and romaji must be checked against a reliable source before release (listed in the roadmap as a native-speaker check).

### Code

| File | Job |
|---|---|
| `js/haiku.js` (new, pure) | Load and validate the list; `table(S, data)` returns the 6 slips on the table (one per theme); `canBuy`/`buy` (price from `ECONOMY.haiku`); good-night pick. |
| `js/economy.js` | `ECONOMY.haiku = { price: 20, table: 6 }`. |
| `js/app.js` | Shelf, slip view, title link, good-night line. |
| `js/store.js` | v3 state (below). |
| `tools/check-cases.mjs` | Also validates `data/haiku.json`: unique ids, 3 lines in each of `ja`, `romaji`, `en`, `pl`, a valid season and theme, `meaning` at most 60 words, rare-word check on `en` and `meaning` against `known-words.txt` and the haiku glossary. |
| `sw.js`, `pages.yml` | `data/haiku.json` in `CORE`; add `data` to the `cp` line. |

### Saved data

State version **3** (the same bump as Plates) adds `haiku: { owned: ["h01", ...], lastShown: [ids] }`; `lastShown` is for the good-night rotation and keeps at most 7. `sanitise()` drops unknown ids and fills defaults for v1 and v2 saves and backups.

### Budget check

A typical night earns about 44 ◆ and 60 haiku (58 written so far) cost about 1200 ◆, so a player who buys only haiku would need about 27 full nights to see them all. That is about 5.5 cases: the sink lasts well past the first cases without forcing a purchase. If real play shows ink still piling up, add a second tier (see the roadmap).


---

## 11. Word hunt (a second way to play)

### What it is

A quiet side mode reached from the title screen. You get one letter wheel and a row of empty word slots: "Find 10 words". There is no story around the words, so you guess them from the letters alone. It reuses the wheels of the logbook pages, whose words already have meanings, examples and Polish, so it needs no new content.

There is **no clock**. The bedtime rules (section 1) forbid timers, so the "race" is only against the count of words left ("4 of 10 found"). There is no score, no streak and no "best time".

### Where the words come from

- A hunt is one logbook page: its `wheel`, and the pool of its `words` (blanks), `bonus.word` and `extras`, each with `def`, `pl` and optional `type`/`ex`.
- **Targets**: up to `ECONOMY.hunt.target` (10) words of 4 or more letters from that pool, chosen in this order: words that use every wheel letter, then blanks, then the bonus word, then extras from longest to shortest, ties A-Z. Shown sorted by length, then A-Z.
- A page is eligible only if it gives at least `ECONOMY.hunt.min` (8) targets; then the hunt asks for that many (8, 9 or 10).
- Other pool words (3-letter words, or 4+ letter words past the target count) and the ordinary words of `data/also-words.txt` are still accepted: "Also a word: TEA" appears softly under the slots. They earn nothing, fill no slot and are not added to the Lexicon.
- Spoilers: only pages from nights the player has already finished (`S.nightClosed`) or from closed cases (`S.done`) are used, so a hunt never shows words from a story not yet read. A new player who has finished no night sees the button disabled with "Finish your first night to open the word hunt."
- The next hunt is picked at random among eligible pages not yet hunted (`S.hunt.done`); when all are done, the list starts over.

### The screen (`hunt`)

- Top: "Word hunt", the counter "4 of 10 found", the ◆ balance, and a "Back" link to the title.
- **Slots**: one row of empty cells per target word (like the logbook blanks, smaller). Tapping a slot chooses it (highlighted, same as choosing a blank). Found words are written in, letter by letter, in the equipped ink colour; bought letters show in the lighter ink.
- **Clue strip** under the slots, as on a page: for the chosen slot, always the length, word type and definition (plus Polish if bought).
- The **wheel** and the Clear · Shuffle · Enter · Help buttons, as on a page. The "Light the letters" setting works on the chosen slot.
- A typed variation of an unfound target counts as that target; a variation of another listed word shows "Also a word" with the listed word.
- A wrong word: the same gentle "miss" as on a page, no penalty.
- Finding a target: the word writes into its slot, an ink drop floats to the counter, and the same **word card** opens (word, type, meaning, example, Polish, "★ new in your Lexicon").
- **Finished**: when every slot is filled, the slots stay on screen, a line reads "All 10 found · +N ◆", and two buttons: "Another hunt" and "Back to the logbook". Nothing starts by itself.
- "Give up" (a quiet link, two taps like reset): fills the remaining slots in light ink, earns nothing for them, and marks the hunt finished.

### Help (the same sheet as on a page)

| Help | Cost |
|---|---|
| Polish translation | 2 ◆ (free while "Show Polish" is on) |
| Reveal a letter | 3 ◆ (safety net: free once per hunt below 3 ◆) |
| Reveal the word | 8 ◆, no ink for that word |

Prices are the existing `ECONOMY.cost` values. A hunt's help state lives under the key `hunt` (not a page key), so it never mixes with logbook pages.

### Rewards

| Action | Ink |
|---|---|
| Find a target word with no help | +2 (`ECONOMY.hunt.word`) |
| Find a target word after a hint or bought letter | +1 (`ECONOMY.hunt.helped`) |
| Finish the hunt (all slots, without "Give up") | +3 (`ECONOMY.hunt.finish`) |

Kept smaller than a logbook night (a full hunt is about 20-23 ◆), so the story stays the main source of ink. Each hunt pays once.

Found target words go into the **Lexicon** like page words (`case`, `night` from the source page, `self` true unless helped), with `hunt: true`; a word already in the Lexicon is not changed. The Lexicon shows "From a word hunt" for such entries, like "From the story".

### Code

| File | Job |
|---|---|
| `js/hunt.js` (new, pure) | `pool(page)`, `targets(page, n)`, `eligible(cases, S)` (page keys), `pickNext(keys, S, rnd)`, `check(word, hunt, page)` → `target` / `also` / `miss`, `pageRelative(word, page, found)` and `huntRelative(word, cur, page)` (a typed variation of a listed word, via `family.js`), `reward(helped)`. |
| `js/economy.js` | `ECONOMY.hunt = { target: 10, min: 8, word: 2, helped: 1, finish: 3 }`. |
| `js/app.js` | Title button, `hunt` screen, reuse of wheel, clue strip, Help sheet and word card. |
| `js/store.js` | v4 state (below). |
| `tests/hunt.test.mjs` | Targets order and count, eligibility, check, rewards, v3 → v4 migration. |
| `sw.js`, `pages.yml` | `js/hunt.js` and `js/family.js` in `CORE` (`js/` is already copied). |

### Saved data

State version **4** adds `hunt: { cur: null | { key: "case/night/page", found: [WORD], bought: { WORD: [cell] }, hints: { WORD: { m, pl, l } }, free: false, gaveUp: false, paid: false }, done: ["case/night/page"] }`. `sanitise()` fills the default `{ cur: null, done: [] }` for v1-v3 saves and backups, and drops a `cur` whose fields have the wrong types. `done` keeps at most 600 keys.
