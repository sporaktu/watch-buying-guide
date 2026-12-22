# 3D watches on phones and tablets: what a watch must do

Phones and tablets get a lighter version of the same watch (`site/watch3d/kit/quality.js`): the shapes stay, textures are at
most 2048 on a side (1024 at the lightest level), and the picture a texture was painted from is let go once it is on the
graphics card. A desktop is not touched by any of this.

- Take the size of a large canvas from `Math.min(4096, renderer.capabilities.maxTextureSize)`, which the kit lowers for the level.
- Do not read or repaint a `texture.image` after the build unless the watch has `setModel`: the picture may be gone.
- Look at the watch once with `?quality=light`. A warning about pixels to the millimetre is expected there, and only there.

## Downloads

The 3D files are brought in by `site/watch3d/kit/load.js`: it fetches a file and everything it imports, asks again for what does
not arrive, and only then imports it. What that rests on, measured on 22 December 2026:

- A failed `import()` stays failed while the page is open. In WebKit and Chromium, when a file that the first one imports
  answered 404 once, asking again failed at once and sent no request for that file, also with a new address for the first one.
- The cache in front of GitHub Pages takes no notice of `?v=` or `Cache-Control: no-cache`, keeps files for up to ten minutes,
  and was still giving a stored 404 after 50 seconds. Another spelling of the path is a separate entry there: `site//watch3d/` works,
  but not `%77atch3d`, which the WebKit build here writes out again before asking.
- While a deploy lands, the servers do not change over together: one still gave the old file just after another gave the new.

So: bring in a watch's or the kit's files with `bring()`, `join()` or `fresh()`, not with a bare `import()` of a computed address, and write
the imports inside a watch as plain strings, which `load.js` can read. `tools/stamp.mjs` stops the deploy when one names a file
that is not there, in a comment too.

This is not in `docs/watch3d-playbook.md` because that file is part of the frozen benchmark (`docs/watch3d-benchmark.md`): put it
there when the next benchmark version is frozen.
