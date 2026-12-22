# Gudnajtka

A calm bedtime word-puzzle mystery PWA for Android. Each night: solve letter wheels, the words fill torn logbook pages, learn each word (definition, example, Polish translation), read a cliffhanger, the screen fades. Live at https://gprzytula.github.io/gudnajtka/ (branch `main`, deployed by GitHub Pages).

The player is a Polish adult reading plain B1 English at bedtime. Everything below serves that: calm, readable, never stressful.

## Hard rules (both kinds of work)

- **No dependencies, no build.** Plain HTML/CSS/ES modules and plain Node for tools. No npm, `package.json`, frameworks, CDNs or web fonts.
- **No network at runtime** except the app's own files. No analytics, no backend, no API keys in the app. New stories are written ahead of time as JSON.
- **CSP** in `index.html` (`script-src 'self'`, `style-src 'self'`): no inline scripts, no `style=""` attributes. Set `element.style` from JS or use classes.
- **Case text goes in via `textContent` / DOM building**, never `innerHTML` with data.
- **Bedtime feel**: no timers, scores against others, streaks, sounds or flashing. Animations are slow (400-1200 ms), opacity/transform only, and instant under `prefers-reduced-motion`. Each page dims a bit more. One chapter per night (the next one unlocks at 5:00 local time).
- **Never break saved progress.** The localStorage key is `nightlog.v1` and the cache prefix is `nightlog-` (old working name, keep both). Changing the state shape needs a migration in `js/store.js` (bump `v`) and a test.
- **UI text is English** (the game language). Polish appears only as translations.
- **Keep the repo clean and public-safe.** No secrets, personal data or machine-specific paths in any file or commit message. Check before committing.

## Which kind of work is this?

### A. Content work (cases, stories, Polish, grammar, definitions)

1. **New cases** use the `write-case` skill (`.claude/skills/write-case/SKILL.md`): plan, write nights in parallel with cheap agents, assemble, check, add a picture, release. Every case has a picture (`cases/<id>.plate.json` plus a caption per night); the first case, `demo`, is a short one-night case so a new player reaches an ending in one sitting (the checker accepts 1 to 5 nights). **Haiku** (the poem book, `data/haiku.json`) has its own skill, `write-haiku`: real classic poems only.
2. **Rules for all story text** are in `docs/WRITING-CASES.md`: real crimes with a fair twist and dry humor (no gore), plain modern B1 American English and spelling, accurate Polish with diacritics, rare words simplified or glossed. Read it before writing or editing any story text.
3. **Case file schema** is in `DESIGN.md` (section "Case file format"). Do not duplicate it elsewhere.
4. **Making an existing case easier** (blanks that the text does not point to, hard English): use the `fix-case` skill, one case at a time. Haiku agents rewrite page texts only, and a blind guess test (`wordkit blind` / `score`) measures it.
5. **Fixing wording in an existing case** (`cases/<id>.json`): edit the JSON directly, keep every `{BLANK}`, bonus word and clue, then run the checks below. Never read whole case files just to browse: use `node tools/wordkit.mjs story cases/<id>.json` for the story text only.
6. **Checks** (all must pass before commit; the checker also validates every picture, caption and `data/haiku.json`):
   ```
   node tools/check-cases.mjs                      # all cases (or pass one draft path)
   node tools/wordkit.mjs rare cases/<id>.json     # rare story words: simplify or add to glossary
   ```
7. Word list tooling lives in `tools/wordkit.mjs` (plan, spell, extras, assemble, story, clash, names, rare, split, brief, lint, blind, score, retext). After adding words to `tools/words.txt` or `tools/known-words.txt`, run `node tools/also.mjs` (it updates `data/also-words.txt`; the checker fails if you forget). Shared data: `tools/words.txt` (word list), `tools/dict.json` (shared extras definitions), `tools/known-words.txt` (plain B1 words allowed in story text).
8. **Delegation:** the main agent plans and reviews; Sonnet agents plan; Haiku agents write nights, review them and fill the dictionary (briefs in `.claude/skills/write-case/_brief-*.md`). Keep batches small (a few agents at a time) and verify results before committing.
9. **Release** (content changes are cache-first, so a version bump is required): add the case, with a one-line `teaser`, to `cases/index.json` (order = play order), bump `APP_VERSION` in `sw.js`, update `docs/ROADMAP.md`, commit, push to `main`.

### B. App work (UI, buttons, animations, economy, storage, offline)

1. **Read `DESIGN.md` first**: flow, economy, screens, visual language, saved-data shape, security. Keep it in sync with what you change.
2. **Where things live**:

   | File | Job |
   |---|---|
   | `index.html` | Shell and CSP. All screens are rendered by JS. |
   | `css/app.css` | Look: near-black warm ground, amber/sepia ink, Georgia serif stack. |
   | `js/app.js` | Screens, navigation, rewards, Help sheet, backup UI, service worker registration and updates. |
   | `js/wheel.js` | Letter wheel input (pointer events: tap + drag, keyboard). |
   | `js/economy.js` | `ECONOMY` constants, earn/spend rules. |
   | `js/store.js` | Save/load, migrations, backup parsing. |
   | `js/lexicon.js` | Word list and spaced-repetition review. |
| `js/cosmetics.js` | Ink shop catalogue, buy/equip rules, case-closed summary. |
| `js/plate.js` | Case picture: validation and pieces earned (pure). |
| `js/letters.js` | Which wheel letters a word uses, for the "Light the letters" setting (pure). |
| `js/haiku.js` | Haiku shelf: table, buy, good-night pick (pure). |
| `js/family.js` | Word families: a typed variation (HELPS) counts as the listed word (HELP) (pure). |
| `js/night.js` | When the next night opens: 5:00 local time (pure). |
| `js/wheelhint.js` | When a new player who is stuck with the wheel gets a hint (pure). |
| `js/progress.js` | The place in each case, switching cases, choices for the next case (pure). |
| `js/notebook.js` | What the Notes sheet shows: clues found, earlier suspicions, suspects (pure). |
| `js/back.js` | Android Back button: keeps browser history in step with the open screen, card or sheet (no DOM). |
   | `js/gloss.js` | Story glossary matching (tap-to-define words). |
   | `sw.js` | Precache + cache-first service worker, `APP_VERSION`. |
| `cases/<id>.plate.json` | The case picture: 15 layers of simple shapes (DESIGN.md section 9). |
| `data/haiku.json` | The haiku book (DESIGN.md section 10). |
| `data/also-words.txt` | Ordinary words answered with "Also a word" (DESIGN.md section 3). |

3. **A new JS/CSS/icon/data file must be added to `CORE` in `sw.js`** and to the `cp` line in `.github/workflows/pages.yml` (it copies `index.html css js cases data icons sw.js manifest`), or it will not work offline or on Pages. Case picture files are cached automatically with their case.
4. **Run locally:** `node tools/serve.mjs`, then http://127.0.0.1:8765/. With `?case=tests/dev-case.json`, progress is stored under `nightlog.dev`, so real progress is not touched.
5. **Tests:** `node --test tests/*.test.mjs` (economy, store, lexicon, gloss, cosmetics, plate, haiku). Pure logic belongs in testable modules, not in `app.js`. CI runs the tests and the case checker before every deploy.
6. **Test in a browser** at a mobile viewport (375x812). Service workers may not register in embedded preview browsers, so offline, install and update behaviour must be verified on a real Android device (Chrome, installed PWA).
7. **Visual work:** use the `frontend-design:frontend-design` skill, and stay inside the candle-lit logbook look.
8. **Release:** bump `APP_VERSION` in `sw.js`, commit, push to `main`. Pages deploys in about a minute, and an installed app switches to the new version on the title screen.

## Repo map

```
index.html  css/  js/  sw.js  manifest.webmanifest  icons/   the app (deployed)
cases/                  index.json + one JSON per case + one <id>.plate.json picture per case (deployed)
data/                   haiku.json (the haiku book) and also-words.txt (accepted ordinary words) (deployed)
tools/                  check-cases, wordkit, also, add-plate, plate-sheet.html, rare, serve, word lists (dev only)
tests/                  node:test unit tests + dev-case.json (dev only)
docs/                   ROADMAP.md, WRITING-CASES.md, banner + screenshots
.claude/skills/         write-case and write-haiku skills, agent briefs (_brief-plan, _brief-night, _brief-review, _brief-plate)
.github/workflows/      pages.yml (check, test, copy files to Pages, no build)
drafts/                 git-ignored case drafts
```

## Docs: one home per topic

| Doc | Owns |
|---|---|
| `README.md` | Public face: what the app is, features, install, quick start. |
| `DESIGN.md` | The spec: flow, economy, screens, schema, saved data, security. |
| `docs/WRITING-CASES.md` | Story, language and difficulty rules, review checklist. |
| `docs/ROADMAP.md` | Open items, unverified-on-device list, Polish to check, ideas. Start here for "what next". |
| `.claude/skills/write-case/` | The step-by-step case-writing workflow, including the case picture. |
| `.claude/skills/write-haiku/` | How to add classic haiku to the haiku book. |

Update the doc that owns a fact instead of repeating it. When you finish something or find something, update `docs/ROADMAP.md`.
