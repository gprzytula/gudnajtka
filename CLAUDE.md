# Gudnajtka

A calm bedtime word-puzzle mystery PWA for Android. Each night: solve letter wheels → words fill torn logbook pages → learn each word (definition, example, Polish translation) → cliffhanger → screen fades. Live at https://gprzytula.github.io/gudnajtka/ (branch `main`).

- `DESIGN.md`: the full spec (flow, economy, schema, security). Keep it in sync with what you change.
- `docs/ROADMAP.md`: what's next, known issues, untested parts. Start there, and update it when you finish or find something.

## Hard rules

- **No dependencies, no build.** Plain HTML/CSS/ES modules. No npm, `package.json`, frameworks, CDNs or web fonts, so the app needs almost no maintenance.
- **No network at runtime** except the app's own files. No analytics, no backend, no API keys in the app. New stories are written ahead of time as JSON.
- **CSP** in `index.html` (`script-src 'self'`, `style-src 'self'`, ...): no inline scripts and no `style=""` attributes. Set `element.style` from JS or use classes.
- **Case text goes in via `textContent`/DOM building**, never `innerHTML` with data.
- **Bedtime feel**: no timers, scores against others, streaks, sounds or flashing. Animations are slow (400–1200 ms), opacity/transform only, and instant under `prefers-reduced-motion`. Each page dims a bit more. One chapter per night (unlocks after local midnight).
- **Never break saved progress.** The localStorage key is `nightlog.v1` (old working name, keep it), and the cache prefix is `nightlog-`. Changing the state shape needs a migration in `js/store.js` (bump `v`).
- UI text is English (the game language). Polish appears only as translations.

## Layout

`index.html` shell · `css/app.css` · `js/app.js` (screens, navigation, SW registration and updates) · `js/wheel.js` (tap + drag input) · `js/economy.js` (`ECONOMY` constants, earn/spend) · `js/store.js` (save/load) · `js/lexicon.js` (word list + spaced-repetition review) · `sw.js` (precache, cache-first; `APP_VERSION`) · `manifest.webmanifest` · `icons/` (`icon.svg` source → 192/512/maskable PNGs) · `cases/index.json` + `cases/<id>.json` · `tools/check-cases.mjs` (content validator) · `tools/wordkit.mjs` + `tools/words.txt` (wheel finder, extras filler, draft assembler) · `tools/serve.mjs` (dev server) · `tests/*.test.mjs` (unit tests, `node:test`) · `tests/dev-case.json` (small test case, not deployed) · `.claude/skills/write-case/` (case-writing workflow) · `drafts/` (git-ignored case drafts) · `.github/workflows/pages.yml` (copies the app files to Pages, no build).

## Workflows

- **Run locally:** `node tools/serve.mjs`, then http://127.0.0.1:8765/. With `?case=tests/dev-case.json`, progress is stored under `nightlog.dev`, so real progress isn't touched.
- **Unit tests:** `node --test tests/*.test.mjs` (economy, store, lexicon). CI runs them and the case checker before every deploy, so a failure blocks the release.
- **Test in a browser:** mobile viewport (375×812). Service workers may not register in embedded preview browsers, so offline/install/update must be verified on a real Android device (Chrome, installed PWA).
- **Content:** every case must pass `node tools/check-cases.mjs` (spellability from the wheel, blanks used once, `type/def/ex/pl` present, difficulty per night, extras valid). Use British spelling. Definitions in simple B1 English. Polish translations must be accurate, with diacritics. The story must be gentle and non-violent, with fair, deducible clues. All story text is plain modern B1 English (the player is a Polish non-native speaker). Full rules: `docs/WRITING-CASES.md`. **To write new cases, use the `write-case` skill** (`.claude/skills/write-case/SKILL.md`): plan, write the 5 nights in parallel Sonnet agents, assemble with `tools/wordkit.mjs`, check, release.
- **Release:** bump `APP_VERSION` in `sw.js` (also for content-only changes, since cases are cache-first), commit, push to `main`. GitHub Pages deploys in about 1 minute. An installed app switches to the new version on the title screen.
- **Delegation:** larger build or content tasks go to Sonnet subagents with a detailed brief; verify their result before committing. A single agent writing a whole case took ~18 min, so split long content work into parallel pieces.
- Before committing, check for secrets and personal data.
- For visual work, use the `frontend-design:frontend-design` skill. The look is candle-lit logbook: near-black warm ground, amber/sepia ink, serif (Georgia stack).
