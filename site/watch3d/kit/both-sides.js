// Draws a part from its inner side too.
//
// Steel and leather are drawn from the outside only, and a part whose inner side nobody could see was often left open there. In the open hand
// (docs/watch3d-wrist-view.md) the band lies flat and is looked at from every side: through such an opening one saw the palm. Where the opening
// is not worth a wall of its own, this draws the inner side of what is there. The outer side and the shadows stay as they were.

/**
 * @param {THREE.Object3D} group   the band, built
 * @param {...string} names        the names of its meshes that are to be drawn from both sides; one that is not there throws
 */
export function bothSides(group, ...names) {
  const made = new Map(), found = new Set();
  group.traverse((o) => {
    if (!o.isMesh || !names.includes(o.name)) return;
    found.add(o.name); const m = o.material;
    if (!made.has(m)) {
      // a copy: the same steel is on other parts too. A plain clone() would lose what the watch wrote into its shader.
      const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.userData = { ...m.userData };
      c.side = 2; c.shadowSide = m.shadowSide ?? 1;      // THREE.DoubleSide; and THREE.BackSide, which is what casts the shadow of a part drawn from outside
      made.set(m, c);
    }
    o.material = made.get(m);
  });
  const missing = names.filter((n) => !found.has(n)); if (missing.length) throw new Error(`bothSides: no mesh named ${missing.join(', ')}`);
}
