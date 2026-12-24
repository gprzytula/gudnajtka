# Case, picture and haiku formats

The JSON formats and limits. `node tools/check-cases.mjs` enforces them (CI runs it too). How to write the text: [WRITING-CASES.md](WRITING-CASES.md).

## Index: `cases/index.json`

`{ "groups": [ { "id", "title" } ], "cases": [ { "id", "file", "title", "teaser", "plate", "group" } ] }`, cases in play order. The first entry is what a new player starts with (`demo`).

- `teaser` (required): one or two short sentences, at most 25 words, plain B1, only what the first night tells. Shown when the player chooses a case.
- `plate`: the picture file, `<id>.plate.json`.
- `group` (optional): the `id` of an entry in `groups` (Christmas, Office, Party, Countryside, Road trip). Such a case shows under its group on the Cases page, can be opened at any time and stands outside the play order. A case without a group is a main case. A new group only needs a new entry in `groups`; the page shows them in that order.

## Case: `cases/<id>.json`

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
    "plate": { "title": "...", "text": "..." },
    "pages": [{
      "wheel": "TLEDGRE",
      "text": "The {LEDGER} lay open ...",
      "words": { "LEDGER": { "type": "noun", "def": "A book of records.", "ex": "...", "pl": "księga rachunkowa" } },
      "bonus": { "word": "GREET", "line": "...", "type": "verb", "def": "...", "ex": "...", "pl": "..." },
      "extras": { "TREE": { "def": "A tall plant with a trunk.", "pl": "drzewo" } }
    }]
  }]
}
```

- 4 suspects, 5 nights, 3 pages per night. A short case may have 1 to 5 nights (`demo` has 1).
- Page: 4 blanks, each exactly once in `text`; 1 bonus word (4+ letters); 3 to 20 extras (3+ letters). All can be spelled from the wheel, and no two are of one word family.
- `type`, `def`, `ex` and `pl` are required for blanks and the bonus; extras need `def` and `pl`.
- `intro`: 80 to 120 words. `plate.text`: 40 to 70 words.
- `glossary` (optional): lowercase keys (letters, single spaces or hyphens) that occur in the story text and are not core or bonus words. `def` and `pl` required.
- Every story word must be common (`tools/known-words.txt`), glossed, a wheel word of the case, a suspect name or a proper noun.

### Difficulty over a case

| Night | Wheel letters | Blank lengths | Words |
|---|---|---|---|
| 1 | 6 | 4-6 | Everyday |
| 2 | 7 | 4-6 | Everyday, 1 less common |
| 3 | 7 | 5-7 | Mixed |
| 4 | 7 | 5-7 | Mixed, 2 less common |
| 5 | 7 | 5-7 | Hardest, the case vocabulary (*ledger*, *alibi*) |

At least one blank uses every wheel letter (night 2: the longest blank has 6 letters). The wheel is never a blank spelled in order.

Across cases: a core or bonus word may come back only 10 or more cases later (`REUSE_GAP` in `tools/check-cases.mjs` and `tools/wordkit.mjs`; cases in groups count as positions). The checker warns when the average core word length is more than 0.15 below the case before it.

## Picture: `cases/<id>.plate.json`

```json
{ "viewBox": "0 0 300 200",
  "layers": [ [ { "t": "path", "d": "M0 150 L300 150", "c": "ink" } ],
              [ { "t": "circle", "cx": 240, "cy": 40, "r": 14, "c": "wash" } ] ] }
```

- One layer per page, in reveal order: 15 for a 5-night case, 3 for the demo. At most 8 KB.
- Shapes: `path`, `circle`, `ellipse`, `rect` (`x`, `y`, `w`, `h`), `line`, `polyline`, `polygon`, with numeric attributes. No text, groups, transforms or colours.
- Class `c`: `ink` (bright stroke), `ink2` (dim solid fill), `wash` (faint fill), `glow` (bright warm fill). Optional `sw` = stroke width of an `ink` shape (default 1.8).

## Haiku: `data/haiku.json`

```json
{ "haiku": [{
  "id": "h01", "season": "spring", "theme": "still",
  "ja": ["古池や", "蛙飛びこむ", "水の音"],
  "romaji": ["furuike ya", "kawazu tobikomu", "mizu no oto"],
  "en": ["An old pond.", "A frog jumps in.", "The sound of water."],
  "pl": ["Stary staw.", "Żaba wskakuje.", "Plusk wody."],
  "poet": "Matsuo Bashō", "life": "1644 to 1694",
  "kigo": "frog (spring)",
  "meaning": "The pond is still and silent. ...",
  "glossary": { "pond": { "def": "A small area of still water.", "pl": "staw" } }
}] }
```

- `id`: `h` plus 2 or 3 digits, unique. Three lines in each of `ja`, `romaji`, `en`, `pl`. `meaning`: at most 60 words. `glossary` is optional.
- `season`: spring, summer, autumn, winter. `theme`: roads, still, creatures, kind, sky, last (`THEMES` in `js/haiku.js`).

## Word lists

| File | Job |
|---|---|
| `tools/words.txt` | Common words of 3 to 7 letters, for wheels and extras |
| `tools/known-words.txt` | Plain B1 words allowed in story text |
| `tools/dict.json` | Shared `def` and `pl` for extras |
| `data/also-words.txt` | Words the app answers with "Also a word". Filled by `node tools/also.mjs` from the first two lists; the checker fails if it is out of date |
