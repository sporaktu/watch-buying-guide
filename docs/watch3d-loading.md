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
