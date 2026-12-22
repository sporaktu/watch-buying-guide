// The dial: a matt black plate with the two counters, the date window and the coffee bean let into it, the ring of fifths
// of a second climbing round it, the polished markers and the lume.
// All its print is thin geometry, not a painted picture: crisp from 30 mm, nothing to shrink on a phone. The only textures
// are two small tiles, the plate's tooth and the counters' grooves.
// Lengths in mm; angles in degrees clockwise from 12. [R] figures were read on the maker's front picture made square.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, lathe, merge, roundPoly, insetPoly, rng } from '../../kit/geo.js';
import { BrushedMaterial } from '../../kit/brushed.js';
import { D, DEG, polar } from './dims.js';
import { lifted } from './finish.js';
import { beanHalves } from './emblem.js';

const Z = D.dialZ, LIFT = 0.02;                          // print stands this far off what it is printed on
// NOT IN DIMS: the seconds counter's middle is 7.57 from the watch's, not 7.5 (its inner line and its hand's pin agree)
export const SECONDS = { angle: 180, dist: 7.57, r: D.subSeconds.r };
// what is printed on each counter [R]: r of the inner line; groove pitch inside and outside it; ticks { at, from r, width }
const COUNTERS = [
  { ...D.subMinutes, line: 3.22, pitch: [0.1095, 0.098], ticks: [[6, 4.04, 0.1], [30, 4.04, 0.175]], long: { 90: 3.34, 210: 3.34, 330: 3.34 }, bars: true },
  { ...SECONDS, line: 2.724, pitch: [0.117, 0.117], ticks: [[6, 3.35, 0.1], [30, 2.87, 0.1], [60, 2.83, 0.19]], long: {} },
];
const BAR = { from: 3.345, to: 4.03, half: 0.168 };      // the orange segments: a band, and at both ends a tab out to the rim
// the ring's ticks: from and to as shares of its slope, width [R]
const RING = { fifth: [0.09, 0.505, 0.065], second: [0.09, 0.835, 0.135], five: [0.1, 0.815, 0.23], edge: [0, 0.97, 0.19] }, LEAN = 0.7;
const MARK = { wall: 0.31, side: [0.72, 0.345], lip: [0.36, 0.565], end: 0.045, floor: 0.45, lume: 0.58 };   // [E] the block's section, of D.markH 0.6
const FAN = [0.1, 0.05];                                 // [E] radians each way
// NOT IN DIMS: the window's outline laid over the picture stands at 136.6 degrees, 11.72 out, 3.5 by 2.48 (dims: 136, 11.75, 3.4 by 2.45)
const WINDOW = { angle: 136.6, r: 11.72, long: 3.5, wide: 2.48, bevel: 0.29, sill: 0.27 };   // [R] but for the sill [E]
const DATE = { out: 0.07, up: -0.07, h: 1.28, w: 0.135, gap: 0.33 };   // [R] out, up: where the figures stand from the window's middle
const BEAN = [6.18, -0.28];                              // NOT IN DIMS: the bean stands 0.28 below the middle (dims: 0.05), in the render and on teal-06.jpg

// ---------------------------------------------------------------------------------------------
// building blocks

/** Triangles with their own normals, gathered into one geometry. Points are [x, y, z]. */
export class Soup {
  P = []; N = []; U = []; C = [];
  /** One corner: point, normal, texture coordinate, colour. */
  put(p, n, u = [0, 0], c = null) { this.P.push(...p); this.N.push(...n); this.U.push(...u); if (c) this.C.push(c.r, c.g, c.b); }
  /** A four-sided face a b c d seen from the side `out` points to, whichever way round it is given. ns, us: per corner. */
  quad(a, b, c, d, out, { ns = null, us = null, c: col = null } = {}) {
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], g = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = cross(e, g); if (Math.hypot(...n) < 1e-12) n = cross(g, f);
    const s = dot(n, out) < 0 ? -1 : 1, l = s * (Math.hypot(...n) || 1), flat = n.map(v => v / l), p = [a, b, c, d];
    for (const i of s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) this.put(p[i], ns ? ns[i] : flat, us ? us[i] : [p[i][0], p[i][1]], col);
  }
  /** A flat face lying at height z, facing up (or down): an outline of [x, y], with holes. */
  face(outline, z, holes = [], tile = 1, down = false) {
    const v = p => p.map(q => new THREE.Vector2(q[0], q[1])), o = v(outline), h = holes.map(v);
    if (THREE.ShapeUtils.isClockWise(o)) o.reverse();
    for (const q of h) if (!THREE.ShapeUtils.isClockWise(q)) q.reverse();
    const all = [...o, ...h.flat()];
    for (const t of THREE.ShapeUtils.triangulateShape(o, h)) for (const i of down ? t.reverse() : t) this.put([all[i].x, all[i].y, z], [0, 0, down ? -1 : 1], [all[i].x / tile, all[i].y / tile]);
  }
  geo() {
    const g = new THREE.BufferGeometry(), set = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    set('position', this.P, 3); set('normal', this.N, 3); set('uv', this.U, 2); if (this.C.length) set('color', this.C, 3);
    return g;
  }
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const UP = [0, 0, 1];
/** Puts [across, along] of something standing on the line `deg` where it belongs on the dial. */
const turned = (deg) => { const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG); return (x, y) => [x * c + y * s, y * c - x * s]; };
const circle = (cx, cy, r, n) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(2 * Math.PI * i / n), cy + r * Math.sin(2 * Math.PI * i / n)]);

/** A line of even width along points [x, y], square at its ends, its corners mitred. at(x, y) places it. */
function ribbon(soup, pts, width, z, at, closed = false) {
  const p = pts.filter((q, i) => !i || Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) > 1e-4), n = p.length;
  if (closed && Math.hypot(p[0][0] - p[n - 1][0], p[0][1] - p[n - 1][1]) < 1e-4) return ribbon(soup, p.slice(0, -1), width, z, at, true);
  const dir = (i, j) => { const x = p[j][0] - p[i][0], y = p[j][1] - p[i][1], l = Math.hypot(x, y); return [x / l, y / l]; };
  const side = p.map((q, i) => {
    const a = i || closed ? dir((i + n - 1) % n, i) : null, b = i < n - 1 || closed ? dir(i, (i + 1) % n) : null, u = a || b, v = b || a;
    const mx = -(u[1] + v[1]), my = u[0] + v[0], k = width / Math.max(0.5, 1 + u[0] * v[0] + u[1] * v[1]) / 2;
    return [[q[0] + mx * k, q[1] + my * k], [q[0] - mx * k, q[1] - my * k]].map(w => [...at(...w), z]);
  });
  for (let i = 0; i < (closed ? n : n - 1); i++) { const a = side[i], b = side[(i + 1) % n]; soup.quad(a[1], b[1], b[0], a[0], UP); }
}

// ---------------------------------------------------------------------------------------------
// figures, as strokes: `line` gives points [x, y, corner radius]; `o` a closed one
const line = (...p) => roundPoly(p, 0, 7);
const o = (...p) => Object.assign(roundPoly(p, 0, 9), { closed: true });
const bow = (cx, cy, rx, ry, a, b, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * DEG; return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)]; });
const oval = (cx, cy, rx, ry) => Object.assign(bow(cx, cy, rx, ry, 0, 360, 40), { closed: true });

// The counter's wide squarish figures [R]: strokes 0.075 wide, their middle lines 0.51 tall
const H = 0.51, WIDE = {
  0: { w: 0.56, s: [o([0, 0, 0.15], [0.56, 0, 0.15], [0.56, H, 0.15], [0, H, 0.15])] },
  1: { w: 0.17, s: [line([0, 0.385], [0.17, H + 0.015], [0.17, -0.037])] },
  3: { w: 0.55, s: [line([0, 0.385], [0, H, 0.13], [0.53, H, 0.12], [0.53, 0.265, 0.1], [0.2, 0.265]), line([0.34, 0.265], [0.55, 0.265, 0.11], [0.55, 0, 0.14], [0, 0, 0.14], [0, 0.135])] },
  4: { w: 0.58, s: [line([0.6, 0.125], [0.02, 0.125], [0.46, H - 0.01], [0.46, -0.037])] },
  5: { w: 0.54, s: [line([0.56, H], [0, H], [0, 0.262]), line([0, 0.283], [0.13, 0.325, 0.12], [0.54, 0.325, 0.15], [0.54, 0, 0.15], [0, 0, 0.14], [0, 0.13])] },
  6: { w: 0.55, s: [line([0.52, H], [0, H, 0.15], [0, 0, 0.15], [0.55, 0, 0.14], [0.55, 0.305, 0.13], [0.02, 0.305])] },
};
const LABELS = [['60', 0, 2.53], ['15', 2.37, 0], ['30', 0, -2.57], ['45', -2.19, 0]];   // [R] where their middles stand
// The date's round open figures [R] for 2, 8 and 4, the others drawn to go with them; middle lines 1.145 tall
const T = DATE.h - DATE.w, ROUND = {
  0: { w: 0.84, s: [oval(0.42, T / 2, 0.42, T / 2)] },
  1: { w: 0.27, s: [line([0, 0.9], [0.27, T], [0.27, -0.067])] },
  2: { w: 0.86, s: [[...bow(0.42, 0.84, 0.42, T - 0.84, 163, -33), [0.04, 0.02]], [[-0.04, 0], [0.9, 0]]] },
  3: { w: 0.82, s: [[...bow(0.4, 0.862, 0.37, 0.283, 155, -90), [0.3, 0.579]], [[0.3, 0.579], ...bow(0.4, 0.29, 0.42, 0.29, 90, -155)]] },
  4: { w: 0.86, s: [line([0.62, -0.067], [0.62, T], [0.02, 0.29], [0.88, 0.29])] },
  5: { w: 0.84, s: [[[0.78, T], [0.19, T], [0.1, 0.59], ...bow(0.41, 0.36, 0.43, 0.36, 128, -152)]] },
  6: { w: 0.84, s: [oval(0.42, 0.36, 0.42, 0.36), [...bow(0.98, 0.33, 0.98, 0.86, 172, 112)]] },
  7: { w: 0.84, s: [line([0, T], [0.82, T], [0.3, -0.067])] },
  8: { w: 0.84, s: [oval(0.42, 0.29, 0.42, 0.29), oval(0.42, 0.8625, 0.39, 0.2825)] },
};
ROUND[9] = { w: 0.84, s: ROUND[6].s.map(s => Object.assign(s.map(([x, y]) => [0.84 - x, T - y]), { closed: s.closed })) };
/** Draws a number about its middle; at(x, y) places a point of it. */
function number(soup, text, font, { h, width, gap, z, at }) {
  const g = [...text].map(k => font[k]), all = g.reduce((s, q) => s + q.w, 0) + gap * (g.length - 1);
  let x = -all / 2;
  for (const q of g) { for (const s of q.s) ribbon(soup, s, width, z, (u, v) => at(u + x, v - h / 2), s.closed); x += q.w + gap; }
}

// ---------------------------------------------------------------------------------------------
// small textures

function tile(w, h, fn, aniso) {
  const d = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = fn(i, j), k = (j * w + i) * 4; for (let q = 0; q < 3; q++) d[k + q] = Math.round(255 * c[q]); d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true;
  return t;
}
const normal = (sx, sy) => { const l = Math.hypot(sx, sy, 1); return [0.5 - sx / l / 2, 0.5 - sy / l / 2, 0.5 + 0.5 / l]; };
const TOOTH = 3.6;                                       // mm a tile of the plate's fine tooth covers
function toothMap(aniso, n = 256) {
  const r = rng(136), raw = Float32Array.from({ length: n * n }, () => r() + r() - 1), at = (a, x, y) => a[((y + n) % n) * n + ((x + n) % n)];
  const h = raw.map((v, k) => { const x = k % n, y = (k / n) | 0; return (2 * v + at(raw, x + 1, y) + at(raw, x - 1, y) + at(raw, x, y + 1) + at(raw, x, y - 1)) / 3; });
  return tile(n, n, (x, y) => normal((at(h, x + 1, y) - at(h, x - 1, y)) * 0.4, (at(h, x, y + 1) - at(h, x, y - 1)) * 0.4), aniso);
}
/** One groove of the counters and the land beside it, v running outwards: a round-topped land, then a narrow cut. */
const CUT = 0.3, LAND = 0.88, slopeAt = t => (t < CUT ? (t < CUT / 2 ? -0.75 : 0.75) : 0.3 * (1 - 2 * (t - CUT) / (1 - CUT)));
const grooveMap = (aniso) => tile(4, 64, (i, j) => normal(0, slopeAt((j + 0.5) / 64)), aniso);
const grooveShade = (aniso) => tile(4, 64, (i, j) => { const t = (j + 0.5) / 64, v = LAND * (t < CUT ? 0.55 + 0.45 * Math.abs(2 * t / CUT - 1) ** 1.5 : 1); return [v, v, v]; }, aniso);

// ---------------------------------------------------------------------------------------------
// the parts

const holeOf = (c, extra) => { const [x, y] = polar(c.dist, c.angle); return circle(x, y, c.r + extra, 144); };
const EDGE = 0.045;                                      // the plate's edges round everything let into it are broken by this
const windowAt = () => { const at = turned(WINDOW.angle - 90); const [x, y] = polar(WINDOW.r, WINDOW.angle); return (u, v) => { const p = at(u, v); return [p[0] + x, p[1] + y]; }; };   // u outwards, v up as the date is read
const box = (a, b) => [[-a, -b], [a, -b], [a, b], [-a, b]];

/** The black plate with its holes, their walls, the bean pressed into it and the date disc's face under the window. */
function plate(grained) {
  const s = new Soup(), at = windowAt(), wall = (a, za, b, zb, mid) => {
    for (let i = 0, n = a.length; i < n; i++) { const j = (i + 1) % n; s.quad([...a[i], za], [...a[j], za], [...b[j], zb], [...b[i], zb], [mid[0] - a[i][0], mid[1] - a[i][1], 0.4], { us: [a[i], a[j], b[j], b[i]].map(p => [p[0] / TOOTH, p[1] / TOOTH]) }); }
  };
  const frame = box(WINDOW.long / 2, WINDOW.wide / 2).map(p => at(...p));
  const bean = beanHalves(D.beanH, { n: 34 }).map(h => h.map(([x, y]) => [x + BEAN[0], y + BEAN[1]]));
  s.face(circle(0, 0, D.ringIn + 0.15, 240), Z, [...COUNTERS.map(c => holeOf(c, EDGE)), frame, ...bean], TOOTH);
  for (const c of COUNTERS) {
    const mid = polar(c.dist, c.angle), rim = holeOf(c, 0);
    wall(holeOf(c, EDGE), Z, rim, Z - EDGE, mid); wall(rim, Z - EDGE, rim, Z - D.subDepth - 0.03, mid);
  }
  // the bean: each half sinks over a soft shoulder to a flat floor
  for (const half of bean) {
    const steps = [[0, 0], [0.015, 0.015], [0.05, 0.08], [0.075, 0.108], [0.1, 0.115]];
    const rings = steps.map(([d, down]) => [d ? insetPoly(half, d) : half, Z - down]);
    for (let i = 1; i < rings.length; i++) for (let k = 0, n = half.length; k < n; k++) {
      const j = (k + 1) % n, [a, za] = rings[i - 1], [b, zb] = rings[i], e = [a[j][0] - a[k][0], a[j][1] - a[k][1]];
      s.quad([...a[k], za], [...a[j], za], [...b[j], zb], [...b[k], zb], [-e[1], e[0], 0.02], { us: [a[k], a[j], b[j], b[k]].map(p => [p[0] / TOOTH, p[1] / TOOTH]) });
    }
    s.face(rings[rings.length - 1][0], rings[rings.length - 1][1], [], TOOTH);
  }
  s.face(box(WINDOW.long / 2, WINDOW.wide / 2).map(p => at(...p)), Z - D.dateDepth, [], TOOTH);
  const g = s.geo();
  if (grained) {                                         // brushed from 12 to 6: u runs along the grain, in tiles of the kit's brushing
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * TOOTH / BRUSH_TILE, uv.getX(i) * TOOTH / BRUSH_TILE);
  }
  return g;
}

/** The frame of the date window: four slopes down to a sill, and the short wall under it. */
function dateFrame() {
  const s = new Soup(), at = windowAt(), a = box(WINDOW.long / 2, WINDOW.wide / 2), b = box(WINDOW.long / 2 - WINDOW.bevel, WINDOW.wide / 2 - WINDOW.bevel), mid = at(0, 0);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, [p, q, r, t] = [a[i], a[j], b[j], b[i]].map(v => at(...v)), out = [mid[0] - (p[0] + q[0]) / 2, mid[1] - (p[1] + q[1]) / 2, 0.5];
    s.quad([...p, Z], [...q, Z], [...r, Z - WINDOW.sill], [...t, Z - WINDOW.sill], out);
    s.quad([...t, Z - WINDOW.sill], [...r, Z - WINDOW.sill], [...r, Z - D.dateDepth - 0.01], [...t, Z - D.dateDepth - 0.01], out);
  }
  return s.geo();
}
/** All 31 dates round the disc, read outwards from the middle; the disc turns to bring one under the window. */
const DAY = 360 / 31;
function dateFigures() {
  const s = new Soup();
  for (let d = 1; d <= 31; d++) {
    const at = turned((d - 1) * DAY - 90), z = Z - D.dateDepth + LIFT;
    number(s, String(d), ROUND, { h: T, width: DATE.w, gap: DATE.gap, z, at: (u, v) => at(u + WINDOW.r + DATE.out, v + DATE.up) });
  }
  return s.geo();
}

/** The counters' silver floors, coordinates (round the circle, r / pitch) so that the grooves and the sheen follow it. */
function floors() {
  const z = Z - D.subDepth, parts = [];
  for (const c of COUNTERS) {
    const [x, y] = polar(c.dist, c.angle), L = c.line;
    const run = (pitch, ...p) => {
      const g = lathe([[...p].reverse()], { segs: 144 }), uv = g.attributes.uv, q = g.attributes.position;   // reversed: seen from above
      for (let i = 0; i < uv.count; i++) uv.setY(i, Math.hypot(q.getX(i), q.getY(i)) / pitch);
      parts.push(g.translate(x, y, z).toNonIndexed());
    };
    run(c.pitch[0], [0.2, 0], [L / 2, 0], [L - 0.05, 0]);
    // the line between the two fields: a smooth shallow channel, so one flank of it always finds the light
    run(9, [L - 0.05, 0], [L - 0.03, -0.014]); run(9, [L - 0.03, -0.014], [L + 0.03, -0.014]); run(9, [L + 0.03, -0.014], [L + 0.05, 0]);
    run(c.pitch[1], [L + 0.05, 0], [(L + c.r) / 2, 0], [c.r - 0.035, 0]);
    run(9, [c.r - 0.035, 0], [c.r + 0.005, 0.05]);
  }
  return merge(parts);
}
/** The black print on both counters, and the orange segments of the minutes. */
function counterPrint() {
  const ink = new Soup(), orange = new Soup(), z = Z - D.subDepth + LIFT;
  for (const c of COUNTERS) {
    const [x, y] = polar(c.dist, c.angle), end = c.r - 0.03;
    for (let g = 0; g < 360; g += 6) {
      if (c.bars && g % 60 === 0) continue;                // an orange tab stands there
      let [, from, w] = c.ticks[0]; for (const t of c.ticks) if (g % t[0] === 0) [, from, w] = t;
      from = c.long[g] ?? from;
      const t = turned(g), at = (u, v) => { const p = t(u, v); return [p[0] + x, p[1] + y, z]; };
      ink.quad(at(-w / 2, from), at(w / 2, from), at(w / 2, end), at(-w / 2, end), UP);
    }
    if (!c.bars) continue;
    for (const [text, u, v] of LABELS) number(ink, text, WIDE, { h: H, width: 0.075, gap: 0.145, z, at: (a, b) => [a + u + x, b + v + y] });
    const pt = (r, deg) => { const p = polar(r, deg); return [p[0] + x, p[1] + y, z]; }, uv = (r, deg) => [deg / 40, r / c.pitch[1]];
    for (const g of [0, 120, 240]) {
      const lean = r => Math.asin(BAR.half / r) / DEG, n = 32, deg = (r, i) => g - lean(r) + (60 + 2 * lean(r)) * i / n;
      const strip = (r0, r1, a, b) => orange.quad(pt(r0, a(r0)), pt(r0, b(r0)), pt(r1, b(r1)), pt(r1, a(r1)), UP, { us: [uv(r0, a(r0)), uv(r0, b(r0)), uv(r1, b(r1)), uv(r1, a(r1))] });
      for (let i = 0; i < n; i++) strip(BAR.from, BAR.to, r => deg(r, i), r => deg(r, i + 1));
      for (const e of [g, g + 60]) strip(BAR.to, end, r => e - lean(r), r => e + lean(r));
    }
  }
  return { ink: ink.geo(), orange: orange.geo() };
}

/** The ring of fifths: a cone in teal, yellow from 25 to 35 s, and its 300 ticks a hair above it. */
function ring(P) {
  const base = new Soup(), ticks = new Soup(), rise = D.ringOutZ - Z, run = D.ringOut - D.ringIn;
  const [band, arcBand, tick, five5, tickArc] = [P.ring, P.arc, P.tick, P.five, P.tickArc].map(c => new THREE.Color(c));
  // lit as if it leaned back a little more than it does: the frame and the crystal's rim throw light into the real one
  const nor = deg => { const s = polar(1, deg), a = LEAN * rise, l = Math.hypot(a, run); return [-s[0] * a / l, -s[1] * a / l, run / l]; };
  const at = (t, deg, up = 0) => { const n = nor(deg), p = polar(D.ringIn + run * t, deg); return [p[0] + n[0] * up, p[1] + n[1] * up, Z + rise * t + n[2] * up]; };
  for (let g = 0; g < 360; g += 2) {
    const c = g >= 150 && g < 210 ? arcBand : band, n = [nor(g), nor(g + 2), nor(g + 2), nor(g)];
    base.quad(at(-0.04, g), at(-0.04, g + 2), at(1, g + 2), at(1, g), n[0], { ns: n, c });
    const far = d => [...polar(D.ringOut + 0.4, d), D.ringOutZ + 0.01];                    // a ledge in under the frame, so no gap shows
    base.quad(at(1, g), at(1, g + 2), far(g + 2), far(g), UP, { c });
  }
  for (let k = 0; k < 300; k++) {
    const g = k * 1.2, five = k % 25 === 0, arc = g >= 149 && g <= 211;
    const [t0, t1, w] = five ? (arc ? RING.edge : RING.five) : k % 5 === 0 ? RING.second : RING.fifth;
    const n = nor(g), side = polar(w / 2, g + 90), a = at(t0, g, LIFT), b = at(t1, g, LIFT), q = (p, s) => [p[0] + s * side[0], p[1] + s * side[1], p[2]];
    ticks.quad(q(a, -1), q(a, 1), q(b, 1), q(b, -1), n, { ns: [n, n, n, n], c: arc ? tickArc : five ? five5 : tick });
  }
  return { base: base.geo(), ticks: ticks.geo() };
}

/** The markers: long blocks with a sloping facet each side of a channel for the lume. None at 10, short ones at 6 and 9. */
function markers() {
  const steel = new Soup(), lume = new Soup(), w = D.markW / 2, c = D.markLume / 2, top = D.markH;
  const half = [[w, 0], [w, MARK.wall], MARK.side, MARK.lip, [c + 0.035, top], [c, top], [c, MARK.floor]];
  const prof = [...half, ...half.slice().reverse().map(([x, z]) => [-x, z])], e = MARK.end;
  const ends = prof.map(([x, z]) => [x * (1 - e / w), z > 0 ? z - e * (z > MARK.floor ? 0.8 : 0.4) : 0]);   // each end is broken all round
  const cap = THREE.ShapeUtils.triangulateShape(ends.map(p => new THREE.Vector2(...p)), []);
  for (let hour = 1; hour <= 12; hour++) {
    if (hour === 10) continue;
    const t = turned(hour * 30), y0 = hour === 6 || hour === 9 ? D.markInShort : D.markIn, y1 = D.markOut;
    const at = ([x, z], y) => [...t(x, y), Z + z], out = (x, y, z) => [...t(x, y), z];
    for (let i = 0; i + 1 < prof.length; i++) {
      const p = prof[i], q = prof[i + 1], o1 = out(q[1] - p[1], 0, p[0] - q[0]);      // the profile runs from right to left over the top
      // the sloping facets' normals fan out a little, across and along, so each shows a fall of light and not one flat tone
      const fan = Math.abs(p[0] - q[0]) > 0.3 && p[0] * q[0] > 0 ? [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => {
        const t = Math.atan2(q[1] - p[1], p[0] - q[0]) - a * FAN[0], n = out(Math.sin(t), b * FAN[1], Math.cos(t)), k = Math.hypot(...n);
        return n.map(v => v / k);
      }) : null;
      steel.quad(at(p, y0 + e), at(q, y0 + e), at(q, y1 - e), at(p, y1 - e), o1, { ns: fan });
      for (const [y, s] of [[y0, 1], [y1, -1]]) steel.quad(at(p, y + s * e), at(q, y + s * e), at(ends[i + 1], y), at(ends[i], y), [o1[0] + out(0, -s, 0)[0] * 0.1, o1[1] + out(0, -s, 0)[1] * 0.1, o1[2]]);
    }
    for (const [y, s] of [[y0, -1], [y1, 1]]) for (const f of cap) {
      const v = f.map(k => at(ends[k], y)); steel.quad(v[0], v[1], v[2], v[2], out(0, s, 0));
    }
    steel.quad(at(prof[0], y0 + e), at(prof[prof.length - 1], y0 + e), at(prof[prof.length - 1], y1 - e), at(prof[0], y1 - e), [0, 0, -1]);   // a foot, so the shadow is whole
    const strip = [[c, MARK.lume], [-c, MARK.lume]], low = [[c, MARK.floor - 0.05], [-c, MARK.floor - 0.05]];
    lume.quad(at(strip[0], y0 + e / 2), at(strip[1], y0 + e / 2), at(strip[1], y1 - e / 2), at(strip[0], y1 - e / 2), UP);
    for (const [y, s] of [[y0 + e / 2, -1], [y1 - e / 2, 1]]) lume.quad(at(low[0], y), at(low[1], y), at(strip[1], y), at(strip[0], y), out(0, s, 0));
  }
  // the raised dots outside them, at all twelve
  const r = D.dotSize, R = (r * r + D.dotH ** 2) / (2 * D.dotH), a0 = Math.acos(Math.min(1, r / R)), dome = [];
  for (let i = 0; i <= 8; i++) { const a = a0 + (Math.PI / 2 - a0) * i / 8; dome.push([Math.max(0, R * Math.cos(a)), Z + D.dotH - R + R * Math.sin(a)]); }
  const dots = Array.from({ length: 12 }, (_, i) => lathe([[[r, Z - 0.02], [r, dome[0][1]]], dome], { segs: 32 }).translate(...polar(D.dotR, i * 30), 0).toNonIndexed());
  return { steel: steel.geo(), lume: lume.geo(), dots: merge(dots) };
}

export async function buildDial({ M, F }) {
  const group = new THREE.Group(), own = [], aniso = Math.min(8, (M && M.maxAniso) || 1), mine = (x) => { own.push(x); return x; };
  const add = (name, geometry, material, casts = false) => {
    const m = new THREE.Mesh(mine(geometry), material); m.name = name; m.castShadow = casts; m.receiveShadow = true; group.add(m); return m;
  };
  const P = F.print;                                     // this version's colours (looks.js)
  const black = F.grained ? F.dial : mine(F.dial.clone());
  if (!F.grained) { black.normalMap = mine(toothMap(aniso)); black.normalScale.set(0.3, 0.3); }
  // silver cut with rings: the kit's brushed class mirrors the room softly, drawn out across the grooves, so the light goes round
  const silver = mine(lifted(new BrushedMaterial().copy(F.silver), 0.22, 0.2));
  Object.assign(silver, { anisotropy: 0.62, anisotropyRotation: Math.PI / 2, normalMap: mine(grooveMap(aniso)), map: mine(grooveShade(aniso)) });
  silver.map.colorSpace = THREE.SRGBColorSpace;
  const orange = mine(F.ring.clone()); orange.color.set(P.segment); orange.specularIntensity = 0.15;      // printed, so matt like the ring
  orange.normalMap = silver.normalMap; orange.normalScale.set(0.35, 0.35);
  const ink = mine(F.ring.clone()); ink.color.set(P.ink);
  const paint = mine(F.ring.clone()); paint.vertexColors = true; paint.specularIntensity = 0.2;
  const white = mine(F.date.clone()); white.color.set(P.date);

  add('dial plate', plate(F.grained), black);
  add('date frame', dateFrame(), F.frame);
  const disc = add('date figures', dateFigures(), white);
  add('counters', floors(), silver);
  const print = counterPrint();
  add('counter print', print.ink, ink); add('counter segments', print.orange, orange);
  const fifths = ring(P);
  add('seconds ring', fifths.base, paint); add('seconds ring ticks', fifths.ticks, paint);
  const m = markers();
  add('markers', m.steel, F.polished, true); add('marker lume', m.lume, F.lume, true); add('dots', m.dots, F.dots, true);

  let shown = 0;
  const tick = (date) => {
    const d = date.getDate(); if (d === shown) return;
    shown = d; disc.rotation.z = -(WINDOW.angle - (d - 1) * DAY) * DEG;
  };
  return { group, tick, dispose() { for (const x of own) x.dispose(); } };
}
