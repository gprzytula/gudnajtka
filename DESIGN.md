# Gudnajtka: app design

The spec for the app: screens, look, rules of play, ink, saved data, offline. It describes how things are now; change it together with the code. Case, picture, postcard and note file formats are in [docs/CASE-FORMAT.md](docs/CASE-FORMAT.md).

Contents: [1 Principles](#1-principles) · [2 One night](#2-one-night) · [3 Where things live](#3-where-things-live) · [4 Screens](#4-screens) · [5 Look and feel](#5-look-and-feel) · [6 Playing a page](#6-playing-a-page) · [7 Ink](#7-ink) · [8 Lexicon and review](#8-lexicon-and-review) · [9 Case order and the 5:00 lock](#9-case-order-and-the-500-lock) · [10 Side features](#10-side-features) · [11 Saved data](#11-saved-data) · [12 Offline and security](#12-offline-and-security) · [13 How to](#13-how-to)

## 1. Principles

- **Helps you fall asleep.** No timers, scores against others, streaks, sounds, flashing, random loot or "one more". The screen gets dimmer through the night.
- **Never stuck.** Meanings are always free and visible, help costs a little ink, and a safety net gives a free letter.
- **Never "wrong" without reason.** Ordinary words get a soft answer, a miss just fades.
- **Learning is the reward**, with the story moving on and the Lexicon growing.
- **Nothing to maintain.** Static files, no packages, no server.

## 2. One night

```
Intro ─► Page 1 ─► Page 2 ─► Page 3 ─► Plate ─► Theory ─► Good night
```

- Each page: 4 blanks, 1 hidden bonus word, one wheel (6 letters on night 1, then 7).
- Plate: the case picture grows by 3 pieces. Skipped if the case has no picture.
- Theory: pick a suspect or "Not sure yet". On the last night it is the final accusation: that night's cliffhanger shows at the top as the last clue, then Solution, then Case closed.
- Good night: the cliffhanger (a fixed closing line once the case is solved), ink earned tonight, a kind word for her and for him, fade to black.

Progress is saved after every word, so the app can be closed at any time.

## 3. Where things live

| File | Job |
|---|---|
| `index.html` | Shell and CSP. `#app` (screen), `#layer` (card, sheet), `#dimmer`, `#veil` (good-night fade) |
| `css/app.css` | All styles, one commented section per screen or part (`/* help sheet */`) |
| `js/app.js` | All screens, navigation, rewards, sheets, settings, updates. Sections marked `// ------- name` |
| `js/wheel.js` | Letter wheel input: tap, drag, keyboard |
| `js/economy.js` | `ECONOMY` (all prices and rewards), earn and spend |
| `js/store.js` | `defaults()`, save, load, migrations, backup parsing |
| `js/lexicon.js` | Word list, review schedule and questions |
| `js/progress.js` | Place in each case, switching cases, choices for the next case |
| `js/night.js` | When the next night opens |
| `js/family.js` | Word families: HELPS counts as HELP |
| `js/hunt.js` | Word hunt: targets, eligible pages, checking, reward |
| `js/facts.js` | Postcards: countries, topics, tiles, buy, entry check |
| `js/kind.js` | Goodnight notes: whose turn, tonight's notes, notes kept, entry check |
| `js/stamps.js` | Small drawings: country stamps, the envelope |
| `js/plate.js` | Case picture: validation, pieces earned |
| `js/cosmetics.js` | Ink shop catalogue, buy and equip, case-closed summary |
| `js/notebook.js` | What the Notes sheet shows |
| `js/gloss.js` | Finds glossary words in story text |
| `js/letters.js` | Which wheel letters a word uses |
| `js/wheelhint.js` | When a stuck new player gets a hint |
| `js/back.js` | Android Back button and browser history |
| `sw.js` | Service worker, `APP_VERSION`, `CORE` file list |

Only `app.js` and `wheel.js` build page elements. The rest is plain logic, with tests in `tests/`.

**How `app.js` works:** `S` is the saved state, `view` the current screen. `go('name')` switches screen; `render()` rebuilds it by calling the function in `SCREENS`, which returns a DOM node. `h(tag, class, ...children)` and `btn(label, onclick, class)` build elements. Call `save()` after changing `S`. Timers go through `later()`, so a new screen cancels them. `openSheet(label, fill)` opens a bottom sheet, `showCard()` a word card. Story text goes through `paras()` or `glossText()`, which make glossary words tappable.

## 4. Screens

| `view` | Function | Contents |
|---|---|---|
| `title` | `titleScreen` | Fox, current case and night, Begin / Continue, "Choose the next case" (after a closed case), Lexicon, Review words (when due), Word hunt, Cases, Postcards, Kind words (after the first finished night), Settings, Install app, ◆ balance |
| `choose` | `chooseScreen` | Begun cases, then up to 3 new ones with a teaser, "See all cases" |
| `shelf` | `shelfScreen` | One chip per group (Main cases, Christmas, Office, ...), opening on the group of the current case. Under it that group's cases with state, picture so far, stamp, "Reread the logbook" on closed ones |
| `intro` | `introScreen` | Scene text, "Open the logbook" |
| `page` | `pageScreen` | Top bar: Menu, Previous page (from page 2), Notes, ◆. Then page text, clue strip, current word, wheel, Clear · Shuffle · Enter · Help |
| `plate` | `plateScreen` | The picture with 3 new pieces fading in, caption, "Turn the page" |
| `theory` | `theoryScreen` | Suspects, "Reread the pages", Notes; last night: Accuse |
| `solution` | `solutionScreen` | Who it was and why |
| `closed` | `closedScreen` | Ledger (nights, words, ink, who you named), CASE CLOSED stamp, full picture, "Put it on the shelf", "Reread the logbook" |
| `goodnight` | `goodnightScreen` | Closing text, ink tonight, a kind word (section 10), fade |
| `read` | `readScreen` | A closed case, read-only: one part per night, then the answer. Clues not found are marked "A clue you missed". Earns nothing |
| `lexicon` | `lexiconScreen` | Section 8 |
| `review` | `reviewScreen` | Section 8 |
| `hunt` | `huntScreen` | Section 10 |
| `postcards`, `postcard` | `postcardsScreen`, `postcardScreen` | Section 10 |
| `kind` | `kindScreen` | Section 10 |
| `settings` | `settingsScreen` | Show Polish while solving, text size, dimming, light the letters, who the kind word is for, "I am not sleeping, play next", Ink shop, backup, reset (two taps), version |

Over a screen, in `#layer`:

| Part | Function | Notes |
|---|---|---|
| Word card | `showCard` | Word, type, meaning, example, Polish, "★ new". Stays until "Got it", Escape or a tap outside (that tap still counts). "Too simple, skip Lexicon" hides the word for good; extras also have "Add to review" |
| Help sheet | `openHelp`, `fillHelp` | The 3 kinds of help (section 7) for the chosen blank |
| Notes sheet | `openNotes` | Clues found, earlier suspicions, suspects. Never says which clues are missing |

**Back button:** closes the sheet, then the card, then goes to the menu (`postcard` goes to the postcards, `read` to where it was opened), and leaves the app only from the title. `SCREEN_DEPTH` in `app.js` holds the depth of each screen: title 0, `postcard` and `read` 2, all others 1.

## 5. Look and feel

A candle-lit detective's logbook: near-black warm ground, amber and sepia ink, paper with a torn edge, a sleeping fox on the title screen.

### Tokens (`:root` in `css/app.css`, use these and add no new colours)

| Token | Use |
|---|---|
| `--bg` | Near-black background, same as `theme_color` |
| `--paper`, `--paper2` | Page and card gradient |
| `--ink` | Headings, page text, button labels |
| `--hi` | Highlight: found words, the word being built |
| `--amber` | Story text, primary border, focus ring |
| `--dim` | Secondary text, normal button border |
| `--bought` | Letters the player bought |
| `--line` | Thin borders |
| `--write` | Colour of written letters, set by the bought ink look (`html.ink-*`) |
| `--serif` | Georgia stack, the only font |

### Buttons

| Class | Use |
|---|---|
| (none) | Normal pill button |
| `primary` | The one main action of a screen |
| `link` | Quiet underlined action. `link menu` = "‹ Menu" in the top bar |
| `chip` | A choice in a row (sort, text size), `on` when chosen |
| `opt` | A row in the Help sheet: title, note, price; `off` when it cannot be bought |

- Buttons are at least 48 px high (chips 44). Labels are short, plain, in sentence case.
- Too little ink: disabled, or "You need N more ◆". Never a pop-up.
- Something irreversible takes two taps on the same button (Reset, Give up).

### Layout

- Base size 375x812. The wheel must fit 360 px width.
- Up to 700 px high: Clear and Shuffle sit left of the wheel, Enter and Help right, and the clue strip is smaller. Under 340 px wide the buttons stay in one row.
- Text size Small / Medium / Large sets `html.s0/s1/s2`; use `rem` and `em` so everything follows. Tall centred screens must scroll (`safe center`).
- Pinch zoom works everywhere except `page` and `hunt`, where a drag must never move the page (`setZoom()`).

### Motion and dimming

- Calm and slow, about 400 to 1200 ms, opacity and transform. No loops that catch the eye.
- Under `prefers-reduced-motion` everything is instant: CSS does it globally, JS checks `reduce()`.
- Each step of the night dims about 8% more (`dimLevel()`), scaled by the Dimming setting. The good-night veil starts after 6 seconds (30 when there is a note to read) and takes 14; a tap starts it over.

### Accessibility

Focus rings stay visible, sheets trap focus, wheel letters work from the keyboard, and live text (clue, current word) uses `aria-live`. No special TalkBack work is planned.

### Mascot and icon

A fox asleep, curled into a crescent moon and a letter G. Title screen: `icons/fox.svg`. App icon: `icons/icon.svg`, the same fox on a dusk sky. Their colours are the one exception to the tokens above. After a change, export the PNGs again; the maskable PNG uses a smaller scale (see the comment in the SVG).

## 6. Playing a page

**What a typed word can be**, checked in this order (`submitWord()`):

| Word | Result |
|---|---|
| Blank | Writes itself in, ink drop, word card, Lexicon |
| Bonus word | The same, and a clue line and a stamp appear on the page |
| Listed extra | One small line above the wheel (word, Polish, ★ if new). Tap it for the card. Lexicon |
| Variation of a listed word (HELPS for HELP) | Counts as that word: an open blank first, then the bonus, then an extra |
| In `data/also-words.txt` | "Also a word: LOVE" until the next letter. No ink, no Lexicon |
| Anything else | The letters fade. No penalty |

**Clue strip** (between page and wheel): for the chosen blank, its length, type and meaning, plus the Polish if bought. The meanings of the other open blanks are lines under the page text; tapping a line chooses that blank. With no blank chosen, Help uses the first open one.

**Light the letters** (setting, off by default): choosing a blank fades the wheel letters it does not use.

**Wheel hint:** there is no tutorial. A player who has never found a word gets one short hint after two tries of 1 or 2 letters, two Clears without Enter, or 8 idle seconds with letters waiting. Any word of 3+ letters ends the hints for good (`js/wheelhint.js`).

**Story glossary:** the first glossary word of its kind on a screen has a dotted underline. A tap opens the word card and adds the word to the Lexicon as "From the story". Inside a suspect button it is a plain span, so a tap does not choose the suspect.

**Earlier pages** are read-only, and rewards are keyed per page, so nothing pays twice.

## 7. Ink

Ink drops (◆) are the only currency. All numbers live in `ECONOMY` in `js/economy.js`.

| Earn | ◆ | | Spend | ◆ |
|---|---|---|---|---|
| Blank | 2 | | Polish translation (free while "Show Polish" is on) | 2 |
| Blank with no help | +1 | | Reveal a letter (the player picks the cell) | 3 |
| Bonus word | 4 | | Reveal the word (no ink for it) | 8 |
| Extra word, first time ever | 1 | | Open a postcard | 20 |
| Page finished | 1 | | Ink colour | 20 |
| Night finished | 4 | | Stamp style | 25 |

- Start: 15 ◆. A typical night earns about 44 ◆.
- **Safety net:** below 3 ◆, one letter per page (or per hunt) is free.
- The bonus word cannot be bought. Meanings never count as help. Bought letters stay, in a paler ink.
- **Ink shop** (Settings): only the look changes, never the puzzle. Ink colours: Sepia (free), Moon blue, Sage green, Plum rose. Stamps: Plain (free), Round seal, Double frame. A look is bought once; tapping an owned one equips it, tapping another shows a preview and the price.

## 8. Lexicon and review

**Lexicon:** every word found, with meaning, Polish, case and night. Search; sort by newest, A-Z or by night. Marks: found yourself, helped, "From the story", "From a postcard", "From a word hunt", learned. "Too simple, hide" moves a word to "Hidden simple words", from where it can be brought back.

**Review words:** an optional warm-up of up to 5 due words. Answers: "I remembered" or "Not yet".

- A new word is first due the next day at 5:00. Then after 1, 3, 7, 14 and 30 days; a missed word after 6 hours. Five in a row = learned.
- Extras are not reviewed unless the player taps "Add to review". An extra found later as a blank, bonus or story word joins by itself.
- Question: first the English word (think of the meaning), then in turn the Polish and a sentence with a gap (think of the word, first letter given). "Not yet" starts over (`prompt()`).

## 9. Case order and the 5:00 lock

- The next night opens at the first **5:00 local time** after the finished one (`nextOpening()`). "I am not sleeping, play next" in Settings turns the lock off.
- A new player starts with the first case in the index (`demo`, one night).
- After closing a case the player chooses from up to 3 new ones: the next regular cases, then skipped ones, then cases from the groups (`choices()`). A new regular case opens only when the current one is closed (`canOpen()`).
- A case in a **group** (Christmas, Office, Party, ...; `groups` in `cases/index.json`) can be opened at any time and does not move the play order.
- Every begun case keeps its night, page, screen and own lock while another is played (`S.parked`).

## 10. Side features

None of these is ever needed for the story.

### Case picture (Plate)

Each finished page earns one of 15 layers. The picture shows on the Plate screen (new pieces fade in one after another), as a thumbnail on the shelf, and complete on the case-closed page. It is built with `createElementNS` from the shape list, never from markup. Colours come from the classes `ink`, `ink2`, `wash`, `glow`.

### Postcards

True, surprising facts to tell at dinner. Six country tiles (Japan, Poland, South Korea, USA, Switzerland, Thailand), each with a stamp and "3 of 32". Choosing a tile shows the topic of its next postcard, the price and only that country's open postcards; choosing it again shows all. The order is the order in the file: no randomness, no daily offers.

A postcard shows country, topic, title, text, "Ask at the table" (a question for the people you are with), the same in Polish, and the source as plain text (no links: nothing leaves the app). Glossary words are tappable as in a story and join the Lexicon as "From a postcard".

### A kind word for good night (Miłe słowo na dobranoc)

Every finished night brings one warm note for the wife and one for the husband, in English and Polish. They are free: kindness is never sold for ink. On the good-night screen they lie as two envelopes, "For her" and "For him"; with one reader chosen in Settings (Wife and husband / Wife / Husband / Off) the note is open at once.

- One note each per night, in file order. A note nobody opened comes back the next night. When all are read, the one read longest ago returns.
- "Kind words" in the menu keeps the opened notes, and tonight's envelopes until the next night is finished.

### Word hunt

One wheel and empty slots, no story: "4 of 10 found". It reuses the page's wheel, clue strip, Help sheet and card.

- Words come from one logbook page of a night already finished, so nothing is spoiled. Before the first finished night the button is disabled.
- 8 to 10 targets of 4+ letters. Other real words get "Also a word".
- Pays 2 ◆ per word, 1 with help, 3 for finishing. Found words join the Lexicon.
- "Give up" (two taps) fills the rest and pays nothing for them. At the end: "Another hunt" or "Back to the logbook"; nothing starts by itself.
- Its state is `S.hunt.cur`, apart from logbook pages.

## 11. Saved data

localStorage key `nightlog.v1` (`nightlog.dev` with `?case=`). The full shape, with a comment per field, is `defaults()` in `js/store.js`. Page keys look like `lighthouse/0/2` (case/night/page, from 0). `case`, `night`, `page`, `screen` and `unlockAt` describe the current case; other begun cases are in `parked`.

- `v` is the state version. `load()` and backups both go through `sanitise()`, which accepts every older version, fills missing fields with defaults and drops broken ones.
- **Changing the shape:** add the field to `defaults()`, raise `v`, `VERSION` and `VERSIONS`, clean the field in `sanitise()`, and test the upgrade from an old save and from an old backup in `tests/store.test.mjs`.
- **Backup:** a file `gudnajtka-backup-YYYY-MM-DD.json`, or the same JSON as a base64 code. Restore is checked by `parseBackup()` (2 MB limit), shows a summary, and replaces progress only after a confirmation.

## 12. Offline and security

- The service worker stores all files at install and serves cache-first. The cache name holds `APP_VERSION`, so **no change reaches an installed app without a version bump**.
- A new version loads in the background and is switched on only on the title screen, never in the middle of a page.
- Strict CSP (`default-src 'self'`, no inline script or style). All case text goes in as text, never as markup.
- Nothing leaves the phone. The deploy workflow only copies files, with minimal permissions.

## 13. How to

| Change | Steps |
|---|---|
| Button on a screen | Find the screen function (section 4), use `btn()` with a class from section 5, `save()` if it changes `S` |
| Button in the page or hunt controls | `wheelControls()` and `.rowbtns` in the CSS, also the short-screen block (`max-height: 700px`) |
| New screen | Function returning `screen(...)`, entry in `SCREENS`, depth in `SCREEN_DEPTH` if not 1, `dimLevel()` if used at night. If a reload should return to it: the list in `init()` and `PLACES` in `js/progress.js` |
| New setting | Default in `settings` in `defaults()` (missing ones fill in by themselves, no version bump), `toggle()` or `choice()` in `settingsScreen()` |
| Price or reward | `ECONOMY`, its test, section 7 |
| New look in the Ink shop | `CATALOG` in `js/cosmetics.js`, a CSS class |
| New JS, CSS, icon or data file | Add it to `CORE` in `sw.js`. A new top-level folder also goes in the `cp` line of `.github/workflows/pages.yml` |

Then: tests, a look at 375x812 and 360x640 with Large text and with reduced motion, this file, `APP_VERSION`.
