# Gudnajtka: design

The spec for the app: flow, economy, screens, data and security. A calm bedtime word-puzzle mystery for Android, installed as a PWA. Each night you solve letter wheels to fill the torn pages of a detective case, learn the words you find, and end on a cliffhanger. It has no ads, no account, no server and no npm packages.

Other docs: [README](README.md) (overview, install), [docs/WRITING-CASES.md](docs/WRITING-CASES.md) (story and language rules), [docs/ROADMAP.md](docs/ROADMAP.md) (what is next).

---

## 1. Goals and rules

| Goal | What it means in the app |
|---|---|
| Helps you fall asleep | No timers, scores against others, streaks, sounds or flashing. The screen gets dimmer as the night goes on. |
| Feels productive | Every word comes with its meaning, an example and a Polish translation. Words you find go into your personal Lexicon. |
| Not repetitive | Each case is a new story with its own words. Difficulty rises over the 5 nights of a case. |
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
3. **Theory**: pick a suspect or "Not sure yet". Night 5 is the final accusation, followed by the solution.
4. **Good night**: a one-line cliffhanger, the ink earned tonight, then the screen fades to black.

After the final night's solution there is one extra step, the **case-closed page**, before Good night (see section 4).

Progress is saved after every word, so closing the app mid-page is fine.

---

## 3. Words and difficulty

- English words; the meaning, example sentence and **Polish translation** are shown for each.
- **Wheel**: 7 letters (6 on night 1).
- **Blanks**: 4 per page, 4–7 letters each. At least one blank uses every wheel letter, except on night 2, where the longest blank is 6 letters.
- **Bonus word**: 1 per page, 4+ letters. Finding it reveals an extra clue line.
- **Extra words**: other common English words made from the wheel, 3 letters and up. They are accepted, earn a little ink, and go into the Lexicon. Each page lists its accepted extras in the case file (`extras`, 3 to 20 per page, with short definitions and Polish), so no large word list has to be downloaded or bundled.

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
| Find the bonus word | +5 |
| Find an extra word (first time ever) | +1 |
| Finish a page | +2 |
| Finish the night | +5 |

A typical night earns about 50 ◆. You start with **15 ◆**.

### The small reward after each word

Each reward is soft and short (under 1.5 s). There are no sounds or bright flashes, and with `prefers-reduced-motion` they become an instant change.

1. The word **writes itself into the blank**, letter by letter in ink (about 60 ms per letter).
2. A small **ink drop floats** from the blank to the ◆ counter, which ticks up with a gentle glow.
3. The **word card** slides up: word, word type, meaning, example and Polish translation, with a small "★ new in your Lexicon" mark the first time. Tap or wait 4 s to dismiss.
4. Bonus word: the extra clue line fades in under the page, and the logbook gets a "stamped" mark in the corner.
5. Finished page: the page curls slightly and the summary line reads "Page complete · +9 ◆".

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

### Spending (the Help sheet)

Tap **Help** to open a bottom sheet. You choose a blank first, by tapping it in the text; with no blank chosen, the first open blank is used. The chosen blank is highlighted.

**Clue strip:** between the page and the wheel, always in view. For the chosen blank it shows a one-tap "Show the meaning of the N-letter word · free" button; once used, it shows the word type, length and definition, plus the Polish translation if bought. The free Meaning never needs the Help sheet or scrolling. Meanings shown for other open words appear as lines under the page text.

| Help | Cost | What it does |
|---|---|---|
| Meaning | **Free** | Shows the word type, length and definition (the current hint). Free because learning is the point. |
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
- **Review words** (title screen, only when words are due): an optional warm-up of up to 5 words. Show the meaning, then "I remembered" or "Not yet". Remembered words return after 1, 3, 7, 14, 30 days; a missed word returns after 6 hours. No scores or streaks. Review data (`rev`, `due`, `learned`) lives on each Lexicon entry.

---

## 6. Screens

| Screen | Contents |
|---|---|
| Title | Owl, current case and night, "Begin" / "Continue", Lexicon, Review words (when due), Cases, Settings, ◆ balance. |
| Case shelf | All cases with their state. A new case can be opened only after the current one is finished (one saved position). |
| Intro | Scene text, "Open the logbook". |
| Page | Page number, page text with blanks, bonus line, ◆ counter (top right), current word, wheel, buttons: Clear · Shuffle · Enter · Help. |
| Help sheet | The 4 options from section 4, with costs and the balance. |
| Word card | As in section 4. |
| Theory | Suspects, choice saved. Night 5 is the final accusation (no "Not sure yet"). |
| Solution | After the accusation: who it was and why. |
| Case closed | Final night only, after the solution: case file ledger and the CASE CLOSED stamp (section 4). |
| Good night | Cliffhanger, ink earned tonight, fade. "Next chapter tomorrow." |
| Lexicon / Review | See section 5. |
| Settings | Show Polish while solving (on/off), text size, dimming strength, "I am not sleeping, play next", Ink shop (ink colour, stamp style), backup / restore of progress, reset progress (two taps), installed version. |

### Next night

A new night unlocks **after midnight local time** following the finished night, so you can't binge. An "I'm not sleeping, play next" override sits in Settings, off by default.

---

## 7. Visual design

- Near-black background (`#0b0a08`), amber/sepia ink (`#e8c48a`), slightly lighter paper for pages, and a serif font stack (Georgia).
- Big tap targets (48 px or more), and the wheel fits a 360 px wide screen.
- Each page dims about 8% more than the last. A setting controls this.
- Keeps working when the phone's system font size is large.
- Full screen when installed (`display: standalone`, dark `theme_color`), and the status bar matches the background.
- App icon: a simple lighthouse beam / open book in amber on black.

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
js/store.js           localStorage save/load, migrations, backup parsing
js/lexicon.js         Lexicon list and spaced-repetition review
js/gloss.js           story glossary matching
sw.js                 service worker: precache, cache-first, APP_VERSION
manifest.webmanifest
icons/                icon.svg (source), 192, 512 and maskable PNGs
cases/index.json      list of cases, in play order
cases/<id>.json       one file per case (5 nights)

tools/                dev only, plain Node, no packages
  check-cases.mjs     content validator (also run in CI)
  wordkit.mjs         case-writing helper (plan, spell, extras, assemble, story, clash, names, rare)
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

A case has 4 suspects and 5 nights of 3 pages, each page with 4 blanks, 1 bonus word and 3 to 20 extras. Extras may also carry optional `type` and `ex`; the Lexicon shows them when present.

`glossary` is optional. Keys are lowercase letters with single spaces or hyphens (multi-word allowed); `def` and `pl` are required, `type` and `ex` optional. A key must occur in the story text and must not be a core or bonus word.

### Saved data (localStorage key `nightlog.v1`)

Abridged example; the full shape and defaults are in `defaults()` in `js/store.js`.

```json
{ "v": 2, "ink": 15, "case": "lighthouse", "night": 0, "page": 0,
  "found": { "lighthouse/0/0": ["ALERT"] }, "bought": { "lighthouse/0/0": { "TALE": [0, 2] } },
  "extras": ["RATE"], "lexicon": { "ALERT": { "case": "lighthouse", "night": 0, "self": true } },
  "suspects": {}, "unlockAt": null, "settings": { "pl": false, "dim": 1 },
  "closed": { "lighthouse": { "nights": 5, "words": 38, "ink": 240, "right": true, "named": "Mara", "at": 1797596205506 } },
  "cosmetics": { "owned": ["stamp:round"], "ink": "sepia", "stamp": "round" } }
```

The `v` field allows migrations. **v2** (1.11.0) added `closed` and `cosmetics`; `sanitise()` upgrades a v1 save or backup by filling those with defaults, and v1 backups are still accepted. On Android, an installed PWA's storage is not cleared automatically. **Backup / restore** (Settings → Your progress): "Save a backup file" downloads `gudnajtka-backup-YYYY-MM-DD.json` (`{app, kind:"backup", v, savedAt, state}`); "Copy backup code" copies the same JSON as base64 (UTF-8), or shows it in a read-only box if the clipboard is unavailable. Restore takes a file or pasted code (JSON also accepted), validated by `parseBackup()` in `js/store.js` (app/kind/version, 2 MB limit, same `sanitise()` as `load()`), shows a summary, and replaces progress only after confirmation. Uses the current storage key, so dev mode works.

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

