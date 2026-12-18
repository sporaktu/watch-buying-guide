// Case back: solid, screwed down, plain. Everything below z = 0 inside D.backR, down to D.backZ at the centre.
// From the case inward: a short wall tucked up into the case, a polished slope, a steep ring of fine flutes for the
// case-back key, a brushed cone and a flat brushed centre. No engraving and no wording: the real back carries none.
// Built in the watch's own frame (it faces -Z); with no lettering there is nothing to mirror.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, gridGeo, lathe, faceted } from '../../kit/geo.js';
import { D } from './dims.js';

/** The back's own figures, mm. The radii and the depth come from dims.js; the rest are this file's. */
export const BACK = {
  // Counted on back-2.jpg by the pitch of the flutes along the far half of the ring, the only half the photograph
  // resolves: 142 a turn at the far side falling to about 123 at the sides, which a tilted ring of 132 gives.
  // Fair range 128 to 138.
  flutes: 132,
  fluteDepth: 0.14,    // how far a valley is cut into the wall (estimate)
  fluteZ1: -0.45,      // height of the flutes' foot, at D.backFluteR1 (estimate)
  fluteZ0: -1.25,      // height of their top edge, at D.backFluteR0 (estimate)
  slopeSag: 0.04,      // the polished slope bows outward by this much (estimate)
  grainDeg: 12,        // the brushing's slant off the 12-6 line, seen from behind, turning towards the crown at 6 (estimate from back-2.jpg, 10 to 15)
  tuck: 0.2,           // how far the edge wall runs up into the case
};

const mesh = (geo, mat, name) => {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = true; m.receiveShadow = true;
  return m;
};
const smooth = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };

/** Points from a to b bowed to the right of travel by `sag` at the middle, both ends included. */
function bow(a, b, sag, n) {
  const dr = b[0] - a[0], dz = b[1] - a[1], c = Math.hypot(dr, dz);
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, k = 4 * sag * t * (1 - t);
    out.push([a[0] + dr * t + (dz / c) * k, a[1] + dz * t - (dr / c) * k]);
  }
  return out;
}

/**
 * A turned surface brushed straight across, not round the axis: its UVs are the surface seen from below, turned so U
 * (the grain) lies along the brushing. Several of these share one projection, so the grain runs on across them.
 */
function brushedTurn(run, segs, grain) {
  const cu = Math.cos(grain), su = Math.sin(grain);
  return gridGeo(run.length, segs, (i, j, o) => {
    const phi = TAU * j / segs;
    o[0] = run[i][0] * Math.cos(phi); o[1] = run[i][0] * Math.sin(phi); o[2] = run[i][1];
  }, (i, j, o) => {
    const phi = TAU * j / segs, x = run[i][0] * Math.cos(phi), y = run[i][0] * Math.sin(phi);
    o[0] = (x * cu + y * su) / BRUSH_TILE; o[1] = (y * cu - x * su) / BRUSH_TILE;
  }, { closedJ: true, flip: true });
}

export function buildBack({ M, renderer, frozen, report }) {
  const B = BACK;
  const group = new THREE.Group();
  group.name = 'back';

  // The grain's direction in the watch's frame. Seen from behind, 3 o'clock is on the left, so a slant measured on
  // the photograph is mirrored here.
  const grain = (90 + B.grainDeg) * DEG;

  // The flat centre and the cone: brushed straight, one projection. Each is its own surface, so the edge between
  // them is a crease, as on the real back.
  const rows = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
  const centre = brushedTurn(rows([0, D.backZ], [D.backFlatR, D.backZ], 6), 192, grain);
  const cone = brushedTurn(rows([D.backFlatR, D.backZ], [D.backFluteR0, B.fluteZ0], 4), 192, grain);

  // The flutes: V grooves cut into a steep wall, running out to nothing at its foot and at its top edge.
  // Two columns to a flute, one on each crest and one in each valley, and flat facets between: every flute is the
  // same and its edges are crisp.
  const wall = rows([D.backFluteR0, B.fluteZ0], [D.backFluteR1, B.fluteZ1], 10);
  const cut = (z) => smooth((z - B.fluteZ0) / 0.12) * smooth((B.fluteZ1 - z) / 0.12);
  const wave = (phi) => { const u = (((phi * B.flutes / TAU) % 1) + 1) % 1; return 1 - Math.abs(2 * u - 1); };   // 0 on a crest, 1 in a valley
  const flutes = faceted(lathe([wall], {
    segs: B.flutes * 2,
    mod: (r, z, phi) => [r - B.fluteDepth * cut(z) * wave(phi), z],
    shade: (r, z, phi) => 1 - 0.6 * cut(z) * wave(phi),
  }));

  // The polished slope out to the case, a rounded corner, and the short wall that runs up into the case.
  const edge = D.backR;
  const slope = lathe([[
    ...bow([D.backFluteR1, B.fluteZ1], [edge - 0.16, -0.04], B.slopeSag, 14),
    [edge - 0.07, -0.015], [edge - 0.02, 0.03], [edge, 0.09], [edge, B.tuck],
  ]], { segs: 288 });

  group.add(
    mesh(centre, M.brushed, 'case back centre'),
    mesh(cone, M.brushed, 'case back cone'),
    mesh(flutes, M.polishedAO, 'case back flutes'),
    mesh(slope, M.polished, 'case back slope'),
  );

  if (report) {
    let triangles = 0;
    group.traverse((o) => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
    report.back = { flutes: B.flutes, flutePitch: Math.round(TAU * (D.backFluteR0 + D.backFluteR1) / 2 / B.flutes * 1e3) / 1e3, grainDeg: B.grainDeg, triangles };
    if (!(B.fluteZ0 > D.backZ && B.fluteZ1 < 0)) report.warnings.push('back: the flutes do not lie between the centre and the case');
  }
  void renderer; void frozen;
  return { group };
}
