// Case back: solid, screwed, plain. Everything below z = 0 inside D.backR, down to D.backZ at the centre.
// From the case inward: a short wall and rounded edge, a polished bevel, a wide satin ring, a steep ring of fine flutes for
// the case-back key, a satin shoulder, and a slightly domed centre brushed in circles round the axis.
// No engraving and no wording: the real back carries none.
// Built in the watch's own frame (it faces -Z); with no lettering there is nothing to mirror.
import * as THREE from '../../vendor/three.module.js';
import { TAU, lathe, faceted } from '../../kit/geo.js';
import { D } from './dims.js';

/** The back's own figures, mm. All are estimates from picture W1 except the two that dims.js fixes. */
export const BACK = {
  flutes: 138,         // counted on W1 by the spacing of the ribs along the far arc: 135 to 139 over several fits
  fluteDepth: 0.2,     // how far a valley is cut into the wall
  fluteR0: 13.2,       // the flutes' inner edge, at the top of the raised centre...
  fluteR1: 14.42,      // ...and their foot, on the bevel
  fluteZ0: -1.88,
  fluteZ1: -0.86,
  bevelR: 16.5,        // the polished bevel at the case starts here...
  bevelZ: -0.56,       // ...at this height
  centreR: 10.55,      // the brushed centre ends here
  centreZ: -2.0,       // its height at that edge; the centre domes down to D.backZ
  tuck: 0.2,           // how far the edge wall runs up into the case
};

const mesh = (geo, mat, name) => {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = true; m.receiveShadow = true;
  return m;
};
const smooth = (t) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };

/** Points from a to b bowed outward (to the right of travel) by `sag` at the middle: a polished cone given a curve. */
function bow(a, b, sag, n) {
  const dr = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dr, dz), nr = dz / l, nz = -dr / l;
  const out = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, s = sag * 4 * u * (1 - u);
    out.push([a[0] + dr * u + nr * s, a[1] + dz * u + nz * s]);
  }
  return out;
}

export function buildBack({ M, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'case back';
  const B = BACK;

  // Runs are listed from the centre outward and then up the edge wall: anticlockwise in (r, z), so they face down
  // and out.

  // The centre: a shallow dome, brushed in circles. Split into rings so the grain keeps its scale towards the middle
  // (a lathe run repeats its texture a whole number of times round its reference radius).
  const domeZ = (r) => D.backZ + (B.centreZ - D.backZ) * (r / B.centreR) ** 2;
  const rings = [0, 0.7, 1.7, 3.6, 6.6, B.centreR];
  const centre = [];
  for (let k = 0; k < rings.length - 1; k++) {
    const r0 = rings[k], r1 = rings[k + 1], run = [];
    for (let i = 0; i <= 6; i++) { const r = r0 + (r1 - r0) * i / 6; run.push([r, domeZ(r)]); }
    centre.push(lathe([run], { segs: k < 2 ? 48 : 144, rRef: Math.max(0.45, (r0 + r1) / 2) }));
  }
  centre.forEach((g, k) => group.add(mesh(g, M.brushed, `case back centre ${k + 1}`)));

  // The shoulder between the centre and the flutes: satin and bowed (W1 shows it smooth and lighter than the bevel).
  const shoulder = lathe([bow([B.centreR, B.centreZ], [B.fluteR0, B.fluteZ0], 0.05, 10)], { segs: 192 });

  // The flutes: V grooves cut into a steep wall, running out to nothing at its foot and across its top edge.
  // Two columns to a flute, one on each crest and one in each valley, and flat facets between: every flute is the
  // same and its edges are crisp.
  const wall = [
    [B.fluteR0, B.fluteZ0], [13.3, -1.835], [13.44, -1.76], [13.54, -1.66], [13.7, -1.48], [13.9, -1.26],
    [14.1, -1.05], [14.24, -0.93], [14.34, -0.88], [B.fluteR1, B.fluteZ1],
  ];
  const cut = (z) => smooth((z - B.fluteZ0) / 0.1) * smooth((B.fluteZ1 - z) / 0.1);
  const wave = (phi) => { const u = (phi * B.flutes / TAU) % 1; return 1 - Math.abs(2 * u - 1); };   // 0 on a crest, 1 in a valley
  const flutes = faceted(lathe([wall], {
    segs: B.flutes * 2,
    mod: (r, z, phi) => [r - B.fluteDepth * cut(z) * wave(phi), z],
    shade: (r, z, phi) => 1 - 0.6 * cut(z) * wave(phi),
  }));

  // Outside the flutes: a wide satin ring (smooth mid-grey on W1), then the polished bevel at the case (the thin
  // bright edge on W1), a rounded corner, and the short wall that runs up into the case.
  const edge = D.backR;
  const ring = lathe([bow([B.fluteR1, B.fluteZ1], [B.bevelR, B.bevelZ], 0.06, 12)], { segs: 256 });
  const bevel = lathe([[
    ...bow([B.bevelR, B.bevelZ], [edge - 0.18, -0.3], 0.035, 8),
    [edge - 0.07, -0.22], [edge - 0.015, -0.12], [edge, -0.02], [edge, B.tuck],
  ]], { segs: 256 });

  group.add(
    mesh(shoulder, M.satin, 'case back shoulder'),
    mesh(flutes, M.polishedAO, 'case back flutes'),
    mesh(ring, M.satin, 'case back ring'),
    mesh(bevel, M.polished, 'case back bevel'),
  );

  if (report) {
    let tris = 0;
    group.traverse((o) => { if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
    report.back = { flutes: B.flutes, triangles: tris };
    if (Math.abs(domeZ(0) - D.backZ) > 1e-9) report.warnings.push('back: the centre does not reach D.backZ');
  }
  return { group };
}
