// The screwed back: a polished ring with eight key slots and the engraving, the sapphire and the ledge it sits on.
// Read off press-monochrome-review-6.jpg, unrolled about its own outline, and maker-gallery-3.png.
// Built facing +Z, as you hold the watch to read its back; the group is turned half a turn at the end. Heights h are measured out of
// the watch, h = -z, and angles clockwise from 12 as you look at the back, where the crown is on the left.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, DEG, gridGeo, lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';
import { lifted } from './finish.js';
import { glassShine, glassVeil } from './bezel.js';
import { sheet, smoothRows } from './case.js';

// NOT IN DIMS: the ring's section, [P] press-monochrome-review-6.jpg: its inner edge is at 18.0 (dims: 17.55), it is all but flat out
// to 19.5 and bends down there, where every reflection breaks. Heights [E], D.backZ and the outer edge as in dims.
const RING = [[20, 0.1], [20, 0.5], [19.87, 1.02], [19.56, 1.5], [19.1, 1.73], [18.5, 1.84], [18.12, 1.85], [17.98, 1.78]];
const TEXT_R = 19.0;                     // NOT IN DIMS: [P] the same picture: letters from 18.55 to 19.5 (dims: 18.7)
const TEXT_H = 0.92, STROKE = 0.11;      // [P] the same
const FLOOR = 0.56;                      // NOT IN DIMS: [E] height of a slot's floor, which runs out at the ring's outer edge
const LIP = 0.07;                        // NOT IN DIMS: [P] the bright round along a slot's edge
const GLASS_EDGE = 17.9;                 // NOT IN DIMS: [P] the glass reaches the ring; from D.backGlassR outwards its edge is ground off

// What is cut into it, by the angle of its middle and its span in degrees, [R] maker-gallery-3.png with its own camera.
// The maker's rendering has HANDWINIDING, a slip; the real watch in press-monochrome-review-6.jpg has HANDWINDING.
const WORDS = [['No 001', 24.1, 12.9], ['5 ATM WATERPROOF', 67.5, 35.6], ['STAINLESS STEEL', 112.5, 28.4], ['HANDWINDING', 157.5, 25.5],
  ['SAPPHIRE CRYSTAL', 202.5, 34.3], ['STOWA. SINCE 1927', 247.5, 34.3], ['MADE IN GERMANY', 292.5, 35.7], ['MARINE ORIGINAL', 337.5, 31.8]];

// The letters as the cutter runs, 1 tall, with their widths. A stroke ends square, so stems go from 0 to 1 and bars lie at 0.06 and 0.94.
const LETTERS = {
  A: [0.66, 'M.02 0L.33 1M.33 1L.64 0M.12 .3L.54 .3'],
  C: [0.58, 'M.57 .88C.5 .93 .44 .94 .39 .94C.17 .94 .06 .74 .06 .5C.06 .24 .18 .06 .4 .06C.46 .06 .52 .07 .57 .11'],
  D: [0.66, 'M.06 0L.06 1M.06 .94L.22 .94C.46 .94 .6 .78 .6 .5C.6 .22 .46 .06 .22 .06L.06 .06'],
  E: [0.44, 'M.06 0L.06 1M.06 .94L.42 .94M.06 .53L.39 .53M.06 .06L.44 .06'],
  F: [0.42, 'M.06 0L.06 1M.06 .94L.42 .94M.06 .5L.38 .5'],
  G: [0.66, 'M.6 .88C.53 .93 .46 .94 .4 .94C.17 .94 .06 .74 .06 .5C.06 .24 .18 .06 .4 .06C.48 .06 .55 .08 .6 .11M.6 .06L.6 .48M.6 .46L.38 .46'],
  H: [0.66, 'M.06 0L.06 1M.6 0L.6 1M.06 .53L.6 .53'],
  I: [0.12, 'M.06 0L.06 1'],
  L: [0.42, 'M.06 0L.06 1M.06 .06L.42 .06'],
  M: [0.84, 'M.06 0L.11 1M.11 1L.42 .12M.42 .12L.73 1M.73 1L.78 0'],
  N: [0.68, 'M.06 0L.06 1M.06 1L.62 0M.62 0L.62 1'],
  O: [0.74, 'M.37 .94C.15 .94 .06 .74 .06 .5C.06 .26 .15 .06 .37 .06C.59 .06 .68 .26 .68 .5C.68 .74 .59 .94 .37 .94'],
  P: [0.54, 'M.06 0L.06 1M.06 .94L.22 .94C.4 .94 .48 .84 .48 .7C.48 .54 .38 .44 .2 .44L.06 .44'],
  R: [0.57, 'M.06 0L.06 1M.06 .94L.22 .94C.39 .94 .47 .85 .47 .72C.47 .58 .38 .49 .22 .49L.06 .49M.25 .49C.4 .47 .42 .2 .52 0'],
  S: [0.5, 'M.45 .88C.4 .92 .34 .94 .28 .94C.15 .94 .07 .86 .07 .75C.07 .62 .16 .57 .27 .52C.38 .47 .45 .4 .45 .27C.45 .14 .36 .06 .22 .06C.15 .06 .08 .08 .04 .12'],
  T: [0.54, 'M.27 0L.27 1M0 .94L.54 .94'],
  W: [1.02, 'M.03 1L.27 0M.27 0L.51 .96M.51 .96L.75 0M.75 0L.99 1'],
  Y: [0.6, 'M.3 0L.3 .44M.02 1L.3 .42M.58 1L.3 .42'],
  o: [0.58, 'M.29 .7C.13 .7 .06 .56 .06 .38C.06 .2 .13 .06 .29 .06C.45 .06 .52 .2 .52 .38C.52 .56 .45 .7 .29 .7'],
  0: [0.56, 'M.28 .94C.12 .94 .06 .74 .06 .5C.06 .26 .12 .06 .28 .06C.44 .06 .5 .26 .5 .5C.5 .74 .44 .94 .28 .94'],
  1: [0.4, 'M.29 0L.29 1M.29 .95L.08 .8'],
  2: [0.5, 'M.06 .84C.12 .91 .18 .94 .24 .94C.36 .94 .43 .86 .43 .73C.43 .5 .2 .28 .07 .07M.03 .06L.48 .06'],
  5: [0.5, 'M.44 .94L.13 .94M.14 .97L.11 .5C.32 .56 .45 .48 .45 .31C.45 .15 .34 .06 .19 .06C.13 .06 .08 .07 .04 .1'],
  7: [0.5, 'M.03 .94L.47 .94M.45 .94C.33 .66 .22 .36 .17 0'],
  9: [0.54, 'M.12 .06C.34 .05 .48 .24 .48 .58C.48 .8 .41 .94 .27 .94C.14 .94 .06 .83 .06 .68C.06 .54 .14 .44 .26 .44C.36 .44 .45 .51 .48 .6'],
  '.': [0.14, 'M.07 0L.07 .14'],
  ' ': [0.22, ''],
};

/** A letter's strokes as lists of points, close enough together to follow the ring's bend. */
function strokes(path) {
  const out = []; let at;
  const go = (to) => { const n = Math.ceil(Math.hypot(to[0] - at[0], to[1] - at[1]) / 0.17), from = at; for (let i = 1; i <= n; i++) out.at(-1).push(from.map((v, c) => v + (to[c] - v) * i / n)); };
  for (const [, op, rest] of path.matchAll(/([MLC])([^MLC]*)/g)) {
    const v = rest.trim().split(/\s+/).map(Number);
    if (op === 'M') { at = v; out.push([at]); } else if (op === 'L') { go(v); at = v; } else {
      const c = new THREE.CubicBezierCurve(...[at, v.slice(0, 2), v.slice(2, 4), v.slice(4)].map(([x, y]) => new THREE.Vector2(x, y)));
      out.at(-1).push(...c.getPoints(6).slice(1).map((p) => [p.x, p.y])); at = v.slice(4);
    }
  }
  return out;
}

export function buildBack({ M, F, report }) {
  const group = new THREE.Group(), own = []; group.name = 'back'; group.rotation.y = Math.PI;
  const mine = (m) => { own.push(m); return m; };
  const add = (g, m, name, glass = 0) => {
    const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = !glass; o.renderOrder = glass; group.add(o); return o;
  };
  const line = smoothRows(RING, 400, 10);              // the ring's section, fine enough to read off at any radius
  const at = (r) => { let i = line.findIndex((w) => w.r <= r); if (i < 1) i = 1; const a = line[i - 1], b = line[i], t = a.r === b.r ? 0 : Math.min(1, (a.r - r) / (a.r - b.r)); return { r, z: a.z + (b.z - a.z) * t, nr: a.nr + (b.nr - a.nr) * t, nz: a.nz + (b.nz - a.nz) * t }; };
  const spot = (r, a, h) => [r * Math.sin(a), r * Math.cos(a), h], tip = (w, a) => [w.nr * Math.sin(a), w.nr * Math.cos(a), w.nz];

  // --- the ring, in sixteen pieces from the middle of a slot to the middle between two
  const w = D.notchHalf, mid = D.notchR + w, open = line.find((p) => p.z >= FLOOR);       // the slot's round end about `mid`, and where its floor runs out
  const outside = line.filter((p) => p.z < FLOOR).filter((_, i, a) => i % 12 === 0 || i === a.length - 1);
  const cutRows = [open, ...[19.93, 19.86, 19.78, 19.68, 19.56, 19.4].filter((r) => r < open.r - 0.01).map(at), ...Array.from({ length: 10 }, (_, i) => at(mid - w * Math.cos((81 - 9 * i) * DEG)))];
  const inside = [18.27, 18.2, 18.12, 18.06, 18.01].map(at).concat(line.at(-1)), half = Math.PI / D.notches;
  const wallAt = (r) => { const y = Math.max(0, mid - r); return Math.atan2(Math.sqrt(Math.max(0, w * w - y * y)), r); };
  const wallNormal = (r) => { const y = Math.min(1, Math.max(0, mid - r) / w); return [-Math.sqrt(1 - y * y), y, 0]; };      // into the slot, which lies towards angle 0
  /** The round on a slot's edge: t 0 on the ring's face, 1 on the wall. */
  const edge = (p, side, t) => {
    const a = side * wallAt(p.r), A = tip(p, a), B = wallNormal(p.r); B[0] *= side;
    const k = LIP / (1 + A[0] * B[0] + A[1] * B[1] + A[2] * B[2]), n = A.map((v, c) => v + (B[c] - v) * t), l = Math.hypot(...n), C = spot(p.r, a, p.z);
    return { p: C.map((v, c) => v - k * (A[c] + B[c]) + LIP * n[c] / l), n: n.map((v) => v / l) };
  };
  const COLS = 9, piece = (rows, side, cut) => sheet(rows.length, COLS + 1, (i, j) => {
    const p = rows[i], t = j / COLS;
    if (!cut) { const a = side * half * t; return { p: spot(p.r, a, p.z), n: tip(p, a) }; }
    if (j === 0) return edge(p, side, 0);
    const s = edge(p, side, 0).p, r0 = Math.hypot(s[0], s[1]), a = Math.atan2(s[0], s[1]) + (side * half - Math.atan2(s[0], s[1])) * t;
    if (p.r > mid) return { p: spot(p.r, a, p.z), n: tip(p, a) };
    const q = at(r0 + (p.r - r0) * t); return { p: spot(q.r, a, q.z), n: tip(q, a) };
  });
  const wall = (side) => sheet(cutRows.length, 5, (i, j) => {
    if (j < 4) return edge(cutRows[i], side, j / 3);
    const e = edge(cutRows[i], side, 1); return { p: [e.p[0], e.p[1], Math.min(e.p[2], FLOOR - 0.02)], n: e.n };
  });
  const floor = (side) => gridGeo(cutRows.length, 4, (i, j, o) => { const r = cutRows[i].r; [o[0], o[1], o[2]] = spot(r, side * wallAt(r) * j / 3, FLOOR); }, (i, j, o) => { o[0] = i / BRUSH_TILE; o[1] = j / BRUSH_TILE; }, { flip: side < 0 });
  const metal = [], floors = [];
  for (let k = 0; k < D.notches; k++) for (const side of [1, -1]) {
    const turn = (g) => g.rotateZ(-2 * half * k);
    metal.push(...[piece([...outside, open], side, false), piece(cutRows, side, true), piece([cutRows.at(-1), ...inside], side, false), wall(side)].map(turn));
    floors.push(turn(floor(side)));
  }
  add(merge(metal), F.steel, 'back ring');
  add(merge(floors), F.blast, 'back slot floors');
  // its bore, and the ledge under the glass
  const bore = line.at(-1).r;
  add(lathe([[[bore, line.at(-1).z], [bore, -0.02]], [[bore, 0.24], [D.backGlassR - 0.05, 0.24]], [[D.backGlassR - 0.05, 0.24], [D.backGlassR - 0.05, -0.1]]], { segs: 160 }), F.steel, 'back seat');
  add(lathe([[[bore + 0.01, 1.42], [GLASS_EDGE - 0.02, 1.42]]], { segs: 128 }), F.gasket, 'back seal');

  // --- the engraving: every stroke a ribbon just over the metal, whose normals are those of a round groove
  const ink = mine(lifted(new THREE.MeshPhysicalMaterial({ color: 0x4b4d50, metalness: 1, roughness: 0.32 }), 0.03, 0.03)), ribbons = [];
  const k = TEXT_H, hw = STROKE / 2;
  for (const [word, middle, span] of WORDS) {
    const glyphs = [...word].map((c) => LETTERS[c]), bare = glyphs.reduce((s, g) => s + g[0] * k, 0), gap = (span * DEG * TEXT_R - bare) / (glyphs.length - 1);
    let x = -span * DEG * TEXT_R / 2;
    for (const [width, path] of glyphs) {
      strokes(path).forEach((pts, n) => {
        const q = pts.map(([u, v]) => [x + u * k, (v - 0.5) * k]);
        ribbons.push(sheet(q.length, 3, (i, j) => {
          const closed = q.length > 3 && Math.hypot(q[0][0] - q.at(-1)[0], q[0][1] - q.at(-1)[1]) < 1e-6;
          const a = q[i - 1] ?? (closed ? q.at(-2) : q[0]), b = q[i + 1] ?? (closed ? q[1] : q.at(-1)), l = Math.hypot(b[0] - a[0], b[1] - a[1]), side = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], e = j - 1;
          const X = q[i][0] + side[0] * hw * e, r = TEXT_R + q[i][1] + side[1] * hw * e, A = middle * DEG + X / TEXT_R, p = at(r), N = tip(p, A), s = -0.7 * e;
          const across = [side[0] * Math.cos(A) + side[1] * Math.sin(A), -side[0] * Math.sin(A) + side[1] * Math.cos(A), 0], m = N.map((v, c) => v + s * across[c]), L = Math.hypot(...m);
          return { p: spot(r, A, p.z + 0.012 + 0.003 * n), n: m.map((v) => v / L) };
        }));
      });
      x += width * k + gap;
    }
  }
  add(merge(ribbons), ink, 'back engraving');

  // --- the sapphire: a flat face with its edge ground off, and its inner face
  const glass = (m, k) => mine(glassShine(m, k)), top = -D.backGlassZ, G = D.backGlassR;
  add(lathe([[[GLASS_EDGE, 0.3], [GLASS_EDGE, top - 0.2]], [[GLASS_EDGE, top - 0.2], [G, top]], [[G, top], [0, top]]], { segs: 128 }), glass(M.crystal, 0.05), 'crystal back', 20);
  add(lathe([[[G, top - 0.01], [0, top - 0.01]]], { segs: 96 }), mine(glassVeil(55, 0.5)), 'crystal back veil', 18);
  add(lathe([[[0, top - D.backGlassT], [G, top - D.backGlassT]]], { segs: 96 }), glass(M.crystalInner, 0.02), 'crystal back inside', 19);

  let triangles = 0; group.traverse((o) => { if (o.isMesh) triangles += o.geometry.index.count / 3; });
  report.back = { triangles };
  if (triangles > 26000) report.warnings.push(`back: ${triangles} triangles, over 26000`);
  return { group, dispose: () => own.forEach((m) => m.dispose()) };
}
