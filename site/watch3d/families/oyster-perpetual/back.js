// Case back: plain, screw-down, steel, with no engraving, as one dealer's photographs of two 124300s show it. Its radii are
// measured there; its heights are estimates inside the depth of dims.js. From the centre out: a finely satin disc, very
// slightly domed, with a straight grain from 12 to 6; a smooth rounded step; the steep ring of tool flutes; a flat ring
// brushed in circles, which covers the inner ends of the end links. It faces -Z.
import * as THREE from '../../vendor/three.module.js';
import { TAU, BRUSH_TILE, gridGeo, lathe, faceted, merge } from '../../kit/geo.js';

/** The part file for one size of the Oyster Perpetual (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D } = size;
  // Estimates, mm; the radii in dims.js are the measured part. Heights are z (negative is away from the dial).
  const BACK = size.own('back', 'BACK', {
    flutes: 144,          // 0.63 apart at the middle of the ring
    fluteDepth: 0.17,
    fluteZ0: -1.9,        // the ring's inner edge, at D.backFluteR0
    fluteZ1: -0.95,       // its outer edge, at D.backFluteR1
    domeRise: 0.14,       // centre of the disc to its rim
    tuck: 0.2,            // how far the outer wall runs up into the case
    edge: 0.12,           // the small chamfer at the ring's outer edge
    ringRise: 0,          // the ring's outer edge lies this much nearer the case than its inner one
    rollPower: 2.4,       // the step from the disc to the flutes: 1 is a plain cone, more starts level and steepens
  });

  // One flute across, as a share of the depth: a flat crest, then a rounded groove.
  const GROOVE = [0, 0, 0.75, 1, 0.75];

  // Half the kit's tile and a shallow grain: a finer satin than the case's brushing.
  const GRAIN_TILE = BRUSH_TILE / 2;

  const smooth = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };

  const mesh = (geo, mat, name) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name; m.castShadow = true; m.receiveShadow = true;
    return m;
  };

  /** The satin disc. UVs are planar so the grain runs straight, U from 6 to 12, with no pinch at the middle. */
  function centreGeo(rim, segs, rings) {
    const at = (i, j) => { const r = D.backFlatR * i / rings, a = TAU * j / segs; return [r * Math.cos(a), r * Math.sin(a), r]; };
    return gridGeo(rings + 1, segs, (i, j, o) => {
      const [x, y, r] = at(i, j);
      o[0] = x; o[1] = y; o[2] = D.backZ + (rim - D.backZ) * (r / D.backFlatR) ** 2;
    }, (i, j, o) => {
      const [x, y] = at(i, j);
      o[0] = y / GRAIN_TILE; o[1] = x / GRAIN_TILE;
    }, { closedJ: true, flip: true });
  }

  function buildBack({ M, F }) {
    const B = BACK;
    const group = new THREE.Group();
    const segs = B.flutes * 2;
    const rim = D.backZ + B.domeRise;

    const centre = centreGeo(rim, segs, 10);
    const satin = M.satin.clone();
    satin.normalScale.setScalar(0.22);

    // A thin chamfer round the disc, then a roll that starts level and steepens toward the flutes.
    const r0 = D.backFlatR + 0.14, z0 = rim + 0.09, r1 = D.backFluteR0 - 0.15, z1 = B.fluteZ0 - 0.04;
    const roll = Array.from({ length: 15 }, (_, i) => [r0 + (r1 - r0) * i / 14, z0 + (z1 - z0) * (i / 14) ** B.rollPower]);
    const step = lathe([
      [[D.backFlatR, rim], [r0, z0]],
      roll,
      [[r1, z1], [D.backFluteR0, B.fluteZ0]],
    ], { segs });

    // Flat facets, so every flute has its own two flanks and floor; the cut runs out at both edges of the wall.
    const n = 8;
    const wall = Array.from({ length: n + 1 }, (_, i) => [
      D.backFluteR0 + (D.backFluteR1 - D.backFluteR0) * i / n, B.fluteZ0 + (B.fluteZ1 - B.fluteZ0) * i / n]);
    const nr = B.fluteZ1 - B.fluteZ0, nz = D.backFluteR0 - D.backFluteR1, len = Math.hypot(nr, nz);
    const cut = (phi, t) => GROOVE[Math.round(phi * B.flutes * GROOVE.length / TAU) % GROOVE.length] * smooth(t / 0.12) * smooth((1 - t) / 0.12);
    const flutes = faceted(lathe([wall], {
      segs: B.flutes * GROOVE.length,
      mod: (r, z, phi, t) => { const d = B.fluteDepth * cut(phi, t); return [r - d * nr / len, z - d * nz / len]; },
      shade: (r, z, phi, t) => 1 - 0.45 * cut(phi, t),
    }));

    // The ring has more columns than its neighbours; a strip just under each join closes the hairline between them.
    const slope = -nr / nz, under = (r) => [[r - 0.06, B.fluteZ0 + (r - D.backFluteR0) * slope - 0.02 * slope + 0.04],
      [r + 0.04, B.fluteZ0 + (r - D.backFluteR0) * slope + 0.04]];
    const backing = lathe([under(D.backFluteR0), under(D.backFluteR1)], { segs });

    // The flat ring, brushed in circles, with a bright chamfer at each edge and an upright wall into the case.
    const landR = D.backFluteR1 + 0.1, landZ = B.fluteZ1 - 0.06, R = D.backRingR, e = B.edge, rimZ = landZ + B.ringRise;
    const ring = lathe([[[landR, landZ], [R - e, rimZ]], [[R, rimZ + e], [R, B.tuck]]], { segs });
    const edges = lathe([[[D.backFluteR1, B.fluteZ1], [landR, landZ]], [[R - e, rimZ], [R, rimZ + e]]], { segs });

    group.add(
      mesh(centre, satin, 'case back centre'),
      mesh(merge([step, edges, backing]), F.side, 'case back step and edges'),
      mesh(ring, M.brushed, 'case back ring'),
      mesh(flutes, M.polishedAO, 'case back flutes'),
    );
    return { group };
  }

  return { buildBack };
};
