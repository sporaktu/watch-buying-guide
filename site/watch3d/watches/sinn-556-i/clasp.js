// The Quick Adjust folding clasp, closed: a bowed cover with side walls, a round button in each wall that opens it, the
// blades folded under it, and the sliding rack at the 12 o'clock end that lets the bracelet out in small steps.
// From WatchBuys' two pictures of it open, one with the works from the wrist side and the diagram [R]. The outside of
// its cover is in no picture found, so whether it carries lettering is not known, and it is left plain.
import * as THREE from '../../vendor/three.module.js';
import { merge, BRUSH_TILE } from '../../kit/geo.js';
import { BAND, solveBand, widthAt } from './band.js';
import { profile, bar, place, triangles } from './links.js';
import { cutOut } from './bracelet.js';

const COVER = { half: 21, wide: 20.2, up: 1.95, plate: 0.95, down: -1.25, wall: 0.95, edge: 0.75 };   // [E] sizes, from the diagram's proportions
const T = BAND.thickness / 2, R = BAND.claspR;
const mesh = (list, m, name) => { const o = new THREE.Mesh(merge(list.map(g => (g.index ? g.toNonIndexed() : g))), m); o.name = name; o.castShadow = o.receiveShadow = true; return o; };

/** The cover: a channel section swept along the clasp's bow, its ends turned over a little. */
function cover() {
  const C = COVER, w = C.wide / 2, e = C.edge, q = 6, sec = [];
  const add = (x, n) => sec.push([x, n]);
  add(-w, C.down); add(-w, -0.2);
  for (let i = 0; i <= q; i++) { const a = Math.PI - Math.PI / 2 * i / q; add(-w + e + e * Math.cos(a), C.up - e + e * Math.sin(a)); }
  for (let i = 1; i < 8; i++) add(-w + e + (2 * w - 2 * e) * i / 8, C.up);
  for (let i = 0; i <= q; i++) { const a = Math.PI / 2 - Math.PI / 2 * i / q; add(w - e + e * Math.cos(a), C.up - e + e * Math.sin(a)); }
  add(w, -0.2); add(w, C.down); add(w - C.wall, C.down); add(w - C.wall, C.plate); add(-w + C.wall, C.plate); add(-w + C.wall, C.down);
  const m = sec.length, at = [[-C.half, 0.28], [-C.half + 0.09, 0.1], [-C.half + 0.3, 0]];
  for (let k = 1; k < 60; k++) at.push([-C.half + 0.3 + (2 * C.half - 0.6) * k / 60, 0]);
  at.push([C.half - 0.3, 0], [C.half - 0.09, 0.1], [C.half, 0.28]);
  // each corner of the section keeps its own faces: the strip between two of its points is flat across
  const pos = [], nor = [], uv = [], put = (x, n, s) => { const a = s / R; return [x, (R + n) * Math.sin(a), (R + n) * Math.cos(a) - R]; };
  const len = [0]; for (let i = 1; i <= m; i++) len.push(len[i - 1] + Math.hypot(sec[i % m][0] - sec[i - 1][0], sec[i % m][1] - sec[i - 1][1]));
  const dir = sec.map((p, i) => { const b = sec[(i + 1) % m], l = Math.hypot(b[0] - p[0], b[1] - p[1]); return [-(b[1] - p[1]) / l, (b[0] - p[0]) / l]; });
  const smooth = (i, j) => { const a = dir[i], b = dir[(j + m) % m]; if (a[0] * b[0] + a[1] * b[1] < 0.8) return a; const l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; };
  const shrink = (p, d) => [Math.sign(p[0]) * Math.max(0, Math.abs(p[0]) - (Math.abs(p[0]) > w - 0.01 ? d : 0)), p[1] - (p[1] > C.up - 0.01 ? d : 0)];
  for (let k = 0; k < at.length - 1; k++) for (let i = 0; i < m; i++) {
    const j = (i + 1) % m, na = smooth(i, i - 1), nb = smooth(i, i + 1), [s0, d0] = at[k], [s1, d1] = at[k + 1];
    const V = [[sec[i], s0, d0, na, len[i]], [sec[j], s0, d0, nb, len[i + 1]], [sec[j], s1, d1, nb, len[i + 1]], [sec[i], s1, d1, na, len[i]]];
    for (const t of [0, 1, 2, 0, 2, 3]) {
      const [p, s, d, nn, u] = V[t], g = shrink(p, d), a = s / R, turned = [i, j].every(q => Math.abs(sec[q][0]) > w - 0.01 || sec[q][1] > C.up - e), lean = turned && d0 !== d1 ? (d0 > d1 ? -0.8 : 0.8) : 0, l = Math.hypot(1, lean);
      pos.push(...put(g[0], g[1], s)); const ny = nn[1] * Math.sin(a) / l + lean / l * Math.cos(a), nz = nn[1] * Math.cos(a) / l - lean / l * Math.sin(a); nor.push(nn[0] / l, ny, nz);
      uv.push(s / BRUSH_TILE, u / BRUSH_TILE);
    }
  }
  // the two ends, cut square
  const tri = THREE.ShapeUtils.triangulateShape(sec.map(p => new THREE.Vector2(...p)).reverse(), []);
  const rev = sec.slice().reverse();
  for (const [s, d, way] of [[-C.half, 0.28, -1], [C.half, 0.28, 1]]) for (const t of tri) for (const i of way > 0 ? [t[0], t[2], t[1]] : t) {
    const g = shrink(rev[i], d); pos.push(...put(g[0], g[1], s)); nor.push(0, way * Math.cos(s / R), -way * Math.sin(s / R)); uv.push(g[0] / BRUSH_TILE, g[1] / BRUSH_TILE);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

/** A blade or slab lying on the clasp's bow: from s0 to s1, its faces at n0 and n1, w wide, with windows [a, b, half]. */
function slab(s0, s1, n0, n1, w, windows = [], edge = 0.12) {
  const marks = [], gaps = windows.map(([a, b, half, r = 0.6]) => {
    for (const u of [0, 0.03, 0.12, 0.3, 0.6, 1]) marks.push(a + u * r, b - u * r);
    marks.push(a - 0.004, b + 0.004);
    return { a, b, half, r };
  });
  const mid = (n0 + n1) / 2, t = (n1 - n0) / 2;
  const P = profile({ s0, s1, up: mid + t, down: -(mid - t), rTop: Math.min(0.2, t * 0.8), rBot: Math.min(0.2, t * 0.8), R, marks, step: 1.4, nc: 3 });
  return bar(P, { out: () => w / 2, gaps, edge, inner: 0.06, endGrey: 0.8 });
}

export async function buildClasp({ M, F, report }) {
  const group = new THREE.Group(); group.name = 'clasp';
  const { L } = solveBand();
  if (!L) throw new Error('the bracelet does not close, so there is nowhere to put it');
  // everything lies in a frame at the clasp's middle, +Y toward the 6 o'clock end, +Z away from the wrist
  const steel = [], fine = [], dark = [], W = BAND.widthClasp;
  // the forks that hold the last centre pieces: the rack's end at 12, the long blade's end at 6
  const pin = BAND.claspPins / 2, fork = [];
  for (const side of [0, 1]) {
    const c = cutOut(BAND, -1.35, 2.4, -1), P = profile({ s0: -1.35, s1: 5.2, up: T, down: T - 0.1, rTop: 1.0, rBot: 0.6, R: 0, marks: c.marks, nc: 7 });
    const H = L.halves[side], end = H.pins[H.pins.length - 1], h = H.pieces[H.pieces.length - 1].h - H.turns[H.turns.length - 1];
    fork.push(...bar(P, { out: () => widthAt(1e3) / 2, gaps: [c.gap], edge: 0.28, inner: 0.5, sOff: H.length }).map(g => place(g, end, h, side)));
    const sheet = new THREE.BoxGeometry(W - 1.4, 1.6, 0.9).toNonIndexed(); sheet.translate(0, 0.4, 0); dark.push(place(sheet, end, h, side));
  }
  // under the cover, from the outside in: the sliding rack and its pressing block, the short blade, the long blade
  fine.push(...slab(-pin + 3.5, -7.6, -0.55, 0.35, 15.6));
  for (let k = 0; k < 6; k++) for (const sx of [1, -1]) { const t = new THREE.CylinderGeometry(0.55, 0.55, 0.7, 10).toNonIndexed(); t.rotateX(Math.PI / 2); const s = -9.2 - k * 2.05, a = s / R; t.rotateX(-a); t.translate(sx * 7.5, (R - 0.1) * Math.sin(a), (R - 0.1) * Math.cos(a) - R); dark.push(t); }
  fine.push(...slab(-14.8, -8.2, -1.0, 0.75, 17.6)); fine.push(...slab(-12.6, -10.4, -1.25, -0.9, 1.5));
  fine.push(...slab(-6.6, 14.6, -0.35, 0.6, 7.4));
  fine.push(...slab(-6.8, pin - 3.2, -1.2, -0.45, 14.4, [[-3.4, 15.2, 4.1]]));
  const hinge = (s, n, w, r) => { const g = new THREE.CylinderGeometry(r, r, w, 18).toNonIndexed(); g.rotateZ(Math.PI / 2); const a = s / R; g.translate(0, (R + n) * Math.sin(a), (R + n) * Math.cos(a) - R); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(0.85), 3)); fine.push(g); };
  hinge(-6.9, -0.5, 14.8, 0.62); hinge(14.8, 0.0, 18.4, 0.7);
  // the buttons, one in each wall, and the ends of the pins that hold the works
  const buttons = [], pins = [];
  for (const sx of [1, -1]) {
    const a = 13.6 / R, at = [(R + 0.25) * Math.sin(a), (R + 0.25) * Math.cos(a) - R];
    const pts = [[0, 0.95], [1.0, 0.95], [1.16, 0.88], [1.22, 0.72], [1.22, -0.5]].reverse().map(p => new THREE.Vector2(p[0], p[1]));
    const b = new THREE.LatheGeometry(pts, 32).toNonIndexed(); b.rotateZ(-sx * Math.PI / 2); b.translate(sx * COVER.wide / 2, at[0], at[1]); buttons.push(b);
    const ring = new THREE.RingGeometry(1.2, 1.36, 32).toNonIndexed(); ring.rotateY(sx * Math.PI / 2); ring.translate(sx * (COVER.wide / 2 + 0.006), at[0], at[1]); dark.push(ring);
    // the ends of the pins that hold the works: D-shaped, dressed flush with the wall, a fine line round each
    for (const s of [17.4, 10.2, -5.4, -11.4]) for (const [k, d, list] of [[1, 0.006, dark], [0.86, 0.012, pins]]) {
      const q = s / R, w = 0.46 * k, half = [[-w, -0.36 * k], [w, -0.36 * k], ...Array.from({ length: 13 }, (_, i) => [w * Math.cos(Math.PI * i / 12), 0.02 + 0.44 * k * Math.sin(Math.PI * i / 12)])];
      const g = new THREE.ShapeGeometry(new THREE.Shape(half.map(p => new THREE.Vector2(...p)))).toNonIndexed();
      g.rotateY(sx * Math.PI / 2); g.translate(sx * (COVER.wide / 2 + d), (R + 0.3) * Math.sin(q), (R + 0.3) * Math.cos(q) - R); list.push(g);
    }
  }
  steel.push(cover());
  const frame = new THREE.Group(); frame.name = 'clasp body';
  frame.rotation.x = Math.PI; frame.position.set(0, L.clasp.y, L.clasp.z);
  // `dark` holds pieces in both frames: those placed on the band stay in the watch's own
  const onBand = dark.splice(0, 2);
  frame.add(mesh(steel, F.steel, 'clasp cover'), mesh(fine, F.steelAO, 'clasp works'), mesh(buttons, M.satin, 'clasp buttons'), mesh(pins, M.satin, 'clasp pin ends'), mesh(dark, M.gasket, 'clasp gaps'));
  group.add(frame, mesh(fork, F.steelAO, 'clasp forks'), mesh(onBand, M.gasket, 'clasp joints'));
  report.clasp = { triangles: triangles(group), cover: [COVER.half * 2, COVER.wide], at: [L.clasp.y, L.clasp.z] };
  return { group };
}
