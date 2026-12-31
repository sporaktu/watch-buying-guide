# Comparing watches

Up to four 3D watches on one screen, all drawn at the same true scale: side by side, or laid over each other. It opens from
the Compare button under the 3D watch, or the C key, and lies over the whole page. A watch needs to do nothing for it.

The owner asked for it in these words: "i also want the ability to add up to 4 watches on the same screen to compare them.
they should be able to bet set to spin independently, or be locked to the same angle and position so its easy to compare
them. I also want buttons to overlay them on top of each other so its easy to compare thickness and size at all angles, both
for the case and bracelet".

## Address and controls

The address is `/watch/<the first watch>/?compare=...`, so a link to a compare has the first watch's preview and needs no
share page of its own. The page writes it while the view is open. `/?compare=...` works too.

| In the address | What it does |
|---|---|
| `compare=explorer,datejust-41-126300~126300-0006` | The watches, by their folders' names, in order. After a `~`: the reference of one with options, or the id of a strap. An id the site does not have is left out |
| `mode=overlay` | Laid over each other. Left out: side by side |
| `turn=free` | Each turns by itself. Left out: linked |
| `view=front`, `side9`, `side3`, `from12`, `from6`, `back` | The view it opens at. Left out: three-quarter |
| `align=middle` | The overlay lines up the middles of the cases. Left out: the case backs |
| `bracelets=off`, `night=1` | Heads only; the night light |
| `light=classic`, `display=low`, `time=`, `date=` | As for the single watch |

Keys: C or Esc leaves (Esc first closes an open menu), S the Scene menu, V the Camera menu, O overlay, L linked or free, N night, F full screen, + and - zoom, 0 resets, space turns, the arrows
turn. Drag turns, the wheel or two fingers zoom, and dragging with shift or the right button moves the watch across.

Each watch's cell (and its row in the overlay panel) also has a **View on wrist** button beside Configure and Remove. It opens
that watch, in the reference or strap the cell shows, in the wrist view with a **Back to comparison** button; both that button
and the browser's Back return to the comparison as it was left (watches, order, mode, linked or free, view, alignment,
bracelets, night, zoom and turn), with any reference, size or strap change made on the wrist carried back to that cell.

Scene and Camera, on the line along the foot, open at the left and take their width from the watches, as Configure does at the
right; on an upright screen they stand above the foot line. Scene has day and night, Camera the seven views, the zoom, Reset and
Turn. One of the three is open at a time. `site/js/side-menu.js` makes the two, as on the single view.

Linked, everything done to one is done to all. Going from free to linked, the others go to the one last touched. In the
overlay they are always linked.

A phone (a window whose shorter side is 500 pixels or less) is held to two watches.

A family (one model in several sizes, `WBMFamilies` in `site/watches.js`) is one line in the list to add from, which names its sizes and adds the first; the others are
the first choice in Configure. The Configure panel of a watch in the comparison changes its size too: its tile then builds the other size.
Opening Configure gives the panel room of its own rather than laying it over the watches: on wide screens it opens down the right and narrows the grid (and the overlay stage); on portrait tablets and phones it docks above the bottom bar and re-lays the watches in the space above it, with the configured cell marked.

## The files

| File | What is in it |
|---|---|
| `site/watch3d/kit/compare.js` | The page: bars, tiles, the list to add from, the overlay's panel, pointer and keys, the address |
| `site/watch3d/kit/bench.js` | The drawing: one canvas, the watches in it, the camera, light and night, the sizes read off a finished watch |
| `site/watch3d/kit/overlay.js` | The overlay's last pass: tint, see-through, outline |
| `site/watch3d/compare.css` | Its styles |
| `site/watch3d/sizes.js` | Published diameter, thickness and lug to lug of each watch, for the labels. **A new watch needs a line here**; without one it is shown with its name alone |
| `site/js/watch-prices.js`, `site/data/watch-prices.json` | What each watch costs as it is worn, under its name, and in the list to add from the price and what can be changed (playbook, section 2.4) |
| `site/watch3d.js` | `compare()` and `back()`: opening, leaving, Back and Forward |

All of it is fetched when the view is first opened. `document.querySelector('.cmp').report()` gives what is drawn, for tools. `node tools/compare-steady-check.mjs` checks that side-by-side tiles stand steady at fractional display scales (paused and turning, three and four watches).
`node tools/phone-metal-check.mjs <site-url>` compares watches at phone and tablet size in every order and fails when one loses its metal beside another.

## Scale

All watches in a compare are drawn at one number of pixels a millimetre, and the bar at the foot of each tile shows it. The
stage's own lens would not do: it stands 166 mm from the watch, where a bezel 5 mm nearer to it comes out 3% wider, so a
thick watch would look broader than it is. Here the camera stands 1200 mm away with a long lens, and zooming narrows the
lens. What depth is left makes less than half a percent between two watches. It is not a parallel projection, because the
magnifier over a date turns itself off in one.

The size on the screen is the model's. The labels are the makers' figures, and they need not agree: a Datejust 41 is sold as
41 mm and measures 39.8.

## The overlay

Each watch is drawn by itself, with its depth, into a picture of its own; one pass then sorts the pictures by depth at each
pixel and lays them over each other. So no watch's materials are touched, and a see-through watch does not show its own
insides through itself. The case light's glare is left off here: it burnt out white dials and blurred the outlines.

The dial's centre is x = y = 0 in every watch. The case back is the lowest point of the head within 15 mm of that centre (lugs
often reach lower); the top is the highest within 6 mm, which leaves out a date magnifier, as makers do. The parts that go
with "Hide bracelets" are found by the names of the group's children (`BAND` in `bench.js`): a name with bracelet, clasp,
strap or buckle in it, or beginning with band or worn. **Name a new watch's bracelet group so.**

The Octo Finissimo is the one watch whose published thickness is counted from the feet of its lugs: its back lies flush, 1.4 mm
higher. Lined up by the case backs, those feet hang below the other watches' backs.

## Weight

One canvas and one WebGL context, with a tile's part of it cut out for each watch. On full quality, each tile is drawn
supersampled with multisampling into one shared target and downsampled in linear light so thin hands, bezel teeth and case
outlines stay smooth; lighter quality levels keep native canvas multisampling to spare memory and frame time. A watch is
built after the one before it, behind a ring the size of its case. Each keeps its own shadow map, and one of them is drawn
anew each frame. On a device that falls under 30 frames a second the supersampling steps down first, then the glare goes,
then the picture gets coarser in steps. The single watch behind the view is stopped, and on a phone let go.

## What it does not do

- No watches drawn on wrists side by side inside the comparison itself (each cell's **View on wrist** opens that watch in the wrist view instead).
- Bezels, crowns and pushers cannot be worked: a press belongs to a tile, and a watch would take one meant for its neighbour.
- No bracelets laid flat: no watch here is built with one that can be.
- A watch's own changes to the light (`about.light`) are left out, so all are seen in the same light. No watch has any now.
