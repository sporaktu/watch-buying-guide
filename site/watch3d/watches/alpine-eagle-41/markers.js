// The applied numerals XII, III, VI, IX and the eight batons: rhodium, satin on top, polished on every edge and flank,
// each stroke with a sunk channel of white lume. All read off a-chopard-01.jpg (46.4 px a mm, centre 1653.3, 2370.5):
// the edges of every stroke by a threshold along lines across it, the corners on six-times enlargements.
//
// A marker is drawn in its own frame: v runs along its radius (v = 0 at the middle of the stroke's length), u across,
// and is then set at its hour. Which way is up differs, and was read on the picture:
//   XII  tops outward.  III  three bars along the 3 o'clock radius.
//   VI   tops INWARD, so it reads upright from below.  IX  tops outward: X above, I below.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
import { DEG, merge, roundPoly, insetPoly, polyArea } from '../../kit/geo.js';

const HW = 0.385;          // [R] half a stroke's width (0.76 to 0.79 over all fifteen straight strokes)
const CW = 0.143;          // [R] half the channel's width
const MARGIN = 0.235;      // [R] channel's end to the stroke's end
const BEVEL = 0.05;        // [R] the bright polished edge, 2 to 2.5 px
const SINK = 0.09;         // [E] lume's face under the top (dark line on the shaded side of each channel)
const FOOT = 0.1;          // sunk into the dial
const R_OUT = 0.115, R_CH = 0.1;   // [R] corners of the strokes, of the channel's ends

/** A straight stroke from v0 to v1 about u0. */
const bar = (u0, v0, v1) => ({
  outer: [[u0 - HW, v0], [u0 + HW, v0], [u0 + HW, v1], [u0 - HW, v1]].map(p => [...p, R_OUT]),
  channel: [[u0 - CW, v0 + MARGIN], [u0 + CW, v0 + MARGIN], [u0 + CW, v1 - MARGIN], [u0 - CW, v1 - MARGIN]].map(p => [...p, R_CH]),
});
/** The X about (u0, v0): both arms leave the middle at the same slope and are cut level at the ends. */
const X_HALF = 1.775, X_OUT = 1.48, X_IN = 0.575;
function cross(u0, v0) {
  // k: how far an arm's centre line moves sideways for 1 mm of height; w: half an arm's width measured level.
  const k = (X_OUT + X_IN) / 2 / X_HALF, lev = Math.hypot(1, k);
  const make = (w, h, rEnd, rWaist, rNotch) => {
    const out = (v) => k * v + w, inn = (v) => k * v - w;
    const q = [[inn(h), h, rEnd], [out(h), h, rEnd], [w, 0, rWaist], [out(h), -h, rEnd], [inn(h), -h, rEnd]];
    return [...q, [0, -w / k, rNotch], ...q.map(([u, v, r]) => [-u, v, r]).reverse(), [0, w / k, rNotch]].map(([u, v, r]) => [u0 + u, v0 + v, r]);
  };
  return { outer: make((X_OUT - X_IN) / 2, X_HALF, R_OUT, 0.06, 0.17), channel: make(CW * lev, X_HALF - MARGIN + 0.02, R_CH, 0, 0) };
}
/** The V about u0, open end at v = +h, level foot at v = -h. */
function vee(u0) {
  const h = 1.805, top = 1.47, inTop = 0.64, foot = 0.287, k = (top - foot) / (2 * h);   // [R]
  const half = (o, i, vt, vb, rEnd, rFoot) => {
    const apex = vt - i / k;
    const right = [[i, vt, rEnd], [o, vt, rEnd], [o - k * (vt - vb), vb, rFoot]];
    return [...right, ...right.map(([u, v, r]) => [-u, v, r]).reverse(), [0, apex, rEnd === R_OUT ? 0.14 : 0]].map(([u, v, r]) => [u0 + u, v, r]);
  };
  const vt = h - 0.245, lev = Math.hypot(1, k), mid = (top + inTop) / 2 - k * 0.245;
  return { outer: half(top, inTop, h, -h, R_OUT, R_OUT), channel: half(mid + CW * lev, mid - CW * lev, vt, -h + 0.205, R_CH, R_CH) };
}

// NOT IN DIMS: D.markR0 and markR1 say 8.95 to 12.75; the edges read 9.03 to 12.63 on the numerals, 9.36 to 12.62 on the batons.
const L = 1.805;   // [R] half the length of a numeral's straight stroke
// hour, radius of the frame's middle, whether the frame's top points inward, the strokes
const SET = [
  [12, 10.815, false, [cross(-1.04, 0), bar(0.957, -1.775, 1.775), bar(1.922, -1.775, 1.775)]],
  [3, 10.87, false, [bar(-1.18, -L, L), bar(-0.06, -L, L), bar(1.065, -L, L)]],   // u runs down the picture at 3
  [6, 10.815, true, [vee(-0.895), bar(1.14, -L, L)]],
  [9, 10.83, false, [cross(0.6, 0), bar(-1.51, -L + 0.02, L - 0.02)]],            // u runs up the picture at 9
  ...[1, 2, 4, 5, 7, 8, 10, 11].map(h => [h, 10.99, false, [bar(0, -1.625, 1.625)]]),   // [R] r 9.36 to 12.62
];

/** Every stroke as closed outlines in dial coordinates: [{ outer, channel }], anticlockwise. */
function strokes() {
  const out = [];
  for (const [hour, r, inward, list] of SET) {
    const a = hour * 30 * DEG, s = Math.sin(a), c = Math.cos(a), f = inward ? -1 : 1;
    // outward is (s, c); across, clockwise, is (c, -s). A frame with its top inward is turned half round.
    const put = ([u, v]) => [f * u * c + (r + f * v) * s, -f * u * s + (r + f * v) * c];
    for (const g of list) {
      const poly = (p) => { let q = roundPoly(p, 0, 5).map(put); if (polyArea(q) < 0) q = q.reverse(); return q; };
      out.push({ outer: poly(g.outer), channel: poly(g.channel) });
    }
  }
  return out;
}
/** What stands on the dial, for the dial's own contact shading. */
export const footprints = () => strokes().map(s => s.outer);

/**
 * Walls through a list of [outline, z] levels, creased from level to level; `inside` faces the hole. Round the outline the
 * normals run smoothly through the rounded corners, while a long straight side keeps its own, so it stays truly flat.
 */
function skirt(levels, inside) {
  const P = [], N = [], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
  for (let l = 1; l < levels.length; l++) {
    const [a, za] = levels[l - 1], [b, zb] = levels[l], n = a.length, face = [], len = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, u = sub([...b[j], zb], [...a[i], za]), v = sub([...b[i], zb], [...a[j], za]), s = inside ? -1 : 1;
      face.push(unit([s * (u[1] * v[2] - u[2] * v[1]), s * (u[2] * v[0] - u[0] * v[2]), s * (u[0] * v[1] - u[1] * v[0])]));
      len.push(Math.hypot(a[j][0] - a[i][0], a[j][1] - a[i][1]));
    }
    const at = (i, e) => {   // the normal at corner i for face e (one of the two that meet there)
      const p = (i + n - 1) % n, f = face[p], g = face[i];
      if (f[0] * g[0] + f[1] * g[1] + f[2] * g[2] < 0.8) return face[e];
      if (len[p] > 5 * len[i]) return f;
      if (len[i] > 5 * len[p]) return g;
      return unit([f[0] + g[0], f[1] + g[1], f[2] + g[2]]);
    };
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, A = [...a[i], za], B = [...a[j], za], C = [...b[j], zb], E = [...b[i], zb], nA = at(i, i), nB = at(j, i);
      for (const [p, q] of inside ? [[A, nA], [C, nB], [B, nB], [A, nA], [E, nA], [C, nB]] : [[A, nA], [B, nB], [C, nB], [A, nA], [C, nB], [E, nA]]) { P.push(...p); N.push(...q); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2));
  return g;
}
const flat = (outer, hole, z) => {
  const s = new THREE.Shape(outer.map(p => new THREE.Vector2(p[0], p[1])));
  if (hole) s.holes.push(new THREE.Path(hole.map(p => new THREE.Vector2(p[0], p[1]))));
  return new THREE.ShapeGeometry(s).translate(0, 0, z);
};

export async function buildMarkers({ F, report }) {
  const group = new THREE.Group(), top = [], edge = [], lume = [];
  const z = D.appliedTop, foot = D.dialZ - FOOT;
  const all = strokes();
  for (const { outer, channel } of all) {
    const lip = insetPoly(channel, -0.018);   // the channel's edge is broken a hair, so it catches the light
    top.push(flat(insetPoly(outer, BEVEL), lip, z));
    edge.push(skirt([[outer, foot], [outer, z - BEVEL], [insetPoly(outer, BEVEL), z]], false));
    edge.push(skirt([[channel, z - SINK - 0.02], [channel, z - 0.018], [lip, z]], true));
    lume.push(flat(channel, null, z - SINK));
  }
  const add = (name, list, mat, cast) => {
    const m = new THREE.Mesh(merge(list), mat);
    m.name = name; m.castShadow = cast; m.receiveShadow = true; group.add(m);
  };
  add('markers, tops', top, F.rhodiumSatin, true);
  add('markers, edges', edge, F.rhodium, true);
  add('markers, lume', lume, F.lume, false);

  // Checks: nothing over the ring or under the hands' reach, and the numerals where they were read.
  let r1 = 0, r0 = 99;
  for (const { outer } of all) for (const [x, y] of outer) { const r = Math.hypot(x, y); r1 = Math.max(r1, r); r0 = Math.min(r0, r); }
  if (r1 > D.ringR0 - 0.2) report.warnings.push(`markers: one reaches ${r1.toFixed(2)}, onto the minute ring`);
  if (r0 < D.hourLen + 0.2) report.warnings.push(`markers: one starts at ${r0.toFixed(2)}, too near the hour hand's tip`);
  if (all.length !== 18) report.warnings.push(`markers: ${all.length} strokes, not 18`);
  return { group };
}
