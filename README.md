# Gudnajtka

A calm bedtime word-puzzle mystery. Each night you solve letter wheels to fill torn logbook pages, learn the words you find (with Polish translations), and end on a cliffhanger. Plain HTML, CSS and JavaScript. No npm, no build, no server, no tracking. See `DESIGN.md` for the full design.

## Install on Android

1. Open `https://gprzytula.github.io/gudnajtka/` in Chrome.
2. Tap **Install app** on the title screen (or the menu, then **Add to Home screen**).
3. It opens full screen and works offline.

## Run it locally

Serve the folder with any static server and open it over `http://127.0.0.1` (the service worker needs http or https):

```
npx http-server .     # or: python -m http.server 8080
```

To try a test case without touching your real progress, open `/?case=tests/dev-case.json`.

## Add a case

1. Write `cases/<name>.json` using the format in `DESIGN.md` section 8.
2. Add it to `cases/index.json`: `{ "id": "<name>", "file": "<name>.json", "title": "Its title" }`.
3. Validate it with `node tools/check-cases.mjs`.
4. Bump `APP_VERSION` in `sw.js` (see below).

New cases unlock after the previous case is finished.

## Release an update

1. Change files.
2. Bump `APP_VERSION` in `sw.js`.
3. Push to `main`. The GitHub Actions workflow publishes the site to GitHub Pages.

Phones pick up the new version the next time the app is fully closed and opened again. It never reloads in the middle of a page.

## Files

`index.html` shell, `css/app.css`, `js/` (app, wheel, economy, store, lexicon), `sw.js` offline cache, `manifest.webmanifest`, `icons/`, `cases/`, `docs/prototype.html` (the first single-file prototype), `tests/dev-case.json` (small case for testing).
