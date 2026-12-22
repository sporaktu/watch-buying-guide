// The case back: a polished step, a brushed ring that rises like a very flat cone toward the glass, with its engraving, a
// polished lip, the sapphire, and the dark wall down to the movement (movement.js builds what is behind the glass).
//
// Everything is built facing +Z in a group turned half round about Y, so nothing is mirrored: there x runs to the right as
// seen from behind, y is 12 o'clock and z is minus the watch's own.
//
// The engraving was measured on B with the ring itself laid flat: an ellipse fitted to its inner edge, and the words' feet
// and tops brought to one radius each. (back-flat.png is laid flat on the movement, 3 mm deeper, so the ring is shifted there.)
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe } from '../../kit/geo.js';
import { D } from './dims.js';
import { arcLines } from './letters.js';

// NOT IN DIMS: the ring is not flat. On S the camera looks along the back (the glass is a sliver) and still sees the ring
// 1.7 mm wide, so it slopes by about 29 degrees; the polished step under the flank is only half a millimetre high there.
const RING_OUT = [D.backR, 0.55], RING_IN = [16.3, 2.1];
const LIP_TOP = -D.backZ, GLASS_R = 15.55;   // NOT IN DIMS: the pale lip covers r 15.5 to 16.1 on B; the glass shows inside it
const FLOOR = -1.6;                          // the ledge behind the movement's edge

const ringZ = (r) => RING_OUT[1] + (RING_OUT[0] - r) / (RING_OUT[0] - RING_IN[0]) * (RING_IN[1] - RING_OUT[1]);
const LEAN = Math.atan2(RING_IN[1] - RING_OUT[1], RING_OUT[0] - RING_IN[0]);

// ---- the engraving, all [R] B
const MID = 17.8, HIGH = 1.62, HALF = 0.14;  // the middle of the letters, their height (feet at r 17.0, tops at 18.6), half a stroke with its dark edge
const WIDE = 2.15;                           // the cap height whose letters are as wide as these
const WORDS = [['DECA', 318.3, 338.2], ['FLUX', 342.8, 361.8], ['DF0224', 13.5, 44], ['10ATM', 56.7, 81.5], ['HORAGE', 94.7, 127.5], ['CHRONOMETER', 139.2, 195], ['CERTIFIED', 200, 234.7]];   // clock angles of the first and last edge
const ARROW = { tail: 249.9, neck: 243, tip: 238.4, shaft: 0.26, head: 0.7 };

/** Cut a stroke where it turns sharply: a round cutter leaves a round end on each piece. */
function pieces(stroke) {
  const p = stroke.closed ? [...stroke, stroke[0]] : stroke, out = [[p[0]]];
  for (let i = 1; i < p.length; i++) {
    out[out.length - 1].push(p[i]);
    if (i === p.length - 1) break;
    const a = Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]), b = Math.atan2(p[i + 1][1] - p[i][1], p[i + 1][0] - p[i][0]);
    if (Math.cos(a - b) < 0.8) out.push([p[i]]);
  }
  return out;
}

/**
 * Collects grooves: strips a hair proud of the ring whose normals lean inward at the edges, as a milled groove's walls do. The
 * floor is pale and the walls dark, as on B, so a word reads both where the ring is bright and where it is dark. A STATED TRICK.
 */
function grooves() {
  const P = [], N = [], C = [], idx = [];
  const WALL = [0, 0.32, 0.5];                 // how far in from the edge the columns lie, in half strokes: dark to the second, pale from the third
  const sl = Math.sin(LEAN), cl = Math.cos(LEAN);
  /**
   * rows: [x, y, half width, direction, how far past its end the row lies]; places are on the flat plan of the ring. The middle
   * of a groove stands higher than its edges, so where two strokes cross the deeper part of either shows, as it would in steel.
   */
  return {
    strip(rows) {
      const base = P.length / 3, n = 2 * WALL.length + 1;
      for (const [x, y, half, dir, past] of rows) for (let q = 0; q < n; q++) {
        const side = q - WALL.length, c = side && Math.sign(side) * Math.max(0, 1 - WALL[WALL.length - Math.abs(side)] * (past ? 1 : HALF / half));
        const u = -Math.sin(dir), v = Math.cos(dir), px = x + u * c * half, py = y + v * c * half, r = Math.hypot(px, py), s = px / r, k = py / r;
        // from the point toward the stroke's middle line, as a share of its half width
        const dx = -(u * c * half + Math.cos(dir) * past) / HALF, dy = -(v * c * half + Math.sin(dir) * past) / HALF, far = past ? Math.hypot(dx, dy) : Math.max(0, 1 - half * (1 - Math.abs(c)) / HALF), wall = 1.4 * far ** 4, lift = 0.01 + 0.02 * (1 - Math.min(1, far) ** 2);
        const l = Math.hypot(dx, dy) || 1, tx = dx / l * wall, ty = dy / l * wall, m = Math.hypot(wall, 1);
        P.push(px + s * sl * lift, py + k * sl * lift, ringZ(r) + cl * lift);
        N.push((s * sl + tx) / m, (k * sl + ty) / m, cl / m);
        C.push(...Array(3).fill(1 - 0.94 * Math.min(1, Math.max(0, (far - 0.5) / 0.18))));
      }
      for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = base + i * n + j, b = a + n; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      for (const [name, list, size] of [['position', P, 3], ['normal', N, 3], ['color', C, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
      g.setIndex(idx); g.normalizeNormals();
      return g;
    },
  };
}

function engraving() {
  const cut = grooves();
  const round = (p, dir, way) => [0.3, 0.5, 0.68, 0.87, 0.97, 0.999].map(t => [p[0] + Math.cos(dir) * way * t * HALF, p[1] + Math.sin(dir) * way * t * HALF, Math.sqrt(1 - t * t) * HALF, dir, way * t * HALF]);
  for (const [text, from, to] of WORDS) {
    const lines = arcLines(text, MID, (from + to) / 2, WIDE, { fit: (to - from) * DEG * MID + 0.16 });
    for (const stroke of lines) for (const piece of pieces(stroke)) {
      const p = piece.map(([x, y]) => { const r = Math.hypot(x, y), k = (MID + (r - MID) * (HIGH - 2 * HALF) / WIDE) / r; return [x * k, y * k]; });
      const dir = p.map((_, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); }), e = p.length - 1;
      cut.strip([...round(p[0], dir[0], -1).reverse(), ...p.map((q, i) => [q[0], q[1], HALF, dir[i], 0]), ...round(p[e], dir[e], 1)]);
    }
  }
  // the arrow, pointing on toward CERTIFIED's end
  const row = (deg, half) => [MID * Math.sin(deg * DEG), MID * Math.cos(deg * DEG), half, Math.PI - deg * DEG, 0], { tail, neck, tip, shaft, head } = ARROW, steps = [0, 1, 2, 3, 4, 5, 6];
  cut.strip([...steps.map(i => row(tail + (neck - tail) * i / 6, shaft)), ...steps.map(i => row(neck + (tip - neck) * i / 6, head * (1 - i / 6) + 0.01))]);
  return cut.geometry();
}

export async function buildBack({ M, F, report }) {
  const group = new THREE.Group(), inner = new THREE.Group();
  inner.rotation.y = Math.PI;
  group.add(inner);
  const add = (geo, mat, name, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = shadow; inner.add(m); return m; };
  const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
  const step = [[19.34, -0.2], [19.34, 0.1], [19.33, 0.25], [19.29, 0.4], RING_OUT];                                   // [E] its curve
  const lip = [[RING_IN[0], RING_IN[1]], [16.24, LIP_TOP - 0.02], [16.16, LIP_TOP], [16.08, LIP_TOP]], bevel = [[16.08, LIP_TOP], [GLASS_R - 0.05, -D.backGlassZ - 0.02]];
  add(lathe([step, lip, bevel], { segs: 224 }), F.mirror, 'back edge and lip');
  add(lathe([steps(RING_OUT, RING_IN, 4)], { segs: 224 }), M.brushed, 'back ring');
  add(lathe([[[GLASS_R - 0.05, -D.backGlassZ - 0.02], [D.backWallR, 1.4], [D.backWallR, FLOOR]], [[D.backWallR, FLOOR], [14.95, FLOOR]]], { segs: 160 }), M.dark, 'back wall');
  const groove = new THREE.MeshStandardMaterial({ color: 0xe6e8ea, metalness: 0.3, roughness: 0.5, vertexColors: true });
  add(engraving(), groove, 'back engraving', false);
  // the glass: its outer face with a fine edge, and its inner face
  const glass = add(lathe([[[GLASS_R, -D.backGlassZ - 0.03], [GLASS_R - 0.08, -D.backGlassZ], [8, -D.backGlassZ], [0, -D.backGlassZ]]], { segs: 160 }), M.crystal, 'crystal back', false);
  const under = add(lathe([[[GLASS_R, -D.backGlassIn], [8, -D.backGlassIn], [0, -D.backGlassIn]]], { segs: 160 }), M.crystalInner, 'crystal back, inner face', false);
  glass.renderOrder = 21; under.renderOrder = 20;

  report.back = { triangles: inner.children.reduce((s, m) => s + m.geometry.index.count / 3, 0), draws: inner.children.length };
  return { group, dispose: () => groove.dispose() };
}
