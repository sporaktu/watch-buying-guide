# 3D watches on phones and tablets: what a watch must do

Phones and tablets get a lighter version of the same watch (`site/watch3d/kit/quality.js`): the shapes stay, textures are at
most 2048 on a side (1024 at the lightest level), and the picture a texture was painted from is let go once it is on the
graphics card. A desktop is not touched by any of this.

- Take the size of a large canvas from `Math.min(4096, renderer.capabilities.maxTextureSize)`, which the kit lowers for the level.
- Do not read or repaint a `texture.image` after the build unless the watch has `setModel`: the picture may be gone.
- Look at the watch once with `?quality=light`. A warning about pixels to the millimetre is expected there, and only there.

## The page

The home page is one dark room (`site/room.css`, `site/js/room.js`). On an upright phone or tablet, under 860 px wide, the watch stands
over its name. Configure is open in the page for a watch sold in versions: a row for each choice, between the name and the foot line,
so that the watch, its reference and its price are in sight above it (on the wrist, the arm). A row longer than the window runs
sideways. On a tablet it stands beside the name. Closed, it stays closed for the visit. The list, Wrist settings and the menus are
sheets from the lower edge, one at a time, at most 60 % of the height, and the watch is framed above the one that is open.
A phone lying down, up to 440 px high, has the desktop's room, smaller, with Configure at the right edge.

- The watch picker is one box: Previous, the button that opens the list, Next, Random (on a phone the word stands under
  its mark). Over the large name it says "Choose a watch", with how
  many there are beside it, or in it where there is no room beside. With Configure in the page on an upright phone, on a phone lying
  down or in another window too low for the large name, and in the watch's own line along the top, the name itself stands in the box, a long one on two smaller lines, the longest on three.
- Along the foot, Configure comes first, then Scene, Camera and Wrist settings, each word under its mark. Where the line is too short,
  they go into More from the last to the first, so Configure is the last to go.
- Scene, Camera and Wrist settings lie over Configure and leave the foot line in sight, so one press goes from one to the next, or
  back to Configure. The watch list covers the line and has a close button.
- Upright, the 3D canvas is as wide as the window and only as high as the watch's own part; the rest of the room is one flat
  colour. With the canvas as large as the window, a phone would draw 40 MB of it in place of 24. Measured on 22 December 2026
  with the GMT-Master II in the iPhone profile: 21 MB of canvas with the watch by itself (24 before the room), 33 MB on the wrist (24).
- A sheet moves the watch's frame, not the canvas. Configure takes its height from the canvas, so opening or closing it makes the
  canvas again, once.
- What is pressed is at least 44 px high. `node tools/fit-check.mjs <site-url>` looks at every part at 29 window sizes, phones included.
- On a pick's card (`site/js/card3d.js`, the stage's `embedded` option) a finger going up or down always scrolls the page and one going
  sideways turns the watch (`touch-action: pan-y`). There is no tap to switch that over: a card is as wide as the phone, and a tapped one
  would hold the reader there.
- An iPhone has no full screen for a page: Full screen there puts the site's own line away and leaves the browser's bars.

## Downloads

The 3D files are brought in by `site/watch3d/kit/load.js`: it fetches a file and everything it imports, asks again for what does
not arrive, and only then imports it. What that rests on, measured on 22 December 2026:

- A failed `import()` stays failed while the page is open. In WebKit and Chromium, when a file that the first one imports
  answered 404 once, asking again failed at once and sent no request for that file, also with a new address for the first one.
- The cache in front of GitHub Pages takes no notice of `?v=` or `Cache-Control: no-cache`, keeps files for up to ten minutes,
  and was still giving a stored 404 after 50 seconds. Another spelling of the path is a separate entry there: `site//watch3d/` works,
  but not `%77atch3d`, which the WebKit build here writes out again before asking.
- While a deploy lands, the servers do not change over together: one still gave the old file just after another gave the new.

From one deploy to the next (`site/sw.js`, "The 3D watch's files"): the deploy writes its version into every 3D file, so each
deploy's files differ from the last one's although nothing in them has changed. The worker keeps them by a hash of what is in them
apart from the version, and gives a page of the new deploy the kept copy with the new version written in, which is what the server
would have sent. For the GMT-Master II, 22 December 2026, a deploy that changed no 3D file sends 32 KB of 3D files in place of
712 KB, and one that changed `bezel.js` sends 40 KB. When the table of hashes is missing or of another deploy, when a file does
not match it, or when the browser has emptied that cache, the files come from the server as before.

So: bring in a watch's or the kit's files with `bring()`, `join()` or `fresh()`, not with a bare `import()` of a computed address, and write
the imports inside a watch as plain strings, which `load.js` can read. `tools/stamp.mjs` stops the deploy when one names a file
that is not there, in a comment too.

This is not in `docs/watch3d-playbook.md` because that file is part of the frozen benchmark (`docs/watch3d-benchmark.md`): put it
there when the next benchmark version is frozen.

## The on-screen keyboard

iOS Safari lays the keyboard over the page: the window, `dvh` and `position:fixed` boxes keep their full height, and only
`window.visualViewport` gets shorter (and may move down, `offsetTop`). Chrome on Android does the same by default. So anything
with a text box in it that is anchored to the bottom or the middle of the window ends up under the keyboard.

`site/js/keyboard.js` says how much is left while a keyboard is up, and nothing otherwise, so a page with no keyboard is drawn
as it always was. The watch list, the search sheet, the Pages sheet, the sales-tax box and the Headquarters search take their
place from it, and the brand list's boxes show their matches under the box being typed in. A new text box needs the same, a
font of 16 px or more (iOS zooms a smaller one in), and a line in `tools/keyboard-check.mjs`.

`node tools/keyboard-check.mjs <site-url>` fakes the keyboard by shortening and moving the visual viewport. It proves the
layout against those numbers; it does not prove what a real phone reports, or where Safari's own bars over the keyboard lie.
Only a phone shows that.
