// Case back: solid, screwed, plain. Everything below z = 0 inside D.backR, down to D.backZ at the centre.
// From the case inward: a short wall up into the case and a small polished chamfer, a wide flat flange brushed in
// circles, a short polished step down, a sloping wall cut with fine flutes for the maker's key, a narrow satin land,
// and the plateau: a ring brushed in circles round a plain, slightly domed centre.
// No engraving and no wording: the real back carries none.
// Built in the watch's own frame (it faces -Z); with no lettering there is nothing to mirror.
import * as THREE from '../../vendor/three.module.js';
import { TAU, lathe, faceted, merge } from '../../kit/geo.js';
import { D } from './dims.js';

/** The back's own figures, mm. The radii of the rings are dims.js's; these are estimates from pictures clasp-1 and back-1. */
export const BACK = {
  flangeZ: -0.35,      // the flat brushed flange
  flangeR0: 14.3,      // its inner edge, at the top of the step down to the flutes
  chamfer: 0.16,       // polished chamfer at the flange's outer edge, where it meets the case's underside
  tuck: 0.2,           // how far the edge wall runs up into the case
  fluteZ1: -0.9,       // the flutes' outer edge (D.backFluteR1) is at this height
  fluteDepth: 0.17,    // how far a valley is cut into the wall
  rise: 0.07,          // the plateau's brushed ring stands this far above the centre's lowest point, D.backZ
  centreR: 9.6,        // the plain centre ends here (measured on clasp-1 and back-1: 0.55 of the flange's radius)
  groove: 0.035,       // a fine step between the plain centre and the brushed ring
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
  const zP = D.backZ + B.rise;                 // the plateau's brushed ring
  const R0 = D.backFluteR0, R1 = D.backFluteR1, N = D.backFlutes;

  // Runs are listed from the centre outward and then up the edge wall: anticlockwise in (r, z), so they face down
  // and out.

  // The plain centre: a shallow dome, lowest at the axis (D.backZ), with a soft sheen and no grain.
  const domeZ = (r) => D.backZ + (zP + B.groove - D.backZ) * (r / B.centreR) ** 2;
  const dome = [];
  for (let i = 0; i <= 14; i++) { const r = B.centreR * i / 14; dome.push([r, domeZ(r)]); }
  const centre = lathe([dome, [[B.centreR, domeZ(B.centreR)], [B.centreR + 0.05, zP]]], { segs: 192 });
  const plain = M.polished.clone();
  plain.name = 'case back, plain centre'; plain.roughness = 0.2;

  // The plateau's ring, brushed in circles (a lathe run's grain runs round the axis). Split in two so the grain keeps
  // its scale. It is a hair conical so it does not lie in one plane with anything.
  const ring = merge([
    lathe([[[B.centreR + 0.05, zP], [10.7, zP + 0.004]]], { segs: 192 }),
    lathe([[[10.7, zP + 0.004], [D.backPlateauR, zP + 0.01]]], { segs: 192 }),
  ]);

  // The land between the plateau and the flutes: satin, a rounded corner off the plateau and a hair of rise.
  const land = lathe([[
    [D.backPlateauR, zP + 0.01], [D.backPlateauR + 0.08, zP + 0.02], [D.backPlateauR + 0.2, zP + 0.05],
    ...bow([D.backPlateauR + 0.3, zP + 0.07], [R0, zP + 0.1], 0.015, 6),
  ]], { segs: 192 });

  // The flutes: V grooves cut into the sloping wall, running out to nothing at its foot and at its top edge.
  // Two columns to a flute, one on each crest and one in each valley, and flat facets between: every flute is the
  // same and its edges are crisp.
  const zF0 = zP + 0.1, zF1 = B.fluteZ1;
  const wall = [];
  for (let i = 0; i <= 12; i++) {
    const u = i / 12;
    // a little steeper in the middle than at its two ends, as a turned wall is
    wall.push([R0 + (R1 - R0) * (u + 0.06 * Math.sin(TAU * u)), zF0 + (zF1 - zF0) * u]);
  }
  const cut = (z) => smooth((z - zF0) / 0.14) * smooth((zF1 - z) / 0.14);
  const wave = (phi) => { const u = (phi * N / TAU) % 1; return 1 - Math.abs(2 * u - 1); };   // 0 on a crest, 1 in a valley
  const flutes = faceted(lathe([wall], {
    segs: N * 2,
    mod: (r, z, phi) => [r - B.fluteDepth * cut(z) * wave(phi), z],
    shade: (r, z, phi) => 1 - 0.62 * cut(z) * wave(phi),
  }));

  // The step from the flutes up to the flange: polished and bowed, with a rounded upper corner.
  const step = lathe([[
    ...bow([R1, zF1], [B.flangeR0 - 0.12, B.flangeZ - 0.12], 0.03, 6),
    [B.flangeR0 - 0.05, B.flangeZ - 0.04], [B.flangeR0, B.flangeZ - 0.005],
  ]], { segs: 256 });

  // The flange: flat, brushed in circles. A hair conical (0.02 over its width) so its streak of light has a slope to it.
  const edge = D.backR, c = B.chamfer;
  const rMid = (B.flangeR0 + edge - c) / 2;
  const flange = merge([
    lathe([[[B.flangeR0, B.flangeZ - 0.005], [rMid, B.flangeZ + 0.005]]], { segs: 256 }),
    lathe([[[rMid, B.flangeZ + 0.005], [edge - c, B.flangeZ + 0.015]]], { segs: 256 }),
  ]);

  // The polished chamfer at the edge, a rounded corner, and the short wall that runs up into the case.
  const bevel = lathe([[
    ...bow([edge - c, B.flangeZ + 0.015], [edge - 0.03, B.flangeZ + c * 0.8], 0.02, 5),
    [edge - 0.008, B.flangeZ + c * 0.8 + 0.05], [edge, B.flangeZ + c * 0.8 + 0.12], [edge, B.tuck],
  ]], { segs: 256 });

  group.add(
    mesh(centre, plain, 'case back centre'),
    mesh(merge([ring, flange]), M.brushed, 'case back plateau ring and flange'),
    mesh(land, M.satin, 'case back land'),
    mesh(flutes, M.polishedAO, 'case back flutes'),
    mesh(merge([step, bevel]), M.polished, 'case back step and chamfer'),
  );

  if (report) {
    let tris = 0, zMin = Infinity, rMax = 0, draws = 0;
    group.traverse((o) => {
      if (!o.isMesh) return;
      draws++;
      const p = o.geometry.attributes.position;
      tris += (o.geometry.index ? o.geometry.index.count : p.count) / 3;
      for (let i = 0; i < p.count; i++) { zMin = Math.min(zMin, p.getZ(i)); rMax = Math.max(rMax, Math.hypot(p.getX(i), p.getY(i))); }
    });
    report.back = {
      flutes: N, triangles: tris, drawCalls: draws, lowest: +zMin.toFixed(3), radius: +rMax.toFixed(3),
      plateauZ: +zP.toFixed(3), flangeZ: B.flangeZ, plainCentreR: B.centreR,
    };
    const warn = (t) => report.warnings.push(`back: ${t}`);
    if (Math.abs(zMin - D.backZ) > 1e-6) warn(`its lowest point is ${zMin.toFixed(3)}, not D.backZ ${D.backZ}`);
    if (Math.abs(rMax - D.backR) > 1e-3) warn(`it reaches r ${rMax.toFixed(3)}, not D.backR ${D.backR}`);
    if (!(B.centreR < D.backPlateauR && D.backPlateauR < R0 && R1 < B.flangeR0 && B.flangeR0 < edge - c)) warn('its rings are out of order');
  }
  return { group };
}
