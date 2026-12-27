# Gudnajtka

A calm bedtime word-puzzle mystery PWA for Android. Each night: solve letter wheels, the words fill torn logbook pages, learn each word (definition, example, Polish translation), read a cliffhanger, the screen fades. Live at https://gprzytula.github.io/gudnajtka/ (branch `main`, deployed by GitHub Pages).

The player is a Polish adult reading plain B1 English at bedtime. Everything serves that: calm, readable, never stressful.

## Pick your workstream, read only its docs

| Workstream | Read first | Then, only if needed |
|---|---|---|
| **1. Cases**: stories, word texts, Polish, pictures, postcards, goodnight notes | the matching skill: `write-case` (new case), `fix-case` (make a case easier), `write-facts` (postcards, goodnight notes) | `docs/WRITING-CASES.md` (story and language rules), `docs/CASE-FORMAT.md` (JSON formats) |
| **2. App design**: screens, buttons, animation, ink, storage, offline | `DESIGN.md` | the code it points to |

What is still open: `docs/ROADMAP.md`.

## Hard rules (both workstreams)

- **No dependencies, no build.** Plain HTML/CSS/ES modules and plain Node for tools. No npm, `package.json`, frameworks, CDNs or web fonts.
- **No network at runtime** except the app's own files. No analytics, no backend, no API keys.
- **CSP** in `index.html`: no inline scripts, no `style=""` attributes. Set `element.style` from JS or use classes.
- **Case text goes in via `textContent` / DOM building**, never `innerHTML`.
- **Bedtime feel**: no timers, scores against others, streaks, sounds or flashing. Slow animations, instant under `prefers-reduced-motion`. One chapter per night.
- **Never break saved progress.** Keep the localStorage key `nightlog.v1` and the cache prefix `nightlog-`. A new state shape needs a migration and a test (DESIGN.md, "Saved data").
- **UI text is English.** Polish appears only as translations.
- **Public repo.** No secrets, personal data or machine-specific paths in files or commit messages.

## Working on cases

- Small wording fix: edit `cases/<id>.json` directly and keep every `{BLANK}`, bonus word and clue.
- Never read whole case files or word lists. `node tools/wordkit.mjs story cases/<id>.json` prints the story text only. All commands: the comment at the top of `tools/wordkit.mjs`.
- After adding words to `tools/words.txt` or `tools/known-words.txt`, run `node tools/also.mjs`.
- The main agent plans and reviews; cheap Haiku agents write, in small batches.

## Working on the app

- Needs Node 22 or newer, and nothing else.
- Run it: `node tools/serve.mjs`, then http://127.0.0.1:8765/. With `?case=tests/dev-case.json`, progress is kept apart from real progress.
- Test in a browser at 375x812 and 360x640. Service worker behaviour (offline, install, update) can only be seen on a real Android phone: tell the user what to try, do not log it.
- For visual work use the `frontend-design:frontend-design` skill, inside the candle-lit logbook look.
- Pure logic goes in its own small module with a test, not in `js/app.js`.

## Before a commit, and to release

```
node --test tests/*.test.mjs
node tools/check-cases.mjs      # prints a lot: read the end and any FAIL / WARN lines
```

Release = bump `APP_VERSION` in `sw.js` (needed for content too, everything is cache-first), commit, push to `main`. CI runs both checks, then deploys in about a minute.

## Repo map

```
index.html css/ js/ sw.js manifest.webmanifest icons/   the app (deployed)
cases/      index.json (play order), <id>.json, <id>.plate.json (deployed)
data/       facts.json (postcards), kind.json (goodnight notes), also-words.txt (deployed)
tools/      checker, wordkit, dev server, word lists (dev only)
tests/      node:test unit tests, dev-case.json (dev only)
docs/       WRITING-CASES.md, CASE-FORMAT.md, ROADMAP.md, README images
drafts/     git-ignored case drafts
```

## Keeping the docs small

- One home per fact: update the doc that owns it, do not repeat it elsewhere.
- Docs describe how things are **now**. No version numbers, dates, "built in", test results or lists of finished work: git history has those.
- When a roadmap item is done, delete it. Checks the user does by hand (phone, Polish, playing) are not logged in any file.
