// The dial: all under the glass that stands still but the display. A grey plate with a notch cut round every hour block; one step
// down a dark ring; the notched ring in two slopes with its minute lines, broken at every hour by the block that bridges the step
// and by a grey plate behind it; a level light panel between 4 and 5; the day dial at 9; the display's surround; the print.
//
// Everything is real geometry, the print too: flat letters 0.015 mm over what they are printed on. The studio's light reaches into
// every gap, so depth is painted: each vertex carries a grey (tone) that falls towards the bottom of a wall or a slot.
//
// Sources: [D] Casio's line drawing, 14.1 pixels a mm (unrolled about the axis for all that is round); [R] Casio's front picture,
// 32.7 pixels a mm, axis at 1017, 748: the drawing shows no words, so all the print is [R]; MTR's wrist picture for the heights, its
// camera fitted to 24 corners of the plate: good to 0.3 mm in height. Clock angles are degrees clockwise from 12.
import * as THREE from '../../vendor/three.module.js';
import { roundPoly, insetPoly, polyArea, TAU, DEG } from '../../kit/geo.js';
import { D } from './dims.js';
import { GRAIN_TILE } from './finish.js';
import { line, place } from './letters.js';

const EASE = 0.07;        // [E] the rounding of the plate's edges
const LOW = D.troughZ - 0.05;     // walls run on to here, under the floor
// NOT IN DIMS: the blocks at 8 and 10 begin further out than their neighbours, so that they clear the day dial's half ring: their
// notches begin at 11.33 in the drawing, those of 1, 2, 7 and 11 at 10.73.
const BLOCK = { ...D.markers, 8: { ...D.markers[8], r0: 11.65 }, 10: { ...D.markers[10], r0: 11.65 } };
// NOT IN DIMS: the blocks at 4 and 5 end in a slanting face, parallel to the display's edge at half past 4: this far from the axis [D, R]
const SLANT = { foot: 11.85, notch: 11.6 };
// NOT IN DIMS: air beside a block in its notch: 0.18 at the narrow ones, 0.29 at 12, 3 and 6; D.notchGap is the air before it [D]
const sideAir = (h) => (h % 3 ? 0.18 : 0.29);
// NOT IN DIMS: the blocks' second crease and end, where they are nearly level again [D for r, E for z]
const BEND = { r2: 14.45, z2: 7.98, r3: 14.96, z3: 8.04 };
// NOT IN DIMS: the notched ring first rises as a wall (13.8 to 14.1), then come its two slopes, then a steep rim from 15.75 [D for r, E for z]
const RING = { r0: 13.8, r1: 14.1, z1: 6.8, rim: 15.75, rimZ: 7.85, line0: 14.36, line: 0.36, deep: 0.14 };
// NOT IN DIMS: a minute mark across: a thin bar standing 0.05 proud between two narrow cuts [R: two dark lines 0.23 apart; Casio's lit picture]
const MARK = [[-0.21, 0], [-0.18, 0.03], [-0.17, RING.deep], [-0.115, RING.deep], [-0.105, 0], [-0.095, -0.03], [-0.07, -0.05]];
const slope = (r) => D.ringStepZ + (r - D.ringStepR) * (RING.rimZ - D.ringStepZ) / (RING.rim - D.ringStepR);
// NOT IN DIMS: the light panel [D for r, E for z]
const PANEL = { r0: 13.47, r1: 14.62, z0: 7.0, z1: 7.22, hollow: 0.035 };
// NOT IN DIMS: the display's surround. cut: the opening in the plate; tray: the sunk grey piece with DST, HND, MUTE, ALM, SIG [D for x and y, E for z]
const TOP_Y = -1.68, LEFT_X = -3.32, FOOT_Y = -10.34, SLANT_C = 15.55, HND_Y = -4.5, FALL_C = 4.37, TRAY_Z = 5.5, TRAY_R = 12.92;
// NOT IN DIMS: the half ring's face ends at 5.2 and a lip goes on to 5.66; the ticks on the disc [D, R]
const DAY = { faceR: 5.2, lipR: 5.66, tick: [2.6, 3.42, 0.2], tickDeep: 0.14, edge: 0.11 };
const PRINT_UP = 0.015;

// NOT IN finish.js: this part's colours, set by comparing the front view with Casio's front picture (plate 79 81 81, G-SHOCK 151 152 154 there):
// finish.js's own come out violet on level faces under the studio light, and its paints far too bright for the all-black watch.
const TONE = { dial: '#393b3d', trough: '#323335', ring: '#2b2d30', block: '#24262a', blockEnd: '#6d6f73', dayFace: '#36383b', dayRing: '#212326', panel: '#515356', words: '#777a7c', small: '#5f6163' };

const TYPE = {            // letters.js styles, set on the front picture [R]
  shock: { v: 0.33, t: 0.25, r: 0.26, wide: 1.56 }, casio: { v: 0.17, t: 0.145, r: 0.25, wide: 1.5 },
  small: { v: 0.17, t: 0.14, r: 0.2, wide: 0.88 },
  day: { v: 0.2, t: 0.17, r: 0.2, wide: 1.15 }, su: { v: 0.18, t: 0.16, r: 0.2, wide: 0.88 },
};

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const axes = (deg) => { const s = Math.sin(deg * DEG), c = Math.cos(deg * DEG); return { u: [s, c], v: [c, -s] }; };      // outward, and clockwise across it
const at = (deg, a, t = 0) => { const { u, v } = axes(deg); return [u[0] * a + v[0] * t, u[1] * a + v[1] * t]; };

/** Lets the painted depth (vertex colour) hold back a material's reflections as well as its own colour. Only the key lamp casts shadows: the
 *  others reach faces the bezel would shade and glare on them, so what lies deep is also made rougher. */
function shaded(m) {
  m.vertexColors = true;
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nfloat open = vColor.r * vColor.r; material.roughness = mix( 0.9, material.roughness, vColor.r ); material.specularColor *= open; material.specularColorBlended *= open; material.specularF90 *= open;'); };
  m.customProgramCacheKey = () => 'ga2100-dial-shaded';
  return m;
}
/** Collects triangles with normals and uv in mm / GRAIN_TILE. */
class Skin {
  constructor() { this.p = []; this.n = []; this.t = []; }
  corner(p, n, u) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.t.push(u[0] / GRAIN_TILE, u[1] / GRAIN_TILE); }
  /** Four corners anticlockwise from outside; ns: one normal or four; us: four uv in mm. */
  quad(q, ns, us) { const N = (i) => (Array.isArray(ns[0]) ? ns[i] : ns); for (const i of [0, 1, 2, 0, 2, 3]) this.corner(q[i], N(i), us[i]); }
  /** A flat facet, anticlockwise from outside; its uv lies in its own plane. */
  facet(q) {
    const n = unit(cross(sub(q[1], q[0]), sub(q[2], q[0]))), e = unit(Math.abs(n[2]) > 0.95 ? [1, 0, 0] : [-n[1], n[0], 0]), f = cross(n, e);
    const uv = (p) => [p[0] * e[0] + p[1] * e[1] + p[2] * e[2], p[0] * f[0] + p[1] * f[1] + p[2] * f[2]];
    for (let i = 1; i < q.length - 1; i++) for (const p of [q[0], q[i], q[i + 1]]) this.corner(p, n, uv(p));
  }
  /** A flat face at height z inside a closed line, with holes. to3: where (x, y) of the line lies in space (default: level). */
  face(outline, z, { holes = [], down = false, to3 = null } = {}) {
    const V = (l) => l.map(q => new THREE.Vector2(q[0], q[1])), all = [...outline, ...holes.flat()], tris = THREE.ShapeUtils.triangulateShape(V(outline), holes.map(V));
    const put = to3 || (([x, y]) => [x, y, z]);
    let area = 0;
    for (const [i, j, k] of tris) {
      const a = all[i], b = all[j], c = all[k], s = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); area += Math.abs(s) / 2;
      const o = (s > 0) !== down ? [a, b, c] : [a, c, b], P = o.map(put), n = unit(cross(sub(P[1], P[0]), sub(P[2], P[0])));
      P.forEach((p, m) => this.corner(p, n, o[m]));
    }
    const want = Math.abs(polyArea(outline)) - holes.reduce((s, h) => s + Math.abs(polyArea(h)), 0);
    if (Math.abs(area - want) > 0.01 * Math.max(1, want)) this.torn = `a face came out ${area.toFixed(2)} square mm, not ${want.toFixed(2)}`;
    return this;
  }
  /**
   * A wall along a line of [x, y] with the solid on its left. prof: [set in, z] from the foot up. Corners of the line and of the
   * profile under 32 degrees are smooth, sharper ones creases.
   */
  wall(path, prof, closed = true) {
    const n = path.length, m = closed ? n : n - 1, dir = [], len = [0];
    for (let i = 0; i < m; i++) { const a = path[i], b = path[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9; dir.push([(b[0] - a[0]) / l, (b[1] - a[1]) / l]); len.push(len[i] + l); }
    const SMOOTH = Math.cos(32 * DEG), out = (d) => [d[1], -d[0]], mean = (a, b) => { const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l]; };
    const miter = path.map((_, i) => {
      const a = dir[closed ? (i + m - 1) % m : Math.max(0, i - 1)], b = dir[Math.min(i, m - 1) % m], k = 1 / Math.max(0.25, 1 + a[0] * b[0] + a[1] * b[1]);
      return [(-a[1] - b[1]) * k, (a[0] + b[0]) * k];
    });
    const side = (i, end) => { const j = end ? (i + 1) % m : (i + m - 1) % m; if (!closed && (end ? i === m - 1 : i === 0)) return out(dir[i]); const a = dir[i], b = dir[j]; return a[0] * b[0] + a[1] * b[1] > SMOOTH ? mean(out(a), out(b)) : out(a); };
    const seg = [], up = [0];
    for (let k = 1; k < prof.length; k++) { const a = prof[k - 1], b = prof[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9; seg.push([(b[1] - a[1]) / l, (b[0] - a[0]) / l]); up.push(up[k - 1] + l); }
    const tilt = (k, end) => { const b = seg[end ? k + 1 : k - 1], a = seg[k]; return b && a[0] * b[0] + a[1] * b[1] > SMOOTH ? mean(a, b) : a; };
    const P = (i, k) => { const j = i % n; return [path[j][0] + miter[j][0] * prof[k][0], path[j][1] + miter[j][1] * prof[k][0], prof[k][1]]; };
    const N = (h, q) => [h[0] * q[0], h[1] * q[0], q[1]];
    for (let i = 0; i < m; i++) for (let k = 0; k < seg.length; k++) {
      const h0 = side(i, false), h1 = side(i, true), q0 = tilt(k, false), q1 = tilt(k, true);
      this.quad([P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1)], [N(h0, q0), N(h1, q0), N(h1, q1), N(h0, q1)], [[len[i], up[k]], [len[i + 1], up[k]], [len[i + 1], up[k + 1]], [len[i], up[k + 1]]]);
    }
    return this;
  }
  /**
   * A surface round the axis. prof: [r, z] going outward, seen from above or from the axis; from and to: clock angles (radians), numbers or
   * functions of r. step: the widest piece, degrees.
   */
  round(prof, from, to, step = 2) {
    const A = typeof from === 'function' ? from : () => from, B = typeof to === 'function' ? to : () => to, SMOOTH = Math.cos(32 * DEG), rm = prof[prof.length - 1][0];
    const n = Math.max(1, Math.ceil((B(rm) - A(rm)) / (step * DEG) - 1e-6)), seg = [], up = [0];
    for (let k = 1; k < prof.length; k++) { const a = prof[k - 1], b = prof[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9; seg.push([-(b[1] - a[1]) / l, (b[0] - a[0]) / l]); up.push(up[k - 1] + l); }
    const tilt = (k, end) => { const b = seg[end ? k + 1 : k - 1], a = seg[k]; if (!b || a[0] * b[0] + a[1] * b[1] < SMOOTH) return a; const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l]; };
    const P = (i, k) => { const [r, z] = prof[k], a = A(r) + (B(r) - A(r)) * i / n; return { p: [r * Math.sin(a), r * Math.cos(a), z], a, u: [a * rm, up[k]] }; };
    for (let k = 0; k < seg.length; k++) {
      const q0 = tilt(k, false), q1 = tilt(k, true), N = (a, q) => [q[0] * Math.sin(a), q[0] * Math.cos(a), q[1]];
      for (let i = 0; i < n; i++) { const c = [P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1)]; this.quad(c.map(o => o.p), [N(c[0].a, q0), N(c[1].a, q0), N(c[2].a, q1), N(c[3].a, q1)], c.map(o => o.u)); }
    }
    return this;
  }
  /** The geometry: tone(x, y, z, nz) gives each corner's grey, 0 to 1. */
  done(tone = null) {
    const g = new THREE.BufferGeometry(), c = [];
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2));
    for (let i = 0; i < this.p.length; i += 3) { const s = tone ? tone(this.p[i], this.p[i + 1], this.p[i + 2], this.n[i + 2]) : 1; c.push(s, s, s); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    return g;
  }
}
/** The rounding of an edge, as wall() takes it: from upright to level, e wide, up to z. */
const eased = (e, z, n = 3) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI / 2; return [e * (1 - Math.cos(a)), z - e * (1 - Math.sin(a))]; });
/** Moves every corner by f([x, y, z]); the normals follow. */
function bend(g, f) {
  const p = g.attributes.position, n = g.attributes.normal, h = 1e-3;
  for (let i = 0; i < p.count; i++) {
    const a = [p.getX(i), p.getY(i), p.getZ(i)], m = [n.getX(i), n.getY(i), n.getZ(i)], e = Math.abs(m[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], s = unit(cross(m, e)), t = cross(m, s), o = f(a);
    const w = unit(cross(sub(f(a.map((v, k) => v + s[k] * h)), o), sub(f(a.map((v, k) => v + t[k] * h)), o)));
    p.setXYZ(i, ...o); n.setXYZ(i, ...w);
  }
  return g;
}
const sector = (r, a0, a1, step = 1.5) => { const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / step)); return Array.from({ length: n + 1 }, (_, i) => at(a0 + (a1 - a0) * i / n, r)); };
const clock = ([x, y]) => (Math.atan2(x, y) / DEG + 360) % 360;

/** The slanting end of the blocks at 4 and 5: how far out it lies at t across the block, c from the axis. */
const slantAt = (h, c, t) => { const d = (135 - h * 30) * DEG; return (c - t * Math.sin(d)) / Math.cos(d); };
function notch(h) {       // clockwise: rim, two inner corners, rim
  const b = BLOCK[h], w = b.w / 2 + sideAir(h), a = Math.sqrt(D.dialR ** 2 - w * w), r = b.r0 - D.notchGap, inner = (t) => (h === 4 || h === 5 ? slantAt(h, SLANT.notch, t) : r);
  // a side too short to be rounded at both its ends (4 and 5, 0.14 long) keeps its corners: 1e-7 is no rounding, but still a corner
  const side = (t) => { const short = a - inner(t) < 0.3; return [[...at(h * 30, a, t), short ? 1e-7 : 0.13], [...at(h * 30, inner(t), t), short ? 1e-7 : 0.1]]; }, [p, q] = side(-w), [e, f] = side(w);
  return [p, q, f, e];
}

/** The plate's outline, one line: every cut in it opens to its rim. Anticlockwise. */
function plateLine() {
  const R = D.dialR, out = [], d = D.day, cr = d.r + 0.06, plain = (l) => l.map(p => [...p, 0]);
  const arcTo = (deg, last = false) => { const a0 = clock(out[out.length - 1]); let a1 = deg; while (a1 < a0) a1 += 360; const s = sector(R, a0, a1); out.push(...plain(s.slice(1, last ? undefined : -1))); };
  const dayArc = (r, a0, a1) => { const n = Math.ceil((a1 - a0) / 3); return Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * DEG; return [d.x + r * Math.cos(a), r * Math.sin(a), 0]; }); };
  for (let h = 12, k = 0; k < 12; k++, h = k) {
    if (h === 9) {        // the day dial's cut: round the disc's lower side, out to the half ring, round it and back
      const x = (cr * cr - R * R - d.x * d.x) / (-2 * d.x), y = Math.sqrt(R * R - x * x), a = Math.atan2(y, x - d.x) / DEG;
      arcTo(clock([x, -y])); out.push([x, -y, 0.15], ...dayArc(cr, 360 - a, 270).slice(1, -1));
      out.push([d.x, -cr, 0.1], [d.x, -d.r2, 0.1], ...dayArc(d.r2, 270, 450).slice(1, -1), [d.x, d.r2, 0.1], [d.x, cr, 0.1], ...dayArc(cr, 90, a).slice(1, -1), [x, y, 0.15]);
      continue;
    }
    const q = notch(h);
    if (k) arcTo(clock(q[0]));
    out.push(...q);
    if (h === 3) {        // the display's opening
      const e = Math.sqrt(R * R - TOP_Y * TOP_Y), f = Math.sqrt(R * R - HND_Y * HND_Y);
      out.push([e, TOP_Y, 0.12], [TOP_Y + FALL_C, TOP_Y, 0.1], [LEFT_X, LEFT_X - FALL_C, 0.1], [LEFT_X, FOOT_Y, 0.1], [FOOT_Y + SLANT_C, FOOT_Y, 0.1], [HND_Y + SLANT_C, HND_Y, 0.1], [f, HND_Y, 0.1]);
    }
  }
  arcTo(clock(out[0]));
  // a corner needs room to be rounded: the arcs' points close to one go
  const room = out.filter(p => p[2] || !out.some(q => q[2] && Math.hypot(p[0] - q[0], p[1] - q[1]) < (q[2] > 0.14 ? 1 : 0.45)));
  const l = roundPoly(room, 0, 3).filter((p, i, a) => { const b = a[(i + 1) % a.length]; return Math.hypot(p[0] - b[0], p[1] - b[1]) > 1e-4; });
  return polyArea(l) < 0 ? l.reverse() : l;
}

/** An hour block, in its own plane first (out, up, across), then set at its hour. */
function block(h) {
  const b = BLOCK[h], w = b.w / 2, z = D.markerTop, e = 0.09, cut = h === 4 || h === 5, front = cut ? slantAt(h, SLANT.foot, 0) : b.r0 - 0.08, lean = 0.02;
  const side = roundPoly([[front, LOW, 0], [BEND.r3, LOW, 0], [BEND.r3, BEND.z3, 0.1], [BEND.r2, BEND.z2, 0.12], [D.markerCrease, z, 0.12], [front + 0.12, z, 0.13]], 0, 3);
  const half = w - 0.06, s = new Skin(), up = eased(e, half), prof = [...up.slice().reverse().map(([i, t]) => [i, -t]), ...up], cap = insetPoly(side, e);
  s.wall(side, prof); s.face(cap, half); s.face(cap, -half, { down: true });
  const { u, v } = axes(h * 30), far = D.markerCrease - 0.05;
  const g = bend(s.done(), ([a, y, t]) => {
    const T = t + Math.sign(t) * Math.min(Math.abs(t) / half, 1) * Math.max(0, z - y) * lean;
    const A = cut && a < far ? a + (slantAt(h, SLANT.foot, T) - front) * (far - a) / (far - front) : a;
    return [u[0] * A + v[0] * T, u[1] * A + v[1] * T, y];
  });
  return { g, torn: s.torn };
}

export async function buildDial({ F, report }) {
  const group = new THREE.Group(); group.name = 'dial';
  const mats = {}, own = [];
  const mat = (k, more = {}) => { const id = k + JSON.stringify(more); if (!mats[id]) { const m = shaded(F[k].clone()); m.color.set(TONE[k]); for (const [q, v] of Object.entries(more)) (m[q] && m[q].isColor ? m[q].set(v) : (m[q] = v)); m.name = `ga2100 dial ${k}`; own.push(m); mats[id] = m; } return mats[id]; };
  const add = (g, m, name, cast = true) => { const o = new THREE.Mesh(g, m); o.name = `dial ${name}`; o.castShadow = cast; o.receiveShadow = true; group.add(o); return o; };
  const put = (s, m, name, tone, cast) => { if (s.torn) report.warnings.push(`dial ${name}: ${s.torn}`); return add(s.done(tone), m, name, cast); };
  // how open a point is to the light: 0.3 at the bottom of a wall that ends at `top`, 1 at its edge
  const wallTone = (top) => (x, y, z, nz) => (nz > 0.95 ? 1 : clamp(0.3 + 0.7 * (z - D.troughZ) / (top - D.troughZ), 0.3));
  const pit = mat('trough', { color: '#15161a', specularIntensity: 0.25, roughness: 0.7 });

  // ---- the plate
  const rim = plateLine(), plate = new Skin(), size = polyArea(rim);
  if (!(size > 250 && size < 320)) report.warnings.push(`dial: the plate is ${size.toFixed(0)} square mm`);      // 491 for the whole disc
  plate.wall(rim, [[0, LOW], ...eased(EASE, D.dialZ)]); plate.face(insetPoly(rim, EASE), D.dialZ);
  for (let h = 1; h <= 12; h++) if (h !== 9) {      // the thin raised lip round each notch [Casio's lit picture]
    const [a, b, c, e] = notch(h), short = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.min(0.09, l / 3) / l; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, 0]; };
    const trim = roundPoly([short(a, b), b, c, short(e, c), [0, 0, 0]], 0, 3).slice(0, -1).reverse();
    plate.wall(trim, [[-0.004, LOW], [-0.004, D.dialZ + 0.02], [0.02, D.dialZ + 0.045], [0.08, D.dialZ + 0.045], [0.125, D.dialZ - 0.01]], false);
  }
  put(plate, mat('dial'), 'plate', wallTone(D.dialZ - 0.05));

  // ---- the floors: dark under the plate, where only its cuts let one look down; the ring round it; and one under the display
  const lcd = D.lcd.slice().reverse(), circle = (r, n = 180) => sector(r, 360, 0, 360 / n).slice(0, -1), under = new Skin(), floor = new Skin();
  under.face(circle(12.42), D.troughZ, { holes: [lcd] });
  under.facet([[-4, -10, D.lcdZ - 0.12], [11.5, -10, D.lcdZ - 0.12], [11.5, -1, D.lcdZ - 0.12], [-4, -1, D.lcdZ - 0.12]]);
  put(under, pit, 'floor', null, false);
  floor.round([12.38, 12.5, 12.62, 12.85, 13.2, 13.5, 13.7, 13.85, 16.4].map(r => [r, D.troughZ]), 0, TAU, 1);
  const beside = (x, y) => { const a = clock([x, y]), h = Math.round(a / 30) || 12, t = Math.abs((x * Math.cos(h * 30 * DEG) - y * Math.sin(h * 30 * DEG))) - (BLOCK[h] || BLOCK[12]).w / 2; return 0.35 + 0.65 * clamp(t / 0.55); };
  put(floor, mat('trough'), 'step', (x, y) => { const r = Math.hypot(x, y); return beside(x, y) * Math.min(0.45 + 0.55 * clamp((r - 12.45) / 0.4), 0.55 + 0.45 * clamp((13.85 - r) / 0.5)); }, false);

  // ---- the notched ring, from hour to hour
  const ring = new Skin(), lines = new Skin(), seats = new Skin(), slot = (h) => BLOCK[h || 12].w / 2 + 0.02;
  const edge = (deg, t) => (r) => deg * DEG + Math.asin(t / r);
  const rimTop = [[RING.rim, RING.rimZ], [15.98, D.ringTopZ - 0.1], [16.02, D.ringTopZ - 0.03], [D.ringR, D.ringTopZ], [16.4, D.ringTopZ], [16.42, 7.6]];
  const upper = (r) => [r, slope(r)];
  for (let h = 0; h < 12; h++) {
    const lit = h === 4, S = [D.ringStepR, D.ringStepZ], g0 = lit ? 15.0 : RING.line0, low = (r) => RING.z1 + 0.05 + (r - 14.16) * (D.ringStepZ - RING.z1 - 0.05) / (D.ringStepR - 14.16);
    const foot = lit ? [[14.56, LOW], [14.58, 6.9], [14.86, 6.95], [14.91, 7.46], [14.95, 7.54], [15.0, slope(15.0)]] : [[RING.r0, LOW], [RING.r1 - 0.02, RING.z1 - 0.1], [RING.r1 + 0.01, RING.z1 - 0.02], [14.16, RING.z1 + 0.05], [RING.line0, low(RING.line0)]];
    const slopes = lit ? [[15.0, slope(15.0)], upper(RING.rim)] : [[RING.line0, low(RING.line0)], [14.89, low(14.89)], [15.01, slope(15.01)], upper(RING.rim)];
    const A = edge(h * 30, slot(h)), B = edge(h * 30 + 30, -slot((h + 1) % 12)), cuts = [1, 2, 3, 4].map(m => h * 5 + m).filter(m => m !== 1 && m !== 59), half = 0.21, across = [...MARK, ...MARK.slice().reverse().map(([t, q]) => [-t, q])];
    let from = A;
    for (const m of cuts) {
      const deg = m * 6, E = (t) => edge(deg, t); ring.round([...foot, ...slopes.slice(1), ...rimTop.slice(1)], from, E(-half)); from = E(half);
      ring.round(foot, E(-half), E(half)); ring.round(rimTop, E(-half), E(half));
      const P = ([r, z], [t, q]) => [...at(deg, Math.sqrt(r * r - t * t), t), z - q], start = slopes[0], end = slopes[slopes.length - 1];
      for (let j = 1; j < across.length; j++) {
        const a = across[j - 1], b = across[j], a0 = [a[0], 0], b0 = [b[0], 0], cut = a[1] > 0 || b[1] > 0;
        for (let k = 1; k < slopes.length; k++) lines.facet([P(slopes[k - 1], a), P(slopes[k - 1], b), P(slopes[k], b), P(slopes[k], a)]);
        const shut = (o) => [P(o, a), P(o, b), ...(b[1] ? [P(o, b0)] : []), ...(a[1] ? [P(o, a0)] : [])];      // seen from the axis
        if (a[1] || b[1]) { lines.facet(cut ? shut(start).reverse() : shut(start).reverse()); if (cut) lines.facet(shut(end)); }
      }
    }
    const whole = [...foot, ...slopes.slice(1), ...rimTop.slice(1)]; ring.round(whole, from, B);
    // the ring's cut ends beside the two blocks
    const cutEnd = (deg, t, flip) => { const l = [...whole, [whole[0][0], LOW]].slice(0, -1).concat([[16.42, LOW]]), q = polyArea(l) > 0 ? l : l.slice().reverse(); ring.face(q, 0, { down: flip, to3: ([r, z]) => [...at(deg, Math.sqrt(r * r - t * t), t), z] }); };
    cutEnd(h * 30, slot(h), true); cutEnd(h * 30 + 30, -slot((h + 1) % 12), false);
    // the seat of the grey plate, a little lower than the slope, and the plate
    const o = slot(h), seat = [[15.03, LOW], [15.03, slope(15.03) - 0.14], [15.97, slope(15.97) - 0.14], [15.97, D.ringTopZ - 0.05], [16.02, D.ringTopZ], [16.4, D.ringTopZ], [16.42, 7.6]];
    seats.round(seat, edge(h * 30, -o), edge(h * 30, o));
    const p = o - 0.14, end = new Skin(), l = roundPoly([[15.05, -p], [15.96, -p], [15.96, p], [15.05, p]], 0.05, 2), { u, v } = axes(h * 30), n = h || 12;
    end.wall(l, [[0, -0.25], ...eased(0.035, 0.05, 2)]); end.face(insetPoly(l, 0.035), 0.05);
    // seen in its own plane out is x and clockwise is y, which turns the other way about z: so the line is mirrored back
    const g = bend(end.done(), ([a, t, z]) => [u[0] * a - v[0] * t, u[1] * a - v[1] * t, slope(a) + z]);
    add(g, mat('blockEnd'), `end plate ${n}`);
  }
  const ringTone = (x, y, z, nz) => { const r = Math.hypot(x, y), a = clock([x, y]); if (a > 122 && a < 148 && r < 14.96) return 0.42; return r < 14.12 || (nz < 0.3 && r < 15) ? clamp(0.22 + 0.5 * (z - D.troughZ) / (RING.z1 - D.troughZ), 0.22) : r > RING.rim + 0.01 ? 0.85 : 1; };
  put(ring, mat('ring'), 'ring', ringTone);
  put(lines, mat('ring', { specularIntensity: 0.4 }), 'minute lines', (x, y, z) => { const r = Math.hypot(x, y), top = r < D.ringStepR ? RING.z1 + (r - 14.1) * 0.88 : slope(r); return clamp(1 - (top - z) / RING.deep * 0.75, 0.22, 1); }, false);
  put(seats, mat('ring', { specularIntensity: 0.4 }), 'ring seats', (x, y, z) => (z < D.ringTopZ - 0.2 ? 0.3 : 0.85));

  // ---- the light panel: a level, lighter piece where the ring's lower slope would be; the lamp sits under it
  // With it goes the floor before it, from the plate's edge: on Casio's lit picture the light fills both, up to the display's frame.
  const panel = new Skin(), side45 = (t, deg) => (r) => deg * DEG + Math.asin(t / r), P0 = side45(0.99, 120), P1 = side45(-0.99, 150), mid = (PANEL.r0 + PANEL.r1) / 2, wide = PANEL.r1 - PANEL.r0;
  const lie = (r) => PANEL.z0 + (r - PANEL.r0) / wide * (PANEL.z1 - PANEL.z0) - PANEL.hollow * (1 - ((r - mid) / wide * 2) ** 2), pr = [0.06, 0.2, 0.4, 0.6, 0.8, 0.94].map(k => PANEL.r0 + wide * k);
  const sheet = [[PANEL.r0, LOW], [PANEL.r0, PANEL.z0 - 0.09], [PANEL.r0 + 0.02, PANEL.z0 - 0.04], ...pr.map(r => [r, lie(r)]), [PANEL.r1 - 0.02, PANEL.z1 - 0.03], [PANEL.r1, PANEL.z1 - 0.08], [PANEL.r1 + 0.01, 6.6]];
  panel.round(sheet, P0, P1);
  for (const [deg, t, flip] of [[120, 0.99, true], [150, -0.99, false]]) panel.face([...sheet, [PANEL.r1 + 0.01, LOW]].reverse(), 0, { down: flip, to3: ([r, z]) => [...at(deg, Math.sqrt(r * r - t * t), t), z] });
  panel.round([[12.46, D.troughZ + 0.03], [12.7, D.troughZ + 0.03], [12.9, D.troughZ + 0.03], [13.35, D.troughZ + 0.05], [13.47, D.troughZ + 0.1]], P0, P1);
  if (panel.torn) report.warnings.push(`dial light panel: ${panel.torn}`);
  const lightPanel = add(panel.done((x, y, z) => { const r = Math.hypot(x, y); return z > 6.65 && r > PANEL.r0 + 0.03 && r < PANEL.r1 ? 1 : z > 5.6 ? 0.45 : 0.55 * clamp((r - 12.4) / 0.35, 0.4); }), mat('ring', { color: TONE.panel, roughness: 0.62, normalScale: new THREE.Vector2(0.45, 0.45) }), 'light panel');

  // ---- the hour blocks
  for (let h = 1; h <= 12; h++) {
    const { g, torn } = block(h); if (torn) report.warnings.push(`dial block ${h}: ${torn}`);
    const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color;
    for (let i = 0; i < p.count; i++) { const s = n.getZ(i) > 0.5 ? 1 : clamp(0.18 + 0.32 * (p.getZ(i) - D.troughZ) / 1.7, 0.18, 0.55) + 0.2 * clamp(n.getZ(i) / 0.5); c.setXYZ(i, s, s, s); }
    add(g, mat('block', { roughness: 0.47 }), `block ${h}`);
  }

  // ---- the day dial
  const d = D.day, day = new Skin(), ticks = new Skin(), dr = d.r - 0.05, dz = d.floorZ, [t0, t1, tw] = DAY.tick;
  const holes = D.dayAngles.map(a => [[t0, -tw / 2], [t0, tw / 2], [t1, tw / 2], [t1, -tw / 2]].map(([r, t]) => at(a, r, t))).map(l => (polyArea(l) > 0 ? l.reverse() : l));      // clockwise: solid on the left
  day.wall(circle(dr, 120), [[0, LOW], ...eased(0.05, dz)]); day.face(circle(dr - 0.05, 120), dz, { holes: holes.map(l => insetPoly(l.slice().reverse(), -0.02)) });
  for (const l of holes) { ticks.wall(l, [[0, dz - DAY.tickDeep], [0, dz - 0.02], [0.02, dz]]); ticks.face(l, dz - DAY.tickDeep); }
  const here = (o) => { o.position.set(d.x, d.y, 0); return o; };
  here(put(day, mat('dayFace'), 'day disc', (x, y, z, nz) => (nz > 0.5 ? 1 : 0.5)));
  here(put(ticks, mat('dayFace'), 'day ticks', (x, y, z, nz) => (nz > 0.9 ? 0.72 : clamp(0.1 + 0.6 * (z - dz + DAY.tickDeep) / DAY.tickDeep, 0.1)), false));
  const z = d.ringZ, half = new Skin(), prof = [[d.r + 0.05, LOW], [d.r + 0.05, z - 0.03], [d.r + 0.08, z]], pitch = 0.13;
  for (let r = d.r + 0.2; r < DAY.faceR - pitch; r += pitch) prof.push([r, z], [r + 0.03, z - 0.035], [r + 0.06, z]);
  prof.push([DAY.faceR, z], [DAY.lipR - 0.04, z + 0.11], [DAY.lipR, z + 0.09], [DAY.lipR + 0.01, LOW]);
  half.round(prof, (r) => Math.asin(DAY.edge / r), (r) => Math.PI - Math.asin(DAY.edge / r), 3);
  for (const [deg, flip] of [[0, true], [180, false]]) { const t = flip ? DAY.edge : -DAY.edge, l = prof.slice().reverse(); half.face(l, 0, { down: flip, to3: ([r, q]) => [...at(deg, Math.sqrt(r * r - t * t), t), q] }); }
  here(put(half, mat('dayRing', { roughness: 0.5 }), 'day ring', (x, y, q, nz) => (q < z - 0.05 ? 0.35 : 1)));
  // the bevel from the plate down to it, on the plate's own rounding
  const slip = new Skin(), k45 = EASE * (1 - Math.SQRT1_2); slip.round([[DAY.lipR + 0.07, LOW], [DAY.lipR + 0.07, 5.27], [DAY.lipR + 0.1, 5.29], [d.r2 + k45, D.dialZ - k45]], 0, Math.PI, 3);
  here(put(slip, mat('dial'), 'day bevel', (x, y, q) => clamp(0.5 + 0.5 * (q - 5.27) / 0.45, 0.4)));

  // ---- the display's surround: two bevels of the plate, above and on the left, and the sunk piece that carries the words
  const [L0, R0, R1, B1, B0] = D.lcd, well = D.lcdZ - 0.08, fall = new Skin();
  const from = (x, y) => (x - y - FALL_C) * Math.SQRT1_2, deep = (D.dialZ - 5.25) / from(...B0), fz = (x, y) => D.dialZ - 0.008 - Math.max(0, from(x, y)) * deep, F3 = (x, y) => [x, y, fz(x, y)];
  const c0 = TOP_Y + FALL_C, lap = 0.026, along = (B0[1] - L0[1]) / (B0[0] - L0[0]), low0 = [B0[0] - 0.12, B0[1] - 0.12 * along];
  fall.facet([F3(c0 - lap, TOP_Y + lap), F3(LEFT_X - lap, LEFT_X - FALL_C + lap), F3(LEFT_X, low0[1]), F3(...low0), F3(...L0)]);
  const tz = fz(...L0); fall.facet([[c0, TOP_Y + 0.012, D.dialZ - 0.03], [...L0, tz], [...R0, tz], [R0[0], TOP_Y + 0.012, D.dialZ - 0.03]]);
  fall.facet([[...R0, tz], [R0[0], TOP_Y, tz], [R0[0], TOP_Y, D.dialZ - 0.03]]);
  fall.facet([[...low0, well], [...L0, well], [...L0, tz], F3(...low0)]); fall.facet([[...L0, well], [...R0, well], [...R0, tz], [...L0, tz]]);
  put(fall, mat('dial'), 'display bevel', (x, y, q) => clamp(0.42 + 0.58 * (q - 5.0) / 0.75, 0.3));
  const tray = new Skin(), g5 = 0.05, l5 = [R0[0], TOP_Y - g5];
  const tl = roundPoly([[...l5, 0.08], [TRAY_R, l5[1], 0.1], [TRAY_R, HND_Y + g5, 0.1], [HND_Y + SLANT_C - g5 * 0.4, HND_Y + g5, 0.08], [FOOT_Y + SLANT_C - g5 * 0.4, FOOT_Y + g5, 0.08], [LEFT_X + 0.13, FOOT_Y + g5, 0.08], [LEFT_X + 0.13, B0[1], 0.08], [...B1, 0], [...R1, 0]], 0, 3).reverse();
  tray.wall(tl, [[0, well], ...eased(0.05, TRAY_Z)]); tray.face(insetPoly(tl, 0.05), TRAY_Z);
  tray.wall(roundPoly([[HND_Y + SLANT_C + 0.02, HND_Y + g5, 0], [TRAY_R + 0.004, HND_Y + g5, 0.1], [TRAY_R + 0.004, l5[1], 0.1], [l5[0] + 0.05, l5[1], 0]], 0, 3).filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-4), [[0, LOW], [0, TRAY_Z + 0.055], [0.025, TRAY_Z + 0.08], [0.06, TRAY_Z + 0.08], [0.09, TRAY_Z]], false);      // its rim, where it hangs over the step
  put(tray, mat('dial', { roughness: 0.56, normalScale: new THREE.Vector2(0.4, 0.4) }), 'display surround', (x, y, q, nz) => (nz > 0.95 ? 0.94 : clamp(0.3 + 0.75 * (q - 5.0) / 0.45, 0.3)));

  // ---- the print [R]
  // Quiet, as it is on the watch: as rendered from the front G-SHOCK and CASIO read about 150, the small words 110 to 125, on a plate of 77.
  const words = {}, say = (name, text, cap, style, fit, x, y, z0 = D.dialZ, turn = 0) => { const l = words[name] || (words[name] = []); for (const q of place(line(text, cap, style, { fit }), x, y, turn)) if (q.shape) l.push([q.shape, z0 + PRINT_UP]); };
  say('G-SHOCK', 'G-SHOCK', 0.98, TYPE.shock, 9.02, 0.05, 6.92);
  say('CASIO', 'CASIO', 0.8, TYPE.casio, 4.74, 0.05, 5.48);
  say('WR 20BAR', 'WR 20BAR', 0.68, 'print', 5.7, 7.3, 0.02);
  say('indicator words', 'DST', 0.65, TYPE.small, 1.66, 11.32, -2.72, TRAY_Z); say('indicator words', 'HND', 0.65, TYPE.small, 1.97, 11.475, -3.82, TRAY_Z);
  say('indicator words', 'MUTE', 0.73, TYPE.small, 2.51, -1.4, -9.55, TRAY_Z); say('indicator words', 'ALM', 0.73, TYPE.small, 2.07, 1.56, -9.55, TRAY_Z); say('indicator words', 'SIG', 0.73, TYPE.small, 1.56, 4.18, -9.55, TRAY_Z);
  D.dayAngles.forEach((a, i) => { const [x, y] = at(a, 4.47); say('days', ['SU', 'M', 'T', 'W', 'T', 'F', 'S'][i], 0.8, i ? TYPE.day : TYPE.su, i ? 0 : 1.27, d.x + x, d.y + y, d.ringZ, 90 - a); });
  for (const [name, list] of Object.entries(words)) {
    const s = new Skin(), big = name === 'G-SHOCK' || name === 'CASIO', ink = F[big ? 'print' : 'printDim'].clone(); for (const [[outline, ...inner], z0] of list) s.face(outline, z0, { holes: inner });
    ink.color.set(big ? TONE.words : TONE.small); ink.name = `ga2100 dial ${name}`; ink.polygonOffset = true; ink.polygonOffsetFactor = -1; ink.polygonOffsetUnits = -2; own.push(ink);
    put(s, ink, `print ${name}`, null, false).renderOrder = 1;
  }

  let triangles = 0; group.traverse(o => { if (o.isMesh) triangles += o.geometry.attributes.position.count / 3; });
  report.dial = { triangles };
  if (triangles > 140000) report.warnings.push(`dial: ${triangles} triangles`);
  return { group, lightPanel, dispose() { own.forEach(m => m.dispose()); } };
}
