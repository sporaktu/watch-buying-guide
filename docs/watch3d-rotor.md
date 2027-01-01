# The rotor: turned by hand, out of the way, or off

The owner's words, 31 December 2026: "I want the ability to move the rotor out of the way of the escapement. It's hard to show off the details of the
watch with it in the way. We might even need to have an option to hide the rotor".

## What the reader can do

Every automatic watch with a glass back has it, in the 360° view:

| | |
|---|---|
| Drag the rotor | It turns about its bearing and stays where it is left. A drag that begins anywhere else turns the watch. With a finger it is the same, and a second finger zooms |
| Tap it | It gets a push and swings, unless it is parked |
| Camera, Rotor: Free | It hangs by its weight and follows the watch. This is how every watch opens |
| Camera, Rotor: Out of the way | It turns to where it covers least of the balance, the escapement and the wheels, and stays there |
| Camera, Rotor: Hidden | It comes off, with its bearing where the real one's does. Only where the movement is finished under it |

Out of the way and Hidden, chosen while the back is not in sight, turn the watch to it. They last for the visit, on every watch that can do them; a watch that
cannot take its rotor off has it out of the way instead. A rotor turned by hand is so on its own watch only. A watch with no rotor in sight has no such choice.

## In the address

`rotor=clear`, `rotor=hidden`, or `rotor=` and whole degrees (0 to 359) for one turned by hand. Free goes unsaid. A copied link has it. It says nothing of which view
opens: name that with `wrist=0` and `view=back`. For example `/watch/farer-resolute-iii/?wrist=0&view=back&rotor=clear`.

## What a movement gives for it

`rotorSwing({ rotor, clear, bare })` in `site/watch3d/kit/finishes.js`, or `holdRotor(rotor, { clear, bare })` in `site/watch3d/kit/rotor.js` for a movement with a swing of its own.

- `rotor`: the group that turns about its own z axis, and is called `rotor`.
- `clear`: the turn to park it at, in degrees of `rotor.rotation.z`. `node tools/movement-rotor.mjs <watch>` measures it: at each turn it adds up what the rotor covers,
  the balance's own circle and the escapement counting ten times, wheels and jewels three, plain bridges next to nothing, and gives the middle of the best run.
- `bare`: the parts that come off with the rotor (an empty list if none). Give it only when what lies under the rotor is built and finished as on the real movement with
  its rotor off; until then the reader is not offered Hidden.

A movement must turn its rotor by what `step()` returns, and turn what hangs on it (winding wheels, `movementShade(...).update()`) by the same angle in the same tick.
With the time frozen and the rotor free, `step()` gives the angle it always rested at, so no picture changes.

**The Resolute III's bearing** comes off with its rotor. On the La Joux-Perret G101 three screws hold the bearing's middle to the bridge, and the rotor leaves with the
bearing in it (teardown photographs of the G100, its sister with a date). What is left is its seat: a frosted ring milled into the stripes, a striped middle with three
screw holes, and a jewel.

**The others that can be taken off** (looked at from straight behind with the rotor gone, 31 December 2026): both Horage Supersedes, Formex Aria, Grand Seiko Lake Suwa, Hermès H08,
Hermès Cape Cod, both automatic Serpenti Tubogas, Universal Genève Polerouter, Octo Finissimo, both Jaeger-LeCoultre Master Controls, both Royal Oak Jumbos, Happy Sport and Alpine Eagle. The two Hermès rotors, the Serpenti's, the Polerouter's and the Octo's take their bearing with them, as
the H1837's bridge and a picture of the BVS 100 without its rotor show (the seats under the UG-110's and the BVL 138's are estimates: no picture shows them); the others' bearings' middles stay on the bridge with their screws. The rest still show a black ring or a hole where the bearing sat, no seat for it, or
plain plates, and get `bare` when that is built.

## Checks

`node tools/movement-rotor.mjs --check` (plain node, in the pull request's checks) and `node tools/rotor-check.mjs <site-url>` (real pointer events). See the README.
