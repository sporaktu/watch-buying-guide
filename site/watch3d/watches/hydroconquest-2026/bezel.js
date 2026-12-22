// The HydroConquest's bezel: 40 polished lands with round satin scoops between them, the polished rim they break into
// waves, the glossy blue ceramic insert with its sunk white print and the glowing capsule. All of that is `ring`, which
// index.js turns. The flat sapphire, its dark gasket and the steel seat under it stand still, outside the ring.
//
// Shapes are swept with their true normals given point by point (sheet below), so a scoop is a hollow cylinder, a land is
// flat and the thin round between them is what catches the light. Angles are clock degrees: clockwise from 12.
import * as THREE from '../../vendor/three.module.js';
import { merge, BRUSH_TILE } from '../../kit/geo.js';
import { D, DEG, insertZ } from './dims.js';
import { COL, CRYSTAL, capGlare, satinLight } from './finish.js';
import { blueCoat } from './dial.js';
import { square } from './lettering.js';

// NOT IN DIMS: read off Longines's straight-on front picture (21.74 px a mm), averaged over opposite sides because the
// picture's rim stands 3.7 px lower than its middle.
const INSERT_R1 = 19.93;     // insert's outer edge: the white rim ends at r 19.77 at 12, 19.93 at 3 and 9, 20.12 at 6 (dims 19.7)
const MARK_R0 = 16.42;       // the long marks run from here...
const MARK_R1 = 19.27;       // ...to here: 19.17 to 19.34 on five of them (dims 16.38 and 19.18)
const LONG_W = 0.44;         // and are this wide, 0.45 to 0.48 at half brightness (dims 0.38)
const SCOOP_FOOT = 20.45;    // median outline against the white page (dims 20.35)
const SCOOP_R = 0.92;        // radius of the cutter
const SHOULDER = 0.09;       // round between a scoop and a land
const SCOOP_AT = 0;          // a scoop, not a land, stands at 12, on all four sides of the picture
const SHORT = [1, 2, 3, 4, 6, 7, 8, 12, 13, 14];   // no strokes at 9, 10 and 11: the numeral 10 stands there

// The numerals, fitted to the same picture. Each figure is centred at [x, 17.8] in its pair's own frame (x along the
// tangent) and stands on its own radius. OWN_RADIUS = false sets every pair dead straight instead.
const OWN_RADIUS = true;
const FIG = { r: 17.8, cap: 2.31 };
const PAIRS = [
  [10, [['1', 0, 0, 0], ['0', 0.87, 2.5, 0.05]]],
  [20, [['2', -1.72, 2.5, 0.05], ['0', 1.5, 2.6, 0.05]]],
  [30, [['3', -1.59, 2.5, 0.05], ['0', 1.54, 2.6, 0.05]]],
  [40, [['4', -1.48, 2.3, 0.067], ['0', 1.59, 2.6, 0.05]]],
  [50, [['5', -1.55, 2.45, 0.05], ['0', 1.52, 2.6, 0.05]]],
];
// The watch's 1 has a flag and no foot: its outline in the pair's frame, [x, r].
const ONE = [[-1.275, 16.55], [-0.84, 16.57], [-1.0, 19.04], [-1.44, 19.02], [-2.29, 18.11], [-2.0, 17.88], [-1.36, 18.47]];
const WAIST = 0.065;         // the watch's 2 bends this much lower than the font's

const GLOSS = 0.10;          // most the ceramic's clear coat adds: at 0.04 the insert looked matt, at 0.2 it went grey-green at the top
const EDGE = 0.05;           // round between the toothed wall and the rim's top
// NOT IN DIMS: each land's foot is cut back in a flat facet, turned down and in. On ref/crown-zoom.jpg it takes 0.30 of the
// tooth's whole height, and is 1.85 wide at its foot against the land's 1.4, which its depth gives.
const FACET_H = 0.45, FACET_D = 0.4;
const RIM_IN = INSERT_R1 + 0.035;   // the rim's inner wall: a dark hairline stands between it and the insert

/** A sheet of ni by nj points. at(i, j) gives [x, y, z, nx, ny, nz, u, v]; faces turn to agree with the normals. */
function sheet(ni, nj, at) {
  const P = [], N = [], U = [], idx = [];
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) {
    const v = at(i, j), l = Math.hypot(v[3], v[4], v[5]) || 1;
    P.push(v[0], v[1], v[2]); N.push(v[3] / l, v[4] / l, v[5] / l); U.push(v[6] || 0, v[7] || 0);
  }
  const face = (a, b, c) => {
    const p = (k, o) => P[k * 3 + o], ux = p(b, 0) - p(a, 0), uy = p(b, 1) - p(a, 1), uz = p(b, 2) - p(a, 2);
    const vx = p(c, 0) - p(a, 0), vy = p(c, 1) - p(a, 1), vz = p(c, 2) - p(a, 2);
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    if (Math.hypot(x, y, z) < 1e-10) return;
    const s = [0, 1, 2].reduce((t, o) => t + [x, y, z][o] * (N[a * 3 + o] + N[b * 3 + o] + N[c * 3 + o]), 0);
    if (s >= 0) idx.push(a, b, c); else idx.push(a, c, b);
  };
  for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) {
    const a = i * nj + j, b = a + nj;
    face(a, b, b + 1); face(a, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(idx);
  return g;
}

/** A profile of [r, z, nr, nz] swept round the axis from clock angle a0 to a1. uv(r, z, a, i) gives the coordinates. */
function sweep(profile, { a0 = 0, a1 = 360, segs = 180, uv = null } = {}) {
  return sheet(profile.length, segs + 1, (i, j) => {
    const [r, z, nr, nz] = profile[i], a = a0 + (a1 - a0) * j / segs, s = Math.sin(a * DEG), c = Math.cos(a * DEG);
    const t = uv ? uv(r, z, a, i) : [a / 360 * 12, i / 9];
    return [r * s, r * c, z, nr * s, nr * c, nz, t[0], t[1]];
  });
}
/** A quarter round or less: centre, radius, from normal angle p0 to p1 (degrees, 0 outward, 90 up). */
const round = (r, z, k, p0, p1, n) => Array.from({ length: n + 1 }, (_, i) => {
  const p = (p0 + (p1 - p0) * i / n) * DEG;
  return [r + k * Math.cos(p), z + k * Math.sin(p), Math.cos(p), Math.sin(p)];
});

// ------------------------------------------------------------------------------------------------ the toothed edge
const RISE = (D.rimZ - D.toothZ1) / (D.bezelR - D.rimR);
const slopeZ = (r) => D.toothZ1 + (D.bezelR - r) * RISE;   // the rim's polished slope

// Trick, stated: the slope is 16 degrees and would mirror the dim wall in front of the watch; it is shaded as if it fell at
// 34, where it catches the lamps round the studio and shows the bright rim of the photographs.
const LEAN = 34 * DEG;

/** One tooth's outline from above, in the frame of its scoop (x along the tangent, y outward): runs of points
 *  [x, y, nx, ny, length], n pointing out of the metal: the scoop, its two shoulders, the flat land after it. */
function toothOutline() {
  const half = 180 / D.bezelTeeth * DEG, c = [0, SCOOP_FOOT + SCOOP_R], n = [Math.sin(half), Math.cos(half)], t = [Math.cos(half), -Math.sin(half)];
  // centre q of the shoulder's round: SHOULDER under the land and SCOOP_R + SHOULDER from the cutter's centre
  const h = D.bezelR - SHOULDER, ox = n[0] * h - c[0], oy = n[1] * h - c[1], b = ox * t[0] + oy * t[1];
  const k = b * b - (ox * ox + oy * oy - (SCOOP_R + SHOULDER) ** 2), s = -b - Math.sqrt(k), s2 = -b + Math.sqrt(k);
  const cand = [s, s2].map(v => [n[0] * h + t[0] * v, n[1] * h + t[1] * v]).filter(p => p[0] > 0).sort((p, q) => p[0] - q[0]);
  const q = cand[0], end = Math.atan2(q[0] - c[0], c[1] - q[1]);   // the scoop's half angle, from straight down
  // the scoop's points, with one exactly where the facet's foot meets it
  const cross = Math.acos((c[1] * Math.cos(half) - (D.bezelR - FACET_D)) / SCOOP_R) - half, arc = [], scoop = [];
  for (let i = 0; i <= 5; i++) arc.push(-end + (end - cross) * i / 5);
  for (let i = 1; i <= 8; i++) arc.push(-cross + 2 * cross * i / 8);
  for (let i = 1; i <= 5; i++) arc.push(cross + (end - cross) * i / 5);
  for (const a of arc) {
    scoop.push([SCOOP_R * Math.sin(a), c[1] - SCOOP_R * Math.cos(a), -Math.sin(a), Math.cos(a), SCOOP_R * a]);
  }
  const from = Math.atan2(c[1] - q[1], c[0] - q[0]), to = Math.atan2(n[1], n[0]), right = [], NR = 4;
  for (let i = 0; i <= NR; i++) {
    const a = from + (to - from) * i / NR;
    right.push([q[0] + SHOULDER * Math.cos(a), q[1] + SHOULDER * Math.sin(a), Math.cos(a), Math.sin(a), SCOOP_R * end + SHOULDER * Math.abs(a - from)]);
  }
  const left = right.map(([x, y, nx, ny, l]) => [-x, y, -nx, ny, -l]).reverse();
  const e = right[NR], w = 2 * (e[0] * -t[0] + (e[1] - 0) * -t[1]), land = [];   // from the shoulder to the next tooth's
  for (let i = 0; i <= 3; i++) land.push([e[0] + t[0] * w * i / 3, e[1] + t[1] * w * i / 3, n[0], n[1], e[4] + w * i / 3]);
  return { left, scoop, right, land };
}

function toothedRim() {
  const runs = toothOutline(), flank = [], satin = [], bright = [];
  const half = 180 / D.bezelTeeth * DEG, cut = D.bezelR - FACET_D, fl = Math.hypot(FACET_H, FACET_D);
  /** Where a point of the outline meets the facet of the land beside it: its height there, and the facet's foot below it. */
  const footOf = (p) => {
    const s = p[0] < 0 ? -1 : 1, n = [s * Math.sin(half), Math.cos(half)], u = p[0] * n[0] + p[1] * n[1], over = Math.max(0, u - cut);
    return { z: D.bezelZ0 + FACET_H * over / FACET_D, at: [p[0] - n[0] * over, p[1] - n[1] * over], n, over };
  };
  for (let k = 0; k < D.bezelTeeth; k++) {
    const at = (SCOOP_AT + 360 / D.bezelTeeth * k) * DEG, s = Math.sin(at), c = Math.cos(at);
    const place = (p) => [p[0] * c + p[1] * s, -p[0] * s + p[1] * c, p[2] * c + p[3] * s, -p[2] * s + p[3] * c];
    for (const [name, run] of Object.entries(runs)) {
      const P = run.map(place), n = P.length, foot = run.map(footOf), high = P.map(p => slopeZ(Math.hypot(p[0], p[1])) - EDGE);
      // the wall: grain runs up and down it
      (name === 'scoop' ? satin : flank).push(sheet(2, n, (i, j) => {
        const p = P[j], z = i ? high[j] : foot[j].z;
        return [p[0], p[1], z, p[2], p[3], 0, (z + k * 1.7) / BRUSH_TILE, (run[j][4] + k * 3.1) / BRUSH_TILE];
      }));
      // the round at its top and the facet at its foot, then the slope and band in to the insert
      const nz = Math.cos(LEAN), nr = Math.sin(LEAN);
      const rows = [];
      for (let i = 0; i <= 3; i++) rows.push([Math.PI / 2 * i / 3 * 0.9]);
      bright.push(sheet(4, n, (i, j) => {
        const p = P[j], a = rows[i][0], r = Math.hypot(p[0], p[1]), up = Math.sin(a), out = Math.cos(a), d = EDGE * (1 - out);
        const top = i === 3;
        return [p[0] - p[2] * d, p[1] - p[3] * d, high[j] + EDGE * up, top ? nr * p[0] / r + p[2] * 0.05 : p[2] * out, top ? nr * p[1] / r + p[3] * 0.05 : p[3] * out, top ? nz : up];
      }));
      const low = foot.map(f => place([...f.at, ...f.n]));      // the facet's foot, and the way its land faces
      if (foot.some(f => f.over > 1e-6)) bright.push(sheet(2, n, (i, j) => {
        const p = i ? P[j] : low[j], f = low[j];
        return [p[0], p[1], i ? foot[j].z : D.bezelZ0, f[2] * FACET_H / fl, f[3] * FACET_H / fl, -FACET_D / fl];
      }));
      const inner = [[20.36, slopeZ(20.36), nr, nz], [20.29, slopeZ(20.36) + 0.008, 0.05, 1], [20.16, slopeZ(20.36) + 0.012, 0.01, 1],
        ...round(RIM_IN + 0.05, slopeZ(20.36) - 0.039, 0.05, 90, 180, 3), [RIM_IN, 7.2, -1, 0]];
      bright.push(sheet(inner.length + 1, n, (i, j) => {
        const p = P[j], r = Math.hypot(p[0], p[1]), ux = p[0] / r, uy = p[1] / r;
        if (i === 0) return [p[0] - p[2] * EDGE * 0.84, p[1] - p[3] * EDGE * 0.84, high[j] + EDGE * 0.988, nr * ux, nr * uy, nz];
        const [R, z, a, b] = inner[i - 1];
        return [ux * R, uy * R, z, ux * a, uy * a, b];
      }));
      bright.push(sheet(2, n, (i, j) => {          // the underside, over the case's flat top
        const p = low[j], r = Math.hypot(p[0], p[1]);
        return i ? [p[0] / r * 19.3, p[1] / r * 19.3, D.bezelZ0, 0, 0, -1] : [p[0], p[1], D.bezelZ0, 0, 0, -1];
      }));
    }
  }
  bright.push(sweep([[19.35, D.bezelZ0 + 0.1, 1, 0], [19.35, D.caseTop - 0.25, 1, 0]], { segs: 96 }));   // skirt into the case
  bright.push(sweep([[19.35, D.caseTop - 0.25, 0, -1], [18.9, D.caseTop - 0.25, 0, -1]], { segs: 96 }));
  return { flank: merge(flank), satin: merge(satin), bright };
}

// ------------------------------------------------------------------------------------------------ the insert and its print
// The ring is unrolled on the canvas in four strips, a quarter turn each, cut at 45, 135, 225 and 315 degrees where
// nothing is printed. That gives 100 pixels to the millimetre from a small canvas.
const K = 100, MID = 17.8, TOP_R = INSERT_R1 + 0.06, LOW_R = D.insertR0 - 0.06;
const STRIP_W = Math.ceil(MID * Math.PI / 2 * K) + 64, STRIP_H = Math.ceil((TOP_R - LOW_R) * K) + 24;
const quarterOf = (deg) => Math.round((((deg % 360) + 360) % 360) / 90) % 4;
/** Canvas pixel of a point at radius r and clock angle deg, in strip q. */
function pixel(r, deg, q) {
  let d = deg - q * 90;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return [STRIP_W / 2 + d * DEG * MID * K, STRIP_H * q + 12 + (TOP_R - r) * K];
}

/** Everything printed, as [centre angle, polygons of [x, r] about that angle, bold]. */
function printed() {
  const out = [], bar = (deg, w, r0, r1) => out.push([deg, [[[-w / 2, r0], [w / 2, r0], [w / 2, r1], [-w / 2, r1]]], 0]);
  for (const m of [5, 15, 25, 35, 45, 55]) bar(m * 6, LONG_W, MARK_R0, MARK_R1);
  for (const m of SHORT) bar(m * 6, D.minuteW, D.markR0, m === 1 ? D.firstR1 : D.minuteR1);
  // the triangle: its base follows the insert's edge
  const base = [], R = Math.hypot(D.bezelTriHalf, 19.0);
  for (let i = 0; i <= 20; i++) { const x = D.bezelTriHalf * (1 - i / 10); base.push([x, Math.sqrt(R * R - x * x)]); }
  out.push([0, [[[0, D.markR0], ...base]], 0]);
  for (const [min, figs] of PAIRS) for (const [ch, x, w, bold] of figs) {
    if (ch === '1') { out.push([min * 6, [ONE], 0]); continue; }
    const g = square(ch, 1)[0], turn = OWN_RADIUS ? Math.atan2(x, FIG.r) : 0, c = Math.cos(turn), s = Math.sin(turn);
    out.push([min * 6, g.polys.map(poly => poly.map(([a, b]) => {
      const y = ch === '2' ? b - WAIST * (1 - Math.abs(b - 0.5) / 0.5) : b;
      const X = (a - (g.x + g.w / 2)) * w, Y = (y - 0.5) * FIG.cap;
      return [x + X * c + Y * s, FIG.r - X * s + Y * c];
    })), bold]);
  }
  return out;
}

const PRINT = [1, 3, 5].map(i => parseInt(COL.print.slice(i, i + 2), 16));

function insertCanvas(surface) {
  const f = surface ? 0.5 : 1, canvas = document.createElement('canvas');
  canvas.width = Math.round(STRIP_W * f); canvas.height = Math.round(STRIP_H * 4 * f);
  const c = canvas.getContext('2d');
  // surface: red is the clear coat, green the roughness. The print lies in the ceramic with a softer face
  c.fillStyle = surface ? 'rgb(255,150,0)' : COL.blue;
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.scale(f, f);
  c.lineJoin = 'round';
  for (const [deg, polys, bold] of printed()) {
    const q = quarterOf(deg);
    c.beginPath();
    for (const poly of polys) poly.forEach((p, i) => {
      const o = poly[(i + 1) % poly.length], n = Math.max(1, Math.ceil(Math.hypot(o[0] - p[0], o[1] - p[1]) / 0.15));
      for (let k = 0; k < n; k++) {          // straight edges are cut up, because the unrolled strip bends them
        const x = p[0] + (o[0] - p[0]) * k / n, y = p[1] + (o[1] - p[1]) * k / n;
        const [X, Y] = pixel(Math.hypot(x, y), deg + Math.atan2(x, y) / DEG, q);
        if (i === 0 && k === 0) c.moveTo(X, Y); else c.lineTo(X, Y);
      }
      if (i === poly.length - 1) c.closePath();
    });
    c.fillStyle = c.strokeStyle = surface ? 'rgb(70,235,0)' : COL.print;
    // sunk a little into the ceramic: a soft shade along the inside of every edge
    if (bold) for (const [part, tone] of surface ? [[1, 1]] : [[1, 0.8], [0.7, 0.88], [0.4, 0.95], [0.1, 1]]) {
      if (!surface) c.strokeStyle = `rgb(${PRINT.map(v => Math.round(v * tone))})`;
      c.lineWidth = bold * 2 * K * part; c.stroke();
    }
    c.fill('evenodd');
    if (surface || bold) continue;
    c.save(); c.clip('evenodd');
    c.strokeStyle = 'rgba(84,92,102,0.12)';
    for (const w of [4, 8, 13, 19]) { c.lineWidth = w; c.stroke(); }
    c.restore();
  }
  return canvas;
}

/** The insert's body: a slope with rolled edges, in four quarters that carry the strips. */
function insertBody() {
  const s = (D.insertZ1 - D.insertZ0) / (D.insertR1 - D.insertR0), tilt = Math.atan2(1, -s) / DEG, up = Math.hypot(1, s);
  const o = 0.12, i = 0.25, ro = INSERT_R1 - o, ri = D.insertR0 + i;
  const a = round(ro, insertZ(ro) - o * up, o, 0, tilt, 6), b = round(ri, insertZ(ri) - i * up, i, tilt, 180, 10);
  // rows between the two edges, or the print would wobble where one long strip stretches it
  const f = a[a.length - 1], e = b[0], face = Array.from({ length: 7 }, (_, k) => f.map((v, q) => v + (e[q] - v) * (k + 1) / 8));
  const profile = [[INSERT_R1, 7.2, 1, 0], ...a, ...face, ...b, [D.insertR0, 7.2, -1, 0]];
  const parts = [];
  for (let q = 0; q < 4; q++) parts.push(sweep(profile, { a0: q * 90 - 45, a1: q * 90 + 45, segs: 60, uv: (r, z, deg) => {
    const [X, Y] = pixel(r, deg, q);
    return [X / STRIP_W, 1 - Y / (STRIP_H * 4)];
  } }));
  return merge(parts);
}

/** The capsule in the triangle: a raised steel ring with a rounded shoulder, a step in, and a low dome of lume. Built
 *  about its own axis, then laid on the insert's slope at 12. */
function capsule() {
  const R = D.pipRing, L = D.pipLume, h = 0.27, k = 0.075;
  const ring = [[R, -0.25, 1, 0], ...round(R - k, h - k, k, 0, 90, 6), [L + 0.05, h, -0.03, 1], [L + 0.035, h - 0.006, -0.5, 0.86], [L + 0.006, h - 0.05, -0.85, 0.5], [L, h - 0.16, -1, 0]];
  const dome = [], n = 10, r0 = L + 0.02, z0 = h - 0.14, rise = 0.095;
  for (let i = 0; i <= n; i++) { const r = r0 * (1 - i / n), t = 2 * rise * r / (r0 * r0); dome.push([r, z0 + rise * (1 - (r / r0) ** 2), t, 1]); }
  const s = Math.atan2(D.insertZ0 - D.insertZ1, D.insertR1 - D.insertR0);
  return [ring, dome].map((p, part) => {
    const g = sweep(p, { segs: 64 }), P = g.attributes.position, C = [];
    if (part) {        // greyer where the lume meets the steel
      for (let i = 0; i < P.count; i++) { const t = Math.min(1, Math.max(0, r0 - Math.hypot(P.getX(i), P.getY(i))) / 0.13), v = 0.6 + 0.4 * Math.sqrt(t); C.push(v, v, v); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    }
    return g.rotateX(-s).translate(0, D.pipR, insertZ(D.pipR));
  });
}

// ------------------------------------------------------------------------------------------------ crystal
function crystal(M) {
  const R = D.glassR, T = D.glassTop, dz = T - D.glassEdgeZ, dr = R - D.glassTopR, l = Math.hypot(dz, dr);
  const wall = sweep([[R, D.glassUnder + 0.1, 1, 0], [R, D.glassEdgeZ, 1, 0]], { segs: 180 });
  const bevel = sweep([[R, D.glassEdgeZ, dz / l, dr / l], [D.glassTopR, T, dz / l, dr / l]], { segs: 180 });
  const top = sweep([[D.glassTopR, T, 0, 1], [8, T, 0, 1], [0, T, 0, 1]], { segs: 96 });
  const under = sweep([[R - 0.05, D.glassUnder, 0, -1], [8, D.glassUnder, 0, -1], [0, D.glassUnder, 0, -1]], { segs: 96 });
  const outer = M.crystal.clone(), inner = M.crystalInner.clone();
  outer.specularIntensity = CRYSTAL.outer; inner.specularIntensity = CRYSTAL.inner;
  outer.roughness = inner.roughness = 0.13;      // a mirror here would show the steps of the room's map over the dial
  capGlare(outer, CRYSTAL.glare); capGlare(inner, CRYSTAL.glare);
  const a = new THREE.Mesh(merge([wall, bevel, top]), outer), b = new THREE.Mesh(under, inner);
  a.name = 'crystal'; b.name = 'crystal underside';
  a.renderOrder = 3; b.renderOrder = 2;
  return [a, b];
}

export async function buildBezel({ M, F, report }) {
  const group = new THREE.Group(), ring = new THREE.Group();
  ring.name = 'turning bezel';
  group.add(ring);
  const add = (to, name, geometry, material, { cast = false, receive = true } = {}) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name; mesh.castShadow = cast; mesh.receiveShadow = receive;
    to.add(mesh);
    return mesh;
  };

  const rim = toothedRim(), [cup, lume] = capsule();
  add(ring, 'rim', merge([...rim.bright, cup]), F.flank);
  add(ring, 'lands', rim.flank, F.flank, { cast: true });
  // the scoops' satin is finer than the kit's: an even sheen with hardly a line in it
  const fine = satinLight(M.satin.clone());
  fine.map = null; fine.normalScale.set(0.1, 0.1); fine.color.multiplyScalar(0.88);
  add(ring, 'scoops', rim.satin, fine, { cast: true });
  const glow = F.lumeBlue.clone();
  glow.vertexColors = true;
  add(ring, 'capsule', lume, glow);

  const colour = new THREE.CanvasTexture(insertCanvas(false)), surface = new THREE.CanvasTexture(insertCanvas(true));
  colour.colorSpace = THREE.SRGBColorSpace;
  for (const t of [colour, surface]) t.anisotropy = M.maxAniso || 8;
  const ceramic = blueCoat(F.ceramic.clone(), GLOSS);
  ceramic.map = colour; ceramic.clearcoatMap = ceramic.roughnessMap = surface;
  ceramic.roughness = F.ceramic.roughness * 255 / 150;
  ceramic.clearcoatRoughness = 0.13;      // softer than F.ceramic's: the reflections' edges showed the steps of the room's map
  add(ring, 'insert', insertBody(), ceramic);

  for (const mesh of crystal(M)) group.add(mesh);
  // The gasket: a black line in the gap between glass and insert, and black down behind the seat. The steel seat the glass
  // stands in shows through it as the grey band between the insert and the rehaut, with a bright line at its foot.
  const g0 = D.rehautZ - 0.2, gapZ = insertZ(D.insertR0) - 0.2, line = gapZ - 0.12;
  add(group, 'gasket', merge([
    sweep([[D.insertR0 - 0.01, g0, 1, 0], [D.insertR0 - 0.01, gapZ, 1, 0]], { segs: 160 }),
    sweep([[D.insertR0 + 0.05, gapZ, 0, 1], [D.glassR + 0.012, gapZ, 0, 1]], { segs: 160 }),
    sweep([[D.glassR + 0.012, gapZ, -1, 0], [D.glassR + 0.012, line - 0.03, -1, 0]], { segs: 160 }),
    sweep([[D.rehautR + 0.02, g0, -1, 0], [D.rehautR + 0.02, g0 + 0.09, -1, 0]], { segs: 160 }),
  ]), M.gasket);
  add(group, 'seat', merge([
    sweep([[D.glassR + 0.012, line, -0.9, 0.44], [D.glassR + 0.008, 7.4, -0.84, 0.55], [D.glassR + 0.005, g0 + 0.07, -0.76, 0.65]], { segs: 160 }),
    sweep([[D.glassR + 0.05, g0 + 0.07, -0.2, 1], [D.glassR - 0.12, g0 + 0.07, -0.2, 1]], { segs: 160 }),
    sweep([[D.glassR - 0.12, g0 + 0.07, 0.5, 0.87], [D.rehautR + 0.01, g0 + 0.13, 0.5, 0.87]], { segs: 160 }),
  ]), M.rehaut);

  // checks of its own
  const box = new THREE.Box3().setFromObject(ring), wide = Math.max(box.max.x, -box.min.x);
  if (Math.abs(wide - D.bezelR) > 0.05) report.warnings.push(`bezel: ${wide.toFixed(3)} from the axis to a land, not ${D.bezelR}`);
  if (Math.abs(box.min.z - (D.caseTop - 0.25)) > 0.01) report.warnings.push(`bezel: its skirt ends at ${box.min.z.toFixed(2)}`);
  let triangles = 0, meshes = 0;
  group.traverse(o => { if (o.isMesh) { meshes++; triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
  report.bezel = { triangles, meshes, canvas: `${STRIP_W} x ${STRIP_H * 4}` };
  return { group, ring, dispose() { colour.dispose(); surface.dispose(); } };
}
