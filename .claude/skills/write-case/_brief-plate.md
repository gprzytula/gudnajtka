# Brief: draw the picture of ONE case (Step 4 of the write-case skill)

Gudnajtka is a calm bedtime word-puzzle mystery for a Polish adult who reads plain B1 English. Each case may have a small line drawing that grows by one layer per page (15 layers for a 5-night case), and each night has a short caption under it.

Read first:
- `node tools/wordkit.mjs story cases/<id>.json` (the story text only; do not open the case JSON).
- `cases/lighthouse.plate.json` (the quality bar: look at how layers, classes and sizes are used) and the five `plate` captions of `cases/lighthouse.json` (use `node -e "console.log(JSON.stringify(require('./cases/lighthouse.json').nights.map(n=>n.plate),null,1))"`).

## The picture file `cases/<id>.plate.json`

```json
{ "viewBox": "0 0 300 200", "layers": [ [shape, shape, ...], ... 15 arrays ... ] }
```
- **Exactly 15 layers**, in order. Layer 1 is shown after page 1, layer 15 after the last page. The picture must already look like a place after about 4 layers, and look finished after 15.
- Plan it as the story of what appears: ground / water / sky and the main building first (layers 1-6), then furniture and details (7-12), then the details that match the **solution** of the case last (13-15). Do not show the culprit's secret before the story reveals it.
- Shapes (all coordinates inside 0..300 x 0..200): `{"t":"path","d":"M.. L.. q.. Z","c":"ink"}`, `circle` (cx, cy, r), `ellipse` (cx, cy, rx, ry), `rect` (x, y, w, h), `line` (x1, y1, x2, y2), `polyline` and `polygon` (`points` as "x,y x,y ..."). Nothing else (no text, no transforms, no groups, no images).
- Class `c`: `ink` = bright outline (no fill), `ink2` = dim solid fill (dark shapes), `wash` = faint fill (big soft areas), `glow` = bright warm fill (lamp light, moon, windows, anything lit). Optional `"sw"` = stroke width for `ink` (default 1.8, use 1 to 3).
- Style: calm, simple, line-drawing look like the lighthouse. Fill a large area with `wash` and put an `ink` outline on top. Use `glow` sparingly (a lit window, a lamp, the moon). 3 to 8 shapes per layer. Keep the whole file under 6000 bytes: short paths, no long decimals (whole numbers).
- Validate: `node --input-type=module -e "import {validatePlate} from './js/plate.js'; import fs from 'fs'; console.log(validatePlate(JSON.parse(fs.readFileSync('cases/<id>.plate.json','utf8')),15))"` must print `[]`.

## Composition rules (this is what makes it good or bad)

Haiku drawings often fail with floating roofs and shapes that do not read as anything. Avoid that:
- Decide the layout in numbers BEFORE writing: horizon or ground line (about y 130 to 150), the main subject (large, about 80 to 140 units wide, centred or on a third), where the light source goes. Write the layout as a short comment to yourself, then the JSON.
- Every object is built from touching parts. A building = a body `rect` (fill `wash` + outline `ink`) with a roof `polygon` whose base sits exactly on the top edge of the body, plus a door and windows (`glow` when lit). A boat = a hull `path` on the water line + a cabin `rect` on the deck. A tree = trunk `rect` + round crown `ellipse`. Check that bottoms touch the ground line and tops touch what they hold.
- Make the main subject recognisable at a glance on a phone: big shapes, few tiny details. Details (small objects the story names) are a few strokes each.
- Every layer should add something visible and meaningful, not nine random dots. Typical layer: one object with 3 to 6 shapes (outline plus fill plus a detail).
- Add `wash` areas for sky bands, water, ground so the scene has depth; use `ink2` for dark masses (hills, roofs, shadows). One `glow` focal point.
- Re-read your numbers: every coordinate between 0 and 300 (x) and 0 and 200 (y); no shape left out in empty space.

**If the nights in `cases/<id>.json` already have a `plate` caption** (case written by one agent), do not write captions. Draw what they say: layers 1-3 show the things of caption 1, layers 4-6 those of caption 2, and so on. The whole is still ONE picture of ONE place, so leave out things that do not fit in it.

## The captions `drafts/<id>/captions.json`

A JSON array of 5 objects `{ "title": "...", "text": "..." }`, one per night (shown after page 3 of that night, with that night's 3 new pieces). Title 2 to 5 words. Text 40 to 70 words, plain modern B1 English, short sentences, American spelling, calm with dry humor, present tense. Describe only what the picture shows and what the player already knows by the end of that night. Never name the culprit before the story does. No hard words (use plain words; if you need a rare word, use a simpler one).

Do not edit any other file and do not commit. Report briefly: done, and what the picture shows.
