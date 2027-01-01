# On the wrist

Every 3D watch can be put on a wrist: the blue View on wrist button, first on the line along the foot (Back to watch while it is worn), or the W key. The point of it is size, so the
watch keeps its real millimetres and so does the arm. A 36 mm watch and a 42 mm one look as different here as they do in
life. A watch needs to do nothing for it.

The owner asked for it in these words: "Let's also make a view that looks like it's on my wrist. I have very pale white
skin that shows my veins easily. I want to be able to see what a watch would look like on my 7.6 inch wrist." Then: "Lets
make the wrist look seem like it's in real life and looking down at a watch with the floor and furniture in view", and
"Let's make the scene like a California beach home". Then, of the second version: "The arm rendered is close but kind of
creepy looking. Model it more after mine", with a photograph of his own wrist. That photograph is private: it is not in
this repository, and no part of it should ever be. What was measured from it is, as numbers. Then, of the third: "the arm
looks like its broken and the fingers are one stuck together mass", which is why the fingers are now built one by one.

## Address and controls

| In the address | What it does |
|---|---|
| `?wrist=0` | The watch by itself, the 360° view, whichever view opens when an address says nothing. A link copied from that view has it, and an address that came with it keeps it. The home page reads it too, and `?wrist=1` |
| `?wrist=1` | Opens on the wrist, with the visitor's saved arm if one is kept in this browser, or a believable random arm drawn once for this visit |
| `?wrist=160` | The same, and sets the size: millimetres round, held to 130 to 230, or 125 to 200 on the feminine arm. With no `&arm=` it is the masculine arm, whatever this browser remembers |
| `&arm=f` | The feminine arm. Left out, it is the masculine one when a size or `&seed=usual` is given, or the saved or random arm otherwise |
| `&seed=usual`, `&seed=<word>` | Steady arms for checks and pictures: `usual` opens the classic arm (193 mm masculine, or 150 mm feminine with `&arm=f`, skin 1, new gold band, gray short sleeve, hair 30); any other word draws the same random arm every time from that seed. Never saved |
| `&from=far`, `&from=above`, `&from=side` | The camera stop. Left out, it is the wearer's |
| `&from=cuff` | The camera stop beside a cuff and the watch under it, from the thumb's side |
| `&from=hand`, `&from=handback` | The watch off the wrist, lying in the open hand: dial up, or turned over. See In the hand |
| `&scene=kyoto`, `&scene=latte`, `&scene=beach`, `&scene=garden`, `&scene=office`, `&scene=studio`, `&scene=stone` | The room round the wearer: a coffee shop in an old Kyoto townhouse (the first), the same with a cup of latte in the hand that wears the watch, the beach home, a garden path, an office desk, or a photographer's plain backdrop in charcoal or in stone |
| `&lit=dusk`, `desk`, `office`, `window`, `sun`, `overcast`, `shade`, `golden`, `blue`, `moon`, `dark`, `street`, `candle` | The light; `dusk` is evening. Left out, it is the scene's own day. A light the scene has not got is passed over. See The light |
| `&night=1` | Night, which is the full moon: the light the N key goes to. `&lit=` beside it is the light N goes back to. `&lit=moon` opens the same and is written as `&night=1` |
| `&sun=42,-18` | With `&lit=`: where the sun, the moon or the lamp stands, in degrees: how high, and which way (0 straight ahead, 90 to the right, 180 behind). Left out, it is where that light is best. With `&lit=dark` it is one number, the minutes since the lume was last in the light |
| `&bright=-100` to `&bright=100`, `&warm=-100` to `&warm=100` | How much brighter or darker, warmer or cooler than the light is by itself. 50 is one stop. 0 goes unsaid |
| `&skin=1` to `&skin=6` | The skin tone, very pale to deep brown. 1 is the owner's own and the first |
| `&ring=gold`, `white`, `rose`, `black`, `none` | The wedding band, or none |
| `&wear=worn` | The band after years on the hand. A new one goes unsaid, and an address with a `&ring=` and no `&wear=` has a new one |
| `&shirt=short`, `long`, `dress`, `rolled`, `blouse`, `suit`, `fleece`, `none` | The sleeve. With a size and no `&shirt=` it is the short one in gray, the T-shirt, whatever this browser remembers |
| `&cloth=gray`, `navy`, `bengal`, `glen` and so on | The sleeve's color or pattern: the words are the keys of `cloths` in `STYLES`. Left out, or a word that style has not got, it is the style's first |
| `&cuff=over`, `half`, `back` | How far a long sleeve's cuff is pulled: covering the watch, to the middle of its dial, or clear of it. Left out of an address that has a `&shirt=`, it is `back` |
| `&hair=0` to `&hair=100` | The hair on the arm, none to heavy. 30 is as it always was, and goes unsaid. An address with a size and no `&hair=` has 30 |
| `&shirt=tee`, `polo`, `oxford`, `&sleeve=short`, `long` | From before there were styles, and still read: the T-shirt, the green polo and the blue oxford are now colors of the short and the long sleeve (`WAS` in `wrist-look.js`), with the cuff pushed back |
| `&back=compare=...` | The comparison this wrist view was opened from (its address query, with `&at=` for which watch's cell and optional `&pose=` for a custom angle or zoom). Shows the Back to comparison button, which returns to that comparison with any reference, size or strap change made on the wrist carried back to that cell; left out, the wrist view has no such button |
| `&rotor=clear`, `&rotor=hidden`, `&rotor=120` | The rotor of an automatic watch, in the 360° view: out of the way, taken off, or turned by hand to so many degrees. It says nothing of which view opens. See [`watch3d-rotor.md`](watch3d-rotor.md) |
| `&parts=exploded`, `movement`, `table` | The watch taken apart, its movement by itself, or its parts on a table. Only with `wrist=0`. See [`watch3d-apart.md`](watch3d-apart.md) |
| `&tour=0` | No tour for a first visit. For checks and pictures, and for a page shown inside another. It stays in the page's own address and is left out of a link that is copied. See The tour |

**An address that names no view** opens the watch by itself today. The wrist is to become the view that opens first, and from then on such an address, an old link or a typed one, opens on the wrist, unless it holds something only the watch by itself has: `view=`, `cam=`, `light=`, `display=` or `shot=1`. Those go on opening the watch by itself. `ref=`, `strap=`, `night=` and `seed=` belong to both views and do not decide. So a tool, a check or a link that needs one view says which, with `wrist=0` or `wrist=1`; `tools/view-address-check.mjs` checks what each address opens.

### Random arm and saving

Until a visitor saves an arm, each page load draws a fresh random arm (`randomArm` in `wrist-look.js`) and keeps it for the whole visit across watches, without writing it into the address bar or browser storage (so reloading draws another). Copy link and Share always write the full arm currently on screen into the shared link, and an address that names arm settings always wins without saving over the visitor's browser storage.

At the top of Wrist settings, a row shows whether the visitor is looking at a **Random arm**, **Your saved arm**, **Unsaved** changes, or an arm **From link**, with **Save this arm** (or **Save changes**), **Forget saved arm**, and a small **New random** button. Changes made after saving apply for the visit only until **Save changes** is pressed. **Forget saved arm** clears the saved arm keys (leaving the remembered scene alone) and returns to a random arm on future visits. If browser storage is blocked, the page keeps working with a random arm and the Save button says **Could not save**.

When saved, the arm is kept in localStorage under `wbm-wrist-arm`, `wbm-wrist-mm` (or `wbm-wrist-mm-f` for the feminine arm), `wbm-wrist-skin`, `wbm-wrist-ring`, `wbm-wrist-wear`, `wbm-wrist-shirt`, `wbm-wrist-cloth`, `wbm-wrist-cuff` and `wbm-wrist-hair`. The scene is remembered separately under `wbm-wrist-scene` and is never randomised or cleared by Forget. Any browser that already held those arm keys from before saving existed (including the older `wbm-wrist-sleeve`) has them carried over as its saved arm. The band's word is `ring`, not `band`: older addresses carry `?band=` for the flat dial's strap, which is gone; it is ignored.

Every random arm is drawn within believable ranges (`ARM_RANGES` in `wrist-look.js`), all inside what the controls allow. The limits hold the draw only: the sliders and choices go their full way, and a saved arm or an address is taken as it is. A random arm switched to the other one brings its drawn hair inside that arm's limits; hair set by hand stays. Scene, light, camera stop and pose are never randomised.

| Setting | Masculine arm | Feminine arm |
|---|---|---|
| Arm | 50% | 50% |
| Wrist size (the slider: 130 to 230, and 125 to 200) | 162 to 191 mm, weighted towards the middle | 142 to 168 mm, weighted towards the middle |
| Build | Follows the wrist size: the whole arm is scaled by it | The same |
| Skin tone | 1 to 6, equal chance | 1 to 6, equal chance |
| Arm hair (the slider: 0 to 100) | 10 to 55 in steps of 5, weighted towards the middle | 0 (45%), or 5 to 15 in steps of 5 |
| Sleeve | Bare arm, short, long, dress shirt, rolled up, suit jacket or fleece (never blouse) | Any of the eight styles (including blouse) |
| Color / pattern | Any cloth offered by the chosen sleeve | Any cloth offered by the chosen sleeve |
| Cuff (when cuffed) | Pushed back (70%) or half over (30%); never covering the watch | Pushed back (70%) or half over (30%); never covering the watch |
| Wedding band | None (40%), yellow gold (20%), white gold (20%), rose gold (10%), black (10%) | None (40%), yellow gold (24%), white gold (22%), rose gold (14%) |
| Band wear (with band) | New (50%) or worn (50%) | New (50%) or worn (50%) |

The seven stops are in the Camera menu, and the scene with day and night in the Scene menu (below). The arm, the size (in inches and centimetres), the sleeve, its color, its cuff, the skin tone,
the arm hair and the wedding band are under the controls, each with its name and the present choice in words. They open with the Wrist settings button, there only
while the watch is worn, and are closed to begin with; the button, Escape or a click elsewhere closes them, and left open or
closed they stay so for the visit (`wbm-wrist-open` in sessionStorage), but they come back open only where no other menu is. The size goes in steps of 5 mm, stopping at the arm's own size on the way. The slow turn waits while the watch is worn, and
dragging, zoom, night, full screen, another strap and another watch all work. Zoom out stops at 52 cm, as it does off the wrist.
The turn has one limit, towards the fingertips' end: see The end of the arm. Choosing one of the watch's own views takes it
off.

**The wearer's stop is the owner's photograph.** The camera's place was worked out from the marks on the dial in it: 34 cm
away, 13 degrees round towards 6 o'clock and 11 towards the elbow, the watch turned 12 degrees in the picture and a little left
of the middle. In a picture 3 wide and 4 high the framing is the photograph's, with a 40 mm case 22% of the width; in a wide
one the same case is 19% of a 3:2 picture. `far`, the Room stop, steps back and
looks along the arm, to show the room, the elbow and the start of the upper arm. Each stop has its own lens
(`tall` and `wide` in `STOPS`): on a narrow screen the lens widens and the camera stays where it is, so the watch keeps its share
of the width.

**Every zoom goes to the middle of the dial**, from every stop and after any drag: a pinch, the wheel wherever the pointer is,
the buttons and the keys. The camera keeps its direction. As it comes in, the point it looks at slides from the stop's own point
(on the forearm for the Room stop, 14 cm from the dial) to the middle of the dial, and the lens from the stop's to one lens for
all, `CLOSE`. The dial's place in the picture moves evenly to the middle. All the way in the dial fills 92% of the picture's
shorter side (`FILLS`), from 2 dial widths away in a narrow picture to 2.6 in a wide one (62 to 80 mm for a 31 mm dial). Zooming out runs the same way back to the stop's framing. On a
phone the picture is the part of the window the page gives the stage, so its middle is that part's. The work is in `zoomed()` in
`wrist.js`, called from `guard()` in `stage.js`; it looks only at how far the camera is, so a new way to zoom needs nothing more.
The dial is found by name: the widest part named `dial...`. Where the arm is in the way the camera is pushed aside on the way
in, and it goes back to where it was on the way out.

## In the hand

The owner, on 22 December 2026: "in the wrist view, I also want a view of holding the watch in the hand. it should be holding the
watch in the fingers with the dial pointing up, and the watch face down to show the back of the watch." Asked how, they chose
cradled in the palm. The two stops are In hand (`hand`) and Case back (`handback`).

**The hand** is the same arm, tones, ring and sleeve, opened: `open(form)` in `wrist-open.js` makes its measures from `MAN` or
`WOMAN`. Photographs of watches held in a palm agree on it: fingers nearly straight and only a little closed, the thumb up beside
the watch, the band across the roots of the fingers and not along them. The palm has a relief of its own (`palmAt`: the ball of
the thumb, the heel, the pads under the fingers, the hollow between), its folds as geometry (`FOLDS`) and its fine lines and
colour as a map (`palmMap`). Its lines are furrows, seen by their colour more than by their depth: a real one is a soft darker line without a bright bank, because skin lets light
through. This arm is turned palm up in the scene, so the relief in its shader has to turn with it (`normalMatrix`); tilted by the camera alone, the lines along the hand were lit as ridges. All of it is scaled by the arm's `palm.size`. Bent more than this (36 and 50 degrees at the forefinger's joints,
for 26 and 35), the fingers looked too short from the holder's eyes. Tone 1 has a palm colour of its own, paler and pinker than the back of the hand. A cuff stops where the hand bends, so the wrist is bare.
The two arms of the other four stops are untouched: `armMesh()` and `skinMaps()` give the same numbers as before.
The palm's finest lines (`palmMap`) lie in faint sets side by side and are colour alone: bolder or astray they look like hairs. Where a finger grows out of the open hand two skins cross;
within 2.5 mm of a finger the palm's takes on the way the finger's faces (`ROOT` in `wrist-arm.js`), or the crossing shows as a jagged step in tone.

**The band is laid across the hand in its two halves**, and hangs over both edges. A closed loop was not used: it stands up under
the head by 4 cm or more, so the head would balance on it far above the palm, and no photograph shows that. The halves part at
the 12 o'clock end of the clasp, which stays whole on the other half; a strap parts at its buckle. Only the band turns, and only
at its real joints: a link keeps its shape, end links and lugs belong to the case, a strap turns round its spring bar. Each half
then falls as low as its joints and the skin let it (`hang()`).

**A link moves as one, whatever its finishes.** A link that is brushed above and satin below is drawn as two meshes, and the kit
sorts a bracelet mesh by mesh. Until 24 December 2026 each finish was given its joint by its own middle, so near the lugs the
underside could swing with the band while the rest of the same bar stayed with the case. The bar opened and one looked through
it at the palm; the owner saw it on the Formex Essence 39. Now pieces that share an open edge are one body (`meeting()` and
`embody()` in `wrist.js`): what is copied, taken out, straightened or turned round a joint is the whole body. A body is never
longer than 1.7 links, so a strip of shade that runs on under the next link does not tie the two together. A body that goes on
in a part of the case stays there; a strap that does, like the pad under one Black Bay Chrono, leaves the case over 5 mm.

**The head** lies on a soft bed (`rest()`): the palm pushes back by how far it is pressed in, and the head is turned until that
is level. This has one answer, so a small change of the skin moves it a little. A rigid head on three points does not: it leaned
up to 39 degrees. Every watch leans 11 to 14 degrees, the slope of the palm towards the pads. The fingers close by the width of
the case (`round`), 1.18 of the usual for a 30 mm watch and 0.85 for the G-Shock, and open again where they would touch it.
Turned over is a second seating, on the crystal, and not the first one seen from behind.

**The limit** is 0.29 mm through the skin as drawn, as on the wrist, and 2 mm for how far the skin gives.
`node tools/held-depth.mjs` measures it for any watch, at both stops and on both arms; run it for a new watch as you run
`wrist-depth.mjs`, and for each strap or bracelet it can be given (`<watch>=<strap or version>`). On 24 December 2026 all 77
watches passed on the band they open with, and so did 12 straps and 23 versions with another band or bezel. A band is taken for a
strap when its meshes are named `strap`, however many pieces it is modelled in, so name it for what it is.

The same tool looks for a band one can see through, in two ways. Every edge where one finish ends and the next goes on, as the
watch was built, must still have both sides together (`tools/watch3d-seams.mjs`; 0.1 mm). And from 32 directions at each lug no
more than 0.25 mm² of palm or air may show through a face that is not drawn (`tools/watch3d-through.mjs`). The second finds a
band that was left open on the inside when it was modelled, where nobody could see it on a closed loop: give the part its
missing wall, or have it drawn from both sides with `bothSides()` (`kit/both-sides.js`). `wrist-depth.mjs` asks the first too.

**Going to and from these stops is a cut.** The watch comes off the wrist, which no camera path shows. The first time costs a
hand of 38,000 corners, so a worker makes it once the watch has been worn for a second (`wrist-ahead.js`); if the reader is
quicker the page waits for it without standing still. Laying the watch in that hand needs the watch itself, which a worker does not
have. So for `handback`, the stop that is asked for most, the page does it ahead (`layAhead()` in `wrist.js`): once the first picture is
there and the hand has come, in turns of about 5 ms after a frame is drawn. The functions that do the work (`wrist-palm.js`, `wrist-held.js`,
`rebend()`, `sweep()`) are therefore generators, left at every `yield` and gone on with in the next frame; `between()` in `work.js` runs them so, and
`atOnce()` to the end. For each turn the meshes get back the shapes they were built with, and the worn ones again after it, so nothing
of this is seen. Asked for sooner, the rest is done at once. A new size, strap, arm or ring begins it again. `handle.wrist.ahead` says
how far it is: `begun`, `laying`, `done`.
On a phone-sized page slowed four times the picture stood still for 1.9 to 2.6 s after the tap and now does for about 0.2 s; on a desktop page for 0.7 to
0.9 s and now 0.12. The hand is ready 6 to 8 s after the first picture (about 3 s on a desktop page), which comes no later than before. Tapped half-way,
the stop is shorter by what was done. One frame of about 0.1 s falls while the hand is made ready, always on a desktop page and in about half of all visits on a
phone-sized one: the browser finishing the hand's shaders, which no call of the page moves or splits (asking late, asking early, `gl.flush()` and starting
sooner were tried). In the other visits that tenth falls on the tap. Until the tap the page holds 19 to 24 MB more than it did. `hand`, the dial up, is not laid
ahead, but gains from the hand's being there: 1.4 s where it was 2.4.
`again()` in `stage.js` draws the picture once more when the skin's program is ready: a single frame drawn before that had no ring.

**What is still weaker than a photograph**: the skin is smoother than a real palm, the web beside
the thumb is a little shallow and has a low ridge in it, and the hold is one hold: every watch is laid the same way, with the same tilt of the band.

## The Scene menu

Scene, on the line along the foot (or S), has all there is of the room and the light: the rooms, on the wrist only, and Day or
Night. On the wrist the lights take the place of those two, and N goes to the full moon and back (The light, below). Wrist settings has only what is about the person.
The menu is `sides.scene` in `site/js/room.js`. What it holds besides day and night comes from the stage:

    addSceneSection({ id, name, el, shown })      // in kit/stage.js, given to makeWrist(), and on the handle mount() returns

`el` is moved into the menu under the heading `name`, and keeps its own listeners and state. `shown()` says whether it is there
now, and may be left out. Call it once for each section, and again with the same things when `shown()` would answer differently: it is then only read anew. The row of
rooms is the section `room`. A section with the id `light` takes the place of the menu's own Day and Night (the wrist's Light control does, below); any other is added below.
The menu is 360 px wide on a desktop, about 320 of them inside, and as wide as the window on an upright phone.

Wrist settings takes a row the same way, for what is about the person:

    addWristSection({ id, name, el, shown, now })  // the same places; now(): the words under the name for what is chosen, or leave it out

The row comes after the wedding band. For the look of the rows above it, let `el` be a `div` with the class `w3-swatches` and in it
buttons with `aria-pressed`, one word each. It may be called before the wrist is there. Call it again with the same
things when `now()` or `shown()` changes.

A room's picture is `site/watch3d/scenes/<id>.webp`, 320 x 200, cut from the Room stop. A room without one shows its name alone.

## The tour

The first time a visitor has a watch on the wrist, three short cards show how to change the watch, the arm and the room. `site/js/tour.js` is the tour with its own styles, and is fetched only when it is going to show. `site/js/room.js` says when: once the watch has drawn and nothing is open.

| Step | Points at | Says |
|---|---|---|
| Change the watch | the picker along the top, and Configure when it is in sight | the arrows, the list, Random, and this watch's versions |
| Change the arm | Wrist settings | size, skin, sleeve and band; with a random arm, that Save this arm keeps it |
| Change the room | Scene | the room, and the light, from day to moonlight; then how to look around and zoom |

- It opens no menu and dims nothing. The page works as ever under it. A menu or full screen puts it aside, and closing the step's own menu brings the next step. Opening Scene at the last step ends it.
- A button with no room on the line is in More, so the step points at More and says so.
- Skip, Done and Escape mark it seen: `wbm-tour-seen` in the browser's storage, which is never sent anywhere. Where storage is blocked it comes once in each page load.
- Show the tour, in More, brings it back.
- None in a comparison, on a wrist opened out of one, on a Picks card, in full screen, or with `shot=1`.
- `tools/watch3d-browser.mjs` marks it seen for every tool that uses it. A tool with a browser of its own does the same, or has `&tour=0` in its addresses. `tools/tour-check.mjs` is the check.

## The files

All in `site/watch3d/kit/`. The stage fetches them when the view is first asked for, so a page that never uses it pays only
for the hooks in `stage.js`, `night.js` and `site/watch3d.js`.

| File | What is in it |
|---|---|
| `wrist-fit.js` | The size and section of the wrist, and how a bracelet is laid round it. Numbers only; node can run it |
| `coil.js` | A sprung coil, a bracelet with no clasp: its shape off the wrist, and how it is wound round an arm. Numbers and geometry only; node can run it |
| `wrist-hand.js` | The four fingers and the thumb, each a closed surface of its own, and where the ring sits. Numbers only |
| `wrist-arm.js` | The forearm, wrist, palm and knuckles as one form, the elbow and upper arm, how open each part of it all is to the light, the skin's maps (veins, pink and pale places, creases, pores) and where the fine hairs grow. Numbers only |
| `wrist-open.js` | The open hand: how its fingers and thumb lie, the relief of the palm and its folds. Measures and numbers only; `wrist-arm.js` builds it |
| `wrist-held.js` | How a head rests on a soft palm, and how half a band hangs over the hand's edge. Numbers only |
| `wrist-palm.js` | Lays the watch in the open hand with those two: the head, both halves of the band, the fingers, the dent and the shade in the skin |
| `wrist-ahead.js` | Works out in a worker what would hold the page up: the arm's skin while the watch is still being built, for a page that opens on the wrist, and the open hand's while the watch is on the wrist. What needs the watch itself is done between the frames, by `layAhead()` in `wrist.js` |
| `wrist-room.js` | What every room is made with (`builder`, `roomOf`), and the beach house: its shapes, and one shader with its floor, weave, sea, sun, shadows and lamp |
| `wrist-light.js` | Every light the wrist can be seen in, as numbers, and what they do to a room's shader and to the finished picture. See The light |
| `dome.js` | What a domed crystal does to the light that falls through it: the crystal read from the built watch, the rays, and the shader. See The crystal as a lens |
| `light-panel.js` | The Light control |
| `wrist-studio.js` | The plain studio: the paper behind the arm, and the soft boxes the steel mirrors |
| `wrist-kyoto.js` | The Kyoto coffee shop: its shapes, its one shader, and what the stage's lamps are in it. It uses the tools of `wrist-room.js` |
| `wrist-latte.js` | The hand round a cup of latte, for both arms, the cup, the latte's surface, and the camera's stops while it is held. See The scenes |
| `wrist-garden.js`, `wrist-office.js` | The garden path and the office desk: the shapes and the one shader of each |
| `wrist.js` | Puts them together: the fit on the watch showing, the skin, hair and ring, the shadow, the blur, the light, the controls |
| `wrist-look.js` | The arms, the skin tones, the wedding bands, the sleeves with their colors, the cuff's places and the hair: one table each |
| `wrist-shirt.js` | The sleeve's mesh and its cloth: colours, weave, printed and woven figures, stitches. Fetched only when something is worn |
| `wrist-cloth.js` | Cuts a garment over an arm: sleeve, cuff, hem, buttons. Numbers only |
| `wrist-over.js` | The watch as a cuff feels it: whether a cuff goes over it, and how the cloth lies there. Numbers only |
| `wrist-drape-*.js` | How far each sleeve stands off the arm, written by `tools/drape.mjs` |
| `wrist-woman.js` | The feminine arm: its measures, its two rings and the light in their diamonds. Fetched only when that arm is chosen |

## The wrist

62 mm wide and 51 mm deep, at 193 mm round. An ellipse of that width and depth is only 178 mm round, so the section is a
squarer curve, `|y/31|^n + |z/25.5|^n = 1`, with n found from the girth: 3.24. It is flat on top with round sides, as a
wrist is. Other sizes keep the same proportions. Under the watch, for 24 mm either side of its middle, the arm is exactly this
section; the ulna's bump and the hand begin beyond that.

## The arm and hand

The forearm, wrist, palm and knuckles are one form (`skinAt` in `wrist-arm.js`), found on a grid. Its middle line runs straight
from the elbow into the hand, so the arm does not bend at the watch. The parts that stand on the hand come in over some
centimetres: switched on at one place, they leave a crease there.

Each finger and the thumb is a surface of its own (`sweep` in `wrist-hand.js`): rings of points along a line through its
bones, bent at its joints, with a section that is broad at a joint and slimmer between, creases inside the joints and a nail
let into the end. **Never melt two fingers into each other.** That is what made them one mass before: one distance field for
the whole hand, on a grid too coarse for the gaps. A digit's first rings lie on the skin of the hand, so no join shows, and
the triangles that end up inside are dropped. The dark between the fingers is worked out from all of them together
(`bodyAt`).

**The thumb stands out to the side, and the hand widens to meet it.** Its line (`line` in `DIGITS`) starts at the thumb-side
corner of the wrist and runs out at about 38 degrees from the forefinger. The hand's edge follows it: `wing` in `wrist-arm.js`
draws the arm's own cross-section out on that side, from nothing at the wrist to its widest near the thumb's knuckle, then back in
to the forefinger, which makes the web of skin between the two. Do not build that edge from a lump melted onto the arm: a lump has
a front end, and it shows as a swelling with a dent before it at the wrist. The pad that moves the thumb is a low rise of about
3 mm on the palm's side. Unlike a finger, the thumb is not drawn onto the hand's skin, because its rays only graze it there; it
comes out through a form that thins inside it (`thenar`). If you move the thumb, `thenar` follows but `wing` does not.

**In the open hand the thumb lies wide**, about 60 degrees from the middle finger, its broad pad half turned to the reader
(`THUMB` in `wrist-open.js`). The edge from the wrist to its tip is nearly one line, and the skin to the forefinger hangs in a
wide curve (`hung` in `palmSkin`: five bars from the thumb's bone to the forefinger's side). Those bars and the ball of the thumb also
carry the watch: a palm 1 mm lower there leaves a small head in the air, and a bump of 2 mm opens a stiff bracelet. After any
change run `held-depth.mjs` over every watch; the first to complain are `constellation-25`, `gs-lake-suwa`, `octo-finissimo`,
`citizen-tsuyosa` and `formex-aria`.

**An even tube with a round end is a toe.** What makes the free part a thumb (`THUMB` in `wrist-hand.js`), each of it measured
on the scans below or on photographs of open hands: it is stout, a fifth to a third wider than the forefinger all along; it is
widest at the pad, just past its last joint, and a little slimmer before that joint; it is about as deep as wide at its base and
a quarter wider than deep at the pad; its tip is broad and blunt; two creases cross the inside of the joint and one fold its
root; past the joint the back steps down to the root of the nail and then runs level, while the pad curves up to meet it, so the
tip stands high; the tip bends back a little (`BACK`). The nail covers half the length of the last bone and three quarters of
the width there, with rounder corners than a finger's, and skin shows all round it. Laid along the forefinger the thumb would
reach its middle joint.

The shape was checked against three scans of real hands, laid over ours in cross-sections every 10 mm: a man's forearm
([Razionale, CC BY 4.0](https://zenodo.org/records/4646752)), a hand by photogrammetry
([Moraes, CC BY-SA 4.0](https://commons.wikimedia.org/wiki/File:3D_hand.stl)) and an average of 21 adults
([Hegde, CC BY 4.0](https://3d.nih.gov/entries/17237)). Nothing of them is in the site.

The hand hangs loosely half closed, each finger curled more than the one before it, from the forefinger out. To change the
pose, change `bend`, `lean` and `draw` in `DIGITS`; the ring follows its finger.

### Skin tones and wedding bands

Both are tables in `wrist-look.js`; the swatches, the address and the memory follow from them. The first tone has no numbers:
it is the owner's, written in the skin's shader, and the others are a branch of that shader (`TONED`), so nothing done to them
can change it. They are evenly spaced in lightness from it. Each says its skin, its palm side (deep skin keeps far less
pigment there, so the palm changes much less than the back of the hand), what the pink places do to it, how much of the veins
and freckles still shows, the nail beds and the hairs. The polished steel mirrors the arm, so a new tone has the room's
reflection made again (about 60 ms on the PC this was built on).

A band presses its finger in and swells the skin beside it, and the shader darkens the skin at its edge. With `none` the ring
is not drawn, the finger's corners are put to those of a finger that never wore one (`bareFinger`), and that shading is left
out (`BARE`). The triangles are the same ones, and putting a band back on restores the corners exactly.

### The feminine arm

`makeArm` in `wrist-arm.js` makes an arm from a set of measures: `MAN` is the first arm, `WOMAN` in `wrist-woman.js` the second.
They share the method and nothing else, so changing one cannot change the other. Only the chosen arm is built; choosing the other
frees it. Both are drawn for a 193 mm wrist and scaled by the size asked for, so the section under the watch is the same curve and
the fit needs to know nothing of the arm.

| | Feminine arm, 150 mm wrist | Women measured |
|---|---|---|
| Wrist, round | 150 mm to begin with | 154 mm in the middle of 1,986 women (5th to 95th: 142 to 168), 150.5 in the middle of 28 scanned |
| Smallest and largest | 125 and 200 mm | 124 and 183 mm among the 1,986 |
| Forearm at its fullest, in wrists | 1.56 | 1.62 |
| Elbow, in wrists | 1.53 | 1.63 |
| Hand across the knuckles | 72 to 75 mm | 76.6 mm at this wrist |

The 1,986 are the US Army's ANSUR II survey of 2012; the 28 are the InKreate bodies. The hand is not the first one made smaller: its fingers are longer
for their width, its joints stand out less, the cords and the ulna's bump are lower, the muscles keep under half their height, and the
hairs are fewer and finer. The nails are short and bare. Its upper arm is cut off further up (`last`): on the smallest wrist one of the
first arm's length ended within a wide picture. The arm's shadow on the floor is scaled with it (`own` in `wrist-room.js`). The folds
inside the finger joints are shallower and broader (`folds`): as deep and narrow as his they look like a doll's joints on a slim finger.

It wears two rings, the wedding band next to the hand. The band has 19 round diamonds of 1.5 mm over its top half, 1.6 mm
apart, held by prongs they share. The engagement ring has one of 6.45 mm, about one carat, in six prongs. The large stone keeps its
size on any wrist (`head`); the rest of the rings follow the finger, so the small stones are about 1.25 mm on a 125 mm wrist and 2.0 on a 200 mm one. The metal follows the wedding band chosen, and `none` takes off both.

**A diamond is not a mirror or a light grey facet.** What makes it a diamond is light that goes in, turns round between the facets behind
and comes out somewhere else. `gem` in `wrist-woman.js` does that for each pixel of a stone: it follows the ray through the
stone's own 57 planes, a little differently for red, green and blue, and reads the room where it leaves. The small stones are cut the same way, and no
two sit quite alike, or the row flashes as one.

### What the arm wears

Seven sleeves, or the bare arm, each in six colors. They are a table in `wrist-look.js` (`STYLES`); the buttons, the swatches, the address and
the memory follow from it. How each is cut is `GARMENTS` in `wrist-cloth.js`, and what each cloth is woven and printed like is `CLOTHS` in `wrist-shirt.js`.

| | Colors, the usual one first | At the wrist, or at the hem |
|---|---|---|
| Short sleeve | Heather gray, white, navy, navy and white stripe, bottle green polo, blue oxford | A hem with two rows of stitches; the polo a ribbed band |
| Long sleeve | Heather gray, black, olive, navy and cream stripe, bottle green polo, blue oxford | A ribbed cuff that stretches; the oxford a buttoned barrel cuff, a little soft |
| Dress shirt | White, light blue, blue bengal stripe, fine gray stripe, navy gingham, black | A crisp barrel cuff 60 mm high, its button and buttonhole, the slit above it sewn down |
| Rolled up | Blue chambray, white oxford, olive, blue bengal stripe, tattersall, red plaid | The cuff turned back three times below the elbow |
| Blouse | Ivory, blush, black, white dots on navy, small flowers, sky blue stripe | A full sleeve gathered into a narrow buttoned cuff |
| Suit jacket | Navy, charcoal, light gray, brown, navy pinstripe, gray glen check | Over the white dress shirt, whose cuff shows 11 mm; four buttons |
| Fleece | Oatmeal, gray, navy, forest green, rust, black | A brushed pile in an elastic binding |

The gray short sleeve, the T-shirt, is what both arms wear first, and it is drawn as it was before there were others: whatever the others need is
behind a define in the shader (`FIGURED`, `PILE`, `BUTTONED`, `ROLLED`). The blouse is offered on both arms and is neither's first: an
address with a size and no sleeve has always meant the T-shirt.

**A figure follows the cloth.** It is worked out from how far along the cloth and round it a point is (`run` and `cloth`), not from where it is in the
room, so stripes run down a sleeve, bend with its folds and are cut and turned at a seam, and none is stretched. What is finer than the picture fades to its own average.

**Whether a watch goes under a cuff is measured, not chosen.** `wrist-over.js` takes the watch worn, with its crown, pushers, bracelet and
clasp, and for each millimetre along the arm draws a tape tight round it and the wrist. The cuff goes on as long as that tape is at least 2 mm
(`ROOM`) shorter than the cuff is round, so what counts is the case's thickness and width, the crown and the clasp together. A buttoned cuff does not
stretch: it is cut 40 mm longer than the wrist is round (a dress shirt), 46 (the oxford) or 44 (the blouse), as shirtmakers' tables have it. A ribbed
or elastic cuff gives to half as much again. Where the tape grows too long the cuff stops there, against the case, and Wrist settings say
Stops at the case. So a Nomos Ludwig goes under a dress cuff on a 193 mm wrist and a Black Bay Chrono does not, and nobody wrote that down for either.

**The cloth over the watch** hangs between the tape and the cuff's own roundness (`lay`), with at least 0.5 mm of air all round, and the slack
falls to the underside of the wrist. The inside of the cuff is darkened there by a thin veil, since nothing else would say that it is dark in it. The steel's reflection of the room is made from
over the cloth, not from inside the cuff.

**Pushed back, a cuff ends behind the watch.** `clothe()` in `wrist.js` looks for whatever of the worn watch, its crown or its bracelet comes
nearest the elbow, all the way round, and ends the cuff 3 mm short of it (`GAP`). A new watch needs nothing for either. The sleeve is cut again
when the watch, the strap or the wrist changes. Off the wrist, in the hand, it is always pushed back.

`tools/cloth-check.mjs` measures all of this for every watch, in node, with no pictures: both arms, nine wrists from 125 to 230 mm, every cut of
sleeve and every place of the cuff. A sleeve behind a watch has to be 3 mm clear of it, one over a watch must have air everywhere, and hair must end
before the watch. It also lets the cloth in by a millimetre, and fails if it does not notice. Half a minute a watch; run it for a new watch.
`tools/sleeve-check.mjs` presses every choice on the real page.

No skin may show through cloth. `tools/skin-check.mjs` draws the arm and each sleeve alone, the skin under the sleeve in one signal color, and
counts its pixels from up to 648 places round the arm, near and far, on both arms at nine wrist sizes. The cloth is laid on the skin that
`skinOut()` in `wrist-arm.js` finds, so a larger arm needs that search to reach past it.

**The folds are from a cloth that was let fall.** `tools/drape.mjs` hangs eight sleeves on the arm (a net of threads that may bend and hardly
stretch, pulled down, sliding on the skin; the jacket on the shirt) and writes how far each stands off the skin, 144 by 112 heights, into
`wrist-drape-*.js`, about 5 KB each. It takes about a minute a sleeve and is run only when an arm or a pattern changes:
`node tools/drape.mjs shirt dress jacket knit short rolled blouse fleece --out site/watch3d/kit`. `wrist-cloth.js` lays that over the arm being worn, at the wrist's own size, and adds what is sewn: cuffs with
a thickness and an inside, hems, buttons. Cuff height, buttons, stitches and weave are true millimetres at every wrist size.

The patterns follow photographs of each garment worn: a sleeve is a tenth to a seventh wider than the arm it is on, tapers straight into its cuff and
has no pouch behind it. What slack there is shows as one soft fold in the crook of the elbow (`creased`, `smooth`: between the elbow and the cuff the threads bear up
against being pushed together, or the net would lie in a row of even little waves); a shirt has its two pleats at the slit and the blouse its gathers. The
small creases the shader draws are long and run along the sleeve.

`wrist-shirt.js` draws the cloth: one mesh, one draw call. The weave, the stitches and the buttons are worked out in the shader from
where on the cloth a point is, so nothing is stretched, and fade to their own average (`MEAN`) where they are finer than the picture.
Each cloth takes light in its own way (`nap`): poplin is flat and bright, and its folds stay near white; wool drinks light and shows its nap only where light grazes it, so navy is never
black; fleece is soft all round. Where a cuff lies over the watch the cloth is bent as slowly as stiff cloth bends (`lay` in `wrist-over.js`). A flat top there catches a low sun as one
round bright disc.

The sleeve is in the room's reflection in the steel, goes black while the lume's glow is drawn (`mute`), keeps the camera out of it
(`guard`), hides the hairs under it, and lays a shade on the skin at its edge (`SLEEVED` in the skin's shader). With `&shirt=none` none
of its files are fetched and the skin's shader is the one there was before.

**The Room stop steps back a little for a short sleeve** (`far.short` in `STOPS`), or its hem would be out of the picture. With a long sleeve or
the bare arm it stands where it stood. No other stop changes, and a short sleeve is not in them: only a drag shows it there.

### The hair

`hairOf` in `wrist-look.js` says how many hairs there are, how long and how wide, for each place of the slider; both arms have their own number to begin
with. At 30 they are exactly the hairs there were before the slider. Below it there are fewer of the same ones, a little shorter; above it others grow
between them (`moreHairs` in `wrist-arm.js`), in locks that lie one way, along the arm and over towards the little finger, sparse at the
wrist and the elbow and none on the hand. They are found once and kept, so a slider on its way costs little. None reaches the watch (`stop` in `hairShape`),
and what is under a sleeve is not drawn.

### The muscles

It is the arm of someone who has trained for years, not a bodybuilder's: soft swellings, no hard cuts, no veins of their own.
Each is a row in `MUSCLES` in `wrist-arm.js`: where along the arm it starts, is fullest and ends, which way round it lies at both
ends, how wide and how high it is; a height below nought is a hollow. The hollows are also shaded a little, because
the skin's soft light hides them otherwise. They follow the real courses: the long one of the thumb's
side comes over the outside of the elbow and runs out into the wrist, the flexors lie underneath, the biceps is on the side the
elbow bends to and the triceps' two heads opposite, with the flat of its tendon between them.

The upper arm is set by its owner's own: 368 mm (14.5 in) round at its fullest on the 193 mm wrist. The forearm and the elbow grew
in step, about 5% each, or it would look like a ball on a stick. One row of `MUSCLES` goes all the way round: the flesh that fills
the arm from the middle of the forearm up.

| Girth on the 193 mm wrist | Before | Now | In wrists | 28 scanned men, in wrists |
|---|---|---|---|---|
| Fullest part of the forearm | 305 mm | 321 mm | 1.66 | 1.67 |
| Elbow | 297 mm | 313 mm | 1.62 | 1.62 |
| Fullest part of the biceps | 339 mm | 368 mm | 1.91 | about 1.9 |

These are measured on the triangles, cut square to the arm's middle line. The whole arm scales with the wrist, so the upper arm is
305 mm on a wrist of 160 and 410 on one of 215. The scans are the InKreate bodies (Zenodo 1285624, CC BY-SA 4.0); nothing of them
is in the site. No muscle comes nearer the watch than x = -60, and between -28 and 24 the section is still exactly the one
bracelets are fitted to. The feminine arm has a table of its own in `wrist-woman.js`, so a change here does not reach it.

### The end of the arm

The arm must run out of the picture at every angle and zoom. Past the forearm there is an elbow, bent 22 degrees, and an
upper arm, 80 cm in all from the watch (`upper` and `bend` in `wrist-arm.js`). It is longer than a real one, so that its end is
always far off. That is enough from most sides, but not from the fingertips' end: looking along an arm, its end is in the picture
however long it is. So `guard()` in `wrist.js` also asks, at every frame, whether the ball round the arm's end (`STUMP`) is in
the picture, and if so turns the camera back about the arm just until it is not. It uses the picture as it is, so it holds for any
shape of stage, any zoom and any stop. In a 3:2 stage at the wearer's stop the camera can come to 17 degrees from straight on to
the fingertips from the thumb's side, and 46 from the little finger's. If you change the arm's length or its bend, `STUMP` and
`UPPER` follow.

The knuckles and the outline come from the owner's photograph, turned into millimetres with the camera above. Seen from
that camera the outline is 2 to 5 mm off his along most of its length, and about 7 mm at the most, below the forefinger. What the
photograph does not show (the underside, the inside of the wrist, the depth of the arm) is an estimate, checked by eye
against photographs of other hands.

Judge any change to the shape in plain grey first, from all round it, and only then with the skin on.

The skin is even, pale and warm: pinker over the knuckles, one faint vein across the back of the hand and two fainter, none
on the forearm, one small mole. The hairs are thinner than a pixel at the wearer's stop and fade to match, so they show only
close up. A plain gold band is on the ring finger. Do not make the veins, cords, creases or freckles stronger: the version
before this had more of each, and it was called creepy.

It is a left arm with the crown towards the hand. A watch with its crown on the left (the GMT-Master II 126720VTNR) is
not turned round, so its crown points to the elbow, as it does on a left wrist.

## The fit

**Rule: the bracelet is laid round this wrist; it is not left as it was built.** Bracelets here were built round loops
smaller than 193 mm, so a rigid one would cut into the sides of the wrist where all the cameras see it. Nothing is needed
from the watch:

1. The inside line of the loop is measured from the finished meshes (`innerLine`), each side by itself: from their
   corners, along the long edges of simple plates, which have corners only at their ends, and from the points a part states for
   itself (`userData.inside`, below).
2. The skin is set against the case back, or as much lower as the lugs, or a crown that hangs below the back, need.
3. From the lug the bracelet runs straight to where it first lies flat on the skin, and then follows it (`wrap`).
4. Every corner of the bracelet moves from the old line to the new one: the same distance along it, the same height off it
   (`carry`). From the lugs until it is round the side of the wrist no length changes, so the links keep their size.
5. **Whole links are put in or taken out**, under the wrist and beside the clasp, as a jeweller would. The kit finds how far
   apart the links are from the pieces the bracelet is made of (`pitchOf`), copies or leaves out whole rows of them, and
   shares what is left, less than one link, over the links underneath. The stretch taken out or copied is then moved, by under a
   third of a link, until it holds just one of every piece of a link (`whole`): the outer links often lie a little closer
   together than the middle ones, and a stretch laid by the mean took two of one and one of the other, which left a gap. Where the bracelet still narrows at the link that is
   copied, the copies are made straight, as wide as that link is at its end towards the clasp (`straighten`, with `outline` in
   `wrist-fit.js`): copied as it is, a narrowing link would step out again at each copy, and the edge would be a saw's. The
   next link tells whether the bracelet narrows there; a link that is a wedge by design is copied as it is. The clasp
   moves as one, with the links whose middle lies under its lid (where it has no lid, or a short one: beside anything in
   the group named `clasp`), and keeps its length to within a tenth: it bends to the wrist.
6. A strap slides through its buckle instead, until 10 mm of it is left there; only what is still missing after that is
   drawn out. The climb over the buckle belongs to the buckle, not to the leather (`layers`): each bit of the long half takes the
   height of the place it slides to, and past its own end that of the short half under it. Whatever is named clasp or buckle,
   by its group or its mesh, stays with the short half and is never drawn out. Where the free end is tucked in under the short
   half instead (the Seamaster 007's mesh), it slides out from there, and the short half comes down to the skin with the
   clasp's blade that is on it (`settles`).
7. Nothing of the bracelet may lie deeper than a quarter of a millimetre in the skin; a corner that would is moved out to it.
   Links drawn as copies of one shape (`InstancedMesh`, such as the rows of a woven mesh) cannot be moved corner by corner: one
   that would lie deeper than 0.27 mm is lifted out whole, with everything else drawn at its place, so a row keeps together.
   A flat face with corners at its ends only, such as a blade of a folding clasp, can lie deeper in its middle: everything along
   it is then lifted together. A strap that goes round twice lies in two turns beside each other, and the line of step 1 is that of
   the turn under the watch: where the other turn would come down into the arm, it is lifted with its whole thickness (`lifted`).
   Moved out corner by corner it was pressed flat, and the skin showed through it.
8. Soft cushions under a strap are pressed flat between it and the skin. A strap's shape says where it is soft: `give`, for each
   corner the way to where it lies once pressed quite flat (nought where it is hard). The watch is set down with the cushions a
   quarter of their height, and each then stands as far out as there is room for. Without this the Oysterflex's cushions, up to
   5 mm deep, held the watch 3 mm off the skin. A strap sold in lengths (`userData.cut`, the Oysterflex) gets another length on
   each side of its clasp.

At 193 mm every bracelet here comes out within 9% of its true length underneath (0.92 to 1.07), and every strap within 12%.
The sides that the cameras see keep their true length.

**What it cannot do.** A strap made of one piece with no buckle (the Ranger's fabric strap) can only be drawn out or pushed
together: it is right at 193 mm and 1.5 times too long in its weave at 220. At 220 mm the leather and rubber straps run out
of holes and are drawn out, by up to 45%. A buckle's pin goes through the leather where the strap stops, which need
not be at a hole. Links are copies of the plain ones, so a bracelet that tapers all the way round keeps the width it has
under the wrist.

The head never moves. The watch's own geometry is kept, and put back when the view closes.

`handle.wrist` on the stage gives what was done: `top`, the height of the skin; `short`, how many millimetres of bracelet this
wrist needs beyond what was built; `how`, whether that was made up by `links`, by the `strap` or was `drawn` out; `links` and
`pitch`, how many were put in (or, below 0, taken out) and how long one is; `slid`, how far a strap was moved in its buckle; and
`drawn`, how much what is left stretched the part underneath (1 is not at all).

### A sprung coil

The Bulgari Serpenti Tubogas has a bracelet with no clasp: a spring that winds round the wrist once or twice and up the forearm. None
of the above fits it, so it has a way of its own (`coil.js`; `wind()` and `sprung()` in `wrist.js`). A mesh made by `coilMesh()` carries
`userData.coil`, and a watch with such a mesh is never sorted into links, halves and a clasp. A watch without one never comes near this code.

- The band is drawn flat once and bent along a path. Off the wrist that is a round spring (`freePath`); on the wrist it leaves the watch as
  it is fixed there, comes down on the skin and follows the arm as drawn, also where the forearm grows wider (`wornPath`).
- Its length is the same on every wrist. A larger wrist is covered by fewer turns; nothing is added, taken out or drawn out.
- Where a turn lies along the arm goes by its angle round the wrist, so the turns keep clear of the head and of each other.
- In the open hand it cannot be parted, and a real one stands up on the palm as a coil. So it does here, and the head is some 4 cm up. For the
  case back it is drawn 22 mm open, as one does with the fingers.
- `handle.wrist.how` is `coil`. `wrist-depth.mjs` then asks for no clasp and measures the turns up the forearm against the arm as
  drawn; `held-depth.mjs` lets the coil carry the head.

### What a new watch must have for this to work

- The kit's axes: millimetres, the dial facing +z, 12 o'clock at +y, and the bracelet in a closed loop in the plane of y and z.
- Parts of the head that never go lower than 9 mm under z = 0, so they are not taken for bracelet. Parts of the bracelet
  must go lower than that, or lie wholly beyond the lugs. An end link belongs to the head if it reaches in under the bezel.
- A case that ends 18 mm or more from the dial's middle, along 12 to 6, or a word that it does not. Up to 18 mm the kit takes
  everything for case and holds it stiff. On a shorter watch that takes in the first links or the start of the strap, and the
  watch then stands on them, off the skin and off the palm. So one mesh of such a case says where the case ends, in millimetres
  from the dial's middle: `mesh.userData.caseEnd = 12.85`. Whatever else belongs to the head and reaches further still counts.
  A watch that says nothing is fitted as before.
- Links as pieces of their own (no corners shared between one row and the next), so that whole ones can be told apart and
  copied. A bracelet drawn as one skin is taken for a strap.
- The finishes of one link meeting edge to edge, their corners within 0.005 mm of each other: that is how the kit knows that they
  are one link.
- Links closed all round, on the wrist side and at the lugs too: in the open hand they are seen from every side.
- A clasp or buckle that is named so, by its group or its meshes: it is told by that name.
- Bracelet corners close enough together to bend: a long flat strap of only a few corners would fold at them.
- Band points across the width, not only at the edges: the wrist and hand views measure the inside line from points within 9 mm of the watch's middle (`|x| <= 9` mm), so a wider strap or bracelet must carry points across that middle strip (for example at `-6`, `0` and `6` mm on both faces) along its whole length, and a sprung coil across its flat width. A strap with points only near its two outer edges goes unmeasured and sinks into the arm; `wrist-depth.mjs` and `held-depth.mjs` both check this.
- A wide flat on the wrist side with corners at its edges only (an Alpine Eagle link's back, the floor of the Seamaster 007's clasp) may state where its middle lies instead of carrying corners there: `userData.inside` on the mesh, a list of `[x, y, z]` in the mesh's own frame. Use this for a watch that is already baked, since new corners would change its baked shade. Both checks read the points too, and fail when one does not lie on the part.
- Nothing that moves a bracelet's corners in `tick`.
- A dial whose part, or the group it is in, has a name that begins with `dial`: every zoom goes to its middle.
- A strap with soft pads or cushions under it: the attribute `give` on its shape, as `kit/oysterflex.js` makes it.

## Light, day and dusk

On the wrist neither the display case nor the classic studio is used: the room is the light. It is drawn once into a map,
with a plain arm in it, and the steel, the crystal and the skin are lit by that; the arm in the map is what gives polished
steel its warm underside. The map is made again when the size of the wrist or the height of the watch on it changes (`mapped`), so
the light never depends on which size was shown first. The stage's three lamps become the light's own: the sun or the lamp that casts the shadows, and two that fill. The sun's patches on
the floor are worked out in the room's shader, with the shadows of the table, the sofa, the palm and the arm in them. Only lume lights up at night: its halo is much smaller than in the ordinary
night, because the watch is small in the picture and a wide one would lay a blue haze over the steel and the dial
(`mood.core` and `mood.halo` in `night.js`). Leaving brings back the light the page had.

**The light the view opens in.** The owner's words: "I want the most realistic view possible for the main room light when it first opens." So Day is daylight that comes in from
one side, low enough to give the arm a bright side and a shadow side and to lay the watch's shadow on the skin, and Evening is a lamp on that side with a dimmer room round it. Both were
set beside photographs of wrists in window light and at a desk: the shadow side of skin has a quarter to a third of the light on the bright side, and is redder. A light that
comes from everywhere alike makes the watch look pasted on. In the evening the arm and the room have to agree: a bright arm before a dark room looks like a photograph taken with a
flash. So the lamp that lights the watch hangs in the room (`hung`, in metres off) and lights the table, the floor and the walls behind it too, less the further off they are.

Matt paint takes more of the room's light here than polished parts do (`PAINT` in `wrist.js`), or cream and beige dials come out
tan. `grey` in a light takes a little of the lamp's colour out of paint, as the eye does.

**Skin and light.** Skin is lit past the edge of the shadow, and that rim of light is red (`sent` in the skin's shader), because light goes in and comes out a little further on. It shines a
little where light grazes it. Its grain is kept from further off (`px`), or the skin looks airbrushed. The hairs take the colour and the direction of the same lamp.

### The light

The owner's words: "I also want adjustable lighting. indoor lighting, outdoor sunny day, golden hour, full moon, new moon, and anything
else to really show off in the real world."

`LIGHTS` in `wrist-light.js` lists the conditions, as numbers. A light is no room and builds nothing: the watch, the arm and the room stay as they are, and
the lamps, the room's shader and one map are given other figures. Each scene says in `SCENES` which lights make sense in it (`lights`),
which two are its day and its evening (`own`: the first is the one it opens in, the second what evening in another scene becomes here), and may put its own figures over a light's (`lit`), for a window that faces
another way. The studio offers all of them. Two are not in the address by name: nothing said is day, and `?night=1` is the full moon.

**Night.** The owner's words, asked what evening should be: "Lamp-lit room, faint lume; the N key goes to a dark light with the glow." So Evening is a light like the others,
and N goes to `NIGHT` in `wrist-light.js`, the full moon, out of any light in any scene, and back to that light as it was left (`under` in `lightOf`). The full moon, because
lume glows there at three quarters of its strength and more, and the arm, the watch and the place can still be seen. By a new moon the lume is stronger, but it is all there is, and the picture could be
of any watch anywhere; by blue hour lume hardly shows. Every scene must have `moon` among its lights. Night goes with the watch: to another scene, off the wrist into the
view of the watch alone, whose night is what it always was, and back. Evening stays on the wrist, for off it there is none.

**Light adds up.** A room is written with a day and a dusk. For every light its shader is used twice (`lightly`): what comes in at the
windows, what its own lamps give, and the sun's patches on the floor, each weighed and coloured (`room: { day, dusk, sun }`) and added.
So a new scene gets every light from the two it is written with, as long as its shader has the line that weighs the sun's patches. A room without
windows (the studio) is lit by the light itself (`open`): the sky overhead and at the horizon, the ground, the glow round the sun, and the lamps.

**What steel needs.** Beside photographs taken in each kind of light, polished steel is white next to black. A map that is equally bright all round
makes it grey plastic. So every map has something dark in it: the skyline, doors and shelves in a room, and the wearer's own head
and shoulders. The sun itself is in the map (`hot`), small and very bright, for the sharp glint on polish and the long streak on brushed steel.

**Where the light comes from.** A light in a room with windows of its own stands where something in that room could send it. The dial faces the wearer, so a
window behind the wearer's shoulder or a lamp over the table reaches it, and a door straight ahead lies under the dial's plane and does not. Metal has to see that
window or lamp as well as be lit by it, and `pane` says how large and how bright it looks from the watch: metal alone sees it, since paint has the lamp's light already and would be lit twice. In
the open and in the studio the sky, the panels or the soft boxes are in the map as it is.

**The eye gets used to it.** Real light spans a million to one, from 0.001 lux without a moon to 100,000 in the sun. The figures are what is left after the
eye has adapted: a white dial comes to about 0.9 in the sun and 0.09 by the full moon. By moonlight the eye sees with its rods, which know no
colour. A grey lamp would still leave a red dial red, so that is done to the finished picture (`makeEye`, with `rods`), and only in the lights that have it, or when Warmth is
moved. Lume keeps its colour there. Its strength is `lume`; after a new moon has been chosen it fades as real lume does (`lumeAfter`), and In the dark for
sets how long ago that was.

**Nothing but lume shines without light.** Some gold, polished steel, dials and rehauts carry a small room of their own that gives them their look by
day. Its strength is the scene's (`envMapIntensity`), so that has to go down with the light: `resolve` works out `env`, how bright a dark place is
beside a room by day (`amid`), the map is drawn that much brighter (`gain`) and hung with that strength. What mirrors only the room looks the
same either way. `night.js` takes everything else that is not lume down by the same figure (`follows`). A watch whose shader works light out for itself must
do the same: multiply by the strength, not by a sign that it is night.

**Shadows.** The key lamp stands where the sun does, so the hands' shadow on the dial and the watch's on the skin move with it. `key` says how soft the edge is and how
dark the shadow: almost none under cloud, sharp in the sun. A low sun loses strength and turns warmer as it goes down.

**The control** is `makeLightPanel` in `light-panel.js`: one block that takes the state it shows and a way to ask for another. On the wrist it is the Scene
menu's Light section (`addSceneSection`, id `light`); on a page without that menu it stands at the end of Wrist settings.
While a slider moves, the lamps, the shadows and the room follow at once, and the map the steel mirrors when it is let go. The button for
the full moon has the N beside it, where there is a keyboard.

`tools/light-check.mjs` opens every light in every scene, reads the address back, and tries words that mean nothing. It presses N in every scene and out of several lights, and
fails unless that is the full moon with the lume glowing, the lume hardly shows by evening, and the next N brings back the light before. It also stands
a white and a polished ball beside eight watches that bring light of their own (`tools/watch-glow.mjs`) and fails when a part is over three times as bright as both in the
dark, or when by evening or at blue hour the watch's metal keeps clearly more of its daylight than the white ball does. For another watch:
`node tools/light-check.mjs <site-url> <watch id>`.

A shader that draws light of its own (a room painted into it, a least brightness for its metal) must take it down with the scene's: `kit/left.js`
gives it `left`, 1 by day and off the wrist. Such shaders often tell the studio, the display case and the night apart by `envMapIntensity`; on the wrist they must
read `envMapIntensity / left`, or a dim evening passes for the display case at full strength.

### The crystal as a lens

The owner's words: "my farer resolute in real life really demonstrates how a domed crystal has an amazing lense effect with bright
sunlight lighting up a smaller circular portion of the dial and a shadow around it", and later: "there is a second lense effect that is even more
subtle from another light hitting it at another angle but all converge at the same point".

`dome.js` works that out from each watch's own crystal; no spot is painted. It has three steps.

1. **Read** (`read`): once for a watch, from the meshes as built. The clear parts over the dial are cut by a plane; that gives the height of the outside and of
   the underside at every distance from the middle. The dial's height and the bezel's are measured under and beside it. A crystal whose top falls
   less than 0.12 mm by 0.85 of its radius (`FLAT`) is flat and gets nothing, unless a date magnifier stands on it: no table, no shader. One of another outline (Tank, Reverso, Serpenti),
   or bent only from 12 to 6 (Santos, Cape Cod), is read as a grid of heights. A bent pane whose two faces run side by side leaves the light as it was and only shades the edge.
2. **Trace** (`trace`): a beam of parallel rays from the light's direction, bent at each face, weakened by what the faces throw back, and lost where all of it is
   thrown back inside. The beam is followed in small patches, not single rays: only a patch's corners are traced, and its light is laid evenly over the
   dial between where they land. What reaches the dial is added up in a table of at most 768 by 768 (512 on the lighter display levels), where 1 is what
   a flat pane lets through, and then blurred by the light's own width in the sky. For a round crystal only the light's height matters, so turning it
   costs nothing. One table takes about a tenth of a second.
3. **Draw**: three.js multiplies each lamp's light by its table at the place where the ray through that point meets the dial. The text is in the shader chunks behind
   `DOME_LENS`, and only parts under the crystal get it, and only in a light that has it. A wide light is followed with a third of the beams, since its width smooths the rest away, and
   what a watch opens with is one set of shaders, not two.
4. **Come in** (`gently`): the crystal is read while the view is still being built. The first table is made in slices of 5 thousandths of a second in free moments
   after the first picture, and what it does then comes in over half a second. A phone is not held for it: made in one go it held a slowed one for half a second. With the
   time pinned, as for pictures and checks, it is there at once. A light chosen later gets its table in one go.

**In every light, as much as it would.** Each light says how many degrees across its source is (`lens`, and `wide` for the second and third lamp), measured from the
watch: half a degree for the sun and the moon, 1 to 3 for a lamp, 22 for a window in the coffee shop, 36 for the studio's large soft box, 44 for a window close by. So the sun draws a sharp circle, a
window by day a faint, broad crescent, and light from high over the dial, such as ceiling panels, little but a shade in the last millimetres before the rim. Cloud, open shade, the blue hour out of doors
and a night without a moon come from the whole sky at once, and the crystal does nothing visible with them: they have no `lens`.

**What is seen.** The dome itself hardly gathers light: 3 to 6 per cent. The picture comes from the edge. Light that comes in through the upright
side or the shoulder of a box crystal is mostly thrown back inside, so a dark crescent lies some way in from the rim on the light's side, and the lit disc looks pushed away
from the light. A little gets through both upright faces and makes the fainter, lighter band outside the crescent. The lower the light, the wider the crescent.

**The edge.** The owner, of the first version: "the shadow line is sharper than what your renders are showing", and "the edge is actually a shadow then bright line then
hard shadow all in a couple tenths of a millimeter". The bright line is light gathered where the dome's polish eases into the shoulder (`EASE`, in mm), and
the fall behind it is as sharp as the lamp is small. A coarser table or single rays lose the line first.

**Always a circle.** The owner again: "on the real watch its always circles because the light hits the edge of the round crystal at different angles". The edge is
the image of a round, level rim in parallel light, so it must be a circle of one size at every height, and only its place may change. On the Resolute it is: 16.4 to 16.6 mm
in radius from 15 degrees to 75, pushed 6 mm off the middle at 20 degrees and under 1 mm at 65, and off a true circle by some 0.04 mm on average.
Hooks, kinks or dotted lines in that place are a fault of the tracing, not of the crystal. Two things are not: an underside that rounds down over a millimetre or more
(the Patek 5172G) draws a second, fainter circle close beside the first, and a dome that is still steep at its very rim (the Baltic with the blue and gilt dial, 0.44 in 1)
bends the edge itself, so that in low light it is egg-shaped. A very deep dome (the Timex Marlin) draws its circle in by half a millimetre as the light rises.

**Where they meet.** The lit disc is the image of the crystal's rim moved along the light. Every light's crescent lies between that image and the rim itself, so its two
horns end on the rim, at right angles to that light. All lights share the one rim and turn about its middle, so two lamps that stand in nearly the same
direction at different heights have their arcs run together at the same two places.

**More than one light.** Up to three lamps have a table each, in the three channels of one texture, so more of them cost no more passes. `lens` in
`LIGHTS` is how many degrees wide the light is: the sun 0.53, a desk lamp 1. `rim` and `back` give a light its second and third lamp,
with a direction, a strength and a width of their own. A lamp less than 2 degrees over the dial has no table.
Only a lamp's own light goes through the crystal, never what the room's map gives. So a light whose lamp does nearly all the lighting (the desk lamp) must
have little of itself in the map paint is lit by (`ONCE` in `wrist-light.js`, and low `room` and `open` figures), or the shade fills up again. Metal still
needs bright things to mirror, so `mirror` says how many times brighter its own map is.

**Undersides.** Many watches were built with a flat or guessed underside, since nobody sees it. Traced as it stands, that is a burning glass with a hot
spot in the middle of the dial. So an underside is taken to fall at least 0.94 as far as its dome. What a crystal is made of stands
in the watch's `about.crystal`: `mineral` (hardened glass too, bends light by 1.52) or `acrylic` (resin too, 1.49); where nothing is said it is sapphire (1.77). The upright side of a sapphire is ground, not polished, so what goes through it is dimmed and spread (`EDGE`, `SPREAD`), and so is what meets the steep end of the shoulder and the last half millimetre of the underside (`CORNER`). These figures and `EASE` are set
beside photographs, and are the same for every watch. A crystal that is not round is known only on a grid of a quarter of a millimetre, so what it draws is blurred by a third of one. Whether it is round is read from four cuts through it, one of them at 45 degrees: a cushion is about as wide every other way, and only its corner gives it away. Where the glass is not round its outline goes along with the table, so that an arched case beside it, which stands lower than the glass's middle, is left alone; and a part counts as under the glass by the middles of its faces too, since a square dial without a date has all its corners outside the circle.

**The magnifier over a date.** It is a lens of its own on a glass that is mostly flat, so the thirteen watches that have one get a table too. Its outline and its cap are read
from its meshes (`magnifier`), and `magnified` follows the light it catches in thin beams: that light is taken away from where the plain glass would put it and laid where
the lens sends it. On the dial that is a dark patch of the lens's own shape, pushed away from the light by about half its width when the sun stands 30 degrees over the dial, with a bright
wedge in it that points away from the light. It costs 25 to 65 thousandths of a second for each lamp when the light changes, and nothing for a frame.

**No light out of nothing.** What a crystal lets out can never be more than what falls on it. The lens check adds up both for every watch at four heights of the light. A bright bar along a straight
edge, or a row of beads, is a fault of the tracing.

**Flat or domed.** The shapes are set after the makers' own level side views where there is one. A curved bezel can hide a low dome, and a review's word is not enough: two of them called crystals flat that
stand half a millimetre proud in the maker's picture. The Tudor Royals are flat, the Octo Finissimo has a low dome, and the H08 a dome over a rounded shoulder.

Left out: the coloured flash of the coating against reflections. It would take a coat on every crystal's own material and another shader for each, and shows only as a tint in the reflection of a lamp.

`tools/lens-check.mjs` checks that a flat crystal has none in any light of any scene, that the Resolute has one pattern there for each source with a width and none from the whole sky, that it turns with the light, and that
the lit disc's edge is a circle of nearly one size at four heights of the light; with `all` it opens every watch and does the same there.
It also checks that no crystal lets out more light than falls on it, and that a date magnifier on a flat crystal throws a bright patch with a dark edge and leaves the rest of the dial alone.

### The scenes

`SCENES` in `wrist.js` lists them: a name, the function that makes the room, and its lights. A new one is one more file
with those things, one more line there and a picture for the menu; the panel, the address and the memory follow.

**The Kyoto coffee shop** is the owner's: "Let's make the scene background based on this amazing Kyoto coffee shop that's in an
old noble house with an enclosed courtyard filled with plants". The photograph is private, like the one of the wrist: it is not in this
repository, and no part of it should ever be. The wearer sits at a pale table, with the raised step, the glass doors and the
garden ahead (y), the ochre earthen wall on the right, and paper screens and a skylight behind, which no stop shows. Those two are
there for the steel, and so are the ceiling's boards of aged cedar between the dark joists.

**Latte in hand** is the owner's: "add a hand holding a latte as a scene". It is the coffee shop with a small table under the hand (`makeTable`), and the hand
that wears the watch holds the cup by its ear: thumb on top, forefinger through it, middle finger under it, the other two curled below, as in photographs
of people holding a wide cup. The cup is in focus, so it is no part of the room but a mesh on the arm (`wrist-latte.js`), and the steel mirrors it.
- The thumb has to be up for that grip and the latte has to lie level, so all the worn stops share one way of holding the arm (`HOLD`): rolled 50 degrees and
  turned so that the light from the doors falls on the dial. `stops` in `SCENES` has the camera's places for it. In hand and Case back keep their own open hand, and the
  cup stands on its saucer then (`taken`).
- The fingers' bends and the cup's ear were found together, for each arm, by a search for the grip that touches without going in. `grip()` gives the arm other
  fingers; the arm under the watch is the same to the last figure, so the watch need not be fitted again. `node tools/grip-check.mjs` measures all of it.
- The hand and the cup are worked out by the worker (`gripAhead`), once the scene is asked for: about a second. Until then the old scene stays, and then
  the picture cuts. The arm it replaces is kept (`kept`), so going back and forth is quick.
- Hand and cup darken each other where they are close, and the table has a soft shade under both; no shadow map reaches that far.

**The garden path and the office** came later than the lights, so each has one shader and not two. Their day and evening (`own`) are two of the other lights: sunny
day and blue hour in the garden, ceiling panels and the desk lamp in the office. Their shaders share `PLACE` (what the arm keeps from the light, `held`) and
`METAL` with each other and with the studio. `lit` gives a light what it needs in that place: `beyond`, how bright it is past the arm (a sunlit lawn seen from
the shade, the street behind the blinds), and `lamps`, the scene's own (the low lamps along the path, the screen on the desk).

The garden is gravel between two mown lawns, a clipped hedge with flowers under it, a bench, trees at the edge and a wood far off, all under open sky, so
that sun, cloud, shade, evening and moon all reach the steel. In the sun the trees throw a broken shade on the grass. The office is a birch desk with a
felt mat, a keyboard, a mouse, a notebook, a glazed mug and a turned screen with a page of nothing on it, a low oak cabinet with books and two prints along the far wall, windows
with blinds on the left and ahead, and panels in the ceiling. What hangs over the desk is seen in its glazed things and, drawn out, in its wood. No maker's name is on anything. Both draw their edges with four samples for a dot (`fine`), because white keys and slats against the dark have
steps that the blur does not hide.

**The jewel box** (`jewel` in `LIGHTS`: rows of small lamps all round and two soft boxes) is built but in no scene's list: that light belongs to the
watch by itself, and the arm stands in rooms. A scene that names it in `lights` has it.

**What metal mirrors.** The owner, of the brushed Pembroke: it "doesn't show up as much on the arm", and "it looks better on the watch only view".
Metal has nothing of its own to show: it is as good as the room is uneven. The first rooms were a near black ceiling, which turned the
sides of every polished bezel black, and then a floor under the darkness (`LEAST`) and a turn-up of brushed steel, which made both kinds grey.
So metal has a map of its own now (`forSteel` in `wrist-room.js`; the ring's metal and stones too), and skin, cloth, dials and the picture
of the room keep the one they had. In the metal's map
- light and dark are pulled apart round a middle, so that what is a little brighter in the room is much brighter in the steel;
- most of the room's colour is taken out, or the ochre wall gilds a steel case;
- four small, very bright strips stand low at the sides (`GLINTS`): brushed steel spreads each into the streak that tells its grain, and polish
  shows it as a sharp line;
- the wearer is in it, dark: head and shoulders (`WEARER`), which is most of what a watch on a wrist has over it.

A new scene is checked with a mirror ball in the watch's place and with a brushed and a polished watch in it, beside the same watches in the
display case and beside photographs of steel on a wrist: brushed faces must still have a dark and a light side, and polish must have near white next to
near black. Two maps are made on the way to the wrist instead of one, about a fifth of a second in all.

**The rings** mirror the hand more than the room, and the map, taken at the watch, knows no hand. So the finger a ring sits on and the two beside it
are worked out in the ring's own shader (`wrist-ring.js`), in the light that falls on them.

**New or worn.** A worn band is the same ring with a few years on it, drawn in the same shader: fine hairlines running every way, a few longer scratches, a
softer shine and edges rubbed brighter. The row "Band wear" in Wrist settings chooses it, for either arm; the diamonds keep their shine. With no band the row is there but
cannot be pressed.

The pale table's near edge is where Above shows it.

**The studio** is the owner's: "we can have a simple curved gradient background for the compare room. make it like the photography
backdrops with the curve at the floor to eliminate weird shadows and lighting. keep it very low on resource usage." Floor runs into
wall through one curve, so there is no corner and no horizon from any stop. It comes in two tones, `studio` (charcoal) and `stone`, one line
each in `TONES`. The room gives `plain`, a material for the one triangle behind the arm, and `backdrop()` then draws no room and no
blur: each pixel works out where its line of sight meets the paper. It needs nothing but the camera it is drawn with, so several
cells of a comparison can share it. It costs 0.015 ms at 1440 by 900 and 0.075 ms at 3840 by 2160 on the PC this was built on, for the whole
canvas, however many cells that is cut into. The only shade is a wide soft one under the arm. The steel does not mirror the paper but a ring of
soft boxes round a pale wall that darkens to the floor's edge (`BOXES`); the metal's own map has them brighter and the rest darker. Under any other
light the sky and the lamps of that light take the place of the boxes, and are pulled apart for metal the same way (`APART_OPEN`).

A scene chosen while the watch is worn changes the stage's lamps too. The stage only sets those for a new pose or watch, so until it
does, `lamps()` in `wrist.js` sets them for the new room before each frame.

Behind the watch the room is drawn at half size and put out of focus by its distance, in two passes, as a phone focused on
the watch would. The room is a backdrop: it is modelled only where these cameras look.
