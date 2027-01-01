# Reimagined versions

A version of a watch that its maker does not make and that we thought up: a steel watch plated in gold, a dial color that
was never sold. Configure lists them under the maker's own versions, below a rule and the heading "Reimagined", with the
line "Not made by <brand>. Our own take on this watch." The first are the Tudor Royal 40 mm with the silver and
with the champagne dial, each plated in 18 kt and in 24 kt yellow gold (`site/watch3d/watches/tudor-royal-gold/models.js`).

## To add one

Put it in `about.options.reimagined`, a list beside `models`:

```js
export const reimagined = [{
  ref: 'reimagined-plated-18k',     // reimagined- and a name of your own, in small letters, digits and hyphens
  of: 'M2840D1A0-0004',             // the real version it is a take on: one of models
  brand: 'Tudor',                   // who does not make it: the watch's brand in site/watches.js
  idea: 'Steel Royal 40, silver dial, plated in 20 microns of 18 kt yellow gold',   // shown where a real version shows its reference
  metal: 'plated-18k', bezel: 'notched', dial: 'silver-sticks',        // what build() needs, as in a model
}];
```

The idea is one short line without a full stop, 80 letters at most, with no price and no reference in it. The values of
the axes may be ones that no choice under Configure has (`plated-18k`); `build()` must know them. Then:

1. `node tools/embeds.mjs --pages` writes its share page, `site/watch/<watch>/<ref>/index.html`.
2. `node tools/embeds.mjs --watches <watch>--<ref>` draws its share picture, `site/og/watch/<watch>--<ref>.webp`. It draws the
   map's picture again too: put main's `site/og/map.webp` and its line in the manifest back.
3. `node tools/bake.mjs <watch>` when the watch has baked shading: the bake keeps a line for each version, these included. A version
   with no new shape costs no new files.
4. `node tools/data.mjs --check` and `node tools/embeds.mjs --check`.

## What keeps it from passing for a real one

- It is a list of its own. Everything that counts, prices, picks or opens a watch reads `models` and never meets it: the
  opening version, the random choice, the picks, the movement list, `site/data/`. The picker's count says "6 versions, 4 reimagined".
- `real()` in `site/watch3d/kit/options.js` gives the version it is a take on. A choice made in the rows above leads from
  there, always to a version that is sold; while a made-up one is worn, no choice in those rows shows as chosen, except Size.
- `refName()` in `site/watch3d/kit/picker.js` is the only place that words what a version goes by. For these it says "Reimagined: not a
  Tudor reference" and never shows `ref`. Use it for any new line that names a version.
- In full screen the thin bar with that mark stays in view with Configure closed.
- Over the picture itself, wherever the stage or the comparison shows one, and in the band of its share picture:
  "Not a <brand> product" (`site/watch3d/kit/mark.js`). The stills show no made-up version.
- Each entry has the word "Reimagined" in a box as well as a dashed edge, so it is not told by color alone.
- `site/js/watch-prices.js` answers with no price for a `reimagined-` version.
- The address is `/watch/<watch>/<ref>/` and not `?ref=`, because a link's preview is read from the page at that address: its title
  starts with "Reimagined:", and a band across the picture says so too. `?ref=` opens it as well.
- It has no flat still of its own: flat dials are made one for each watch, of the version it opens with.

`node tools/data.mjs --check` fails on one without an idea, a brand or the version it is a take on; on a `ref` that could be a
maker's; on one put among `models`; and on a price or a market figure for one.
