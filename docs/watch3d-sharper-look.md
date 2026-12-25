# The sharper look, for watch builders

An extra layer of drawing for the live 3D view, off unless the address says `?look=sharp`. It works on every watch from
the kit; no watch folder does anything for it. The code is `site/watch3d/kit/sharp.js`, fetched only when it is asked for.
With the switch off no shader text, texture or pass differs from what was there before.

This is not in `docs/watch3d-playbook.md` because the playbook is frozen with the benchmark's brief.

## What it adds

| Part | Name in `handle.look` | What it does |
|---|---|---|
| Contact shade | `shade` | From a picture of the watch's depth, how closed in each spot is by what stands round it. It holds back the room's light, and the lamps' a little |
| The watch in its own metal | `mirror` | A polished face follows its reflection through the depth picture and shows the part it meets, from the frame before. Satin sends four short rays and blurs them |
| Lamp shadows | with `mirror` | Crisp where a part touches, softer with the drop. Full quality only |
| Macro lens | `lens` | Nearer than about 100 mm and nearly still, what lies more than 12 mm behind or before the focus softens |
| Studio | none | A 1024 reflection map at full quality, and soft boxes that fall off instead of flat cards (`GRADED` in `kit/display.js`) |

`kit/quality.js` says what each level gets (`look`): `full` all of it, `tablet` no lens and no soft shadows, `light` the
shade alone, `lightest` nothing. When three frames in four take over 28 ms, the parts go one by one in the order lens,
mirror, shade (two at a time under ten frames a second), and only then the glare.

`mount(..., { look: 'sharp' })` and `{ look: 'plain' }` override the address. The parts step down only while the
frame loop runs: a test page must call `handle.start()`. The report on the page carries `look` when it is on: read it
before you trust a picture.

The longer shaders take seconds to build on a first visit. So the watch is shown plain first, and they are built one at a
time on stand-ins for the materials, with frames drawn between them. The look then comes in over half a second, some 2 to
8 seconds after the watch on a first visit; `handle.look` is empty until then, and `onLook` is called. With a held clock
(`time`, as for pictures) the look is there from the first frame.

## What a watch must keep to

- A copy that its shader moves (what a date lens enlarges) must be named `..., magnified`, as now. It gets no shade and
  no reflections, since its shape is not where it is drawn.
- Only opaque `MeshStandardMaterial` and `MeshPhysicalMaterial` take part. `MeshBasicMaterial` stays flat.
- `kit/sharp.js` adds to the ends of `lights_physical_pars_fragment`, `lights_fragment_maps` and `aomap_fragment`. A
  watch that replaces one of those includes outright loses the part that sits there; one that adds round it does not.

## Limits

- A reflection can show only what is in the picture. The far side of the crown, or a link off the edge of the window,
  is not there to mirror, and the studio shows as before.
- Grooves a pixel or two wide (the steps of the Portugieser's bezel, the gap round the Explorer's dial) can still speckle a
  little at the closest zoom.
- The compare view and the pictures in a page's frame (cards) are drawn plain.
- It fades out as night falls, so the lume is as it was.

## Tried and left out

- Bent glass. A bevel shows a second, cut-off piece of the dial, where studio pictures show one bright line. A steep dome
  swallowed or tore the outermost lines of the dial. Held back until neither happened, it could not be told from no
  bending at all, and it cost a second or more before the watch showed.
- Hairlines and dust. At the closest zoom a pixel is wider than a hairline, so drawn true to size they do not show.
