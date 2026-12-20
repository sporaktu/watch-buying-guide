// Case back: solid screw-down Oystersteel case back for Rolex Oyster Perpetual 41 (ref. 124300-0005).
// Completely blank and unadorned (zero text, zero engraving). Everything below z = 0 inside D.backR,
// down to D.backZ at the centre.
// From the centre outward (matched to ablogtowatch_op_caseback_crown.jpg, fratello_rolex_caseback.jpg,
// bucherer_124300_0005_material.png and crop_back_flutes.png):
//   1. Flat straight-brushed centre disc (M.brushed, 0 -> D.backFlatR)
//   2. Bright mirror-polished bevel cone (M.polished, D.backFlatR -> D.backFluteR0)
//   3. Crisp ring of 144 fine wrench flutes (M.polishedAO, faceted ridges, D.backFluteR0 -> D.backFluteR1)
//   4. Slightly bowed circular-satin outer slope with rounded lip tucked 0.2 mm into the mid-case (M.satin)
// Built in the watch's own frame (faces -Z); no lettering so nothing to mirror.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, gridGeo, lathe, faceted } from '../../kit/geo.js';
import { D } from './dims.js';

/** The back's own figures, mm. Radii, flute count and depth come from dims.js. */
export const BACK = {
  flutes: D.backFlutes, // 144 [R] from back_flutes_ruler.png
  fluteDepth: 0.15,     // [E] radial valley depth cut into fluted wall (~1/4 of 0.615 mm pitch)
  fluteZ0: -1.25,       // [E] height of flutes' top edge at D.backFluteR0 (proportioned on bucherer side)
  fluteZ1: -0.45,       // [E] height of flutes' foot at D.backFluteR1 (proportioned on bucherer side)
  slopeSag: 0.035,      // [E] slight outward bow on outer satin slope
  grainDeg: 14,         // [E] slight slant of straight centre brushing (seen from behind, cf. fratello_rolex_caseback.jpg)
  tuck: 0.2,            // [E] edge wall runs 0.2 mm up into mid-case underside so no slit ever shows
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

/** Linearly subdivide segment a -> b into n steps (n + 1 points). */
const rows = (a, b, n) => Array.from(
  { length: n + 1 },
  (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n],
);

/**
 * A turned surface brushed straight across rather than round the axis: its UVs are projected from below,
 * rotated so U (the grain direction) runs along `grain`.
 */
function brushedTurn(run, segs, grain) {
  const cu = Math.cos(grain), su = Math.sin(grain);
  return gridGeo(run.length, segs, (i, j, o) => {
    const phi = TAU * j / segs;
    o[0] = run[i][0] * Math.cos(phi);
    o[1] = run[i][0] * Math.sin(phi);
    o[2] = run[i][1];
  }, (i, j, o) => {
    const phi = TAU * j / segs;
    const x = run[i][0] * Math.cos(phi);
    const y = run[i][0] * Math.sin(phi);
    o[0] = (x * cu + y * su) / BRUSH_TILE;
    o[1] = (y * cu - x * su) / BRUSH_TILE;
  }, { closedJ: true, flip: true });
}

export function buildBack({ M, renderer, frozen, report }) {
  const B = BACK;
  const group = new THREE.Group();
  group.name = 'back';

  // Seen from behind (-Z), 3 o'clock is on the left, so mirror the measured brushing slant into watch space.
  const grain = (90 + B.grainDeg) * DEG;

  // 1. Flat straight-brushed centre disc.
  const centre = brushedTurn(rows([0, D.backZ], [D.backFlatR, D.backZ], 6), 192, grain);

  // 2. Mirror-polished bevel cone between flat centre and fluted wrench ring (separate run for crisp crease).
  const cone = lathe([rows([D.backFlatR, D.backZ], [D.backFluteR0, B.fluteZ0], 4)], { segs: 288 });

  // 3. 144 fine wrench flutes: crisp V-grooves fading smoothly at top and foot of the fluted wall.
  //    Two columns per flute (one crest, one valley) with flat facets and dark valley AO shading.
  const wall = rows([D.backFluteR0, B.fluteZ0], [D.backFluteR1, B.fluteZ1], 10);
  const cut = (z) => smooth((z - B.fluteZ0) / 0.10) * smooth((B.fluteZ1 - z) / 0.10);
  const wave = (phi) => {
    const u = (((phi * B.flutes / TAU) % 1) + 1) % 1;
    return 1 - Math.abs(2 * u - 1); // 0 on a crest, 1 in a valley
  };
  const flutes = faceted(lathe([wall], {
    segs: B.flutes * 2,
    mod: (r, z, phi) => [r - B.fluteDepth * cut(z) * wave(phi), z],
    shade: (r, z, phi) => 1 - 0.62 * cut(z) * wave(phi),
  }));

  // 4. Slightly bowed circular-satin outer slope rising to the mid-case underside, with a small lip
  //    and short vertical wall tucked 0.2 mm inside z = 0 so no gap ever shows.
  //    lathe() assigns U circumferentially and V radially, giving fine circular brushing along the lip.
  const edge = D.backR;
  const slope = lathe([[
    ...bow([D.backFluteR1, B.fluteZ1], [edge - 0.15, -0.04], B.slopeSag, 14),
    [edge - 0.06, -0.015],
    [edge - 0.015, 0.03],
    [edge, 0.09],
    [edge, B.tuck],
  ]], { segs: 288 });

  group.add(
    mesh(centre, M.brushed, 'case back centre'),
    mesh(cone, M.polished, 'case back cone'),
    mesh(flutes, M.polishedAO, 'case back flutes'),
    mesh(slope, M.satin, 'case back slope'),
  );

  if (report) {
    let triangles = 0;
    group.traverse((o) => {
      if (o.isMesh) {
        triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
      }
    });
    const flutePitch = Math.round(TAU * (D.backFluteR0 + D.backFluteR1) / 2 / B.flutes * 1e3) / 1e3;
    report.back = {
      flutes: B.flutes,
      flutePitch,
      fluteDepth: B.fluteDepth,
      grainDeg: B.grainDeg,
      tuck: B.tuck,
      triangles,
    };
    if (!(B.fluteZ0 > D.backZ && B.fluteZ1 < 0)) {
      report.warnings.push('back: the flutes do not lie between the centre and the case');
    }
    if (!(D.backFluteR0 < D.backFluteR1 && D.backFluteR1 < D.backR)) {
      report.warnings.push('back: fluted ring radii are out of order');
    }
    if (B.tuck < 0.2) {
      report.warnings.push(`back: outer wall tuck (${B.tuck} mm) is under 0.2 mm`);
    }
    if (triangles > 45000) {
      report.warnings.push(`back: triangle count ${triangles} exceeds 45000 budget`);
    }
  }

  void renderer;
  void frozen;
  return { group };
}
