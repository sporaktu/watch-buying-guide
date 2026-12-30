# Building a 3D watch in this repo: the playbook

You have been given this file and one line naming a watch. Your job is to add that watch to this site as a full 3D
model (head, bracelet or strap, clasp or buckle) that a reader can turn, zoom and read the time on, to the standard
of the eight already here, and to open a pull request for it. This file is everything you need to know about how
that is done here. It was written from the records of the agents that built the eight.

If this file is not in your checkout at `docs/watch3d-playbook.md`, keep the copy you were given outside the repo
and give builders that path. Do not commit it.

Words used below:

- **Lead**: you, the agent given the task. One per run.
- **Builder**: a separate agent the lead starts to write one part file. Same model as the lead.
- **Runner**: a separate agent on the cheapest model that can do the job, for mechanical work.
- **Task line**: the line naming the watch. It may also give a port, a branch or a place for pictures.

## 1. Rules for every run

These hold whatever else this file or the repo says. If one cannot be kept, stop and ask whoever gave you the task.

1. **Effort.** Use high reasoning effort for design: choosing the reference, reading the research, the dimensions
   file, the part contract, putting the parts together, judging pictures. Use medium effort for execution: writing a
   part to a settled contract, running checks. If your tools have no effort setting, say so in the report.
2. **Mechanical work goes to the cheapest capable agents.** Web searches, page and picture downloads, screenshots,
   check runs, lookups, counts and boilerplate are runner work. The lead and the builders do none of it themselves
   when a runner can.
3. **The top model does no web searches.** The lead and the builders never search or browse. They read what runners
   saved to disk.
4. **Never use OpenRouter. Never create, request or paste an API key.** Use only the model access you were started
   with.
5. **Never change global agent or billing configuration**: nothing under a home-directory config folder, no
   settings, plugins, accounts or limits.
6. **Your own branch and your own port only.** Never commit to `main`, never push to another branch, never merge
   your pull request. Use one port for your preview server (section 5, step 0) and no other.
7. **Do not read another attempt at your watch.** Not another agent's or model's branch, pull request, folder, notes
   or research file for the same watch. If `main` already holds the same model in another version (the same case
   with a different bezel or dial), that folder and its research file are off limits too: learn the structure from
   the reference folders named in step 0.
8. **Stay inside your watch.** You may add or change only the files listed in section 2.5. Do not change
   `site/watch3d/kit/`, `tools/`, `site/watch3d.js`, `site/watch3d/flat.js` or another watch's folder. If the kit
   lacks something, build it inside your watch's folder; if that is impossible, stop and ask.
9. **No new dependencies and nothing fetched at run time.** See section 2.1.
10. **Stop what you start.** Before you report, every server and browser you started is stopped (step 11).
11. **Always build the real branding.** The owner's rule: "We always build the branding because this is a tribute
    site, we're not making money." Build the branding exactly as it is on the real watch: the dial's wordmark and
    logo, the model names and every other word on the dial, the engraved rehaut, the logo on the crown, the case-back
    and movement engravings, and the clasp's logo. Research it and draw it like any other part. This site is a
    non-commercial tribute: it makes no money, sells nothing and is not affiliated with any brand. The models exist to
    show the watches accurately, and a watch without its branding is not an accurate model and cannot be compared
    with the others on the site. So never leave branding off, blur it, misspell it on purpose or swap in a
    placeholder, and never add such a restriction when briefing a builder or a runner. If a model or tool refuses to
    produce a mark, say so in the report under "Rules" rather than shipping without it.

## 2. What you are building on

### 2.1 The site and its limits

- A static site in `site/`, served as it is. No build step, no `package.json`, no bundler. Do not add one.
- three.js r187 is vendored in `site/watch3d/vendor/`. Import it by relative path only:
  `import * as THREE from '../../vendor/three.module.js';`. No other library, no CDN, no import map.
- The content-security policy (`site/index.html`, the `<meta http-equiv>` near the top) allows scripts, images and
  fonts from the site itself only, no inline script, no `eval`, no network request to another host. So: no
  downloaded mesh, no photograph used as a texture, no web font. Every surface is geometry you write plus canvas
  textures you paint in code.
- One font is available: Jost (`site/fonts/`). The kit draws digits as strokes and capitals in Jost
  (`site/watch3d/kit/type.js`). Draw any other letterform as your own outlines, or use Jost and list the difference
  in your notes. A maker's emblem is your own drawing from looking at it, never a traced or downloaded logo.
- Nothing is checked by CI on a pull request except `node tools/data.mjs --check`. Every 3D check in this file is
  run by you, locally.

### 2.2 The kit: `site/watch3d/kit/`

Units are millimetres. The dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X, and z = 0 is the underside of the
mid-case. Angles on the dial are degrees clockwise from 12.

| File | What it gives you |
|---|---|
| `stage.js` | The renderer, studio, three lamps, camera, the six views, pointer, full screen, strap list, night switch. It loads your watch by its folder name. The comment above `mount` (about lines 229 to 298, from "A watch module") is the contract in full; read it. |
| `materials.js` | `M`, the shared materials your `build` is handed: `M.polished`, `M.brushed`, `M.satin` (steel), `M.rhodium`, `M.lume`, `M.ink`, `M.red`, `M.gasket`, `M.dark`, `M.rehaut`, `M.crystal`, `M.crystalInner`. Each build gets its own copies. A watch's own colours live in its own folder. |
| `geo.js` | Geometry: `lathe` (bodies of revolution, with `mod` for teeth and flutes), `extrude` (a profile swept along X), `gridGeo` (any surface from a grid, true normals), `roundPoly`, `arc`, `bevelPlate` (markers, hands), `flatRing`, `planarUV`, `merge`, `xform`, `rng`. |
| `type.js` | Lettering on canvas textures in millimetres: `mmCanvas`, `digits`, `letters`, `arcLetters`, `onCircle`, `polar`. |
| `loop.js` | A bracelet as numbers: `solveLoop`, `widthAt`, `checkLoop`, `reportLoop`. No three.js, so node can run it. |
| `knuckle.js` | The Oyster's layout and side profiles, and any flat three-row bracelet hinged on one screw a link (section 4.1). Pure maths, loads in node: `knuckleBars` (where a link's bars lie along the chain), `knuckleLink` (the side profiles: `outer` and `centre`, and `both` and `between` for a last link whose clasp holds the centre row), `linkBends` (the turns each link's top is made for), `bandLine` (the smooth line through the screws), `placeLink`, and `checkBand`, the check that fails a bumpy or stepped band. |
| `link.js` | The surface of a link (section 4.1): `OYSTER` and `JUBILEE` (the measured ratios), `linkSizes` (ratios to millimetres), `piece` (a side profile swept across its row, with the polished edge radius, the hairline edges, and the brushing's grain run on from link to link through `uRef`), `sideBright`, `sideHair`, `domeAt` (to seat a screw head on a flank), `linkProfile` and `linkTop` (the Jubilee's half-moon profile), `placed`, `polyGap` (the room between two links at the loop's angles). Every link on the site comes from here. |
| `jubilee.js` | The whole Jubilee bracelet, links and end links, from a watch's own `band.js`, loop and lugs: `buildJubilee({ band, rowsAt, rowsOf, bandWidth, loop, dims, end, materials, screwLinks, merged })`. A Jubilee watch's `bracelet.js` is a thin wrapper (`gmt-master-ii/`, `datejust-126233/`). |
| `finishes.js` | Movement decoration for display backs: `makeFinishes(M)` gives perlage, stripes, sunburst, grain, snail and brushed finishes; `plate`, `wheel`, `jewel`, `screw`, `hairspring`, `beat`, `rotorSwing`. |
| `night.js` | The night view. You only tag materials (below). |
| `env.js` | The studio the steel reflects. Leave it alone. |

Three things about the kit decide how a watch looks:

- **Steel shows only what it reflects.** Use `M.polished`, `M.brushed` and `M.satin` unchanged. Never brighten steel
  with lamps or exposure. A watch may adjust the lamps, exposure or environment strength through `about.light`
  (numbers 0 to 4 that multiply the kit's), and must list each change and its reason in its notes.
- **Six views, fixed**: `hero` (three-quarter), `front`, `side`, `back`, `clasp`, `bracelet`. A watch may move any of
  them through `about.views` but cannot add one. Night is a switch, not a view.
- **Lume is a tag.** A part that glows on the real watch gets its own material carrying
  `material.userData.lume = { color: '#rrggbb', strength: 0..1 }`. Set the tag before cloning the material. In the
  night view the stage lights tagged materials and darkens everything else; a watch does nothing more. A watch with
  no lume tags nothing.

The page reads these from its address: `?dial=<slug>` (which watch), `&full=1` (open the 3D watch),
`&time=HH:MM:SS&date=YYYY-MM-DD` (freeze the clock), `&view=<name>`, `&cam=az,el,dist[,x,y,z]` (a camera: degrees
round from the front towards 3 o'clock, degrees up towards 12, millimetres away, the point looked at), `&strap=<id>`,
`&night=1`, `&gl=0` (the flat dial without WebGL).

### 2.3 A watch's folder: `site/watch3d/watches/<id>/`

`<id>` is lower-case letters, digits and hyphens, and is the folder's name: the model, and the reference or version
if the model alone is ambiguous (`explorer`, `farer-pembroke-iii`). Use the id the task line gives, if it gives one.

| File | Holds |
|---|---|
| `index.js` | **Required by the stage.** Exports `about` and `build`. Assembles the parts. |
| `dims.js` | Every shared dimension, each with its source mark, and `checkDims()`. No three.js import, so node can run it. |
| `case.js`, `bezel.js`, `dial.js`, `hands.js`, `back.js` | One part each. |
| `bracelet.js`, `clasp.js`, `band.js` | Bracelet watches. `band.js` is the bracelet as numbers for `kit/loop.js`. `bracelet.js` exports `BRACELET` (those numbers) and `buildBracelet({ M, report })`, which is **not** `async` and fills `report.bracelet`: the loop check runs it in node, so it may not paint a canvas while it builds. |
| `strap.js`, `buckle.js`, `band.js`, `finish.js` | Strap watches. `band.js` is the strap's path as numbers with its own check; `finish.js` is the watch's own materials (leather, dial colours, lume). |
| `movement.js`, `numerals.js`, `chrono.js`, `emblem.js`, `engrave.js` | When the watch needs them. |
| `NOTES.md` | What was built, from what, what is estimated, what is wrong. Headings in appendix D. |

Outside the folder, `research/watch3d/<id>.md` holds the research (step 3).

The contract `index.js` must meet (the stage throws if it does not):

- `export const about = { id, label, hint, caption?, views?, light?, straps? }`. `id` equals the folder name. `label`
  is one sentence for a screen reader; `hint` is shown under the watch; `caption` is "After the <maker> <model>,
  ref. <reference>."
- `export async function build({ M, renderer, frozen, strap? })` returns
  `{ group, tick(date, dt, camera), press, dispose?, report?, strap?, setStrap? }`.
- `frozen` is true when the address pins the time. Then `tick` shows that time and **nothing may move by `dt`**
  (sweeping seconds, a balance, a rotor), because screenshots are compared.
- `report` is a plain object with `warnings: string[]`. **Every check of your own that fails pushes a line there**
  (dimension checks, the loop check, a part that failed to build). The screenshot tool fails a run on any warning;
  a check that only prints to the console is not enough, and a part that fails must never be skipped in silence.
- Inside `group`, name the top-level part groups `case`, `bezel`, `dial`, `hands`, `back`, `bracelet`, `clasp`,
  `strap`, `buckle`, and name crystal meshes `crystal...`. The flat dial (section 2.4) is baked from the model with
  everything named bracelet, clasp, strap, buckle or back left out.
- The group named `hands` holds one child per hand, and each child either stands still or turns at a steady rate
  (once a minute, hour, 12 hours or 24 hours). Anything that moves otherwise (a pointer date, chronograph hands)
  goes outside that group.
- `press` lists pressable parts: `[{ object, down(), up?() }]` (pushers, a turning bezel); `[]` when there are none.
- A watch with more than one strap gives `about.straps = [{ id, name }, ...]` (two or more, its own first), is handed
  `strap`, and returns `strap` and `setStrap(id)` (build the other strap and its buckle, swap, free the old one,
  resolve `true`).

### 2.4 Registration: how a watch reaches the page

A watch is shown as a pair: a flat face (a 2D design in `site/dials.js`) and the 3D watch behind it. The flat dial
the reader first sees is a still picture baked from your 3D dial.

1. **`site/watches.js`**: add one row at the end of `window.WBMWatches`:
   `{ face: '<face name>', id: '<id>', name: '<the real watch's name>', builtBy: '<the model that built it>' },`.
   Always set `builtBy` (for example `'Claude Fable 5.2'`): a watch whose builder is not a Fable or Opus model is
   labelled a lower-quality render in both lists and captions, and is left out of the random choice. `name` is the
   real name as a shop would write it ("Rolex Explorer"); both pickers on the page show it. A build made to compare
   models also gets `benchmark: '<group>'` (its brief says which): it is then shown on the Benchmarks page and not in
   the pickers, and still opens from `?dial=<slug>` and `/watch/<id>/`, so every tool here works on it as usual.
2. **`site/dials.js`**: `face` must be the `n` of an entry in the list `D`. Each face belongs to one watch, so if no
   unused entry was plainly drawn after your watch (look at each entry's `a:` text), add one as the first entry,
   straight after the line `const D = [`: copy the nearest design, give it a new `n` that describes the dial
   without the maker's name ("Slate dial, platinum bezel"), set `a: 'after the <watch>'` and the colours. An entry
   can run over two or more lines: copy from its `{ n:` to its closing `},`. Never rename an existing `n`. Then
   `node --check site/dials.js`.
3. **The slug.** `?dial=` takes the face name or the real name, in lower case with every run of other characters
   turned into one hyphen (`?dial=expedition-3-6-9` and `?dial=rolex-explorer` both open the Explorer; "Slate dial,
   platinum bezel" is `slate-dial-platinum-bezel`). The tools take the same slug; the real name's is simplest. An
   unknown slug silently opens another watch, so read the report line each tool prints: it starts with the id of
   the watch that was really drawn (`explorer, 537355 triangles, 153 draw calls, ...`).
4. **The flat still**: `site/watch3d/stills/<id>.webp` and your entry in `site/watch3d/stills/data.js`, both made by
   `tools/flat-stills.mjs` (step 9). Never edit `data.js` by hand.
5. **Release note**: a new first entry in `site/data/releases.json`, then `node tools/data.mjs` (step 10).
6. **The price**: an entry under your id in `site/data/watch-prices.json` (the ids are in alphabetical order), then
   `node tools/data.mjs`, which fails, naming what is missing, until every version of the watch has one. It is data,
   never code: the watch lists, the line under the viewer, the options panel and the compare view all read it.
   - A watch sold one way: `"<id>": {"amount": 2200, "by": "maker", "source": "Longines", "url": "https://...", "date": "2026-12-22"}`.
     `amount` is the US list price in dollars from the maker's own page for the exact reference; `date` is the day it was
     read. `by` says whose figure it is: `maker`, `archive` (a saved copy of the maker's page), `dealer` (an authorised
     one) or `press`, in that order of preference; for the last three `date` is the page's own. A maker with no dollar
     price: add `"currency": "EUR"` and its own figure, never a conversion.
   - A watch with `options` or `straps`: `"versions": {"<reference or strap id>": {...}, ...}`, one for each. Where one
     price covers them all (both straps come in the box), one entry with `"every": "<why>"`.
   - No price: `"state": "request"`, `"state": "discontinued"` (with the last `amount` and its `year`, if known) or
     `"state": "unknown"` with a `note` saying why. Never a guess, and never a price worked out from another version's.
     `note` is shown to readers after the price.
   - What it trades for, shown in the details only: `"market": [{"grey": {...}, "used": {...}}]`, each
     `{"low": 9000, "high": 9800, "basis": "asking" or "sold", "count": 4, "source", "url", "date"}` (`count`: how many
     listings or sales it stands on, which readers are told), `{"state": "thin", "date"}` where
     too few have sold to say, or `{"state": "unread", "note", "date"}` where no site could be read. Where versions trade
     differently, one group each, with `"for": "steel, Oyster bracelet"` and `"match": {"material": "steel", "bracelet": "oyster"}`.
   - Whether a watch is marked customizable is never written anywhere: it follows from its `options` and `straps`
     (`choicesOf` in `site/watch3d/kit/options.js`).
   - `node tools/watch-prices.mjs` prints every price, source and date as a table, with the count of unknowns.
7. **A cool movement, if it has one**: an entry under your id in `site/data/movements.json` (alphabetical), then
   `node tools/data.mjs`. It puts the words "Cool movement" on the watch in the lists, on its page and on its pick, as a
   button that turns the watch to the movement and says why. Most watches get none. Give it only when
   - the movement is built in 3D (your `movement.js`), shows through the case back, and has something to look at that a
     plain automatic doesn't: a chronograph whose levers show, a micro-rotor, a skeleton rotor, real decoration. A stock
     movement behind glass is not enough by itself, however well built; or
   - it does something you can see from the front: a gliding seconds hand, a skeleton dial.

   The entry is `"<id>": {"why": "Hand-wound chronograph: work the pushers and watch the levers move"}`. `why` is one line
   of 20 to 90 letters with no full stop, naming what the reader will see on the model, and true by your research file.
   `"view": "front"` (or `hero`, `side`) where that is where it shows; left out, it is the case back. Where only some
   versions have it, `"only": ["<reference>"]` and `"with": "the display back"`, what those versions have, in words: the
   button then puts that version on first. Name each entry and its reason in your report: the owner has the last word.
8. **904L steel, if confirmed on the maker's own page**: an entry under your id in `site/data/steel.json` (alphabetical),
   then `node tools/data.mjs`. It puts the watch under the "904L steel" filter in Choose a watch and on Picks, and shows a
   small tag with the maker's words under the reference details. Tag a watch only when the maker's own page states 904L
   steel (or Oystersteel); a retailer or magazine is not enough by itself, and a maker's own non-904L alloy (such as
   Ever-Brilliant Steel or Lucent Steel) stays out.
   - Whole watch: `"<id>": {"words": "904L stainless steel", "url": "https://...", "date": "2026-12-30"}`.
   - Two-tone or precious-metal bezel: add `"parts": "steel parts only (...)"` and `"tag": "904L steel and gold"` (or
     `"904L steel and white gold"`, `"904L steel and platinum"`).
   - Mixed materials across `options.models`: use `"versions": [{"refs": [...], "default": true, "words": "...", "url": "https://...", "date": "..."}]`,
     with `"some": true` when not every version uses 904L.
9. **`README.md`**: the count of 3D watches in the `site/watches.js` row, and the counts in the `site/dials.js` row
   (designs, and "one of the eight") if you added a face.

### 2.5 Files a watch's pull request may touch

`site/watch3d/watches/<id>/**`, `research/watch3d/<id>.md`, `site/watches.js` (one row), `site/dials.js` (one entry,
only if needed), `site/watch3d/stills/<id>.webp`, `site/watch3d/stills/data.js` (your entry only),
`site/data/releases.json`, `site/data/watch-prices.json`, `site/data/movements.json` and `site/data/steel.json` (your entry only) and the four files `node tools/data.mjs`
rewrites, `README.md` (counts), and what
`node tools/embeds.mjs --watches <id>` writes for your watch: `site/watch/<id>/`, `site/og/watch/<id>.webp`,
`site/og/manifest.json`, the home page's share tags and your brand's own page and card. Nothing else.

### 2.6 Budgets

No cap is enforced by code. These are the working limits, set from the eight shipped watches. Every run reports its
numbers; a run over a limit says why in its notes.

| What | Budget | For scale |
|---|---|---|
| Triangles (the stage's own count, shadow pass included, hero view) | 850,000 or fewer; never over 1,250,000 | Pembroke III 408,644; Explorer 516,195; GMT-Master II 736,705; Yacht-Master 1,044,135 |
| Draw calls | 300 or fewer | Merge the links of a bracelet row. Yacht-Master 103; GMT-Master II 253; Navitimer 339 |
| Textures | Dial: one colour canvas up to 4096 square and one surface canvas up to 2048 square. One strap texture may be 4096 by 3072. Smaller elsewhere. | 4096 across a 40 mm dial is 102 pixels a millimetre |
| Painting a canvas at load | 2 seconds or less each | A strap's leather: 1.1 to 2 s |
| Load | The watch on screen within 6 seconds on a graphics card, as `tools/watch3d-console.mjs` prints it ("watch showing: yes ... after N s") | GMT-Master II 1.1 s; Yacht-Master 1.8 s; Pembroke III 5.5 s (most of it painting the strap) |
| Frame rate | 30 a second or better at full screen on a real graphics card | Measure only on a graphics card; on the software renderer write "not checked" |
| Close range | Lettering, markers, hands and edges hold up from 30 mm, the nearest the reader can zoom | The six views stand 164 to 182 mm away |

## 3. Who does what

Map these three roles onto whatever your tools offer. If you cannot start other agents at all, do the roles one
after another yourself, keep rule 2's spirit by batching mechanical work, and say so in the report. If you can start
agents but not cheaper ones, stop and ask before doing web lookups on the top model.

| Role | Model and effort | Does | Never |
|---|---|---|---|
| Lead | Top model. High for design, medium for execution. | Chooses the reference; measures the pictures runners saved; writes the research file, `dims.js`, `band.js`, `finish.js`, `index.js` and the registration; briefs builders; folds their corrections into `dims.js`; judges every picture; fixes; merges `main`; notes, pull request, report. | Web searches. Screenshot runs when a runner is free. |
| Builder | Top model, medium. One per part file (or pair of small files). | Writes its own file to the contract; measures its own part again on the reference pictures; looks at its own part in the browser; reports where `dims.js` was wrong. | Editing any file but its own. Web searches. |
| Runner | Cheapest capable model, medium or low. | Web research and source reading; picture downloads; six-view and close-up runs; contact sheets; console, loop and unchanged checks; the flat-still bake; counts. Reports numbers and file paths. | Judging whether the watch looks right. Fixing code. |

What ran in parallel in the builds this is drawn from (8 to 17 agent starts a watch):

- **At the start, together**: one runner on research, one runner shooting the six views of an existing watch as a
  baseline, while the lead reads the kit and a reference folder.
- **After the foundation commit, in one burst**: every builder at once, 5 to 8 of them, each in the background, each
  with its own file so no two write the same file. A usual split: `case.js` (mid-case, lugs, crown); `bezel.js` with
  the crystal; `dial.js`; `hands.js`; `back.js` (with `movement.js` its own builder if there is a display back);
  `bracelet.js`; `clasp.js`; or `strap.js` and `buckle.js`. Builders took 20 to 70 minutes each. While they run the
  lead writes the notes skeleton and the registration, and answers builders' corrections.
- **During the look-at-it loop, one at a time**: a runner per picture run. Two headless browsers at once lose the
  graphics context on a busy machine, so final evidence runs are never parallel.
- **At the end, together**: runners for the final pictures, the unchanged check and the behaviour checks, as long as
  only one of them drives a browser at a time.

A whole watch took the eight builds between 1 h 30 min and 3 h 20 min, and 2,700 to 5,100 lines in 11 or 12 files.

A builder's brief is in appendix C. The one thing every brief must carry: a builder cannot see what you saw, so
give it the picture files, the scale of each (pixels a millimetre and the dial centre's pixel), and the files to
read in order.

## 4. Part rules that every part obeys

- Parts that meet overlap by at least 0.2 mm. Stacked flat layers stand at least 0.02 mm apart (coplanar faces
  shimmer). Hands have 0.1 mm of air between them and at least 0.2 mm under the crystal.
- A case's diameter is measured where the maker measures it, usually across the bezel, not the case band.
- Polished flanks need true curved normals: build them with `gridGeo` or `lathe`, not with `extrude`'s flat caps.
- Check at least three different tones on every steel part in the pictures. One flat tone, black or white, is a
  fault (wrong normals, or a part facing the wrong way).
- Crystal: two additive shells, no transmission; keep its reflection low (0.07 to 0.2) and look at it edge-on, where
  it veils the dial.
- Dial: one painter function run twice, once for colour (4096) and once for the surface (2048). Canvas textures are
  flipped vertically. A gloss dial is a dark mirror; its depth comes from the markers' bevels.
- Text on a part that faces backward: build the part facing +Z inside a group turned half a turn about Y, or the
  text comes out mirrored.
- Hands: `rotation.z = -degrees`. The hour hand's angle includes the minutes. A seconds hand steps by the movement's
  beat (8 steps a second for 28,800 an hour).
- Bracelet: numbers first. `solveLoop` and `checkLoop` pass before any link is drawn. The link's shape comes from
  the kit (`kit/knuckle.js` and `kit/link.js`, or `kit/jubilee.js`), never from a box with rounded corners (section
  4.1), and `checkBand` passes. Rows laid like bricks, 0.07 mm between rows,
  something dark behind every gap so no daylight shows (a rod through the pin where the pin can be seen, a shadow
  sheet where it cannot), a visible taper from lug to clasp. The end link shares the lug's top line (one function
  in `dims.js`). The clasp is one part built across the seam of the loop, with a cover, blades, hinge and catch: a
  plate is not a clasp.
- Strap: the path as numbers with a check that can fail; real holes, keepers, stitching, a lining; the tail kept
  short enough not to stand above the watch in the Front view.

`docs/watch3d-lessons.md` has the long form of these, part by part, from the first watch.

### 4.1 The shape of a link: Oyster and Jubilee

A bracelet on a wrist reads as one smooth band of metal crossed by seams. It does not read as a row of plates, and
it does not read as a string of beads. Both mistakes have shipped here (section 6, mistake 16), so the shape now
lives in the kit and a watch supplies only its own figures. The ratios below were measured on named press
photographs (Fratello's side-on picture of a closed 126720VTNR bracelet, Worn & Wound's and Monochrome's 124270
pictures, Monochrome's 126610LV, Time+Tide's, Fratello's and aBlogtoWatch's 126710 and Datejust 126234/126333
pictures), the Oyster's layout by a separate review of 2026-12-20 that compared the builds with those pictures
side by side; they are `[R]` figures, good to about a tenth of their value. No maker or press source gives a link's
thickness or pitch, so measure your own reference again and write what you found.

**The Oyster (three rows).** Layout and side profiles from `kit/knuckle.js`, sizes from `OYSTER` in `kit/link.js`
(`linkSizes(OYSTER, {...})`), surfaces from `piece`. p is the pitch (screw to screw), t the thickness.

Why a chain of rigid links looks like one sheet: every bar end that meets a neighbour is a round of radius t / 2
about the screw it turns on, so it turns inside itself and nothing swings out of the band at any angle; and the top
and the underside of a link are curves tangent to both rounds, so two neighbours' tops meet on the same round with
no step and no corner. A bar that runs on past its screw lifts its end out of the band by the overhang times the
sine of the turn (1.2 mm for a quarter of a pitch at 30 degrees): that was the square look.

| What | Ratio | On a 10.2 mm pitch |
|---|---|---|
| Joints | one screw a link. The chain turns once a pitch, not twice | |
| Thickness | 0.28 p, measured on the Oyster Perpetual 41's bracelet. The Explorer, Sprite GMT and Yacht-Master here are 0.31 to 0.34 p: estimates their clasps and end links were fitted to, not measured | 2.85 mm |
| Outer bars | begin in a round of radius t / 2 about the link's own screw (the end nearer the watch) and stop crisp a gap short of the next link's round | from -1.42 to 8.62 |
| Centre bar | the mirror image: crisp a gap past the round before it, ending in a round about the next link's screw | from 1.58 to 11.62 |
| Gap between a crisp end and the round it faces | 0.016 p. Seams need not be hairlines: real ones are wider than these | 0.16 mm |
| Stagger of the rows' seams | a thickness and a gap, 0.30 p (0.26 to 0.34 measured from above). Not half a pitch | 3.0 mm |
| Crisp end | a flat face square to the link, corners of radius 0.30 t at the outer face and 0.40 t at the wrist face | 0.85 and 1.15 mm |
| Top and underside | two parallel curves tangent to both rounds: the flank is a curved capsule, t thick everywhere, with its crest about p / 2 x tan(turn / 4) above the line of the screws' tops | 0.45 mm at 20 degrees |
| Screw | one shows a link, in the middle of the outer bar's round end (removable links only: those nearest the clasp) | |
| Outer face, across a row | flat: it falls at most 0.045 mm to the polished edge (0.025 on the centre row) | |
| Edge between the brushed top and the bracelet's polished side | a true radius, 0.085 of the outer row's width | 0.45 mm |
| The polished side face | stands out 0.035 t in its middle | 0.1 mm |
| Centre row | 0.42 of the bracelet's width at the lugs | 8.0 of 19, 8.2 of 20 |
| Taper | 124270: 19 mm at the lugs to 14 mm at the clasp, the clasp 16 wide (published, Worn & Wound). The other builds here use 0.77 to 0.85 of the lug width at the clasp, which are estimates | 20 to 15.6 |

Brushed tops with the grain along the bracelet, polished sides. Centre links are brushed on the Explorer 124270 and
the Oyster Perpetual, polished on the GMT-Master II 126720VTNR and the Yacht-Master: check each reference. A
polished centre link is satin on its wrist side (`piece`'s `satinUnder`).

How it is built (the Explorer's `band.js` and `bracelet.js` are the pattern for links as separate objects, the
Yacht-Master's for a bracelet merged by finish):

- `band.js`: `barsOf(k)` returns `knuckleBars(k, { pitch, r: thicknessUp, gap: endGap })`, with `thicknessUp` equal
  to `thicknessDown` (the round's radius). The clasp's nose and the end link read `barsOf`, so they follow.
- `bracelet.js`: `linkBends(L, turn0)` gives each link the turns at its two screws, `knuckleLink` its side
  profiles, `piece` the surface of each bar, with `uRef: [p / 2, top(p / 2), s0 + p / 2]` so the grain's U is the
  distance along the whole band. `turn0` is the turn at screw 0, between the end link's line and the first link.
- The end link holds screw 0 as a centre bar would: its centre tab ends in a round of the same radius about screw
  0, and its shoulders stop crisp a gap short of the first link's rounds.
- The clasp end: if the clasp carries outer knuckles, the last link is like the others. If it holds the centre row
  (the Yacht-Master's), the last link takes `knuckleLink`'s `both` (outer bars round at each end) and `between`
  (a centre bar crisp at each end).
- Wire `checkBand` into `buildBracelet` and push its failures into the warnings, so the loop check and the strict
  views fail on a band that is not smooth (`report.bracelet.band`): over 0.10 t of wander of the tops about the
  smooth line through the screws, 0.05 t of step at a seam, or 0.04 t between the rows. The bumpy Oyster Perpetual
  scored 0.375, 0.31 and 0.117; the four Oysters now score about 0.03, 0.02 and 0.015.
- Keep the dark fillers: something dark inside the steel behind every seam and hairline. A round end is concentric
  with its screw, so a filler inside it stays inside it however the joint turns.
- Do not blend normals across a seam: one grid a bar, all the way round.
- State this under "Tricks, stated" in `NOTES.md`: with `FOLLOW = 1` every link's top is made for its own two
  joints, so the band is exactly smooth; a real bracelet's links are all alike, made for one turn of about 20
  degrees. Identical links (`FOLLOW = 0`) fail the band check on all four loops here (0.12 to 0.17 t of wander),
  because a solved loop's turns run from a few degrees at the case to 35 at its corners.

**The Jubilee (five rows).** `JUBILEE` in `kit/link.js`, built whole by `kit/jubilee.js`.

| What | Ratio | On the 20 mm bracelets here |
|---|---|---|
| Rows | two wide outer, three narrow centre, the centre rows offset by half a link | 5.5 / 3.0 / 3.0 / 3.0 / 5.5, 0.07 between |
| A visible link's length to its thickness | 2.0 to 2.5 : 1 (it is short) | 5.6 long, 2.55 thick |
| Pin pitch | half a visible link: each piece runs half a pitch past its two pins | 2.9 |
| Side profile | a half-moon: a flat wrist side and one arc over the top from end to end, with no flat in it | |
| The arc at each end | comes 0.765 of the thickness down, leaving a short end face, so the valley between two links is a deep V | 1.95 down |
| Wrist-side corners | radius 0.15 to 0.2 of the thickness | 0.5 |
| Pin line above the wrist side | 0.39 of the thickness (low: see below) | 1.0 |
| Gap between two links of a row | 0.035 of the length | 0.2 |
| Outer rows across | all but flat, with a bright line 0.1 mm wide at the edge; the side face flat and polished | |
| Centre rows across | each narrow piece rounded, 0.07 of its width (the "grains of rice") | 0.2 |
| Taper | 20 to 16 | |

Outer rows brushed, centre rows polished (gold on a Rolesor), sides polished. The flanks are clean: no pin ends
show; only the few removable links by the clasp show a slotted screw head, on the 9 o'clock side.

Why the pins sit low. Between two pieces of one row lie two joints, so their lower corners close on each other as
the bracelet wraps the wrist. With a 0.2 mm gap and a 12 degree joint, a pin D above the wrist side and corners of
radius r clear only while D is no more than about 0.62 + 0.9 r (millimetres). A pin at mid-thickness forces the
piece to be cut back into a pill, which is the shape this playbook's first Jubilee had. `buildJubilee` checks every
piece against the next of its row at the loop's own angles and warns under 0.02 mm, and checks the end link against
the first link of each row.

For any other maker's bracelet: measure the same things (length to thickness, how far and how steeply the top
falls at each end, the gap, the corner radii, the fall across, the edge radius) on a side-on photograph before the
first link is drawn, and add a table of ratios beside `OYSTER`. If its links are flat bars hinged on one screw
each, lay it out with `kit/knuckle.js`; whatever its links are, run `checkBand` on their placed side profiles.

## 5. The process, in order

`STOP` marks a point you do not pass until its condition holds. Commands are in appendix A.

### Step 0. Set up (5 minutes)

- `timeout 90 git fetch -q origin`. If you were started on a branch made for this task, use it. Otherwise branch
  from current `origin/main`: `watch3d/<id>-<your model's name>`.
- Port: the one in the task line, or the first free one from 8900 up. Check before you bind it; another agent's
  server on a port you assumed was yours serves another branch's files.
- Start the preview server from the repo root, detached, and write its command where you can find it again.
- Read, in this order: this file; `site/watch3d/kit/stage.js` lines 229 to 298; one reference folder whole,
  `NOTES.md` first: `site/watch3d/watches/explorer/` for a watch on a bracelet, `farer-pembroke-iii/` for one on a
  strap. For pushers read `black-bay-chrono/chrono.js`; for a display back, `portugieser-chrono/movement.js`. (Older
  notes say a watch is registered in `site/watch3d.js`; that list is now `site/watches.js`.)
- Have a runner shoot the six views of the GMT-Master II (`two-tone-gmt`). It should exit 0 and print
  `gmt-master-ii, 823217 triangles, 285 draw calls`. This tells you the tools work here and which renderer you are
  on (step 6).

### Step 1. Name the exact watch (runner searches, lead decides)

Send a runner to find, from the maker's own pages first and named press second:

- the exact reference number, and what the task line's nickname or colour means in the maker's catalogue;
- every way that version differs from its siblings beyond colour: which side the crown is on, where the date is,
  the bezel's material and wording, the hands, the bracelet or strap and clasp it is sold on;
- which bracelet, strap and clasp that reference really ships with, and which other straps the maker sells for it.

**STOP A.** You can write one sentence: "<maker> <model>, ref. <number>, <dial>, <bezel>, on <bracelet/strap> with
<clasp>", with a source for each part of it. If the task line disagrees with the catalogue (a strap that reference
never shipped on, a wrong year, a clasp of another name), build what the catalogue says, and list the difference
under "What differs from the task" in the notes and the report. If the watch cannot be pinned to one reference,
stop and ask.

### Step 2. Gather pictures and figures (runner), measure (lead)

The runner saves to disk, outside the repo, and lists for each file where it came from:

- the maker's straight-on front picture, as large as it comes (this is the ruler for the whole dial);
- a true side view, the case back, the clasp or buckle open and closed, the bracelet or strap laid flat, the crown;
- a picture of the lume glowing, if the watch has lume;
- three-quarter and wrist shots for how the finishes read;
- the maker's figures: diameter (and where it is measured), thickness, lug to lug, lug width, crystal, water
  resistance, calibre and its beat rate, bracelet or strap sizes;
- every word on the dial, bezel, rehaut, case back, crown and clasp, line by line, exactly as written.

Rules for sources: the maker and named press only. No marketplace listing, no picture of unknown origin: one early
build measured a replica and got the bezel's tooth count and a text colour wrong. Cite only pages that were really
opened. When the maker's site refuses the runner (403, 429), say so in the research file and use the maker's shop
feed, press kit or brochure PDF.

The lead then measures the pictures (a few lines of image code: this is not a runner's job, it is design):

- Scale: pixels per millimetre from a known width (the case, or the lug gap), per picture.
- The dial's own centre, found from the dial (the hands' pivot, the minute track), not from the case's outline. A
  centre one pixel off made a whole dial's radii 1% short.
- Radii of the minute track, markers, numerals, date window, sub-dials, rehaut; lengths and widths of each hand;
  the bezel's widths; lug shape as an outline; crown diameter.
- Counts by a stated method: bezel teeth, crown flutes, links, stitches, case-back notches.
- Colours: sample patches of the maker's picture for the dial, print, hands, lume, strap. First guesses by eye came
  out too pale or too orange in most builds.
- A maker's render is in perspective: the dial sits a few millimetres nearer the camera than the case's edge, so
  dial figures measured against the case read about 1% large.

What usually cannot be measured, and is then an estimate: the split of the thickness into back, mid-case, bezel and
crystal; the lugs' top line; strap thickness; the buckle; anything on the half of a movement the rotor hides.

### Step 3. The research file: `research/watch3d/<id>.md`

Sections: Access (what could not be fetched, and why); Which watch (step 1's sentence, the variants, what it ships
on); Figures (a table: figure, value, source mark); Measured on the pictures (file, scale, centre, then the
readings); Wording (every line of text on the watch); Behaviour (beat, date, extra hands, bezel clicks, pushers,
lume); Not found.

Every figure carries one mark: **[M]** the maker's, **[P]** press, **[R]** read off a named picture at a stated
scale, **[E]** estimate. An unmarked figure is a mistake.

### Step 4. The foundation, written by the lead and committed before any part

1. `dims.js`: one exported object of every dimension two parts share, each line ending in its mark and a few words
   (`caseR: 20.0,   // [M] the flank at its belly`); functions for shared curves (the lug's top line, the flank's
   radius by height); and `checkDims()`, which returns a list of failures: the maker's totals (diameter, thickness,
   lug to lug) are met, heights and radii are in order, each hand has its air, the crystal clears the hands, the
   crown and spring bars are inside the steel.
2. `band.js`: the bracelet through `solveLoop` and `checkLoop`, or the strap's path with its own check. Start from
   the reference folder's `band.js` (and you may start `dims.js` and `index.js` from the reference folder's too):
   keep the functions, replace every figure with your watch's and its mark. For a bracelet, "bracelet loop cannot
   close" means the links and the clasp together do not reach round the loop: change `segments`, `pitch` or `head`
   (half the clasp's length), led by the real bracelet's link count and clasp length. The written `pin0` must equal
   the one `solveBand().summary.pin0` computes from the lug's top line, so copy that back after any change to the
   lugs. A different construction (five rows, a mesh) needs its own row and link layout in the same file.
3. `finish.js` if the watch has colours or materials of its own, lume tags included.
4. `index.js`: `about`, the list of parts, the build loop, `tick`, and `report.warnings` fed by `checkDims()`. In
   its header write the part contract: what each part function is given and returns, and **which file builds which
   steel**, so nothing is built twice and nothing is left out.
5. A placeholder for every part file (a plain disc or box of the right size, appendix B) so the watch loads. The
   placeholder `bracelet.js` already solves and reports the real loop.
6. Registration: section 2.4, items 1 to 3.

**STOP B.** All of: `checkDims()` returns nothing, and you have made it fail once on purpose by changing a figure
(with the figure broken, the strict six-view run must exit 1 on a `dims:` warning; then put the figure back by
hand); the loop or strap check passes and has been seen to fail; the strict six-view run on your placeholder watch
exits 0 and its report line starts with your id; the research file is written. Commit ("research, dimensions, part
contract with placeholders, registration"). Only now start builders.

### Step 5. Build the parts

With builders: start them all in one burst (section 3). Each replaces one placeholder. Commit each part as it lands,
one commit a part.

Alone: build in this order. Case with lugs and crown; bezel and crystal; bracelet or strap, with the end links
straight after the lugs; clasp or buckle; dial; hands; back and movement. The bracelet comes before the dial's
detail because it is most of the triangles and where most watches go wrong, and a dial is easy to refine late.

A builder that finds a shared figure wrong does not edit `dims.js`. It uses a local constant marked
`// NOT IN DIMS:` with its measurement, and reports it. The lead folds every such correction into `dims.js` once the
builders are back, so the parts still meet. Expect several: five figures were corrected this way on one watch.

### Step 6. The look-at-it loop

Passing checks does not mean the watch looks right. Every build passed the strict run first time and then had real
faults that only pictures showed.

**Renderer first.** Each run prints which renderer drew it. The graphics card is the default;
`WATCH3D_RENDERER=software` uses Chromium's software renderer. If a graphics-card picture shows near-black steel, a
flat dial, a missing part or texture, or the tool says the context was lost, the card is busy: switch the whole run
to software.
Write the renderer beside every set of pictures, compare only sets from the same renderer, and never quote a frame
rate from software.

Each round:

1. A runner shoots, with the clock frozen and `--scale 2`: the six views (once per strap), and your named
   close-ups. Each shot is the watch alone, centred on the plain backdrop without the page's menus (`?shot=1`),
   cut to a square of the watch's own canvas (735 pixels wide, or 1470 at `--scale 2`); `tools/watch3d-sheet.py`
   lays pictures out whole. Choose 10 to 18
   close-up cameras once (dial, numerals, hand stack, bezel edge, crystal edge-on, crown, lug root, side profile,
   end link or strap at the lugs, clasp or buckle from above and below, back, underside) and keep the list in
   `NOTES.md`. Re-shoot the same list after every change, so a late change that breaks an early part is seen.
2. The runner makes contact sheets (appendix A) and returns paths and the tool's printed lines. It does not judge.
3. The lead looks at every picture beside the reference pictures and writes a fault list. Look for:
   - Front: proportions against the maker's front picture at the same scale, within 3%. Lettering sharp and the
     wording exact. Hands at 10:08:30: hour 304.25 degrees, minute 51, seconds 180, clockwise from 12.
   - Hero: steel reads as steel and glass as glass at first glance. Colours against sampled patches of the maker's
     picture, each channel within about 10%.
   - Side: the stack of back, case, bezel and crystal; the lug's curve; the crown centred on the case; the bracelet
     not passing through the back.
   - Back: text upright and not mirrored, the right way round for the crown (section 6, mistake 4).
   - Clasp and Bracelet: a mechanism, not a plate; rows, taper, no daylight; the loop closed.
   - Close-ups from 30 to 60 mm: edges, seams between parts, textures. A strap's grain must read as leather both
     close and from the Hero distance: one read as cobblestones, one as gravel.
4. Fix, commit, next round.

**STOP C.** Leave the loop when the done checklist's "looks" items hold, or after four rounds, whichever comes
first. What is still wrong after four rounds goes in `NOTES.md` under Known faults, with a picture to show it. Do
not wait on a review nobody has promised: decide, and say what you decided in the report.

### Step 7. Behaviour

- Live clock: remove `&time=` and check the hands against the machine's clock; the date shows today's.
- Extra hands and windows: a 24-hour hand shows what the real one shows (state the rule in the notes; the shot tool
  runs in the Asia/Tokyo zone so that hand stands apart from the hour hand). A date window shows 26 in the frozen
  shots.
- Anything the reader can press or turn (pushers, a rotating bezel) is driven by real pointer events in the browser,
  not by calling the handler, and stopwatch logic is also checked by numbers in node.
- Straps: switch each way three times; the report's geometry and texture counts return to the same values.

### Step 8. Night view

Tag what glows on the real watch and nothing else (section 2.2). Take the colour from the maker's lume picture by
sampling it; if there is none, say the colour is inferred and from what. Shoot the six views with `--query night=1`.
A dial whose whole face is lume washes out its own print in the kit's glow pass: keep that face's mesh out of the
pass (`farer-pembroke-iii/dial.js` does it with `onBeforeRender`) and say so in the notes.

### Step 9. The flat still

Run `tools/flat-stills.mjs` exactly as in appendix A (software renderer, zone Asia/Tokyo). It bakes every watch.
Afterwards `git status --short site/watch3d/stills/` must show your new `.webp` and `data.js` and nothing else. If
another watch's still changed, it was baked in another zone or on another renderer, which differs by a few bytes:
run the exact command again (the bake rewrites every still, and an exact bake gives the committed ones back byte
for byte). Never commit another watch's still; if one still differs after an exact bake, stage only your own
`.webp` and `data.js` and say so in the report. If the tool stops with "hand N does not turn at a steady rate", a
child of your `hands` group is not a plain hand (section 2.3). Then check the flat dial with appendix A's
`flat-check.mjs` (`?dial=<slug>` without `full=1`, and again with `&gl=0`): the console is clean and the picture
shows your dial with its hands at 10:08:30. `tools/watch3d-console.mjs` cannot do this: it fails any page that is
not showing the 3D watch. The bake takes one to several minutes; do not start it within ten minutes of a time limit
on your shell.

### Step 10. Notes, merge, pull request

1. `NOTES.md` (appendix D). It is the honest record: what is modelled, what is a trick, every estimate, every known
   fault, what was not checked.
2. Merge `origin/main` into your branch now, even if you did so earlier (section 6, mistake 6, for the conflicts
   you will meet). Re-run the strict six views after the merge.
3. Push, and open the pull request **as a draft**, to learn its number. Title: `3D <watch name>, <your model's
   name> build`.
4. Release note: a new first entry in `site/data/releases.json` with `"id"` equal to the pull request's number,
   today's date, the title "A <ninth, tenth...> 3D watch: the <name>", and three or four plain sentences for readers
   (what it is, what can be pressed or switched, what glows, where it appears). Run `node tools/data.mjs`. Update
   the `README.md` counts. Commit, push.
5. Fill in the pull request's body (summary and how to open it; what is in it; checks with renderer, window size and
   clock; not right yet) and mark it ready. Do not merge it.

### Step 11. Final evidence, report, clean up

One runner, one browser at a time, on the final commit: the strict six views per strap and at night; the close-up
list; the GMT-Master II's six views (exit 0, the same triangles and draw calls as at the start); the unchanged check; the proof
sheets, shot at `--scale 2`. Then write the report (section 8), stop your server and any browser, and confirm the
port is free.

**The proof sheets** are four pictures a reviewer can judge the watch from without running anything, saved outside
the repo in the folder the task line names, or `~/Pictures/watch3d/<id>-<your model's name>/`:

- `six-views.jpg`: the six views in a 3 by 2 grid;
- `close-ups.jpg`: the named close-ups;
- `beside-reference.jpg`: your Front view beside the maker's front picture at the same scale, and your Hero beside
  a maker's three-quarter picture;
- `beside-gmt.jpg`: your Hero and Front beside the GMT-Master II's, shot in the same run;
- plus `night.png`, the Front view at night.

## 6. Mistakes that cost time, and the rule each one left behind

1. **The wrong version of the watch.** A chronograph was built on a brown strap with a pin buckle because the task
   said so; that reference ships on blue with a folding clasp, and the strap took a second session. Another task
   named the wrong clasp, a third the wrong launch year and a bezel word the watch does not carry. *Rule: step 1
   before anything else. A nickname is not a reference. The catalogue wins over the task line, and the difference is
   reported.*
2. **Bad sources.** A replica's photograph gave 72 bezel teeth for 60, a red line of text that is white, and a
   wrong rehaut. Links were cited that had never opened. *Rule: maker and named press only; cite only what was
   opened; every count says how it was counted.*
3. **Estimates passed off as measurements.** Height splits, lug lines and strap thicknesses were written as plain
   numbers, then built to, then found wrong against a side picture. *Rule: every figure carries its mark; builders
   measure their own part again; the notes list every estimate with how far off it might be.*
4. **The back the wrong way round.** Makers often photograph the back with 6 o'clock at the top. One movement was
   built half a turn off its engraving, which exposed a half of the movement the picture hides and cost a second
   research round and a second build. *Rule: the model is true to the watch, not to the photograph. Seen from the
   back with 12 up, a crown at 3 is on the left. Fix the orientation in `dims.js` before the back's builder starts,
   and check it in the Back view: crown on the correct side, text upright, nothing mirrored. The same goes for a
   letter or emblem on the crown and the buckle.*
5. **Invented wording.** A case-back line and a serial number were made up to fill space. *Rule: text comes only
   from the real watch. What cannot be read is left blank and listed.*
6. **Registration conflicts.** Every watch adds a row to the same list, an entry to the same generated file and a
   count to the same README line, so two watch branches always conflict. *Rule: merge `origin/main` just before the
   pull request. In `site/watches.js` and `site/dials.js` keep both sides, yours last (first, in `D`). Do not
   hand-merge `site/watch3d/stills/data.js`, which is generated: take main's copy
   (`git show origin/main:site/watch3d/stills/data.js > site/watch3d/stills/data.js`), keep your own `.webp`, and
   bake again. Take main's `site/data/*.json` the same way, add your release entry and your entry in
   `watch-prices.json` again, run `node tools/data.mjs` (it makes `watch-list.json`, never merge that by hand). Recount the README numbers from the files. Then `node --check` on `site/watches.js` and on
   `site/dials.js` (one file a run: it reads only the first), and the strict six views.*
7. **Stills that changed other watches.** A bake in the machine's own zone, or on the graphics card, rewrote other
   watches' stills. *Rule: step 9's command exactly, and `git status` after it. A changed still is put right by baking again, not by
   a git command that throws work away (some agents' tools refuse those).*
8. **Pictures from a struggling machine.** With the graphics card nearly full, or many browsers running, about 1
   picture in 25 lost a part or a texture, and whole runs failed to get a context. Faults were chased that were not
   in the watch. *Rule: one browser at a time for evidence; on a context error wait 20 seconds and retry, up to four
   times; a fault seen once is re-shot before it is fixed; if the card is busy use software for everything.*
9. **Comparing unlike pictures.** Software and graphics-card pictures differ everywhere, and even the same commit
   shot twice differs by up to a few thousand pixels in some views. *Rule: a pixel comparison cannot prove another
   watch is unchanged. Prove it with `git diff --stat origin/main` over the kit, the tools and the other watches'
   folders (empty), plus one other watch's strict run with its usual counts.*
10. **Servers and commands left running, or dying.** A port already held another agent's server. A preview server
    started as a timed background job was killed mid-bake two hours in. `git fetch` and `git push` hung. Servers
    from finished runs were still listening days later. *Rule: check the port, start the server detached, put
    `timeout 90` in front of `git fetch` and `git push`, and stop everything you started before you report.*
11. **Steel that is black, white or flat.** Usually wrong normals or a face pointing the wrong way, sometimes the
    software fallback. Brightening the lamps does not fix it and washes out the dial. *Rule: section 4's three
    tones; leave the kit's steel and studio alone; if brushed steel still reads paler than the maker's render, that
    is a known limit of the kit: list it, do not tune around it.*
12. **A check that cannot fail, or checks the wrong thing.** A stack check read a figure the file did not have, so
    it never fired. A test script kept a count from before a merge and "failed" a good watch. Counts were read
    before the first frame. *Rule: see every check fail once. Check the numbers the page really uses.*
13. **A part failing in silence.** A part that threw was skipped, and the watch passed without it. *Rule: section
    2.3: a failed part is a line in `report.warnings`, which fails the run.*
14. **Waiting.** One build sat idle for over an hour on a review that never came. *Rule: STOP C.*
15. **A no-logo rule in a builder's brief.** The lead added a no-logo rule, which this playbook does not contain, to a
    builder's brief. It was caught and withdrawn before anything was built, so no watch shipped without its marks.
    *Rule: section 1, rule 11 stands as written. The branding is always built, and the lead never briefs a
    restriction the playbook does not hold.*
16. **Square bracelet links.** Every Oyster bracelet on the site was drawn as flat-topped blocks with a thin
    chamfer, so the bracelet wrapped the wrist as a polygon of plates; the owner called it "that squared off look".
    The cause was the layout, not the corners: every bar ran a quarter of a pitch past its screws, so its end swung
    out of the band as the joint turned and the rows shingled, and the tops were not tangent to the ends. Two
    repairs missed it. One rolled the links' ends strongly: a string of bumps. The other bent every link onto one
    smooth line: a clean outline, but square-ended blocks still laid half a pitch apart, on a line that passed
    inside the screws, so no screw could sit in the middle of a flank. One Jubilee was pills with pin discs on
    every flank, another was overlapping flat bars round a loop 60 mm too long. Each was built from a front-on
    picture, where a link is a rectangle. *Rule: section 4.1. Find a side-on photograph of the bracelet and measure
    the link before drawing one. An Oyster is laid out by `kit/knuckle.js`: one screw a link, a round about the
    screw at one end of every bar, tops tangent to the rounds, rows staggered by a thickness and a gap; a Jubilee
    is built whole by `kit/jubilee.js`. `checkBand` runs in the build. In the Side view and in a close-up of three
    links from the side, each flank is a curved capsule with its screw in the middle of the round end and the
    outer face is one smooth curve: a bend at every joint, a hump on every link, or a square end is this mistake.*

## 7. Done: the checklist a reviewer ticks

Works:

- [ ] `?dial=<slug>&full=1` opens this watch; drag turns it; the six view buttons work; the hands show the reader's
      time; everything pressable works under a real pointer.
- [ ] Strict six-view run exits 0 on the final commit, for each strap and with `night=1`: no console message, no
      failed request, `report.warnings` empty. Renderer named.
- [ ] `checkDims()` empty; the loop or strap check empty; each has been seen to fail.
- [ ] Flat dial: the still shows this watch's dial and hands; `?dial=<slug>` and `&gl=0` load with a clean console.
- [ ] `node tools/data.mjs --check` exits 0.
- [ ] A movement worth turning the watch over for has its entry in `site/data/movements.json`, and any other has none.
- [ ] A watch confirmed as 904L steel on the maker's own page has its entry in `site/data/steel.json`, and any other has none.
- [ ] Share pages and preview images current: run `node tools/embeds.mjs --watches <id>` and `node tools/embeds.mjs --check` exits 0.

Looks:

- [ ] The exact reference of step 1, with the bracelet or strap and clasp it ships on.
- [ ] Front view within 3% of the maker's front picture in every proportion checked; the list of what was checked
      is in the notes.
- [ ] Every word on the watch is on the model, exact, upright, not mirrored; nothing invented.
- [ ] Branding present and checked against the reference photos: dial wordmark and logo, rehaut, crown logo,
      case-back and movement engravings, clasp logo (rule 11).
- [ ] Polished and brushed steel are told apart at a glance; three tones or more on every steel part.
- [ ] Head, bracelet or strap, and clasp or buckle are all there; no daylight through the bracelet; nothing passes
      through anything else in the six views.
- [ ] Bracelet links take their shape from the kit (section 4.1) and `checkBand` passes: in the Side view and a
      three-link close-up from the side the outer face is one smooth curve, each Oyster link a capsule with a round
      end about its screw, not flat plates, not bumps and not square-ended blocks.
- [ ] Night view lights only what glows on the real watch, in a sourced or stated-as-inferred colour.
- [ ] Close-ups from 30 to 60 mm hold up.

Fits the repo:

- [ ] Within the budgets of section 2.6, numbers stated.
- [ ] `git diff --stat origin/main` lists only files allowed by section 2.5. Kit, tools and other watches untouched;
      the GMT-Master II's run exits 0 with the same triangles and draw calls as before you started.
- [ ] `git status --short site/watch3d/stills/` after a bake showed only this watch's still and `data.js`.
- [ ] Registered: row in `site/watches.js` under the real name; face in `site/dials.js`; release note with the pull
      request's number; README counts.
- [ ] A price entry for every version in `site/data/watch-prices.json`, each with its source and date (section 2.4, item
      6), and the market figures or a plain "thin" or "unread". The customizable mark needs nothing: it comes from the
      watch's `options` and `straps`. The line under the viewer changes with each version.
- [ ] `NOTES.md` and the research file complete: every figure marked, every estimate and known fault listed.
- [ ] Pull request open against `main`, mergeable, not merged. Proof sheets saved. Server stopped, port free.

## 8. Report back

Send this, filled in, to whoever gave you the task, and put the same text in a file beside the proof sheets. Keep
the headings and the order so runs from different models can be laid side by side. Write "none" or "not checked"
where that is the truth; an empty line reads as a pass.

```
WATCH        <maker model, ref., version>            ID <id>   SLUG <slug>
MODEL        lead <model, effort> / builders <model, effort, how many> / runners <model, how many starts>
BRANCH / PR  <branch> / <pull request link>, mergeable <yes/no>, not merged
OPEN IT      git switch <branch> && python3 -m http.server <port> --bind 127.0.0.1
             http://127.0.0.1:<port>/site/?dial=<slug>&full=1   (&strap=<id>  &night=1)
TIME         <h:mm> start to pull request ready; <n> look-at-it rounds
SIZE         <lines> lines in <n> files; <triangles> triangles, <draw calls> draw calls, <textures> textures;
             load <s> on <renderer>; frame rate <n or "not checked">
RENDERER     <the WebGL renderer string the tool printed>; window 1440 x 900; clock 10:08:30

BUILT        <head / bracelet or strap / clasp or buckle / back or movement / what can be pressed / straps / lume>
DIFFERS FROM THE TASK
             <what the catalogue made you change, or "nothing">
MEASURED     <the figures marked [M] or [R] that carry the model: diameter, thickness, lug to lug, dial radii...>
ESTIMATED    <every [E] figure that a reader could see, with how far off it might be>
CHECKS RUN   <each check, its command, its result: six views per strap and at night, dims, loop, GMT unchanged,
             git diff of kit and tools, flat still, flat dial console, data check, behaviour, strap switching>
NOT CHECKED  <frame rate on a graphics card, Firefox, Safari, a phone, anything in section 7 left unticked>
KNOWN FAULTS <the three to six a reviewer would see first; the rest are in NOTES.md>
RULES        <any rule of section 1 you could not keep, and what you did instead, or "all kept">
PICTURES     <absolute paths: six-views.jpg, close-ups.jpg, beside-reference.jpg, beside-gmt.jpg, night.png>
CLEAN UP     server on <port> stopped: <yes>; other processes left: <none>
```

## Appendix A. Commands

Set these once. Run everything from the repo root. `OUT` is outside the repo: the folder the task line names, if it
names one.

```sh
ID=<id>; SLUG=<slug>; PORT=<port>
BASE=http://127.0.0.1:$PORT/site/
OUT=$HOME/Pictures/watch3d/$ID-<your model's name>; mkdir -p "$OUT"
```

Port and server (start once; it serves whatever is on disk, so there is nothing to restart after an edit):

```sh
ss -ltn | grep -c ":$PORT "          # prints 0 when free (and exits 1, which is fine); anything else, pick another port
(setsid nohup python3 -m http.server $PORT --bind 127.0.0.1 >"$OUT/server.log" 2>&1 </dev/null &)
curl -s -o /dev/null -w '%{http_code}\n' $BASE      # 200
pkill -f "http.server $PORT"; sleep 1; ss -ltn | grep -c ":$PORT "     # at the end: stop it, and see 0
```

Checks that need no browser:

```sh
node --check site/watch3d/watches/$ID/<file>.js      # after every edit: a syntax error otherwise shows only as a blank page
node -e "import('./site/watch3d/watches/$ID/dims.js').then(m => { const f = m.checkDims(); console.log(f.length ? f.join('\n') : 'dims: all checks hold'); process.exit(f.length ? 1 : 0); })"
node tools/watch3d-loopcheck.mjs . $ID               # bracelet watches: runs bracelet.js's buildBracelet; add segments=3 to see it fail
node tools/data.mjs --check
git diff --stat origin/main -- site/watch3d/kit tools site/watch3d.js site/watch3d/flat.js   # must print nothing
```

Pictures. Each run prints, per view, the renderer and a report line (the watch's id, triangles, draw calls,
warnings), and exits 1 on any console message, failed request or report warning. Window 1440 by 900, clock frozen
at 10:08:30 on 26 November 2026. The script adds `shot=1` (the watch alone, centred on the plain backdrop, without
the page's menus, cut to a square of the canvas: 735 pixels a side, or 1470 at `--scale 2`) and `light=classic`
(the studio light; pass `--query light=case` for the display case). Six views take about 25 seconds on a graphics
card, 45 seconds to 5 minutes on the software renderer.

```sh
tools/watch3d-shots.sh --scale 2 $BASE $SLUG "$OUT/six"; echo "exit $?"            # the six views, strict
tools/watch3d-shots.sh --scale 2 --query strap=<id> $BASE $SLUG "$OUT/six-<id>"    # another strap
tools/watch3d-shots.sh --scale 2 --query night=1 $BASE $SLUG "$OUT/night"          # night view
tools/watch3d-shots.sh --scale 2 $BASE $SLUG "$OUT/close" \
  dial=0,0,45,0,0,8 crown=75,25,40,20,0,3 lug=40,35,50,14,-18,3 side=90,5,60,20,0,3   # named close-ups: name=az,el,dist,x,y,z
tools/watch3d-shots.sh --scale 2 $BASE two-tone-gmt "$OUT/gmt"                     # the GMT-Master II, for the baseline
WATCH3D_RENDERER=software tools/watch3d-shots.sh --scale 2 $BASE $SLUG "$OUT/six"  # any of the above on the software renderer
node tools/watch3d-console.mjs "${BASE}?dial=$SLUG&full=1&time=10:08:30"           # console, renderer and seconds to load; no picture
```

While building, `--allow-warnings` lets a run with report warnings finish so you can see the pictures. Never use it
for evidence.

Flat still (bakes every watch; one to several minutes):

```sh
TZ=Asia/Tokyo WATCH3D_RENDERER=software node tools/flat-stills.mjs $BASE
git status --short site/watch3d/stills/      # only <id>.webp and data.js
```

Flat dial. Save this as `$OUT/flat-check.mjs` and run it from the repo root:

```js
// Loads a page that shows the flat dial, saves a picture of it and prints what its console said. Exits 1 on any message.
//   node flat-check.mjs <page-url> <out.png>      (run from the repo root; it uses tools/watch3d-browser.mjs)
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const lib = await import(pathToFileURL('tools/watch3d-browser.mjs').href);
const [url, out] = process.argv.slice(2);
await lib.run(() => lib.withPage({ width: 1440, height: 900, scale: 1 }, async (page) => {
  await page.goto(url);
  await lib.sleep(8000);     // the still shows at once; the dial baked from the model replaces it a little later
  writeFileSync(out, await page.screenshot());
  const real = page.messages.filter((m) => !/favicon\.ico|ReadPixels/i.test(m.text));
  console.log(`page: ${url}\nmessages: ${real.length ? '' : 'none'}`);
  for (const m of real) console.log(`  [${m.kind}] ${m.text}`);
  console.log(real.length ? 'FAIL' : 'PASS');
  return real.length ? 1 : 0;
}));
```

```sh
WATCH3D_RENDERER=software node "$OUT/flat-check.mjs" "${BASE}?dial=$SLUG&time=10:08:30" "$OUT/flat.png"
WATCH3D_RENDERER=software node "$OUT/flat-check.mjs" "${BASE}?dial=$SLUG&time=10:08:30&gl=0" "$OUT/flat-gl0.png"
```

Contact sheets. `tools/watch3d-sheet.py` lays pictures out in a grid, each used whole (it needs python3 with Pillow,
as `tools/flat-stills.mjs` does):

```sh
python3 tools/watch3d-sheet.py "$OUT/six-views.jpg" 3 640 "$OUT"/six/{hero,front,side,back,clasp,bracelet}.png
python3 tools/watch3d-sheet.py "$OUT/close-ups.jpg" 4 480 "$OUT"/close/{dial,crown,lug,side}.png
python3 tools/watch3d-sheet.py "$OUT/beside-gmt.jpg" 2 720 "$OUT/gmt/hero.png" "$OUT/six/hero.png" "$OUT/gmt/front.png" "$OUT/six/front.png"
python3 tools/watch3d-sheet.py "$OUT/beside-reference.jpg" 2 720 "$OUT/ref/front.jpg" "$OUT/six/front.png" "$OUT/ref/three-quarter.jpg" "$OUT/six/hero.png"
```

Git and the pull request:

```sh
timeout 90 git fetch -q origin && git log --oneline HEAD..origin/main      # what main has that you do not
git merge --no-edit origin/main
timeout 90 git push -u origin "$(git branch --show-current)"
gh pr create --draft --base main --title "3D <watch name>, <your model's name> build" --body-file "$OUT/pr-body.md"
gh pr ready
```

## Appendix B. The smallest watch that loads

`index.js` (a bracelet watch with no strap choice; for straps, copy the shape of `farer-pembroke-iii/index.js`):

```js
import * as THREE from '../../vendor/three.module.js';
import { checkDims } from './dims.js';

export const about = {
  id: '<id>',
  label: '3D model of <what a blind reader should know in one sentence>. Drag to turn.',
  hint: 'Drag to turn.',
  caption: 'After the <maker> <model>, ref. <reference>.',
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  // bezel, dial, back, bracelet, clasp ...
];

export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: checkDims().map(f => `dims: ${f}`) };
  const built = {};
  for (const [name, load, fn] of PARTS) {
    try {
      const part = await (await load())[fn]({ M, renderer, frozen, report });
      if (!part || !part.group) throw new Error('built nothing');
      part.group.name = part.group.name || name;
      group.add(part.group);
      built[name] = part;
    } catch (err) {
      report.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`);
    }
  }
  const tick = (date, dt, camera) => { for (const p of Object.values(built)) if (p.tick) p.tick(date, dt, camera); };
  const dispose = () => { for (const p of Object.values(built)) if (p.dispose) p.dispose(); };
  report.parts = Object.keys(built);
  return { group, tick, press: [], dispose, report };
}
```

A placeholder part, `case.js` (a disc of the case's size; each real part replaces one of these):

```js
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

export async function buildCase({ M }) {
  const group = new THREE.Group();
  // One run of [radius, height] points round the cross-section, anticlockwise with the radius to the right.
  group.add(new THREE.Mesh(lathe([[[0, 0], [D.caseR, 0], [D.caseR, D.caseTop], [0, D.caseTop]]]), M.brushed));
  return { group };
}
```

Placeholders for `bezel.js`, `dial.js`, `back.js` and `clasp.js` are the same disc with their own radii and heights
from `D` (the clasp a box at the loop's seam: `solveBand().L.seam` is its `[y, z]`).

A placeholder `bracelet.js`, which solves and reports the real loop (it is not `async`, and the loop check runs it
in node with no `M`):

```js
import * as THREE from '../../vendor/three.module.js';
import { solveBand, BAND } from './band.js';

export const BRACELET = BAND;

export function buildBracelet({ M, report }) {
  const { failures, summary } = solveBand();
  if (report) {
    report.bracelet = summary;
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...failures.map(f => `bracelet: ${f}`));
  }
  const group = new THREE.Group();
  group.name = 'bracelet';
  group.add(new THREE.Mesh(new THREE.BoxGeometry(10, 10, 1), M && M.brushed));
  return { group };
}
```

A placeholder `hands.js` (the group must be named `hands`):

```js
import * as THREE from '../../vendor/three.module.js';

export async function buildHands() {
  const group = new THREE.Group();
  group.name = 'hands';
  return { group, tick() {} };
}
```

`dims.js`:

```js
// Shared dimensions of the <watch>, mm. Sources: research/watch3d/<id>.md.
// [M] maker, [P] press, [R] read off a picture, [E] estimate.
// Axes: the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X; z = 0 is the underside of the mid-case.
// No three.js here: node loads this file to run checkDims().
export const D = {
  caseR: 20.0,      // [M] 40.0 across the bezel
  caseTop: 6.6,     // [E] the mid-case's shoulder
  backZ: -1.2,      // [E] the back's lowest point
  glassTop: 10.5,   // [M] 11.7 thick over all
  // ...
};

/** Returns a list of failures, empty when every check holds. */
export function checkDims() {
  const bad = [];
  const need = (ok, text) => { if (!ok) bad.push(text); };
  need(Math.abs(D.glassTop - D.backZ - 11.7) < 0.05, `thickness is ${(D.glassTop - D.backZ).toFixed(2)}, not 11.7`);
  // ...
  return bad;
}
```

## Appendix C. A builder's brief

```
You are building one file of a 3D watch: site/watch3d/watches/<id>/<part>.js, exporting build<Part>.
Effort: medium. Edit only that file. Not dims.js, finish.js, band.js, index.js, the kit, or any other file.
Do not search the web. Do not open any other attempt at this watch. No new libraries; three.js from ../../vendor/.

Read, in order: the playbook at <path>, sections 2 and 4; research/watch3d/<id>.md; index.js (its header is your
contract: what you are given, what you return, which steel is yours); dims.js; finish.js;
site/watch3d/watches/<reference watch>/<same part>.js for how the kit is used.

Reference pictures: <absolute paths>. Scale: <pixels per mm>; dial centre at pixel <x, y>.
Measure your own part again on them before you build. If a figure in dims.js is wrong, do not edit dims.js:
use a local constant marked "// NOT IN DIMS:" and tell me the figure, your measurement and how you took it.

Look at your part: the page is at <BASE>?dial=<slug>&full=1&time=10:08:30 ; shoot with
tools/watch3d-shots.sh --allow-warnings <BASE> <slug> <your own folder> <name=cam ...>, one run at a time.
If the picture fails with a graphics context error, wait 20 seconds and try again, up to four times.
Triangle budget for this part: <n>. Run node --check on your file. Commit your file alone when it is right.

Report: what you built; every "NOT IN DIMS" figure; what is estimated; what looks wrong and why; triangle count.
```

## Appendix D. `NOTES.md` headings

Which watch (the reference, the sources, what could not be fetched) · What differs from the task · How it was built
(who did what, how long) · What is modelled · Wording on the watch · Straps · Behaviour · Lume (a table: part,
material, colour, strength, source) · Tricks, stated (every place the model cheats: layered crystal, baked shadows,
enlarged date, anything not as the real thing works) · Light (each `about.light` change and why, or "unchanged") ·
Estimates · Known faults · Not done · Measures (lines, files, triangles and draw calls in total and by part,
textures) · Checks run on the finished watch (each with its renderer and result, and the list of close-up cameras) ·
Not checked.
