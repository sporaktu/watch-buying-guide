// The Santos's body and its crown.
//
// The body is one outline (size.js: outline, and guardLine on the crown's side) carried through a stack of heights that depend on y
// alone. From the top in: the brushed top; the polished bevel, one ribbon round shoulder and lug that takes the whole top of the
// crown guards; the brushed flank; the polished lower edge, a soft roll; the brushed underside. Lug walls, notch walls and the slots
// under the lugs, where the band's plates hook in, close it. A quarter is worked out once and mirrored.
//
// The tools below (Skin, sheet, screw) are shared with bezel.js and back.js. Every surface is given its true normals, and triangles
// are turned to agree with them, so no face can point into the metal.
// [M] maker, [R] read off a picture, [E] estimate.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, TAU } from '../../kit/geo.js';
import { roundRect } from './size.js';

export const STEP = 0.4;   // mm between the rows of a bent sheet
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const slope = (f) => (y) => (f(y + 0.01) - f(y - 0.01)) / 0.02;

/** Triangles of one material, gathered from many surfaces: points with their normals and surface coordinates. */
export class Skin {
  constructor() { this.P = []; this.N = []; this.U = []; this.I = []; }
  point(p, n, u) { this.P.push(...p); this.N.push(...n); this.U.push(...u); return this.P.length / 3 - 1; }
  /** Three points, turned so that they face along their normals. */
  tri(a, b, c) {
    if (a === b || b === c || a === c) return;
    const { P, N } = this, v = (i, j) => [0, 1, 2].map((k) => P[j * 3 + k] - P[i * 3 + k]), n = cross(v(a, b), v(a, c));
    if (Math.hypot(...n) < 1e-10) return;
    let s = 0; for (const i of [a, b, c]) for (let k = 0; k < 3; k++) s += n[k] * N[i * 3 + k];
    if (s < 0) this.I.push(a, c, b); else this.I.push(a, b, c);
  }
  /** A grid: at(i, j) gives { p, n, u }. sx, sy mirror it. */
  grid(ni, nj, at, sx = 1, sy = 1) {
    const id = [];
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const { p, n, u = [p[1] / BRUSH_TILE, p[0] / BRUSH_TILE] } = at(i, j); id.push(this.point([p[0] * sx, p[1] * sy, p[2]], [n[0] * sx, n[1] * sy, n[2]], u)); }
    for (let i = 0; i + 1 < ni; i++) for (let j = 0; j + 1 < nj; j++) { const a = id[i * nj + j], b = id[(i + 1) * nj + j], c = id[(i + 1) * nj + j + 1], d = id[i * nj + j + 1]; this.tri(a, b, c); this.tri(a, c, d); }
    return this;
  }
  /** A flat polygon: pts in the plane's own two coordinates, put(a, b) -> the point, n its normal, uv(a, b). */
  flat(pts, put, n, uv) {
    const id = pts.map(([a, b]) => this.point(put(a, b), n, uv ? uv(a, b) : [a / BRUSH_TILE, b / BRUSH_TILE]));
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(...p)), [])) this.tri(id[a], id[b], id[c]);
    return this;
  }
  /** Adds another skin, moved by a matrix. */
  add(o, m) {
    const at = this.P.length / 3, v = new THREE.Vector3(), q = new THREE.Matrix3().getNormalMatrix(m);
    for (let i = 0; i < o.P.length; i += 3) { v.fromArray(o.P, i).applyMatrix4(m); this.P.push(v.x, v.y, v.z); v.fromArray(o.N, i).applyMatrix3(q).normalize(); this.N.push(v.x, v.y, v.z); }
    this.U.push(...o.U); for (let i = 0; i < o.I.length; i++) this.I.push(o.I[i] + at);
    return this;
  }
  mesh(name, material, shadow = true) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2));
    g.setIndex(this.I);
    const m = new THREE.Mesh(g, material); m.name = name; m.castShadow = shadow; m.receiveShadow = true;
    return m;
  }
}

const areaOf = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

/**
 * A sheet bent about the 3-9 line: a polygon with holes, at height z(y). It is cut into triangles once and these are sliced along lines
 * of equal y, so height and normal run evenly from row to row and a mirror stays free of ripples. up: 1 faces +Z, -1 faces -Z.
 * Returns the share of the area that came out wrong (0 when all is well).
 */
export function sheet(skin, outer, holes, z, { up = 1, step = STEP, uv = (x, y) => [y / BRUSH_TILE, x / BRUSH_TILE] } = {}) {
  const V = (l) => l.map((p) => new THREE.Vector2(p[0], p[1])), all = [outer, ...holes].flat(), dz = slope(z), seen = new Map();
  const put = ([x, y]) => {
    const k = `${Math.round(x * 1e5)},${Math.round(y * 1e5)}`; if (seen.has(k)) return seen.get(k);
    const i = skin.point([x, y, z(y)], unit([0, -dz(y) * up, up]), uv(x, y)); seen.set(k, i); return i;
  };
  const cut = (a, b, y) => { const [l, h] = a[1] < b[1] ? [a, b] : [b, a], t = (y - l[1]) / (h[1] - l[1]); return [l[0] + (h[0] - l[0]) * t, y]; };
  let area = 0;
  for (const f of THREE.ShapeUtils.triangulateShape(V(outer), holes.map(V))) {
    const T = f.map((i) => all[i]), lo = Math.min(...T.map((p) => p[1])), hi = Math.max(...T.map((p) => p[1]));
    area += Math.abs(areaOf(T));
    for (let k = Math.floor(lo / step + 1e-6); k * step < hi - 1e-6; k++) {
      const y0 = k * step, y1 = y0 + step, poly = [];
      T.forEach((a, i) => {
        const b = T[(i + 1) % 3], on = (p) => p[1] >= y0 && p[1] <= y1;
        if (on(a)) poly.push(a);
        const c = [y0, y1].filter((y) => (a[1] - y) * (b[1] - y) < 0); if (a[1] > b[1]) c.reverse();
        for (const y of c) poly.push(cut(a, b, y));
      });
      const id = poly.map(put); for (let i = 1; i + 1 < id.length; i++) skin.tri(id[0], id[i], id[i + 1]);
    }
  }
  const want = Math.abs(areaOf(outer)) - holes.reduce((s, h) => s + Math.abs(areaOf(h)), 0);
  return Math.abs(area / want - 1);
}

/** An open line of points as an even, smooth one: every `step` mm, small kinks of the reading evened out, both ends kept.
 *  Each point carries its outward normal (to the right of the way it runs) and its length along the line. even: the first point lies on the 3-9 line. */
export function smooth(line, step = 0.2, sigma = 0.35, even = false) {
  const len = [0]; for (let i = 1; i < line.length; i++) len.push(len[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const L = len[len.length - 1], a = line[0], b = line[line.length - 1];
  const raw = (s) => {
    if (s < 0) { const p = raw(-s); return even ? [p[0], 2 * a[1] - p[1]] : [2 * a[0] - p[0], 2 * a[1] - p[1]]; }
    if (s > L) { const p = raw(2 * L - s); return [2 * b[0] - p[0], 2 * b[1] - p[1]]; }
    let i = 0; while (i < line.length - 2 && len[i + 1] < s) i++;
    return mix(line[i], line[i + 1], (s - len[i]) / (len[i + 1] - len[i] || 1));
  };
  const at = (s) => { let w = 0, x = 0, y = 0; for (let k = -8; k <= 8; k++) { const g = Math.exp(-k * k / 18), p = raw(s + k * sigma / 3); w += g; x += g * p[0]; y += g * p[1]; } return [x / w, y / w]; };
  const n = Math.ceil(L / step), out = [];
  for (let i = 0; i <= n; i++) {
    const s = L * i / n, p = at(s), q0 = at(s - 0.03), q1 = at(s + 0.03), t = unit([q1[0] - q0[0], q1[1] - q0[1]]);
    out.push({ p, n: [t[1], -t[0]], s });
  }
  return out;
}

/** The mirror images of a quarter as one closed line, counterclockwise. right, left: the quarters x > 0, y > 0 from near the 3-9 line up. */
export const allRound = (right, left) => {
  const same = (l) => (Math.abs(l[0][1]) < 1e-6 ? l.slice(1) : l), L = left, R = right;
  return [...R, ...L.slice().reverse().map(([x, y]) => [-x, y]), ...same(L).map(([x, y]) => [-x, -y]), ...same(R).slice().reverse().map(([x, y]) => [x, -y])];
};

/**
 * A slotted screw head standing on z = 0 with its slot along x: { head, slot }. r its radius, wide the slot, deep the slot's floor below
 * the head, high the head's top; it reaches down to z = -deep - 0.1.
 */
export function screw({ r, wide, deep, high, edge = 0.05 }) {
  const head = new Skin(), slot = new Skin(), a0 = Math.asin(wide / 2 / r), a1 = Math.asin(wide / 2 / (r - edge)), n = 20, low = high - deep - 0.1;
  for (const s of [1, -1]) {
    const arc = (R, b) => Array.from({ length: n + 1 }, (_, i) => { const a = b + (Math.PI - 2 * b) * i / n; return [R * Math.cos(a), s * R * Math.sin(a)]; });
    const top = arc(r - edge, a1), rim = arc(r, a0);
    head.flat(top, (x, y) => [x, y, high], [0, 0, 1]);
    head.grid(n + 1, 4, (i, j) => {
      const f = Math.min(j, 2) * Math.PI / 4, q = mix(top[i], rim[i], Math.sin(f)), o = unit([rim[i][0], rim[i][1]]);
      return { p: [...q, j === 3 ? low : high - edge * (1 - Math.cos(f))], n: [o[0] * Math.sin(f), o[1] * Math.sin(f), Math.cos(f)] };
    });
    const x = r * Math.cos(a0) - 0.01, y = s * wide / 2;
    head.flat([[-x, low], [x, low], [x, high - 0.01], [-x, high - 0.01]], (u, v) => [u, y, v], [0, -s, 0]);
  }
  const x = r * Math.cos(a0) - 0.02, w = wide / 2 + 0.02;
  slot.flat([[-x, -w], [x, -w], [x, w], [-x, w]], (u, v) => [u, v, high - deep], [0, 0, 1]);
  return { head, slot };
}

/** Where a screw stands: at (x, y, z), its axis along n, its slot turned by deg from the x axis, seen from outside. */
export function stand(x, y, z, n, deg) {
  const up = new THREE.Vector3(...n).normalize(), m = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), up));
  return m.multiply(new THREE.Matrix4().makeRotationZ(deg * Math.PI / 180)).setPosition(x, y, z);
}

export const groupOf = (name, ...parts) => { const g = new THREE.Group(); g.name = name; g.add(...parts); return g; };
const freeing = (group, own = []) => ({ group, dispose() { group.traverse((o) => o.geometry?.dispose()); own.forEach((m) => m.dispose()); } });
export { freeing };

/** The titanium watch is blasted but for its bevels and its crown, which are polished [R, WSSA0089-03 and -06]. */
export const brightOf = (metals, id, place) => (id === 'titanium' ? metals.of('steel')[place] : metals.of(id)[place]);

export default function (size) {
  const { D, own, satinTop, flankTop, flankLow, under } = size;
  const END = D.bezel[D.bezel.length - 1][1] - 0.18;   // [R] the body's end between the lugs, a little inside the bezel's (back picture: 18.5 on the large)
  const GUARD_DROP = own('case', 'GUARD_DROP', 0.7);   // NOT IN DIMS: [R] side picture: how far the flank's top edge falls on the guards, per mm that they flare out
  // NOT IN DIMS: [R] the slot under each lug for the hook of the band's plate: how far it runs into the lug, its width, its middle; [E] its depth
  const SLOT = own('case', 'SLOT', { run: 0.18 * D.lugX, wide: 1.8, y: 1.9 * D.lugX }), SLOT_DEEP = 0.9;

  /** The rows of a quarter from the brushed top's edge round to the underside, for the plain quarter or the one with the guard. */
  function quarter(guard) {
    const base = smooth(size.outline, 0.2, 0.35, true), line = guard ? smooth(size.guardLine, 0.2, 0.3) : base;
    const n = line.length, end = line[n - 1].s, gy = D.guard[D.guard.length - 1][1], plainX = (y) => { let i = 0; while (i < base.length - 2 && base[i + 1].p[1] < y) i++; const [a, b] = [base[i].p, base[i + 1].p]; return a[0] + (b[0] - a[0]) * Math.min(1, Math.max(0, (y - a[1]) / (b[1] - a[1] || 1))); };
    const cols = line.map(({ p, n: o, s }, i) => {
      const k = Math.min(1, (end - s) / 0.9), out = i === n - 1 ? [0, 1] : unit([o[0] * k * k * (3 - 2 * k), Math.max(o[1], 1e-3)]);   // square to the lug's inner wall at its tip
      const n2 = s > end - 0.9 ? out : o;
      let top = [p[0] - n2[0] * D.bevelW, p[1] - n2[1] * D.bevelW], flare = 0;
      if (guard) {   // over the guard the brushed top keeps its own line: the bevel widens with the guard
        const w = Math.min(1, Math.max(0, (gy + 1 - p[1]) / 2)), t = w * w * (3 - 2 * w);
        flare = Math.max(0, p[0] - plainX(p[1])) * t; top = mix(top, [plainX(p[1]) - D.bevelW, p[1]], t);
      }
      if (i === n - 1) { p = [D.lugX, p[1]]; top = [D.lugX, p[1] - D.bevelW]; }
      return { p, n: n2, s, top, low: i === n - 1 ? [D.lugX, p[1] - D.lowW] : [p[0] - n2[0] * D.lowW, p[1] - n2[1] * D.lowW], ft: flankTop(p[1]) - GUARD_DROP * flare, fl: flankLow(p[1]) };
    });
    const R = 0.1;   // [E] the rounding where the bevel turns down into the flank
    const BEVEL = [0, 0.2, 0.4, 0.6, 0.8, 1, 1.25, 1.5, 1.75, 2], ROLL = 8;
    const bevelAt = (c, t) => {
      const w = Math.hypot(c.p[0] - c.top[0], c.p[1] - c.top[1]), A = [...c.top, satinTop(c.top[1])], C = [...c.p, c.ft], B = mix(C, A, R / w);
      if (t <= 1) return mix(A, B, t);
      const u = t - 1, E = [C[0], C[1], C[2] - R]; return mix(mix(B, C, u), mix(C, E, u), u);
    };
    const rollAt = (c, j) => { const f = Math.PI / 2 * j / ROLL, k = 1 - Math.cos(f); return [c.p[0] + (c.low[0] - c.p[0]) * k, c.p[1] + (c.low[1] - c.p[1]) * k, c.fl + (under(c.low[1]) - c.fl) * Math.sin(f)]; };
    const along = (i, f) => { const a = f(cols[Math.max(0, i - 1)]), b = f(cols[Math.min(n - 1, i + 1)]); return b.map((v, k) => v - a[k]); };
    const across = (c, o, face) => { const v = cross(o, face); return unit(v); };
    const bevel = (i, j) => {
      const c = cols[i], t = BEVEL[j], T = along(i, (q) => bevelAt(q, t)), d = t <= 1 ? [bevelAt(c, 0), bevelAt(c, 1)] : [bevelAt(c, t - 0.01), bevelAt(c, Math.min(2, t + 0.01))];
      const m = across(c, T, d[1].map((v, k) => v - d[0][k])), s = m[2] < 0 && t < 1.9 ? -1 : m[0] * c.n[0] + m[1] * c.n[1] < 0 ? -1 : 1;
      return { p: bevelAt(c, t), n: t === 2 ? [...c.n, 0] : m.map((v) => v * s) };
    };
    const flank = (i, j) => { const c = cols[i], z = j ? c.fl : c.ft - R; return { p: [...c.p, z], n: [...c.n, 0], u: [c.s / BRUSH_TILE, z / BRUSH_TILE] }; };
    const roll = (i, j) => {
      const c = cols[i], f = Math.PI / 2 * j / ROLL, h = c.fl - under(c.low[1]), T = unit(along(i, (q) => rollAt(q, j))), g = unit([c.n[0] * Math.cos(f) / D.lowW, c.n[1] * Math.cos(f) / D.lowW, -Math.sin(f) / h]);
      const s = g[0] * T[0] + g[1] * T[1] + g[2] * T[2]; return { p: rollAt(c, j), n: unit(g.map((v, k) => v - T[k] * s)) };
    };
    const profile = (i) => [...BEVEL.map((t) => bevelAt(cols[i], t)), ...Array.from({ length: ROLL + 1 }, (_, j) => rollAt(cols[i], j))];
    return { cols, n, bevel, flank, roll, rows: BEVEL.length, turns: ROLL + 1, profile };
  }

  function buildCase({ M, metals, model, report }) {
    const satin = new Skin(), bright = new Skin(), dark = new Skin(), plain = quarter(false), guard = quarter(true), bad = [];
    const check = (off, what) => { if (off > 1e-3) bad.push(`${what}: ${(100 * off).toFixed(1)}% of the surface is missing`); };
    for (const sx of [1, -1]) for (const sy of [1, -1]) {
      const Q = sx > 0 ? guard : plain;
      bright.grid(Q.n, Q.rows, Q.bevel, sx, sy); satin.grid(Q.n, 2, Q.flank, sx, sy); bright.grid(Q.n, Q.turns, Q.roll, sx, sy);
    }
    // the brushed top, from the bevel to under the bezel; it ends at the lugs' inner walls and at the body's end between them
    const tops = (Q) => [...Q.cols.map((c) => c.top), [D.lugX, END]], topX = guard.cols[0].top[0];
    const bz = smooth(size.bezelLine, 0.4, 0.3, true).map(({ p, n }) => [p[0] - 0.4 * n[0], p[1] - 0.4 * n[1]]).filter((p) => p[1] < END - 0.5), last = bz[bz.length - 1];
    check(sheet(satin, allRound([[topX, D.notchY / 2], ...tops(guard)], tops(plain)), [allRound([...bz, [last[0], END - 0.3]], [...bz, [last[0], END - 0.3]])], satinTop), 'the brushed top');

    // the underside, with the slots in the lugs
    const y0 = SLOT.y - SLOT.wide / 2, y1 = SLOT.y + SLOT.wide / 2, r = SLOT.wide / 2, xc = D.lugX + SLOT.run - r;
    const slot = [[D.lugX, y1], ...Array.from({ length: 13 }, (_, i) => { const a = Math.PI / 2 - Math.PI * i / 12; return [xc + r * Math.cos(a), SLOT.y + r * Math.sin(a)]; }), [D.lugX, y0]];
    const lows = (Q) => [...Q.cols.map((c) => c.low), ...slot, [D.lugX, END]];
    const plate = roundRect(D.backX - 0.3, D.backY - 0.3, D.backR - 0.3, 14, 6);
    check(sheet(satin, allRound([[D.notchX, D.notchY], ...lows(guard)], lows(plain)), [plate], under, { up: -1 }), 'the underside');
    const roof = (y) => under(y) + SLOT_DEEP;
    for (const sx of [1, -1]) for (const sy of [1, -1]) {
      const at = slot.map((p, i) => { const a = i === 0 ? 0 : i === slot.length - 1 ? 0 : 1, t = Math.PI / 2 - Math.PI * (i - 1) / 12; return { p, n: a ? [-Math.cos(t), -Math.sin(t)] : [0, i ? 1 : -1] }; });
      dark.grid(slot.length, 2, (i, j) => ({ p: [...at[i].p, j ? roof(at[i].p[1]) : under(at[i].p[1])], n: [...at[i].n, 0] }), sx, sy);
      const Skinned = slot.map(([x, y]) => [x * sx, y * sy]); sheet(dark, Skinned, [], (y) => roof(Math.abs(y)), { up: -1 });

      // the lug's inner wall: the outline of its section, slot and all
      const Q = sx > 0 ? guard : plain, wall = [], ks = (a, b) => { const o = []; for (let k = Math.ceil(a / STEP + 1e-3); k * STEP < b - 1e-3; k++) o.push(k * STEP); return o; }, tip = Q.profile(Q.n - 1);
      const yl = tip[tip.length - 1][1], yt = tip[0][1];
      for (const y of [END, ...ks(END, y0), y0]) wall.push([y, under(y)]);
      wall.push([y0, roof(y0)], [y1, roof(y1)]);
      for (const y of [y1, ...ks(y1, yl)]) wall.push([y, under(y)]);
      for (const p of tip.slice().reverse()) wall.push([p[1], p[2]]);
      for (const y of ks(END, yt).reverse()) wall.push([y, satinTop(y)]);
      wall.push([END, satinTop(END)]);
      satin.flat(wall, (y, z) => [sx * D.lugX, sy * y, z], [-sx, 0, 0]);
    }
    for (const sy of [1, -1]) {
      // the body's end, behind the first link
      satin.flat([[-D.lugX, under(END)], [D.lugX, under(END)], [D.lugX, satinTop(END)], [-D.lugX, satinTop(END)]], (x, z) => [x, sy * END, z], [0, sy, 0]);
      // the guard's wall at the crown
      const sec = guard.profile(0).map((p) => [p[0], p[2]]), shut = [...sec, [D.notchX, under(D.notchY)], [D.notchX, satinTop(D.notchY) - 0.08]];
      satin.flat(shut, (x, z) => [x, sy * D.notchY, z], [0, -sy, 0]);
    }
    // the notch: its floor, and the narrow bevel above it
    const ny = Array.from({ length: 19 }, (_, i) => -D.notchY + 2 * D.notchY * i / 18);
    satin.grid(ny.length, 2, (i, j) => ({ p: [D.notchX, ny[i], j ? satinTop(ny[i]) - 0.08 : under(ny[i])], n: [1, 0, 0], u: [ny[i] / BRUSH_TILE, j ? 0.6 : 0] }));
    const nb = unit([0.08, 0, D.notchX - topX]);
    bright.grid(ny.length, 2, (i, j) => ({ p: [j ? D.notchX : topX, ny[i], satinTop(ny[i]) - (j ? 0.08 : 0)], n: nb }));
    // the tube the crown turns on, and a floor under the dial that lets no light through
    dark.grid(33, 2, (i, j) => { const a = TAU * i / 32, r1 = D.crownR * 0.55; return { p: [j ? D.crownX0 + 0.4 : D.notchX - 0.3, r1 * Math.cos(a), D.crownZ + r1 * Math.sin(a)], n: [0, Math.cos(a), Math.sin(a)] }; });
    dark.grid(43, 2, (i, j) => { const a = TAU * i / 42, r1 = j ? 0.3 : 2.74 * D.crownR / 3.2; return { p: [D.crownX0 + 0.004, r1 * Math.cos(a), D.crownZ + r1 * Math.sin(a)], n: [-1, 0, 0] }; });   // the crown's back
    const deck = D.dialZ - 1.2, floor = plain.cols.map(({ p, n }) => [Math.min(p[0] - n[0], D.notchX - 0.1), p[1] - n[1]]).filter((p) => p[1] < END - 0.05);
    sheet(dark, allRound(floor, floor), [], () => deck);
    if (report?.warnings) report.warnings.push(...bad);

    const S = metals.of(model.metal);
    return freeing(groupOf('case', satin.mesh('case, brushed', S.satin), bright.mesh('case, polished', brightOf(metals, model.metal, 'polished')), dark.mesh('case, inside', M.dark)));
  }

  /** The crown, built along +Z and laid along +X: a seven-sided prism, both ends turned off round, a collar, the faceted stone. */
  function buildCrown({ metals, model }) {
    const body = new Skin(), gem = new Skin(), K = D.crownR / 3.2, L = D.crownX1 - D.crownX0, flat = D.crownR * Math.cos(Math.PI / 7), Kx = L / 3.7;
    // NOT IN DIMS: [R] WSSA0062-03: the turned shape that cuts the prism, as [x from the case side, radius] on the large
    const INNER = [[0, 2.72], [0.18, 2.88], [0.46, 3.21]], OUTER = [[2.45, 3.21], [2.85, 3.08], [3.2, 2.885], [3.42, 2.66], [3.55, 2.4], [3.6, 2.2]];
    const cutAt = (T, r) => { let i = 0; const up = T[1][1] > T[0][1]; while (i < T.length - 2 && (up ? T[i + 1][1] < r : T[i + 1][1] > r)) i++; const [a, b] = [T[i], T[i + 1]]; return a[0] + (b[0] - a[0]) * (r - a[1]) / (b[1] - a[1]); };
    const COLS = 14;
    for (let f = 0; f < 7; f++) {
      const mid = TAU * (f + 0.5) / 7 - Math.PI / 2, nf = [Math.cos(mid), Math.sin(mid), 0];   // a corner toward the back of the watch [R]
      const col = Array.from({ length: COLS + 1 }, (_, i) => { const a = (i / COLS - 0.5) * TAU / 7, r = flat / Math.cos(a); return { a: mid + a, r, x0: cutAt(INNER, r / K) * Kx, x1: cutAt(OUTER, r / K) * Kx }; });
      body.grid(COLS + 1, 2, (i, j) => { const c = col[i]; return { p: [c.r * Math.cos(c.a), c.r * Math.sin(c.a), j ? c.x1 : c.x0], n: nf }; });
      for (const [T, key, up] of [[INNER, 'x0', -1], [OUTER, 'x1', 1]]) {
        const N = 7, rEnd = up < 0 ? T[0][1] * K : T[T.length - 1][1] * K;
        const prof = (r) => cutAt(T, r / K) * Kx;
        body.grid(COLS + 1, N, (i, j) => {
          const c = col[i], r = c.r + (rEnd - c.r) * j / (N - 1), d = 0.12, dx = (prof(Math.min(r + d, D.crownR)) - prof(Math.max(r - d, rEnd))) / (Math.min(r + d, D.crownR) - Math.max(r - d, rEnd));
          const n = unit([-dx * up, up]);   // radial, axial
          return { p: [r * Math.cos(c.a), r * Math.sin(c.a), prof(r)], n: [n[0] * Math.cos(c.a), n[0] * Math.sin(c.a), n[1]] };
        });
      }
    }
    // the collar round the stone: a step, a rounded lip, and the seat inside it. [radius, x, normal's angle from the axis]
    const s = D.crownStoneR, top = L + 0.02, rc = 2.2 * K, runs = [[[rc + 0.02, 3.6 * Kx - 0.02, 0], [s + 0.2, 3.6 * Kx - 0.02, 0]], [[s + 0.2, 3.6 * Kx - 0.05, 90], [s + 0.2, top - 0.06, 90], [s + 0.18, top - 0.018, 45], [s + 0.14, top, 0], [s + 0.05, top, 0], [s + 0.01, top - 0.04, -60], [s - 0.02, top - 0.2, -90]]];
    const turn = (skin, run, segs = 56) => skin.grid(segs + 1, run.length, (i, j) => { const a = TAU * i / segs, [r, x, d] = run[j], e = d * Math.PI / 180; return { p: [r * Math.cos(a), r * Math.sin(a), x], n: [Math.sin(e) * Math.cos(a), Math.sin(e) * Math.sin(a), Math.cos(e)] }; });
    runs.forEach((r) => turn(body, r));
    // the stone, cut like a brilliant's crown: an eight-sided table, eight stars, eight kites, sixteen girdle facets [R: WSSA0018-06]
    const hTop = D.crownStoneX - D.crownX0, h = (t) => (L - 0.12) + (hTop - L + 0.12) * t, P = (r, k, z) => [r * s * Math.cos(k * TAU / 16), r * s * Math.sin(k * TAU / 16), z];
    const facet = (...q) => { const v = (a, b) => b.map((x, i) => x - a[i]); let n = unit(cross(v(q[0], q[1]), v(q[0], q[2]))); if (n[2] < 0) n = n.map((x) => -x); const id = q.map((p) => gem.point(p, n, [p[0], p[1]])); for (let i = 1; i + 1 < id.length; i++) gem.tri(id[0], id[i], id[i + 1]); };
    const tb = (k) => P(0.6, 2 * k, h(1)), md = (k) => P(0.82, 2 * k + 1, h(0.62)), gd = (k) => P(1, k, h(0));
    facet(...Array.from({ length: 8 }, (_, k) => tb(k)));
    for (let k = 0; k < 8; k++) { facet(tb(k), md(k), tb(k + 1)); facet(tb(k), md(k - 1), gd(2 * k)); facet(tb(k), gd(2 * k), md(k)); facet(md(k), gd(2 * k), gd(2 * k + 1)); facet(md(k), gd(2 * k + 1), gd(2 * k + 2)); }
    const lay = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)).setPosition(D.crownX0, 0, D.crownZ);
    const put = (skin) => new Skin().add(skin, lay);
    return freeing(groupOf('crown', put(body).mesh('crown', brightOf(metals, model.metal, 'crown')), put(gem).mesh('crown stone', metals.stone(model.metal))));
  }
  return { buildCase, buildCrown };
}
