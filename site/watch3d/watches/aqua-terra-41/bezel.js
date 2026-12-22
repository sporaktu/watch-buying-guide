// Everything above the case top: the smooth polished bezel, the gasket line inside it, and the domed sapphire crystal.
//
// The bezel is one closed turned section, read off the front picture (radii) and the side views (heights): a tucked foot,
// a short upright wall to bezelEdgeZ, one broad and slightly hollow-free cone up to the lip, a small roll, a narrow flat
// lip, and the inner wall beside the crystal. The cone is a hair convex (BELLY), so a reflection slides over it as the
// watch turns instead of flashing on and off as a whole.
//
// A STATED TRICK: the bezel mirrors a room of its own, not the kit's studio, whose dim walls turn so wide a mirror into
// one grey band. The room is the maker's light table: bright above and to the left, white round the sides with a dark flag
// at 1 to 3 o'clock and another low on the left, where the front picture's bezel is black; black behind.
import * as THREE from '../../vendor/three.module.js';
import { DEG, gridGeo, lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';
import { makeRoom, soft } from './finish.js';

const SEGS = 288, TAU = Math.PI * 2;
const BELLY = 0.05;          // [E] how far the slope's middle stands out from a straight cone
const ROLL = 0.16;           // [R] the bright line at the slope's inner end
const FOOT_ROUND = 0.12;     // [E] edge radius where the wall meets the slope

function roomLight(x, y, z) {
  const round = Math.atan2(y, x) / DEG;                 // from 3 o'clock toward 12
  let v = 0.78 + 0.42 * soft(-0.5, 0.9, -0.35 * x + 0.62 * y + 0.55 * z);
  const band = (from, to, edge) => soft(from - edge, from + edge, round) * (1 - soft(to - edge, to + edge, round));
  const wide = soft(0.2, 0.34, Math.hypot(x, y));                   // only what the slope mirrors, not the lip
  v *= 1 - 0.95 * wide * band(9, 43, 2);                // the dark flag, at 1 to 3 o'clock, as in the front picture
  v *= 1 - 0.95 * wide * band(-156, -135, 2);           // its fellow, low on the left
  v *= 1 - 0.3 * wide * band(-62, -34, 10);             // and a soft grey one at the lower right
  return v * (1 - 0.96 * soft(0.25, 0.55, -z));
}

/** Rows [r, z, nr, nz] of the outer skin, foot to lip, each with its own exact normal. */
function skin() {
  const rows = [], r0 = D.bezelR, z0 = D.bezelEdgeZ, r1 = D.bezelLipR, z1 = D.bezelTop;
  const l = Math.hypot(r0 - r1, z1 - z0), nr = (z1 - z0) / l, nz = (r0 - r1) / l, lean = Math.atan2(nr, nz);
  rows.push([D.bezelBaseR, D.bezelZ0, 0.6, -0.8], [r0 - 0.06, D.bezelZ0 + 0.22, 0.95, -0.3], [r0, D.bezelZ0 + 0.45, 1, 0], [r0, z0 - FOOT_ROUND, 1, 0]);
  const cone = (t) => { const b = BELLY * 4 * t * (1 - t), a = lean + 4 * BELLY / l * (1 - 2 * t); return [r0 + (r1 - r0) * t + nr * b, z0 + (z1 - z0) * t + nz * b, Math.sin(a), Math.cos(a)]; };
  const t0 = FOOT_ROUND / l, t1 = 1 - ROLL / l, from = Math.PI / 2, a0 = Math.atan2(cone(t0)[2], cone(t0)[3]);
  const bend = (p, q, a, b, n) => {                    // a small round between two points, from normal angle a to b
    const mid = [p, q];
    for (let i = 1; i < n; i++) { const t = i / n, s = a + (b - a) * t, k = Math.sin(Math.PI * t) * 0.018; rows.push([mid[0][0] + (mid[1][0] - mid[0][0]) * t + Math.sin(s) * k, mid[0][1] + (mid[1][1] - mid[0][1]) * t + Math.cos(s) * k, Math.sin(s), Math.cos(s)]); }
  };
  bend([r0, z0 - FOOT_ROUND], cone(t0), from, a0, 6);
  for (let i = 0; i <= 20; i++) rows.push(cone(t0 + (t1 - t0) * i / 20));
  const end = cone(t1), a1 = Math.atan2(end[2], end[3]);
  bend(end, [r1 - 0.06, z1], a1, 0, 8);
  rows.push([r1 - 0.06, z1, 0, 1], [D.bezelInnerR + 0.05, z1, 0, 1], [D.bezelInnerR + 0.015, z1 - 0.02, -0.7, 0.7], [D.bezelInnerR, z1 - 0.06, -1, 0]);
  return rows;
}

function turned(rows) {
  const g = gridGeo(rows.length, SEGS, (i, j, o) => {
    const a = TAU * j / SEGS; o[0] = rows[i][0] * Math.cos(a); o[1] = rows[i][0] * Math.sin(a); o[2] = rows[i][1];
  }, (i, j, o) => { o[0] = j / SEGS; o[1] = i / (rows.length - 1); }, { closedJ: true, flip: true });
  const N = g.attributes.normal;
  rows.forEach(([, , nr, nz], i) => { const l = Math.hypot(nr, nz); for (let j = 0; j <= SEGS; j++) { const a = TAU * j / SEGS; N.setXYZ(i * (SEGS + 1) + j, nr / l * Math.cos(a), nr / l * Math.sin(a), nz / l); } });
  return g;
}

function crystal(M, F) {
  const R = D.glassR, E = D.glassEdgeTop, c = 0.22, T = D.glassTop, U = D.glassUnder, V = D.glassUnderTop;
  // a shallow box: an upright edge, a chamfer, then one sphere from the chamfer to the apex, and a sphere underneath
  const cap = (r, z0, z1, n) => { const s = z1 - z0, q = (r * r + s * s) / (2 * s), out = []; for (let i = 0; i <= n; i++) { const x = r * (1 - i / n); out.push([x, z1 - q + Math.sqrt(q * q - x * x)]); } return out; };
  const face = M.crystal.clone(), inner = M.crystalInner.clone();
  face.specularIntensity = 0.034; inner.specularIntensity = 0.008;   // coated on both sides [M]: it throws little back
  const shell = lathe([[[R, U], [R, E - c]], [[R, E - c], [R - c, E]], cap(R - c, E, T, 40)], { segs: 224 });
  const under = lathe([cap(R - 0.1, U, V, 24).reverse()], { segs: 160 });
  // the polished chamfer of the sapphire: a thin pale ring, the one place where the glass shows itself
  const rim = new THREE.Mesh(lathe([[[R - 0.01, E - c], [R - c, E - 0.01]]], { segs: 224 }), F.glassEdge);
  const g = new THREE.Group();
  g.name = 'crystal';
  const add = (m, name, order) => { m.name = name; m.renderOrder = order; g.add(m); };
  add(rim, 'crystal edge', 18);
  add(new THREE.Mesh(under, inner), 'crystal underside', 19);
  add(new THREE.Mesh(shell, face), 'crystal', 20);
  return g;
}

export function buildBezel({ M, F, renderer }) {
  const group = new THREE.Group(), room = makeRoom(renderer, roomLight);
  const steel = F.mirror.clone();
  steel.name = 'bezel'; steel.envMap = room.texture; steel.envMapIntensity = 1;
  const ring = new THREE.Mesh(turned(skin()), steel);
  ring.name = 'bezel'; ring.castShadow = ring.receiveShadow = true;
  // out of sight: the inner wall, and a skirt that closes the shadow line between bezel and case
  const wall = new THREE.Mesh(merge([
    lathe([[[D.bezelInnerR, D.bezelTop - 0.06], [D.bezelInnerR, D.bezelZ0], [D.bezelBaseR, D.bezelZ0]]], { segs: 160 }),
    lathe([[[D.bezelBaseR - 0.1, D.caseTop - 0.25], [D.bezelBaseR - 0.1, D.bezelZ0 + 0.03]]], { segs: 160 }),
  ]), M.dark);
  wall.name = 'bezel wall';
  const gasket = new THREE.Mesh(lathe([[[D.bezelInnerR + 0.01, D.bezelTop - 0.1], [D.glassR - 0.02, D.bezelTop - 0.1]]], { segs: 224 }), M.gasket);
  gasket.name = 'gasket';
  group.add(ring, wall, gasket, crystal(M, F));
  return { group, dispose: () => room.dispose() };
}
