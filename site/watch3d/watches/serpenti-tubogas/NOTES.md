# Bulgari Serpenti Tubogas, 26 versions: notes on the 3D model

Built 24 and 25 December 2026 by Claude Opus 5.6. Sources, measurements and what could not be found are in
`research/watch3d/serpenti-tubogas.md`; every shared figure is in `dims.js` (the head) or `band.js` (the coil) with its mark.

Open it with `?dial=silver-drop-fine-rays&full=1`, another version with `&ref=<reference>`, such as `&ref=103149`.

## Which watch

It opens on 101817: steel, silver opaline dial, single spiral. The options panel has every other version Bulgari lists whose only stones, if
any, are the diamonds on the bezel: 5 with a plain bezel and 21 with diamonds, in steel, steel with rose or yellow gold, solid rose and solid
yellow gold, single or double spiral, with silver, black, white, green or brown dials. Two of them, 103903 and 103905, are automatic.

## What differs from the task

- The task said quartz; 103903 and 103905 are automatic (calibre BVS 100), with a window in the back.
- The task said steel, two-tone and gold. Without diamonds there are only steel and steel with rose gold.
- "35 mm" is the head's length. It is 26.8 mm wide, so `sizes.js` carries the true width and `called: 35`.
- 103818 and 103823 are 103433 and 102098 with the longer bracelet, so they are not versions of their own.
- 103434, 103819 and 103822 are linked by the maker, but no page of theirs was found: left out.
- Three versions have no current US price on a page of the maker's that could be read. 103524 and 103070 carry its euro price, unconverted;
  the two single steel ones carry an authorized dealer's.

## How it was built

Begun 19:30 on 24 December 2026, stopped from 20:20 to 23:40 when the program it ran in quit. The lead did the measuring, dimensions, coil,
wrist fit, bezel, crystal, metals, versions, prices and all reviews. Four builders on the same model made the dial and hands; the case, back
and crown; the diamond bezel; and the automatic's back, movement and crown. Runners on a smaller model looked for pages, pictures and prices.

## What is modelled

- **Case** (`case.js`): one polished skin, a drop that runs out into the neck the bracelet starts from. **Bezel** (`bezel.js`): a domed ring that
  follows the case's bow along its length, with the wall inside it. It is a part of its own.
- **Diamond bezel** (`bezel-diamonds.js`, `gems-bezel.js`): the same ring, really cut open along a crescent on each side. 19 brilliants a side on the
  quartz and 20 on the automatic, each with its own size read off the maker's pictures, 57 facets, four shared beads in every gap.
- **Crown** (`crown.js`): a cup with four split prongs that hold a cabochon; the automatic's (`crown-auto.js`) is fluted.
- **Dial** (`dial.js`, `dial-print.js`): 120 rays, applied XII, VI and ten batons, the name on a raised bar. **Hands** (`hands.js`).
- **Back** (`back.js`): a plate with a raised rim, three screws, and the neck's piece with two more. The automatic's (`back-auto.js`) bulges and has a
  round window over the calibre BVS 100 (`movement.js`, `movement-parts.js`, `movement-print.js`).
- **Bracelet** (`bracelet.js`, `band.js`): two strips wound side by side round a flattened tube, as on the real one, so each moves on two ribs
  a lap and every rib slants. 90 ribs on the single, 154 on the double, a steel or gold ring behind the neck and a rounded end.

## The coil on the wrist

The site fits a bracelet by adding or taking links and closing it at a clasp. A sprung coil has neither, so it has a path of its own in
`kit/coil.js` (with `kit/through.js`), used only by a watch whose bracelet carries `userData.coil`:

- Off the wrist the band lies as the maker's pictures show it: a true circle that shifts towards the elbow as it winds.
- On the wrist the same length of band is laid on the skin of the arm shown, forearm included, so it goes less far round a larger one.
- In the hand it stays a stiff coil: dial up it stands on the palm and carries the head, as the real one does. For the case back it is drawn open
  by 22 mm so the back can be seen.
- `tools/lie-same.mjs` in the pictures folder showed that watches without a coil lie exactly as they did on main.
- `tools/wrist-depth.mjs` and `tools/held-depth.mjs` learned about it: no clasp is asked of a coil, a turn on the forearm is measured against the
  forearm, and in the hand the coil may carry the head.
- The double ends about 51 mm up the arm, higher than any watch before it, so a cuff may now be pulled back to 60 mm (`kit/wrist.js`, `kit/wrist-over.js`).

## Wording on the watch

Dial: BVLGARI, SWISS, MADE; AUTOMATIC as well on the automatic. Back of the quartz: BVLGARI, FABRIQUE EN SUISSE, and SP 35 S on steel only, read off
Sotheby's photograph of a steel one of about 2010. Back of the automatic: Au 750 18K, BVLGARI, SUISSE, three hallmarks as far as they can be
read, and a data matrix whose squares follow the maker's picture; what it says was not read. Numbers that belong to one watch are left out.

## Straps

None: every version is on the coil.

## Behavior

Hours and minutes; no seconds, no date. The hour hand moves with the minutes. The automatic's balance swings and its rotor turns; frozen
(`?time=`), nothing moves.

## Lume

None. No picture shows any, so in the night view nothing on the watch glows, the diamonds included.

## Tricks, stated

- **Metal** (`finish.js`): ninety small mirrors in the stage's dark room read as gunmetal, so each polished face takes part of its light from a
  drawn room, measured off the ribs in the maker's own front pictures: pale walls and one dark band a little below the eye. It stands still as the
  watch turns, and is off at night. Gold is deeper where it mirrors shade.
- **Diamonds**: the shader follows each ray through the stone's facets into a painted room.
- **Markers**: their dark ends, where they mirror the bezel's wall, are worked out in the shader.
- **Crystal**: two thin glass skins, with less reflection than the kit's own glass.
- **Grooves** of the coil are darkened by vertex colors.

## Light

`about.light` is unchanged.

## Estimates

The thickness (the maker gives none; 13.4 mm over the crystal is read off its side picture), heights inside the head, the slope of the rays, the
heights of markers, name bar and hands, the automatic's balance (no picture shows it) and the depth of its movement (built 1.2 mm deep behind the window), depth and height of the stones and their setting, and everything of the movement that the rotor covers.

## Known faults

- The stones nearest 12 are a little darker than on the maker's picture, and the beads rounder and tidier.
- The automatic's case is the quartz one's. The maker's is about 1 mm deeper at the side, with a round pocket behind the crown.
- The white dial reads slightly warmer than the maker's.
- With arm hair at its longest on a 160 mm wrist, one hair ends 0.49 mm short of the double's tail; the cuff check asks for 0.50.
- In the hand, dial up, the head stands about 4 cm over the palm, on its coil.

## Not done

The longer bracelet (145 mm), which the maker sells under the same number or a second one.
