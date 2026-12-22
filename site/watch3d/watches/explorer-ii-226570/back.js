// Case back: solid, screwed, plain. The real one has no engraving, so there is none here. From the centre out, as on the
// dealer's photograph of a 226570 from behind and the one along its flank: a flat disc brushed in straight lines, 12 to 6; a
// polished bevel; the narrow ring of the opener's grip, V cuts that start wide at the outer edge and end in a point; a wide
// ring brushed in circles that falls toward the case and covers its underside. It faces -Z.
import * as THREE from '../../vendor/three.module.js';
import { TAU, BRUSH_TILE, gridGeo, lathe, faceted, merge } from '../../kit/geo.js';
import { D } from './dims.js';

// Estimates, mm: no picture shows the back in section. The radii in dims.js are the measured part. z, negative is away from the dial.
const FLUTES = Math.round(TAU * (D.backFluteR0 + D.backFluteR1) / 2 / D.backFlutePitch);   // 154
const CUT = 0.26;                       // depth of a flute at its outer end
const RIM_Z = D.backZ + 0.05;           // the disc's edge, a hair higher than its middle
const FLUTE_Z0 = -2.35, FLUTE_Z1 = -1.75;   // the grip ring at its inner and outer edge
const LAND_Z = -1.15;                   // the wide ring at its outer edge
const TUCK = 0.25;                      // how far its wall runs up past the case's underside
const EDGE = 0.16;                      // the bright chamfer at its outer edge

const smooth = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };

const mesh = (geo, mat, name) => {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.receiveShadow = true;
  return m;
};

/** The disc. Its surface coordinates are flat ones, so the grain runs straight, with no pinch in the middle. */
function centreGeo(segs, rings) {
  const at = (i, j) => { const r = D.backFlatR * i / rings, a = TAU * j / segs; return [r * Math.cos(a), r * Math.sin(a), r]; };
  return gridGeo(rings + 1, segs, (i, j, o) => {
    const [x, y, r] = at(i, j);
    o[0] = x; o[1] = y; o[2] = D.backZ + (RIM_Z - D.backZ) * (r / D.backFlatR) ** 2;
  }, (i, j, o) => {
    const [x, y] = at(i, j);
    o[0] = y / BRUSH_TILE; o[1] = x / BRUSH_TILE;
  }, { closedJ: true, flip: true });
}

export async function buildBack({ M, F }) {
  const group = new THREE.Group();
  const segs = 256, r0 = D.backFluteR0, r1 = D.backFluteR1, R = D.backRingR;

  // The polished bevel, with a fine line of its own against the disc, and the narrow flat before the flutes.
  const lip = r0 - 0.1;
  const bevel = lathe([
    [[D.backFlatR, RIM_Z], [D.backFlatR + 0.1, RIM_Z + 0.07]],
    [[D.backFlatR + 0.1, RIM_Z + 0.07], [lip, FLUTE_Z0 - 0.03]],
    [[lip, FLUTE_Z0 - 0.03], [r0, FLUTE_Z0]],
  ], { segs });

  // The grip. Every flute is a V whose width, and with it the depth, grows from nothing at the inner edge.
  const across = 8;
  const steps = [0, 0.1, 0.22, 0.38, 0.56, 0.76, 0.93, 1];
  const wall = steps.map((t) => [r0 + (r1 - r0) * t, FLUTE_Z0 + (FLUTE_Z1 - FLUTE_Z0) * t]);
  const nr = FLUTE_Z1 - FLUTE_Z0, nz = r0 - r1, len = Math.hypot(nr, nz);
  const cut = (phi, t) => {
    const u = Math.abs(((phi * FLUTES / TAU) % 1 + 1) % 1 - 0.5);          // 0 in the middle of a flute, 0.5 on the ridge
    const half = 0.47 * Math.sqrt(smooth(t / 0.9));
    return Math.max(0, (half - u) / 0.5) * smooth((1 - t) / 0.06 + 0.15);
  };
  const flutes = faceted(lathe([wall], {
    segs: FLUTES * across,
    mod: (r, z, phi, t) => { const d = CUT * cut(phi, t); return [r - d * nr / len, z - d * nz / len]; },
    shade: (r, z, phi, t) => 1 - 0.5 * cut(phi, t),
  }));

  // The flutes have more columns than their neighbours: a strip just under each edge closes the hairline between them.
  const slope = (FLUTE_Z1 - FLUTE_Z0) / (r1 - r0);
  const under = (r) => [[r - 0.06, FLUTE_Z0 + (r - 0.06 - r0) * slope + 0.05], [r + 0.06, FLUTE_Z0 + (r + 0.06 - r0) * slope + 0.05]];

  const ring = lathe([[[r1 + 0.06, FLUTE_Z1 - 0.02], [R - EDGE, LAND_Z]]], { segs });
  const edges = lathe([
    [[r1, FLUTE_Z1], [r1 + 0.06, FLUTE_Z1 - 0.02]],
    [[R - EDGE, LAND_Z], [R, LAND_Z + EDGE * 1.1]],
    [[R, LAND_Z + EDGE * 1.1], [R, TUCK]],
  ], { segs });

  group.add(
    mesh(centreGeo(segs, 10), F.satin || M.satin, 'case back centre'),
    mesh(merge([bevel, edges, lathe([under(r0), under(r1)], { segs })]), M.polished, 'case back bevels'),
    mesh(ring, M.brushed, 'case back ring'),
    mesh(flutes, M.polishedAO, 'case back flutes'),
  );
  return { group };
}
