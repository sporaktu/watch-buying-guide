# 3D watches on phones and tablets: what a watch must do

Phones and tablets get a lighter version of the same watch (`site/watch3d/kit/quality.js`): the shapes stay, textures are at
most 2048 on a side (1024 at the lightest level), and the picture a texture was painted from is let go once it is on the
graphics card. A desktop is not touched by any of this.

- Take the size of a large canvas from `Math.min(4096, renderer.capabilities.maxTextureSize)`, which the kit lowers for the level.
- Do not read or repaint a `texture.image` after the build unless the watch has `setModel`: the picture may be gone.
- Look at the watch once with `?quality=light`. A warning about pixels to the millimetre is expected there, and only there.

This is not in `docs/watch3d-playbook.md` because that file is part of the frozen benchmark (`docs/watch3d-benchmark.md`): put it
there when the next benchmark version is frozen.
