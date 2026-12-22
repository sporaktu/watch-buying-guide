# On the wrist

Every 3D watch can be put on a wrist: the button beside the night button, or the W key. The point of it is size, so the
watch keeps its real millimetres and so does the arm. A 36 mm watch and a 42 mm one look as different here as they do in
life. A watch needs to do nothing for it.

The owner asked for it in these words: "Let's also make a view that looks like it's on my wrist. I have very pale white
skin that shows my veins easily. I want to be able to see what a watch would look like on my 7.6 inch wrist." Then: "Lets
make the wrist look seem like it's in real life and looking down at a watch with the floor and furniture in view", and
"Let's make the scene like a California beach home".

## Address and controls

| In the address | What it does |
|---|---|
| `?wrist=1` | Opens on the wrist, at the size last used in this browser, or 193 mm |
| `?wrist=160` | The same, and sets the size: millimetres round, held to 130 to 230 |
| `&from=above`, `&from=side` | The camera stop. Left out, it is the wearer's |

The page writes these itself while the watch is worn, so a copied link opens the same way. The size is remembered in
localStorage under `wbm-wrist-mm`. The panel at the top right of the stage has the three stops and the size, in inches and
centimetres; its buttons go in steps of 5 mm, stopping at 193 on the way. The slow turn waits while the watch is worn, and dragging, zoom, night, full
screen, another strap and another watch all work. Choosing one of the watch's own views takes it off.

## The files

All in `site/watch3d/kit/`. The stage fetches them when the view is first asked for, so a page that never uses it pays only
for the hooks in `stage.js`, `night.js` and `site/watch3d.js`.

| File | What is in it |
|---|---|
| `wrist-fit.js` | The size and section of the wrist, and how a bracelet is laid round it. Numbers only; node can run it |
| `wrist-arm.js` | The shape of the arm and hand, and the skin's maps: veins, tendons, creases, pores. Numbers only |
| `wrist-room.js` | The beach house: its shapes, and one shader with its floor, weave, sea, sun and lamp |
| `wrist.js` | Puts them together: the fit on the watch showing, the skin, the shadow, the blur, the light, the panel |

## The wrist

62 mm wide and 51 mm deep, at 193 mm round. An ellipse of that width and depth is only 178 mm round, so the section is a
squarer curve, `|y/31|^n + |z/25.5|^n = 1`, with n found from the girth: 3.24. It is flat on top with round sides, as a
wrist is. Other sizes keep the same proportions. Under the watch, for 24 mm either side of its middle, the arm is exactly this
section; the ulna's bump and the hand begin beyond that.

It is a left arm with the crown towards the hand. A watch with its crown on the left (the GMT-Master II 126720VTNR) is
not turned round, so its crown points to the elbow, as it does on a left wrist.

## The fit

**Rule: the bracelet is laid round this wrist; it is not left as it was built.** Bracelets here were built round loops
smaller than 193 mm, so a rigid one would cut into the sides of the wrist where all three cameras see it. Nothing is needed
from the watch:

1. The inside line of the loop is measured from the finished meshes (`innerLine`), each side by itself.
2. The skin is set against the case back, or as much lower as the lugs need.
3. From the lug the bracelet runs straight to where it first lies flat on the skin, and then follows it (`path`).
4. Every corner of the bracelet moves from the old line to the new one: the same distance along it, the same height off it
   (`carry`). From the lugs until it is round the side of the wrist no length changes, so the links keep their size.
5. Under the wrist, where an owner would add or take out links, the rest is drawn out or pushed together so that it meets.
   The clasp keeps its length. **So the links underneath are not true to size, and there are not more of them.**

The head never moves. The watch's own geometry is kept, and put back when the view closes.

`handle.wrist` on the stage gives what was done: `top`, the height of the skin; `short`, how many millimetres of bracelet this
wrist needs beyond what was built; `drawn`, how much the links underneath were drawn out on each side (1 is none).

### What a new watch must have for this to work

- The kit's axes: millimetres, the dial facing +z, 12 o'clock at +y, and the bracelet in a closed loop in the plane of y and z.
- Parts of the head that never go lower than 9 mm under z = 0, so they are not taken for bracelet. Parts of the bracelet
  must go lower than that, or lie wholly beyond the lugs. An end link belongs to the head if it reaches in under the bezel.
- Bracelet corners close enough together to bend: a long flat strap of only a few corners would fold at them.
- Nothing that moves a bracelet's corners in `tick`.

## Light, day and dusk

On the wrist neither the display case nor the classic studio is used: the room is the light. It is drawn once into a map,
with a plain arm in it, and the steel, the crystal and the skin are lit by that; the arm in the map is what gives polished
steel its warm underside. The stage's three lamps become the daylight from the door, the edge light and the bounce. Night is
the same room at dusk with a lamp on, and the lume glows. Leaving brings back the light the page had.

Behind the watch the room is drawn at half size and put out of focus by its distance, in two passes, as a phone focused on
the watch would. The room is a backdrop: it is modelled only where these cameras look.
