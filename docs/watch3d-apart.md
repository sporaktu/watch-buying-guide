# A watch taken apart: exploded, its movement by itself, and its parts on a table

The owner's words, 1 January 2027: "I want to add an exploded view of a watch with all the parts. I want to do that plus have a view of the movement on its own for
each watch, even if it has a closed case back. I want there also to be a view of all the parts in a movement on a table."

| Watch | Calibre | Parts of the calibre | Case back |
|---|---|---|---|
| Farer Resolute III | La Joux-Perret G101 (`calibres/g101.js`) | 59 in 80 pieces | glass |
| Farer Pembroke III | Sellita SW221-2 (`calibres/sw221.js`) | 63 in 72 pieces | closed |
| Rolex Datejust 41 and 36, every version | Rolex 3235 (`calibres/3235.js`) | 79 in 98 pieces | closed |
| Tudor Royal 40, every version | Tudor MT5633 (`calibres/mt5633.js`) | 71 in 89 pieces | closed |

## The button

The owner's words, 1 January 2027: "There's no button to activate the exploded view". Take apart, on the line along the foot, opens a small menu: Exploded, Movement, Parts on a
table, and Whole watch while it is apart. Only a watch that comes with its parts has it (`apart` on the stage's handle); any other has no such button, not a grey one. On the
wrist it is there too, and takes the watch off it. View on wrist, or another watch, puts it together.

It stands after Camera. Where the line is short it goes into More just before Configure watch, which is the last to go. On an upright phone its word is on two lines, as
Configure watch has it.

## In the address

With `wrist=0`, and only then:

| | |
|---|---|
| `parts=exploded` | The whole watch drawn off along its own axis, the winding stem sideways. It comes apart by itself on opening; the slider takes it together and apart again. Two steps: first the watch round its whole movement, then the movement, with the camera closing in on it |
| `parts=movement` | The movement out of its case, both sides. The rotor can be dragged, put out of the way or taken off, as on the watch ([watch3d-rotor.md](watch3d-rotor.md)) |
| `parts=table` | Every part lying on a table, sorted by the kits the maker sells them in. The movement's fill the view; the watch's own lie beside them, a slide away. A drag slides the table, the wheel goes nearer to what is under it, the right button turns it, and two fingers hold it like a sheet of paper |

For example `/watch/farer-resolute-iii/?wrist=0&parts=exploded`. The button writes the same, so a link copied then opens what is shown. A watch that cannot be taken apart opens
as always, and its address loses the word.

Pointing at a part, or tapping it, gives its name, the maker's number, and how sure its shape is: `Shape from drawings, height estimated`. Names shows all the names.

## How it is made

One set of parts, laid out three ways. Nothing is modelled twice.

| File | What is in it |
|---|---|
| `site/watch3d/calibres/<calibre>.js` | The maker's list as data: number, name, kit, the order of taking apart, where each piece sits, its shape, and for form, height and place whether it is from a drawing, stated, measured or an estimate |
| `site/watch3d/kit/solids.js` | Makes closed shapes of that data: plates with holes and recesses, wheels with their teeth, turned parts, stones |
| `site/watch3d/kit/apart.js` | Lays the parts out, moves them, and says which is under a pointer. Parts of one material are drawn together |
| `site/watch3d/kit/apart-watch.js` | What the watches' own files share: the strap's pieces laid flat, gaskets, the movement's shade on both sides, and the rotor held in its swing |
| `site/watch3d/kit/perlage-rings.js` | perlage with its spots in rings about a centre, for round plates |
| `site/watch3d/watches/<id>/apart.js` | What the watch's own parts are (case, glass, dial, hands, strap), what each is made of, and its rotor weight |
| `site/watch3d/kit/swept-cuts.js` | The slanted cuts milled along the rim of Tudor's bridges |
| `site/watch3d/kit/taken-apart.js` | For a watch with versions: brings the parts of the version worn, and puts them away before another is put on |
| `site/watch3d/families/datejust/apart.js`, `look-3235.js` | The same as a watch's `apart.js`, for the Datejusts, 41 and 36; and what their calibre is finished in |
| `site/watch3d/families/tudor-royal/apart.js`, `look-mt5633.js` | The same for the Tudor Royal 40 |
| `site/watch3d/kit/apart-page.js`, `site/watch3d/apart.css` | The slider, the names and the pointer |

The watch's `index.js` returns `apart: { make(join, pause), show, drop }`. `make` must bring `apart.js` with the `join` it is given, never with `import('./apart.js')`:
the loader fetches every file it finds named that way ahead, before the first picture, and the parts are about 470 KB.

The movement seen through the glass back stays the watch's own, `movement.js`. The parts are a second model, fetched when asked for. The glass shows one side at close
range, with its finishing; the parts need every side and every hidden face, at ten times the corners. They are brought with the same loader as the movement
([watch3d-loading.md](watch3d-loading.md)).

The crescent a domed crystal throws on the dial ([watch3d-wrist-view.md](watch3d-wrist-view.md)) needs the crystal over the dial. It fades out as the slider lifts the
crystal and comes back as it closes, and there is none among the movement's parts or on the table. The shape of the crystal is read only from the whole watch, never while
it lies apart.

In one line the movement's parts are six times as long as they are wide, which leaves each of them small. `fold` in `kit/apart.js` puts them in one, two or three lines side
by side, whichever lets the camera closest in a frame of that shape. On a phone that is three. How far each part goes along its line is `far` in the calibre's file.

A watch with versions builds its parts from the version worn. Choosing another puts the parts away and brings the new ones, in the same view and with the slider where it
was. Until the slider has left the end the watch itself is drawn and not its parts, which close no joints and have no date lens.

A bracelet hangs as the strap does, link by link, and the clasp comes apart into its cover, its blades and, where it has one, its Easylink. The bracelet's own file gives the pieces (`apart()` in
`families/datejust/bracelet.js`, `jubilee.js`, `clasp.js`, `jubilee-clasp.js`).

A closed case back changes nothing here: the watch then has no `movement.js`, and the parts are its only movement. Its rotor still hangs, turns and comes off in the movement view.

Plates of many levels have most of their edges too fine to bevel in the shape. `edges` in `movementRig` draws a brighter line there from the map of heights the shade already has. The
Pembroke III has it at 0.5, set beside photographs; the Resolute III, whose plates are bevelled, has none. Anything that stands over all the works, as the rotor weight does, needs
materials of its own, which get no such line. Below zero it is a darker line, and `foot` darkens the floor along the foot of a step: the Royal 40 has both, as the grooves on Tudor's
bridges look in its maker's picture.

## What is an estimate

The maker's drawings give outlines, places and teeth, and most sections. They do not give the depth of every recess, nor the height of each wheel. What only photographs show (the shock setting, the bearing's balls) is placed from them, and its depth is an estimate. Those are marked
`estimate` in the calibre's file. The insides of the case, the two gaskets, the shanks of the case back's screws and the thickness of the glass are estimates too, and
are named in the watch's `apart.js` (`SURE`). The card of each part says it: `sureOf` in `kit/apart.js` for the calibre's, from form, height and place, `surely` in `kit/apart-watch.js` for the watch's own. So is the bare brass of the dial's back: no photograph of the back of a Farer dial was found, and it follows other makers' painted dials.
Its hole and its two feet are from the calibre's casing sheet.

Sellita publishes no document for the SW221-2. Its base movement follows that of the SW200-2, its sister of the same generation without the date hand, and the side of the hands and the
date that of the SW221-1, the generation before; that the SW221-2 is the two together is assumed. Most heights of its parts are read from slanted drawings or set so that nothing touches, and are marked as estimates. No photograph of the
movement in a Pembroke III was found, so its finish follows photographs of the SW200 family taken apart, and its rotor weight is plain. The number engraved on its plate
is inferred from those of its sisters.

Rolex publishes neither a drawing nor a list of parts of the 3235. Its parts are those seen in two photographed strip-downs, and every shape is traced from the photographs. The cameras of the
stages were solved together, so that one place seen from two sides gives its height: the plate's two faces, the barrel's floor and the seat of the bridges are measured so, to about 0.2 mm,
and most other heights are estimates. Its size is not the 28.5 mm that is repeated everywhere: the movement photographed in the open case of a Datejust 41, beside a case and a crown of
known size, comes out at 30.5 mm across the plate's rim, within 2 percent. Thirty parts have a number that a seller's listing gives; the other 49 show a name and no number. Never seen in
any photograph, and so drawn from what they must do: the undersides of most bridges, and the teeth of some pinions. Nor were a bore and a thread of the case, the underside of the hands, or a
Datejust 41's own case-back seal; the case's inside follows photographs of 36 mm watches. The rotor's underside and its own gear follow one frame of a film: 54 teeth, good to one tooth.

The Datejust 36 has the same calibre and the same insides, drawn to its own case. Its date window stands 0.8 mm nearer the middle than the 41's, as measured on Rolex's pictures, while the date ring is
one and the same: the two are only seen together while the watch is whole, when its own date is drawn.

Tudor publishes one picture of the MT5633 from the back and nothing else, and no photograph of one taken apart was found. Its parts are traced from a photographed strip-down of its sister, the
MT5652, in the same way as the 3235, and the rotor, the bridges' finish and the engraving from Tudor's picture. Left out is what only the sister has: the wheels of its second time zone. The works
that move the day are on no photograph and only the day ring itself is there; its shape is the watch's own. Most heights are estimates. Its size, 30.8 mm across, follows from the date figures, which must
stand behind the window of the dial; sources give 30.8 and 31.8. Tudor's numbers for the parts are not known, so their cards show names only.

In the Royal 40 the winding stem comes out 1.1 mm nearer the back than the crown: the crown's height in the watch and the height of the movement are both estimates. Crown and tube move onto the stem's
line as they leave the case (`dip` in `kit/apart.js`).

## Checks

- `node tools/watch3d-entries.mjs`: that the published site has the parts' file. The file is called `apart.js`, in the watch's folder or its family's; under another name the build would leave it out, and everything would still work in `site/` itself. To see the site as it is published: `node tools/build.mjs --out <dir> --version test`, and serve that folder.
- `node tools/apart-check.mjs`: plain node, a few seconds, on every pull request. The parts are the maker's list line by line, every shape is closed, no two stand in
  one another by more than 0.05 mm, the rotor weight turns free, and each part is there once in each layout with nothing over it. `--list` prints the list against the parts.
- `node tools/apart-page-check.mjs <site-url> [<dir for pictures>] [watch=<id>] [button]`: the page, with a real mouse and a finger, on the Resolute III unless another watch is named, and that the watch put together again looks as it did before. With `button` at the end, only the button: on a desktop,
  two phones upright and one lying down, in full screen, from the wrist, on a watch without parts, and when the parts do not arrive.
