// Case back of the Oyster Perpetual 41: solid, screw-down, Oystersteel, plain. No sapphire window, no movement, and no
// engraving: a Rolex Oyster Perpetual back carries only the ring of fine flutes the case-back key grips. Nothing to
// letter, so nothing is built facing +Z; the whole part faces -Z in the watch's own frame (nothing can be mirrored).
// From the centre out: brushed flat centre, satin bevel, ring of fine flutes, polished slope and rim running up into the case.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, gridGeo, lathe, faceted } from '../../kit/geo.js';
import { D } from './dims.js';

const BACK = {
  flutes: 120,        // [E] no picture of this back; about 0.75 mm pitch at mid-ring (r 13.7)
  fluteDepth: 0.12,   // [E] how far a valley is cut into the ring
  fluteZ1: -0.45,     // NOT IN DIMS: height of the flutes' outer foot at D.backFluteR1 (estimate, no picture)
  fluteZ0: -1.25,     // NOT IN DIMS: height of their inner edge at D.backFluteR0 (estimate, no picture)
  grainDeg: 8,        // [E] slant of the brushing off the 12-6 line
  tuck: 0.3,          // how far the rim wall runs up into the case (needs >= 0.2)
};

const smooth = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
const rows = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);

/** A turned surface brushed straight across (UVs are the plan view), so the grain does not follow the circles. */
function brushedTurn(run, segs, grain) {
  const c = Math.cos(grain), s = Math.sin(grain);
  return gridGeo(run.length, segs, (i, j, o) => {
    const p = TAU * j / segs; o[0] = run[i][0] * Math.cos(p); o[1] = run[i][0] * Math.sin(p); o[2] = run[i][1];
  }, (i, j, o) => {
    const p = TAU * j / segs, x = run[i][0] * Math.cos(p), y = run[i][0] * Math.sin(p);
    o[0] = (x * c + y * s) / BRUSH_TILE; o[1] = (y * c - x * s) / BRUSH_TILE;
  }, { closedJ: true, flip: true });
}

const mesh = (geo, mat, name) => {
  const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = true; m.receiveShadow = true; return m;
};

export async function buildBack({ M, report }) {
  const B = BACK;
  const group = new THREE.Group();
  group.name = 'back';
  const grain = (90 + B.grainDeg) * DEG;

  const centre = brushedTurn(rows([0, D.backZ], [D.backFlatR, D.backZ], 6), 160, grain);
  // The bevelled step down from the flat centre to the flutes: satin, a different tone from the brushed centre.
  const bevel = brushedTurn(rows([D.backFlatR, D.backZ], [D.backFluteR0, B.fluteZ0], 4), 160, grain);

  // The flutes: V grooves in a steep ring, fading to nothing at both edges; two columns a flute, flat facets.
  const wall = rows([D.backFluteR0, B.fluteZ0], [D.backFluteR1, B.fluteZ1], 8);
  const cut = (z) => smooth((z - B.fluteZ0) / 0.12) * smooth((B.fluteZ1 - z) / 0.12);
  const wave = (phi) => { const u = (((phi * B.flutes / TAU) % 1) + 1) % 1; return 1 - Math.abs(2 * u - 1); };
  const flutes = faceted(lathe([wall], {
    segs: B.flutes * 2,
    mod: (r, z, phi) => [r - B.fluteDepth * cut(z) * wave(phi), z],
    shade: (r, z, phi) => 1 - 0.55 * cut(z) * wave(phi),
  }));

  // Polished slope out to the rim, a rounded corner, and the wall running up inside the case (flank r 20.5 is outside).
  const e = D.backR, n = 10;
  const slope = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    slope.push([D.backFluteR1 + (e - 0.2 - D.backFluteR1) * t, B.fluteZ1 + (-0.05 - B.fluteZ1) * t + 0.03 * Math.sin(Math.PI * t)]);
  }
  slope.push([e - 0.1, -0.02], [e - 0.03, 0.04], [e, 0.12], [e, B.tuck]);
  const rim = lathe([slope], { segs: 240 });

  group.add(
    mesh(centre, M.brushed, 'case back centre'),
    mesh(bevel, M.satin, 'case back bevel'),
    mesh(flutes, M.polishedAO, 'case back flutes'),
    mesh(rim, M.polished, 'case back rim'),
  );

  if (report) {
    let tri = 0;
    group.traverse((o) => { if (o.isMesh) tri += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
    report.back = { flutes: B.flutes, triangles: tri, drawCalls: 4 };
  }
  return { group };
}
