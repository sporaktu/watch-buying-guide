// Solid screw-down fluted Oystersteel case back for the Rolex GMT-Master II 126720VTNR ("Sprite").
// Covers everything below z = 0 inside D.backR (16.0 mm), down to D.backZ (-2.0 mm) at the flat centre.
// Profile from centre outward, matched directly to ref/back.jpg (modern 40 mm GMT-Master II caseback):
//   1. Flat straight-brushed centre disc (r = 0..D.backFlatR, z = D.backZ) — M.brushed with planar straight UVs.
//   2. Mirror-polished slightly convex conical bevel (r = D.backFlatR..D.backFluteR0) — M.polished, crisp crease at D.backFlatR.
//   3. Finely fluted 132-tooth wrench ring (r = D.backFluteR0..D.backFluteR1) — faceted V-grooves with valley AO (M.polishedAO).
//   4. Narrow polished inner cove right outside the flute roots (r = D.backFluteR1..BACK.flangeR0) — M.polishedAO.
//   5. Wide circularly brushed outer flange (r = BACK.flangeR0..BACK.rimR0) — M.brushed with circumferential lathe UVs.
//   6. Polished chamfered outer rim & seam lip (r = BACK.rimR0..D.backR), tucking 0.25 mm up into the mid-case underside.
// Plain exterior: no text and no engraving (true to the real watch).
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, gridGeo, lathe, faceted } from '../../kit/geo.js';
import { D } from './dims.js';

/** Case-back local figures, mm. Shared radii (backR, backFluteR1, backFluteR0, backFlatR) and backZ come from dims.js. */
export const BACK = {
  // NOT IN DIMS: 132 flutes [R] measured on ref/back.jpg bottom 120 deg arc (FFT 128.9, peak count 131.0; standard Rolex 132).
  flutes: 132,
  // NOT IN DIMS: V-groove radial cut depth [E] proportioned from ref/back.jpg macro (~0.37x flute pitch of 0.602 mm).
  fluteDepth: 0.22,
  // NOT IN DIMS: inner top edge height of the fluted wall at D.backFluteR0 [E] from ref/back.jpg & ref/side.jpg.
  fluteZ0: -1.32,
  // NOT IN DIMS: outer foot height of the fluted wall at D.backFluteR1 [E] from ref/back.jpg & ref/side.jpg.
  fluteZ1: -0.36,
  // NOT IN DIMS: subtle outward convex crown on the polished conical bevel [E] so reflections sweep smoothly.
  coneSag: 0.035,
  // NOT IN DIMS: narrow polished inner cove outer radius just outside the flute roots [R]/[E] from ref/back.jpg.
  flangeR0: 13.52,
  // NOT IN DIMS: height at the inner edge of the circularly brushed outer flange [E].
  flangeZ0: -0.24,
  // NOT IN DIMS: outer radius of the circularly brushed flange where the chamfered rim begins [R]/[E] from ref/back.jpg.
  rimR0: 15.80,
  // NOT IN DIMS: height at the outer edge of the circularly brushed flange before the seam bevel [E].
  rimZ0: -0.05,
  // NOT IN DIMS: subtle outward bow on the circularly brushed outer flange [E].
  flangeSag: 0.03,
  // NOT IN DIMS: straight-brushing slant off the 12-6 line seen from behind [R]/[E] (ref/back.jpg shows ~30-40 deg).
  grainDeg: 34,
  // NOT IN DIMS: vertical overlap tucked above z = 0 into the mid-case underside so no slit ever shows [E] (>= 0.2 mm).
  tuck: 0.25,
};

const mesh = (geo, mat, name) => {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

const smooth = (t) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
};

/** Points from a to b bowed to the right of travel (outward/-Z for rising r,z runs) by `sag` at the midpoint. */
function bow(a, b, sag, n) {
  const dr = b[0] - a[0], dz = b[1] - a[1], c = Math.hypot(dr, dz) || 1;
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, k = 4 * sag * t * (1 - t);
    out.push([a[0] + dr * t + (dz / c) * k, a[1] + dz * t - (dr / c) * k]);
  }
  return out;
}

/**
 * Turned surface with straight planar brushing across the face (U runs along `grain` angle in XY).
 * Used for the flat brushed centre disc so the grain runs straight without pinching at the pole.
 */
function brushedFlatTurn(run, segs, grain) {
  const cu = Math.cos(grain), su = Math.sin(grain);
  return gridGeo(run.length, segs, (i, j, o) => {
    const phi = TAU * j / segs;
    o[0] = run[i][0] * Math.cos(phi);
    o[1] = run[i][0] * Math.sin(phi);
    o[2] = run[i][1];
  }, (i, j, o) => {
    const phi = TAU * j / segs;
    const x = run[i][0] * Math.cos(phi), y = run[i][0] * Math.sin(phi);
    o[0] = (x * cu + y * su) / BRUSH_TILE;
    o[1] = (y * cu - x * su) / BRUSH_TILE;
  }, { closedJ: true, flip: true });
}

export function buildBack({ M, finish, renderer, frozen, report }) {
  const B = BACK;
  const group = new THREE.Group();
  group.name = 'back';

  // Straight brushing angle on the flat centre disc in the watch frame.
  const grain = (90 + B.grainDeg) * DEG;

  const lin = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => [
    a[0] + (b[0] - a[0]) * (i / n),
    a[1] + (b[1] - a[1]) * (i / n),
  ]);

  // 1. Flat straight-brushed centre disc (r = 0..D.backFlatR, z = D.backZ).
  const centre = brushedFlatTurn(lin([0, D.backZ], [D.backFlatR, D.backZ], 6), 192, grain);

  // 2. Mirror-polished slightly convex conical bevel (r = D.backFlatR..D.backFluteR0),
  //    separated from `centre` so the transition at D.backFlatR is a razor-crisp machined crease,
  //    and finishing with a tiny bright lip at the inner edge of the flutes.
  const conePts = bow([D.backFlatR, D.backZ], [D.backFluteR0 - 0.04, B.fluteZ0 - 0.02], B.coneSag, 9);
  conePts.push([D.backFluteR0, B.fluteZ0]);
  const cone = lathe([conePts], { segs: 216 });

  // 3. Finely fluted 132-tooth wrench ring (r = D.backFluteR0..D.backFluteR1, z = fluteZ0..fluteZ1).
  //    Clustered rows near both ends keep the V-grooves full depth across ~80% of the wall while
  //    sealing watertight at both rims. Two columns per flute (crest & valley) + faceted normals
  //    give crisp triangular teeth with darkened valleys via vertex-colour AO.
  const wallT = [0, 0.04, 0.10, 0.24, 0.50, 0.76, 0.90, 0.96, 1];
  const wall = wallT.map((t) => [
    D.backFluteR0 + (D.backFluteR1 - D.backFluteR0) * t,
    B.fluteZ0 + (B.fluteZ1 - B.fluteZ0) * t,
  ]);
  const cut = (z) => smooth((z - B.fluteZ0) / 0.09) * smooth((B.fluteZ1 - z) / 0.09);
  const wave = (phi) => {
    const u = (((phi * B.flutes / TAU) % 1) + 1) % 1;
    return 1 - Math.abs(2 * u - 1); // 0 on crest, 1 in valley
  };
  const flutes = faceted(lathe([wall], {
    segs: B.flutes * 2,
    mod: (r, z, phi) => [r - B.fluteDepth * cut(z) * wave(phi), z],
    shade: (r, z, phi) => {
      const rootAO = 1 - 0.28 * smooth((z - (B.fluteZ1 - 0.14)) / 0.14);
      return (1 - 0.72 * cut(z) * wave(phi)) * rootAO;
    },
  }));

  // 4. Narrow polished inner cove immediately outside the flute roots (r = D.backFluteR1..BACK.flangeR0),
  //    darkened right at the flute foot crease and rising to a bright polished shoulder.
  const covePts = bow([D.backFluteR1, B.fluteZ1], [B.flangeR0, B.flangeZ0], -0.025, 4);
  const cove = lathe([covePts], {
    segs: 216,
    shade: (_r, _z, _phi, t) => 0.62 + 0.38 * smooth(t / 0.45),
  });

  // 5. Wide circularly brushed outer flange (r = BACK.flangeR0..BACK.rimR0), matching the fine concentric
  //    brushed ring on ref/back.jpg. lathe() maps U circumferentially around phi, giving true circular grain.
  const flangePts = bow([B.flangeR0, B.flangeZ0], [B.rimR0, B.rimZ0], B.flangeSag, 10);
  const flange = lathe([flangePts], { segs: 216, tile: BRUSH_TILE * 0.85 });

  // 6. Polished chamfered outer rim & vertical tuck wall up into the mid-case underside (z = +B.tuck).
  //    Subtle AO in the recessed parting bevel makes the caseback-to-case seam read crisply.
  const edge = D.backR;
  const rimPts = [
    [B.rimR0, B.rimZ0],
    [edge - 0.11, -0.025],
    [edge - 0.04, 0.0],
    [edge - 0.01, 0.04],
    [edge, 0.10],
    [edge, B.tuck],
  ];
  const rim = lathe([rimPts], {
    segs: 216,
    shade: (_r, z) => (z < 0.01 ? 0.58 + 0.42 * smooth((-0.01 - z) / 0.04) : 0.45),
  });

  group.add(
    mesh(centre, M.brushed, 'case back centre'),
    mesh(cone, M.polished, 'case back cone'),
    mesh(flutes, M.polishedAO, 'case back flutes'),
    mesh(cove, M.polishedAO, 'case back inner cove'),
    mesh(flange, M.brushed, 'case back outer flange'),
    mesh(rim, M.polishedAO, 'case back outer rim'),
  );

  if (report) {
    let triangles = 0;
    group.traverse((o) => {
      if (o.isMesh) {
        triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
      }
    });
    const flutePitch = Math.round((TAU * (D.backFluteR0 + D.backFluteR1) / 2 / B.flutes) * 1e3) / 1e3;
    report.back = { flutes: B.flutes, flutePitch, grainDeg: B.grainDeg, triangles };

    if (!(B.fluteZ0 > D.backZ && B.fluteZ1 < 0 && B.fluteZ0 < B.fluteZ1)) {
      report.warnings.push('back: flute heights do not lie cleanly between backZ and 0');
    }
    if (!(D.backFlatR < D.backFluteR0 && D.backFluteR0 < D.backFluteR1 && D.backFluteR1 < B.flangeR0 && B.flangeR0 < B.rimR0 && B.rimR0 < D.backR)) {
      report.warnings.push('back: radial zones are out of order');
    }
    if (!(B.tuck >= 0.2)) {
      report.warnings.push('back: outer lip tuck into mid-case is under 0.2 mm');
    }
    if (triangles > 35000) {
      report.warnings.push(`back: triangle count ${triangles} exceeds 35,000 budget`);
    }
  }

  void finish; void renderer; void frozen;
  return { group };
}
