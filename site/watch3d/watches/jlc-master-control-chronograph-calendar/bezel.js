// Everything above the case: the polished bezel (an upright wall and one straight slope), the ledge the crystal sits on, the plain
// satin wall inside it (rehaut) and the domed sapphire. Nothing is written on any of it.
// Marks: [R] read off the maker's front and side pictures, [P] press, [E] estimate.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { D, crystalAt } from './dims.js';

const SEGS = 360, GLASS_SEGS = 192;
// [R] kept here: the wall's foot. A small chamfer at z 3.50 to 3.55 catches a thin bright line, and under it a hairline of shadow runs
// round r 19.5 to 19.6. Side picture at 127.6 px/mm.
const FOOT_Z = 3.5, FOOT = 0.05, NECK_R = 19.3, NECK_Z = 3.15;
const BREAK = 0.03;           // [R] the crease between wall and slope, and the lip's outer edge, are broken by about this much
const FULL = 0.015;           // [E] the slope is very slightly full, so its reflections slide as it is tipped
const SEAT_R = D.crystalR + 0.02;                 // the bezel's wall round the crystal
const LEDGE_Z = crystalAt(D.crystalR).under - 0.04;   // the ledge it sits on, just clear of its underside
const GASKET = 0.09;          // [R] the dark line round the crystal's foot, front picture
const CHAMFER = [17.43, 17.3];// [R] kept here: the ledge's bright inner edge, r 17.25 to 17.43 on the front picture
const REHAUT_LOW = 3.0;       // [E] the wall runs on to here, out of sight under the dial's flange
const EDGE = { in: 0.15, down: 0.08 };            // [R] the crystal's own chamfer, side picture
// How much of the room each face of the sapphire returns. A broad dome at the kit's strength whites the dial out.
const GLASS = { top: 0.022, under: 0.008, edge: 0.12 };

/** Points from a to b, bowed outward by `sag` in the middle. */
function bow(a, b, sag, n) {
  const dr = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dr, dz);
  return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, s = 4 * sag * t * (1 - t); return [a[0] + dr * t + dz / l * s, a[1] + dz * t - dr / l * s]; });
}

export function buildBezel({ M, F, report }) {
  const group = new THREE.Group(), own = [];
  const mesh = (geo, mat, name, order = 0) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = !order; m.renderOrder = order; group.add(m); return m; };
  const R = D.bezelR, slope = (D.bezelTopZ - D.bezelLowZ) / (R - D.bezelTopR), on = (r) => [r, D.bezelLowZ + (R - r) * slope];
  const rehautR = (z) => D.rehautLowR + (z - D.flangeZ1) * (D.rehautTopR - D.rehautLowR) / (4.62 - D.flangeZ1), chamferZ = LEDGE_Z - 0.04;

  mesh(lathe([
    [[NECK_R, NECK_Z], [NECK_R, FOOT_Z]], [[NECK_R, FOOT_Z], [R - FOOT, FOOT_Z]], [[R - FOOT, FOOT_Z], [R, FOOT_Z + FOOT]],
    [[R, FOOT_Z + FOOT], [R, D.bezelLowZ - BREAK]], [[R, D.bezelLowZ - BREAK], on(R - BREAK)],
    bow(on(R - BREAK), on(D.bezelTopR + BREAK), FULL, 8), [on(D.bezelTopR + BREAK), [D.bezelTopR - BREAK, D.bezelTopZ]],
    [[D.bezelTopR - BREAK, D.bezelTopZ], [SEAT_R, D.bezelTopZ - 0.03]], [[SEAT_R, D.bezelTopZ - 0.03], [SEAT_R, LEDGE_Z]],
    [[CHAMFER[0], LEDGE_Z], [CHAMFER[1], chamferZ]],
  ], { segs: SEGS }), F.polished, 'bezel');
  mesh(lathe([[[SEAT_R - GASKET, LEDGE_Z], [CHAMFER[0], LEDGE_Z]], [[CHAMFER[1], chamferZ], [rehautR(4), 4], [rehautR(REHAUT_LOW), REHAUT_LOW]]], { segs: SEGS }), F.satin, 'rehaut');
  mesh(lathe([[[SEAT_R, LEDGE_Z], [SEAT_R - GASKET, LEDGE_Z]]], { segs: GLASS_SEGS }), F.shadow, 'crystal gasket');

  // The sapphire. Its faces are crystalAt's exactly, because the hands' room under it is reckoned from them.
  const r0 = D.crystalR - 0.01, r1 = r0 - EDGE.in, zEdge = crystalAt(r0).top - EDGE.down, n = 16;
  const top = [], under = [];
  for (let i = 0; i <= n; i++) { const r = r1 * (1 - i / n); top.push([r, crystalAt(r).top]); const q = r0 * i / n; under.push([q, crystalAt(q).under]); }
  const glass = (from, strength) => { const m = from.clone(); m.specularIntensity = strength; own.push(m); return m; };
  mesh(lathe([under], { segs: GLASS_SEGS }), glass(M.crystalInner, GLASS.under), 'crystal underside', 19);
  mesh(lathe([top], { segs: GLASS_SEGS }), glass(M.crystal, GLASS.top), 'crystal', 20);
  mesh(lathe([[[r0, crystalAt(r0).under], [r0, zEdge]], [[r0, zEdge], top[0]]], { segs: GLASS_SEGS }), glass(M.crystal, GLASS.edge), 'crystal edge', 20);

  const tris = group.children.reduce((s, m) => s + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3, 0);
  if (report) { report.bezel = { triangles: tris }; if (tris > 40000) report.warnings.push(`bezel: ${tris} triangles, over 40000`); }
  return { group, dispose() { for (const m of own) m.dispose(); } };
}
