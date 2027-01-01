# A watch taken apart: exploded, its movement by itself, and its parts on a table

The owner's words, 1 January 2027: "I want to add an exploded view of a watch with all the parts. I want to do that plus have a view of the movement on its own for
each watch, even if it has a closed case back. I want there also to be a view of all the parts in a movement on a table."

| Watch | Calibre | Parts of the calibre | Case back |
|---|---|---|---|
| Farer Resolute III | La Joux-Perret G101 (`calibres/g101.js`) | 59 in 80 pieces | glass |
| Farer Pembroke III | Sellita SW221-2 (`calibres/sw221.js`) | 63 in 72 pieces | closed |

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

Pointing at a part, or tapping it, gives its name and the maker's number. Names shows them all.

## How it is made

One set of parts, laid out three ways. Nothing is modelled twice.

| File | What is in it |
|---|---|
| `site/watch3d/calibres/<calibre>.js` | The maker's list as data: number, name, kit, the order of taking apart, where each piece sits, its shape, and for form, height and place whether it is from a drawing, stated, measured or an estimate |
| `site/watch3d/kit/solids.js` | Makes closed shapes of that data: plates with holes and recesses, wheels with their teeth, turned parts, stones |
| `site/watch3d/kit/apart.js` | Lays the parts out, moves them, and says which is under a pointer. Parts of one material are drawn together |
| `site/watch3d/kit/apart-watch.js` | What the watches' own files share: the strap's pieces laid flat, gaskets, the movement's shade on both sides, and the rotor held in its swing |
| `site/watch3d/watches/<id>/apart.js` | What the watch's own parts are (case, glass, dial, hands, strap), what each is made of, and its rotor weight |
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

A closed case back changes nothing here: the watch then has no `movement.js`, and the parts are its only movement. Its rotor still hangs, turns and comes off in the movement view.

Plates of many levels have most of their edges too fine to bevel in the shape. `edges` in `movementRig` draws a brighter line there from the map of heights the shade already has. The
Pembroke III has it at 0.5, set beside photographs; the Resolute III, whose plates are bevelled, has none. Anything that stands over all the works, as the rotor weight does, needs
materials of its own, which get no such line.

## What is an estimate

The maker's drawings give outlines, places and teeth, and most sections. They do not give the depth of every recess, nor the height of each wheel. What only photographs show (the shock setting, the bearing's balls) is placed from them, and its depth is an estimate. Those are marked
`estimate` in the calibre's file. The insides of the case, the two gaskets, the shanks of the case back's screws and the thickness of the glass are estimates too, and
are listed in the watch's `apart.js`. So is the bare brass of the dial's back: no photograph of the back of a Farer dial was found, and it follows other makers' painted dials.
Its hole and its two feet are from the calibre's casing sheet.

Sellita publishes no document for the SW221-2. Its base movement follows that of the SW200-2, its sister of the same generation without the date hand, and the side of the hands and the
date that of the SW221-1, the generation before; that the SW221-2 is the two together is assumed. Most heights of its parts are read from slanted drawings or set so that nothing touches, and are marked as estimates. No photograph of the
movement in a Pembroke III was found, so its finish follows photographs of the SW200 family taken apart, and its rotor weight is plain. The number engraved on its plate
is inferred from those of its sisters.

## Checks

- `node tools/apart-check.mjs`: plain node, a few seconds, on every pull request. The parts are the maker's list line by line, every shape is closed, no two stand in
  one another by more than 0.05 mm, the rotor weight turns free, and each part is there once in each layout with nothing over it. `--list` prints the list against the parts.
- `node tools/apart-page-check.mjs <site-url> [<dir for pictures>] [watch=<id>] [button]`: the page, with a real mouse and a finger, on the Resolute III unless another watch is named, and that the watch put together again looks as it did before. With `button` at the end, only the button: on a desktop,
  two phones upright and one lying down, in full screen, from the wrist, on a watch without parts, and when the parts do not arrive.
