# Comparing watches

Up to four 3D watches on one screen, all drawn at the same true scale: side by side, or laid over each other, either by
themselves (Watch only) or worn on the same wrist (On wrist). It opens from the Compare button under the 3D watch, or the C
key, and lies over the whole page. Opening Compare from the wrist view opens the comparison on the wrist, with that watch
first, the list to add from open, and the current wrist settings kept. A watch needs to do nothing for it.

The owner asked for it in these words: "i also want the ability to add up to 4 watches on the same screen to compare them.
they should be able to bet set to spin independently, or be locked to the same angle and position so its easy to compare
them. I also want buttons to overlay them on top of each other so its easy to compare thickness and size at all angles, both
for the case and bracelet". Then, on 30 December 2026: "i want the same comparison functionality in the watch only view, but
on the wrist view. the grid, overlay, etc."

## Address and controls

The address is `/watch/<the first watch>/?compare=...`, so a link to a compare has the first watch's preview and needs no
share page of its own. The page writes it while the view is open. `/?compare=...` works too. Switching between **Watch only**
and **On wrist** keeps the same watches, order, chosen versions, sizes and straps without rebuilding them, pushes a history
entry so Back and Forward step through the switch in place, and writes the wrist parameters to the address.

| In the address | What it does |
|---|---|
| `compare=explorer,datejust-41-126300~126300-0006` | The watches, by their folders' names, in order. After a `~`: the reference of one with options, or the id of a strap. An id the site does not have is left out |
| `wrist=1` or `wrist=193` | Opens the comparison on the wrist (a number sets wrist size in millimetres, 193 mm default on the masculine arm). Left out: watch only |
| `from=far`, `above`, `side`, `cuff` | The wrist camera stop (left out: `wearer`). `hand` and `handback` stay in the single wrist view |
| `arm=f`, `scene=`, `skin=`, `ring=`, `shirt=`, `cloth=`, `cuff=`, `hair=` | Shared wrist settings, same words as the single wrist view (`docs/watch3d-wrist-view.md`), applied to every cell |
| `mode=overlay` | Laid over each other. Left out: side by side |
| `how=wipe`, `flip` | In the wrist overlay: draggable split curtain (`wipe`) or instant blink flip (`flip`). Left out: `layers` |
| `split=5` to `95` | Custom horizontal split position (per cent) for `how=wipe`; left out, it starts across the centre of the dial |
| `bands=all` | In wrist overlay `layers`: show every watch's band. Left out (`one`): keep the primary watch's band and draw the others head-only so bands do not tangle |
| `outlines=0` | In wrist overlay `wipe` or `flip`: hide the other watches' coloured outlines. Left out: shown |
| `turn=free` | Each turns by itself. Left out: linked |
| `view=front`, `side9`, `side3`, `from12`, `from6`, `back` | The watch-only view it opens at. Left out: three-quarter |
| `align=middle` | The watch-only overlay lines up the middles of the cases. Left out: the case backs |
| `bracelets=off`, `night=1` | Watch-only heads only; the night light (dusk and lume on the wrist) |
| `light=classic`, `display=low`, `time=`, `date=` | As for the single watch |

Keys: C or Esc leaves, W switches Watch only and On wrist, O overlay, L linked or free, N night, F full screen, + and - zoom,
0 resets, space turns, the arrows turn. In the wrist overlay, X flips to the next watch and 1–4 pick a watch directly. Drag
turns, the wheel or two fingers zoom, and dragging with shift or the right button moves the watch across.

Each watch's cell (and its row in the overlay panel) also has a **View on wrist** button beside Configure and Remove. It opens
that watch, in the reference or strap the cell shows (and with the comparison's wrist settings when opened from an on-wrist
comparison), in the full wrist view with a **Back to comparison** button; both that button and the browser's Back return to
the comparison in the mode it was left in (watch-only or on-wrist, side by side or overlay, linked or free, views, wrist
settings, night, zoom and turn), with any reference, size or strap change made on the wrist carried back to that cell.

Linked, everything done to one is done to all. Going from free to linked, the others go to the one last touched. In the
overlay they are always linked.

A phone (a window whose shorter side is 500 pixels or less) is held to two watches.

A family (one model in several sizes, `WBMFamilies` in `site/watches.js`) is one line in the list to add from, which names its sizes and adds the first; the others are
the first choice in Configure. The Configure panel of a watch in the comparison changes its size too: its tile then builds the other size.
Opening Configure gives the panel room of its own rather than laying it over the watches: on wide screens it opens down the right and narrows the grid (and the overlay stage); on portrait tablets and phones it docks above the bottom bar and re-lays the watches in the space above it, with the configured cell marked.
On the wrist, **Wrist settings** opens in that same docked space and applies every change (scene, arm, wrist size, sleeve, cloth, cuff, skin tone, hair and wedding band) to all cells at once. Opening Configure closes Wrist settings so Configure stays immediately reachable and ranks above it.

## The files

| File | What is in it |
|---|---|
| `site/watch3d/kit/compare.js` | The page: bars, Watch only / On wrist switch, tiles, the list to add from, the overlay's panel, Wrist settings dock, pointer and keys, the address |
| `site/watch3d/kit/bench.js` | The drawing: one canvas, the watches in it, the camera, light and night, the sizes read off a finished watch, watch-only and on-wrist frame loops |
| `site/watch3d/kit/wrist-compare.js` | Shared wrist rig for Compare: one arm, skin, hair, ring, room, PMREM reflection map and cached blurred room backdrop across up to four watches, per-watch cuff draping and shared dial-plane scale |
| `site/watch3d/kit/overlay.js` | The overlay's last pass: watch-only tint/see-through/outline, and wrist overlay Layers (natural solid + dark-cased coloured outlines + arm/sleeve depth occlusion), Wipe split curtain and Flip blink |
| `site/watch3d/compare.css` | Its styles |
| `site/watch3d/sizes.js` | Published diameter, thickness and lug to lug of each watch, for the labels. **A new watch needs a line here**; without one it is shown with its name alone |
| `site/js/watch-prices.js`, `site/data/watch-prices.json` | What each watch costs as it is worn, under its name, and in the list to add from the price and what can be changed (playbook, section 2.4) |
| `site/watch3d.js` | `compare()` and `back()`: opening (including on-wrist from single wrist view), leaving, in-place Back and Forward across the switch |

All of it is fetched when the view is first opened (`wrist-compare.js` and `wrist.js` are fetched only once On wrist is chosen). `document.querySelector('.cmp').report()` gives what is drawn, for tools. `node tools/compare-steady-check.mjs` checks that side-by-side tiles stand steady at fractional display scales (paused and turning, in both watch-only and on-wrist modes).

## Scale

All watches in a compare are drawn at one number of pixels a millimetre, and the bar at the foot of each tile shows it. Off
the wrist, the stage's own lens would not do: it stands 166 mm from the watch, where a bezel 5 mm nearer to it comes out 3%
wider, so a thick watch would look broader than it is. Here the camera stands 1200 mm away with a long lens, and zooming
narrows the lens. What depth is left makes less than half a percent between two watches. It is not a parallel projection,
because the magnifier over a date turns itself off in one.

On the wrist, every cell uses the wrist view's real camera framing (`Wearer`, `Room`, `Above`, `Side`, `Cuff`), computed in a
shared skin-top reference frame (`REF_TOP = -2.5` mm) and shifted per watch by `seat.wrist.top - REF_TOP`. The skin sits at
the exact same pixel and depth in every cell and every watch rises above the skin by its true case thickness, with identical
pixels per millimetre across all linked cells.

The size on the screen is the model's. The labels are the makers' figures, and they need not agree: a Datejust 41 is sold as
41 mm and measures 39.8.

## The overlay

Off the wrist, each watch is drawn by itself, with its depth, into a picture of its own; one pass then sorts the pictures by
depth at each pixel and lays them over each other. So no watch's materials are touched, and a see-through watch does not show
its own insides through itself. The case light's glare is left off here: it burnt out white dials and blurred the outlines.

On the wrist, one arm sits in the room with the watches seated on its skin where the wrist view seats them. Because tinted
see-through washes can lose contrast over skin, the wrist overlay offers three ways to tell watches apart:

- **Layers** (default): the first watch starts Solid in natural colour and the others See-through, with crisp dark-cased
  coloured outlines (case, lugs and crystal) that read cleanly over pale or dark skin and light dials. Each watch is depth-occluded
  by the shared arm and sleeve before compositing so bracelets behind the wrist and dials under a cuff clip naturally. Because
  hiding all bracelets leaves a watch floating awkwardly on skin, **One band** (default) keeps the primary watch's band and draws
  the other watches head-only; **All bands** shows every band.
- **Wipe**: a draggable vertical curtain (starting through the centre of the dial, with a slider and Left/Right watch pickers
  when comparing three or four watches) splitting two worn watches across the same wrist, with optional coloured outlines across
  the seam.
- **Flip**: an instant blink comparator (button, `X` key, or `1`–`4`) showing one worn watch at a time on the exact same wrist
  while optionally holding the other watches' coloured outlines over it.

The dial's centre is x = y = 0 in every watch. Off the wrist, the case back is the lowest point of the head within 15 mm of
that centre (lugs often reach lower); the top is the highest within 6 mm, which leaves out a date magnifier, as makers do.
The parts that go with "Hide bracelets" are found by the names of the group's children (`BAND` in `bench.js`): a name with
bracelet, clasp, strap or buckle in it, or beginning with band or worn. **Name a new watch's bracelet group so.**

The Octo Finissimo is the one watch whose published thickness is counted from the feet of its lugs: its back lies flush, 1.4 mm
higher. Lined up by the case backs, those feet hang below the other watches' backs.

## Weight

One canvas and one WebGL context, with a tile's part of it cut out for each watch. On the wrist, all cells share one arm mesh,
skin shader, hair, ring, room scene and baked reflection map, and one blurred room backdrop rendered at most once per frame
when linked and cached whenever the camera, pose and night level are steady. Short and rolled sleeves share one cut mesh across
cells; cuffed sleeves are cut per watch so a thin watch can sit under a cuff beside a thick watch that stops it. On full quality,
each tile is drawn supersampled with multisampling into one shared target (`maxWristTilePx` caps per-tile supersampling at 4K so
four wrist cells stay fast) and downsampled in linear light; lighter quality levels keep native canvas multisampling. A watch is
built after the one before it, behind a ring the size of its case. Each keeps its own shadow map, and one of them is drawn
anew each frame. On a device that falls under 30 frames a second the supersampling steps down first, then the glare goes,
then the picture gets coarser in steps. The single watch behind the view is stopped, and on a phone let go.

## What it does not do

- The two in-hand stops (`In hand` and `Case back`) stay in the single wrist view: fingers deform per watch width and watches tilt individually in the palm. Opening Compare from either stop starts at `Wearer` while keeping all other wrist settings.
- Bezels, crowns and pushers cannot be worked: a press belongs to a tile, and a watch would take one meant for its neighbour.
- No bracelets laid flat: no watch here is built with one that can be.
- A watch's own changes to the light (`about.light`) are left out, so all are seen in the same light. No watch has any now.
