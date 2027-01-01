# How a 3D watch loads, and what it waits for

Measured on 22 December 2026. The figures and the tools that took them are in the pull requests that made the changes.

## three.js

`site/watch3d/vendor/` holds three.js r187 (npm `three@0.187.0`) made smaller: 205 KB to download instead of 439 KB, with the same exports.
The package has no small build of its own. To make the files again, or for a newer version, with esbuild 0.25.12, for each of
`build/three.core.js`, `build/three.module.js`, `examples/jsm/controls/OrbitControls.js` and `examples/jsm/utils/BufferGeometryUtils.js`:

    esbuild <file> --minify --legal-comments=inline --target=es2022

Then write each import as `from './three.module.js'`, with the space, the single quotes and a path inside `vendor/`: `tools/stamp.mjs`
reads the imports out of the text.

## The first frame

The shaders of what shows are compiled before the first frame (`compiled()` in `kit/stage.js`), side by side and with the page free. Drawing
straight away compiles them one after another while the page waits.

A face with a still (`site/watch3d/stills/`) is not lit by `dial3d.js` as well, unless its picture cannot be loaded.

## One set of shaders for maps of two sizes

On a phone the display case's reflection map is 256 a side and the wrist's 512. three.js writes the number of a map's levels into every
shader that reads the map, and into the name it keeps the shader under, so a page that opened on the wrist made 20 to 30 shaders of the
watch twice, the second time right after the first picture. Where the two sizes differ, `kit/env.js` now has the shaders ask the map itself
(`askTheMap()`, before the first shader is made) and gives the wrist's map the name of one of the case's size (`goesBy()`). The maps keep
their size and the picture stays as it was, which a smaller map for the wrist would not do: the window bars in polished steel turn to
steps. With maps of one size, as on a computer, neither is called. A new kind of map of another size on the same page needs `goesBy()` too.

## The movement comes after the first picture

A movement behind a glass back is a fifth to two fifths of a watch's draw calls, and much of its shaders, and the first picture is of the front, where none of it
shows. So the first picture does not wait for it (`kit/later.js`). It is built with the rest of the watch. Then its parts come a few at a time
between the pictures: the shaders of one part are asked for, and once they are there the part is drawn by itself under that frame's picture. When
the last has been drawn, all of them are in the watch at once.

- **The front is the same picture before and after.** Parts that show through a crack beside the bezel or the crown, and the whole movement of a
  watch whose dial is cut open, are in the first picture. `kit/later-kept.js` names them. The shadows of the others are in it too.
- **The back is never shown without all of it.** While the watch moves, a picture from behind waits until the shaders are there; a single picture
  brings everything in on the spot. This is decided where pictures are made, so it holds however the camera got there. A page that opens on the
  back (`opens` in the stage's options, or the wrist's Case back) has the movement in its first picture.
- **With a pinned time nothing is put off.** That is how the tools take pictures. Without one, `tools/watch3d-browser.mjs` waits until the
  report no longer has `coming`, the number of parts still to be drawn.

For a page or a motion that wants to know, the stage's handle has `movement`:

- `movement.whole`: it is in the watch.
- `movement.ready`: a promise, kept with `true` when it has been drawn, and with `false` if that watch went first. It comes only while the
  loop runs.
- `movement.hurry(ms)`: that many milliseconds of each frame for it from now on, instead of 4, until this watch goes. Returns `ready`.
- `movement.now()`: all of it at once.
- `movement.seen`: the watch is seen from behind, whatever back it has.

`node tools/later-check.mjs` looks at all of this. A new watch needs nothing for it if its movement is in a group called `back movement`,
`movement`, `works`, `rotor` or `calibre ...`. Run the check on it in a browser: where the front is not the same, name the part that shows in
`kit/later-kept.js`. A movement that is built anew gives its parts new names, and the list goes stale with the old ones: run the check
again then. Without a browser it names those that are gone.
