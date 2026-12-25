// What the bracelet and the clasp are made of, as shapes: a bar (a link's side view swept across its row), a sheet bent along a path, and letters
// pressed into such a sheet or standing on it. All of it is collected by finish, so that each finish is one mesh. Runs in node: no canvas.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, insetPoly, polyArea } from '../../kit/geo.js';
import { normals2, roundCorners } from '../../kit/link.js';
import { glyph } from '../casio-ga2100/letters.js';

const T = BRUSH_TILE, RAD = Math.PI / 180;
export const lerp = (a, b, t) => a + (b - a) * t;
/** The same number between 0 and 1 for the same n. */
const hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
export const ccw = (p) => (polyArea(p) < 0 ? p.slice().reverse() : p);

/** Collects surfaces by finish. Every point carries a gray, because the metals for shaded parts need one. */
export function steel() {
  const bags = {}, v = new THREE.Vector3(), q = new THREE.Matrix3();
  return {
    bags,
    /** points: [{ p, n, u, c }], tris: [a, b, c ...]. m: a turn and a shift. */
    put(name, points, tris, m) {
      const b = bags[name] || (bags[name] = { P: [], N: [], U: [], C: [], I: [] }), base = b.P.length / 3;
      if (m) q.setFromMatrix4(m);
      for (const { p, n, u, c = 1 } of points) {
        v.fromArray(p); if (m) v.applyMatrix4(m); b.P.push(v.x, v.y, v.z);
        v.fromArray(n); if (m) v.applyMatrix3(q); v.normalize(); b.N.push(v.x, v.y, v.z);
        b.U.push(u ? u[0] : 0, u ? u[1] : 0); b.C.push(c, c, c);
      }
      const d = (i, j) => Math.abs(b.P[3 * i] - b.P[3 * j]) + Math.abs(b.P[3 * i + 1] - b.P[3 * j + 1]) + Math.abs(b.P[3 * i + 2] - b.P[3 * j + 2]);
      for (let i = 0; i < tris.length; i += 3) {
        const x = base + tris[i], y = base + tris[i + 1], z = base + tris[i + 2];
        if (d(x, y) > 1e-7 && d(y, z) > 1e-7 && d(z, x) > 1e-7) b.I.push(x, y, z);
      }
    },
    /** A grid of rows by columns, columns growing to the right of the rows as seen from outside. */
    grid(name, rows, cols, at, m) {
      const pts = [], I = [];
      for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) pts.push(at(i, j));
      for (let i = 0; i < rows - 1; i++) for (let j = 0; j < cols - 1; j++) { const a = i * cols + j, c = a + cols; I.push(a, c, a + 1, c, c + 1, a + 1); }
      this.put(name, pts, I, m);
    },
    /** A dark block, hidden in the steel behind a gap. */
    dark(x0, x1, y0, y1, z0, z1, m) {
      const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), { position: p, normal: n } = g.attributes;
      this.put('dark', Array.from({ length: p.count }, (_, i) => ({ p: [p.getX(i), p.getY(i), p.getZ(i)], n: [n.getX(i), n.getY(i), n.getZ(i)] })), [...g.index.array], m);
      g.dispose();
    },
    /** A round body from a kit or three.js shape. */
    add(name, g, m) {
      const { position: p, normal: n, uv } = g.attributes, I = g.index ? [...g.index.array] : Array.from({ length: p.count }, (_, i) => i);
      this.put(name, Array.from({ length: p.count }, (_, i) => ({ p: [p.getX(i), p.getY(i), p.getZ(i)], n: [n.getX(i), n.getY(i), n.getZ(i)], u: uv && [uv.getX(i), uv.getY(i)] })), I, m);
      g.dispose();
    },
    /** One mesh a finish. materials: finish -> material; none in node. */
    meshes(materials) {
      const group = new THREE.Group();
      for (const [name, b] of Object.entries(bags)) {
        if (materials && !materials[name]) throw new Error(`no material for the finish "${name}"`);
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(b.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.N, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(b.U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.C, 3));
        g.setIndex(b.I);
        const mesh = new THREE.Mesh(g, materials ? materials[name] : undefined);
        mesh.name = name; group.add(mesh);
      }
      return group;
    },
  };
}

/**
 * A closed side view prof [y, z] (anticlockwise seen from +X) swept from x0(y) to x1(y). skins: [[finish, i0, i1, rough?]]: which rows of the profile
 * take which finish (i1 may run past the end). A rough one is a rolled end: it gets less light the lower it lies, and `grain` = { cell, tone, tip } lays a sandy
 * grain on it: every `cell` mm a point a little darker (by up to `tone`) and tipped by up to `tip`.
 * a, b: the sides at x0 and x1: { r: edge radius, round: the corner's radius seen from above, deep: true beside another row, where little light gets in }.
 * mid(i): the point of the middle line that the side faces close on. lean: how far the top's normals lean at its edges, so that it is never one dead tone.
 */
export function bar(S, { prof, mid, x0, x1, a, b, skins, lean = 0.02, uv = [0, 0], grain = null, seed = 0 }, m) {
  const n = prof.length, nor = normals2(prof), ys = prof.map(p => p[0]), lo = Math.min(...ys), hi = Math.max(...ys), E = 2;
  // seen from above the corners are rounded: how far the side stands back at y, and which way it faces there
  const corner = (y, R) => { const d = Math.max(y - (hi - R), lo + R - y, 0); if (d <= 0 || R <= 0) return [0, 1, 0]; const s = Math.min(1, d / R); return [R * (1 - Math.sqrt(1 - s * s)), Math.sqrt(1 - s * s), y > (lo + hi) / 2 ? s : -s]; };
  const row = prof.map((p, i) => { const y = p[0], A = corner(y, a.round), B = corner(y, b.round); return { y, z: p[1], n: nor[i], A, B, xa: x0(y) + A[0], xb: x1(y) - B[0] }; });
  const tex = (y, x) => [(y + uv[0]) / T, (x + uv[1]) / T];
  // f: 0 where the edge meets the top, 90 degrees where it meets the side
  const edge = (r, s, e, f) => {
    const C = s < 0 ? r.A : r.B, sn = Math.sin(f), cs = Math.cos(f), d = e.r * (1 - cs), y = r.y - r.n[0] * d, x = s < 0 ? x0(y) + C[0] + e.r * (1 - sn) : x1(y) - C[0] - e.r * (1 - sn);
    return { p: [x, y, r.z - r.n[1] * d], n: [s * C[1] * sn, r.n[0] * cs + C[2] * sn, r.n[1] * cs] };
  };
  const high = Math.max(...prof.map(p => p[1]));
  for (const [name, i0, i1, rough] of skins) {
    // the lean is even across the bar, so a plain row needs its two ends only
    const cells = rough && grain ? Math.max(2, Math.round((row[0].xb - row[0].xa) / grain.cell)) : 1;
    S.grid(name, i1 - i0 + 1, cells + 1, (i, j) => {
      const r = row[(i0 + i) % n], x = lerp(r.xa + a.r, r.xb - b.r, j / cells), k = seed * 91.7 + (i0 + i) * 57.3 + j * 3.1, inner = cells > 1 && i > 0 && i < i1 - i0, any = (q) => (inner ? hash(k + q) - 0.5 : 0) * 2;
      const t = inner ? grain.tip * any(0.37) : 0, low = rough ? 1 - 0.68 * Math.min(1, Math.max(0, high - r.z - 0.04) / 0.8) : 1;
      return { p: [x, r.y, r.z], n: [(2 * j / cells - 1) * lean + (inner ? grain.tip * any(0.71) : 0), r.n[0] - t * r.n[1], r.n[1] + t * r.n[0]], u: tex(r.y, x), c: low * (inner ? 1 - grain.tone * (0.5 + any(0.13) / 2) : 1) };
    }, m);
  }
  for (const [s, e] of [[-1, a], [1, b]]) {
    // gray by height: dark deep in a gap
    const dim = (z) => (e.deep ? 0.16 + 0.84 * Math.min(1, Math.max(0, (Math.abs(z) - 0.25) / 0.7)) ** 1.5 : 1), order = (l) => (s < 0 ? l.slice().reverse() : l);
    const fs = order(Array.from({ length: E + 1 }, (_, k) => Math.PI / 2 * k / E));
    S.grid('edge', n + 1, fs.length, (i, j) => { const r = row[i % n], q = edge(r, s, e, fs[j]); return { ...q, u: tex(r.y, s * q.p[0] - q.p[2]), c: dim(q.p[2]) * (e.deep ? 1 - 0.6 * Math.sin(fs[j]) : 1) }; }, m);
    // the side face, closed on the middle line: flat, with normals of its own. They follow the taper and lean by up to 3 degrees more from end to end, so it is never one
    // dead tone. They and the uv change evenly with the place: any kink shows as a crease in the mirror
    const tilt = -s * ((s < 0 ? x0(hi) - x0(lo) : x1(hi) - x1(lo)) / (hi - lo)), cols = order([0, 1]), dome = (y, z) => [s, tilt + 0.05 * (2 * (y - lo) / (hi - lo) - 1), 0.05 * z];
    S.grid('edge', n + 1, 2, (i, j) => {
      const r = row[i % n], q = edge(r, s, e, Math.PI / 2);
      if (cols[j] === 0) return { p: q.p, n: e.round ? q.n : dome(q.p[1], q.p[2]), u: tex(q.p[1], q.p[2]), c: dim(q.p[2]) * (e.deep ? 0.4 : 1) };
      const [y, z] = mid(i % n);
      return { p: [s < 0 ? x0(y) : x1(y), y, z], n: dome(y, z), u: tex(y, z), c: dim(z) * (e.deep ? 0.4 : 1) };
    }, m);
  }
}

/** A path in the plane of y and z: from (y, z) at the heading h (radians), segments [length, turn]. at(s) gives the point, its outward side to the left. */
export function track(y, z, h, segments) {
  const list = []; let s = 0;
  for (const [len, turn = 0] of segments) {
    list.push({ s, len, turn, y, z, h });
    const k = turn / len;
    if (Math.abs(turn) < 1e-9) { y += Math.cos(h) * len; z += Math.sin(h) * len; } else { y += (Math.sin(h + turn) - Math.sin(h)) / k; z -= (Math.cos(h + turn) - Math.cos(h)) / k; }
    h += turn; s += len;
  }
  return {
    length: s, starts: [...list.map(g => g.s), s],
    at(q) {
      let g = list[0]; for (const o of list) if (q >= o.s) g = o;
      const d = q - g.s, k = g.turn / g.len, H = g.h + (q < 0 ? 0 : k * d);
      return Math.abs(k) < 1e-9 || q < 0 ? { y: g.y + Math.cos(g.h) * d, z: g.z + Math.sin(g.h) * d, h: g.h } : { y: g.y + (Math.sin(H) - Math.sin(g.h)) / k, z: g.z - (Math.cos(H) - Math.cos(g.h)) / k, h: H };
    },
    /** Lines to cut a sheet along, so that it follows the bends: every `step` radians of them, and where the bends begin and end. */
    cuts(step = 0.16) { const c = [0, s]; for (const g of list) { const n = Math.max(1, Math.ceil(Math.abs(g.turn) / step)); for (let i = 0; i <= n; i++) c.push(g.s + g.len * i / n); } return [...new Set(c.map(v => +v.toFixed(6)))].sort((a, b) => a - b); },
  };
}

/** Triangles over an outline with holes, cut along the lines s = c. Returns { pts, tris }: the loops' own points come first, in order. */
function plate(loops, cuts) {
  const pts = loops.flat().map(p => [p[0], p[1]]), own = pts.length, spot = ([x, s]) => `${Math.round(x * 1e5)} ${Math.round(s * 1e5)}`, known = new Map(pts.map((p, i) => [spot(p), i])), V = (l) => l.map(p => new THREE.Vector2(p[0], p[1]));
  let tris = THREE.ShapeUtils.triangulateShape(V(loops[0]), loops.slice(1).map(V)).map(([a, b, c]) => {
    const [A, B, C] = [pts[a], pts[b], pts[c]];
    return (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0 ? [a, b, c] : [a, c, b];
  });
  for (const c of cuts) {
    const seen = new Map(), side = (i) => { const d = pts[i][1] - c; return Math.abs(d) < 1e-6 ? 0 : Math.sign(d); }, next = [];
    const cross = (i, j) => { const k = i < j ? `${i} ${j}` : `${j} ${i}`; if (!seen.has(k)) { const A = pts[i], B = pts[j], P = [lerp(A[0], B[0], (c - A[1]) / (B[1] - A[1])), c], at = known.get(spot(P)); seen.set(k, at ?? pts.push(P) - 1); if (at === undefined) known.set(spot(P), pts.length - 1); } return seen.get(k); };
    for (const t of tris) {
      const w = t.map(side);
      if (!w.includes(1) || !w.includes(-1)) { next.push(t); continue; }
      const parts = [[], []];
      for (let i = 0; i < 3; i++) {
        const j = (i + 1) % 3;
        if (w[i] >= 0) parts[0].push(t[i]); if (w[i] <= 0) parts[1].push(t[i]);
        if (w[i] * w[j] < 0) { const x = cross(t[i], t[j]); parts[0].push(x); parts[1].push(x); }
      }
      for (const q of parts) for (let i = 2; i < q.length; i++) next.push([q[0], q[i - 1], q[i]]);
    }
    tris = next.filter(([a, b, c]) => a !== b && b !== c && c !== a);
  }
  return { pts, tris: thin(pts, tris, own) };
}
/** Long thin triangles, cut many times, leave a crowd of points on the cuts. Each one inside the plate moves onto its neighbor on the same cut, if nothing turns over.
 * The surface stays the same: between two cuts it is straight. */
function thin(pts, tris, own) {
  const by = pts.map(() => new Set()), live = tris.map(t => t.slice()), area = (t) => { const [A, B, C] = t.map(i => pts[i]); return (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]); };
  live.forEach((t, k) => t.forEach(i => by[i].add(k)));
  const ways = new Set(live.flatMap(([a, b, c]) => [`${a} ${b}`, `${b} ${c}`, `${c} ${a}`])), rim = new Set();   // an edge with one triangle is the plate's rim: its points stay
  for (const w of ways) { const [a, b] = w.split(' '); if (!ways.has(`${b} ${a}`)) rim.add(+a).add(+b); }
  for (let i = own; i < pts.length; i++) {
    if (rim.has(i)) continue;
    const near = new Set([...by[i]].flatMap(k => live[k]).filter(j => j !== i && Math.abs(pts[j][1] - pts[i][1]) < 1e-6));
    for (const j of near) {
      const moved = [...by[i]].filter(k => !live[k].includes(j)).map(k => [k, live[k].map(q => (q === i ? j : q))]);
      if (moved.some(([, t]) => area(t) < 1e-7)) continue;
      for (const k of by[i]) if (live[k].includes(j)) { for (const q of live[k]) if (q !== i) by[q].delete(k); live[k] = null; }
      for (const [k, t] of moved) { live[k] = t; by[j].add(k); }
      by[i].clear(); break;
    }
  }
  return live.filter(Boolean);
}
/** Two loops, point for point, with more points where the first crosses a line s = c, so that they meet a plate cut along the same lines. */
function paired(A, B, cuts) {
  const nor = normals2(A), a = [], b = [], n = [];
  for (let i = 0; i < A.length; i++) {
    const j = (i + 1) % A.length, P = A[i], Q = A[j], ts = [0];
    for (const c of cuts) { const t = (c - P[1]) / (Q[1] - P[1]); if (Number.isFinite(t) && Math.abs(P[1] - c) > 1e-6 && Math.abs(Q[1] - c) > 1e-6 && t > 0 && t < 1) ts.push(t); }
    ts.sort((x, y) => x - y);
    for (const t of ts) { a.push([lerp(P[0], Q[0], t), lerp(P[1], Q[1], t)]); b.push([lerp(B[i][0], B[j][0], t), lerp(B[i][1], B[j][1], t)]); n.push([lerp(nor[i][0], nor[j][0], t), lerp(nor[i][1], nor[j][1], t)]); }
  }
  return { a, b, n };
}

/** A point of a bent sheet: x across, s along the path, h out of it; a normal as [across, along, out]. */
const onto = (path, uv, across) => (x, s, h, [nx, ns, nn], c = 1) => {
  const { y, z, h: H } = path.at(s), cs = Math.cos(H), sn = Math.sin(H);
  return { p: [x, y - sn * h, z + cs * h], n: [nx, ns * cs - nn * sn, ns * sn + nn * cs], u: across ? [(x + uv[1]) / T, (s + uv[0]) / T] : [(s + uv[0]) / T, (x + uv[1]) / T], c };
};

/**
 * A sheet bent along a path. outline: [x, s] round it. t: its thickness, inwards. r: the round of its outer edge. top: its finish, or (s) => finish, which
 * may only change at a cut. press: letters or slots pressed into it, [{ outline, holes, deep?, dark? }], `deep` mm, with walls that lean by `slope`; floor: their finish.
 * lean: how far the normals lean at the sides. back: the finish of the inside.
 */
export function sheet(S, { outline, path, t = 0.5, r = 0.1, top = 'brushed', rim = 'edge', back = 'fold', cuts = path.cuts(), press = [], deep = 0.1, slope = 0.04, floor = 'fold', wall = 'edge', lean = 0.03, uv = [0, 0], across = false, shade = null }, m) {
  const at = onto(path, uv, across), out = ccw(outline), inn = insetPoly(out, r), W = Math.max(...out.map(p => Math.abs(p[0]))), named = (s) => (typeof top === 'function' ? top(s) : top), gray = shade || (() => 1);
  const ring = paired(inn, out, cuts), lines = [], isles = [];
  for (const l of press) {
    lines.push(paired(ccw(l.outline), insetPoly(ccw(l.outline), slope), cuts));
    isles.push((l.holes || []).map(h => paired(ccw(h), insetPoly(ccw(h), -slope), cuts)));
  }
  const face = (loops, h, side, name, own = 1) => {   // side 1: seen from outside, -1: from inside
    const { pts, tris } = plate(loops, cuts), by = {};
    for (const q of tris) { const k = typeof name === 'function' ? name((pts[q[0]][1] + pts[q[1]][1] + pts[q[2]][1]) / 3) : name; (by[k] ||= []).push(...(side > 0 ? q : [q[0], q[2], q[1]])); }
    const P = pts.map(([x, s]) => at(x, s, h, [side * lean * x / W, 0, side], own * gray(x, s, h)));
    for (const [k, I] of Object.entries(by)) { const map = new Map(), own = [], J = I.map(i => { if (!map.has(i)) map.set(i, own.push(P[i]) - 1); return map.get(i); }); S.put(k, own, J, m); }
  };
  face([ring.a, ...lines.map(l => l.a)], 0, 1, named);
  // the rim: a quarter round, then the wall down to the inside
  const n = ring.a.length, E = r > 0.2 ? 5 : 3, rows = Array.from({ length: E + 1 }, (_, k) => { const f = Math.PI / 2 * k / E; return [Math.sin(f), -r * (1 - Math.cos(f)), Math.sin(f), Math.cos(f)]; });
  S.grid(rim, n + 1, E + 1, (i, j) => { const k = i % n, [f, h, o, u] = rows[E - j], x = lerp(ring.a[k][0], ring.b[k][0], f), s = lerp(ring.a[k][1], ring.b[k][1], f); return at(x, s, h, [ring.n[k][0] * o, ring.n[k][1] * o, u], gray(x, s, h)); }, m);
  S.grid(rim, n + 1, 2, (i, j) => { const k = i % n, h = j ? -r : -t, [x, s] = ring.b[k]; return at(x, s, h, [ring.n[k][0], ring.n[k][1], 0.05], gray(x, s, h)); }, m);
  face([ring.b], -t, -1, back);
  // what is pressed in: walls, floors, and the islands left standing
  const walls = (l, way, deep, dn = deep / Math.hypot(deep, slope), un = slope / Math.hypot(deep, slope)) => S.grid(wall, l.a.length + 1, 2, (i, j) => { const k = i % l.a.length, low = way > 0 ? j : 1 - j, [x, s] = low ? l.b[k] : l.a[k]; return at(x, s, low ? -deep : 0, [-way * l.n[k][0] * dn, -way * l.n[k][1] * dn, un], 1); }, m);
  lines.forEach((l, i) => {
    const low = press[i].deep || deep;
    walls(l, 1, low);
    face([l.b, ...isles[i].map(q => q.b)], -low, 1, press[i].dark ? wall : floor, press[i].dark ? 0.06 : 1);
    for (const q of isles[i]) { walls(q, -1, low); face([q.a], 0, 1, named); }
  });
}

/** Letters standing `high` mm on a bent sheet, their edges rounded: [{ outline, holes }]. */
export function raised(S, letters, { path, high = 0.16, slope = 0.12, cuts = path.cuts(), top = 'brushed', rim = 'edge', uv = [0, 0], shift = [0, 0] }, m) {
  const at = onto(path, uv, false), to = (p) => p.map(([x, s]) => [x + shift[0], s + shift[1]]);
  const steps = [[1, -0.03, 0.35, 0.94, 0.5], [0.72, 0.2, 0.8, 0.6, 0.66], [0.36, 0.72, 0.78, 0.63, 0.92], [0, 1, 0.12, 0.99, 1]];   // [out from the letter's face, height, normal outwards, normal up, light]
  for (const l of letters) {
    const o = ccw(to(l.outline)), loops = [paired(o, insetPoly(o, -slope), cuts), ...l.holes.map(h => { const q = ccw(to(h)); return paired(q, insetPoly(q, slope), cuts); })];
    const { pts, tris } = plate(loops.map(q => q.a), cuts);
    S.put(top, pts.map(([x, s]) => at(x, s, high, [0, 0, 1])), tris.flat(), m);
    loops.forEach((q, i) => {
      const way = i ? -1 : 1, list = way > 0 ? steps : steps.slice().reverse();
      S.grid(rim, q.a.length + 1, steps.length, (k, j) => { const e = k % q.a.length, [f, h, no, nu, c] = list[j]; return at(lerp(q.a[e][0], q.b[e][0], f), lerp(q.a[e][1], q.b[e][1], f), h * high, [way * q.n[e][0] * no, way * q.n[e][1] * no, nu], c); }, m);
    });
  }
}

// The square capitals of ../casio-ga2100/letters.js, and an 8, which it has not. A row of words `cap` high and `fit` wide, its middle at (0, 0).
const STYLE = { v: 0.15, t: 0.13, r: 0.2, wide: 0.74 };   // [R] the strokes on the clasp's wrist side (Horlogeband's picture from behind)
const EIGHT = () => {
  const w = 0.8 * STYLE.wide, { v, t } = STYLE, R = 0.22, i = 0.07, loop = (p) => roundCorners(p.map(([x, y, r]) => [x, y, r, 4]));
  return { w, shape: [loop([[0, 0, R], [w, 0, R], [w, 0.51, 0.1], [w * 0.97, 0.53, 0.02], [w * 0.97, 1, R], [w * 0.03, 1, R], [w * 0.03, 0.53, 0.02], [0, 0.51, 0.1]]), loop([[v, t, i], [w - v, t, i], [w - v, 0.52 - t / 2, i], [v, 0.52 - t / 2, i]]), loop([[v, 0.52 + t / 2, i], [w - v, 0.52 + t / 2, i], [w - v, 1 - t, i], [v, 1 - t, i]])] };
};
export function words(text, cap, fit) {
  const g = [...text].map(ch => (ch === '8' ? EIGHT() : glyph(ch, STYLE))), gap = (fit - g.reduce((s, q) => s + q.w, 0) * cap) / (g.length - 1), out = [];
  let x = -fit / 2;
  for (const { w, shape } of g) {
    if (shape) { const at = (l) => clean(l.map(([a, b]) => [x + a * cap, (b - 0.5) * cap])); out.push({ outline: at(shape[0]), holes: shape.slice(1).map(at) }); }
    x += w * cap + gap;
  }
  return out;
}
/** Points closer than 0.012 mm are one: a letter this small needs no more, and a wall between two of them would have no direction. */
export const clean = (l) => l.filter((p, i) => { const q = l[(i + l.length - 1) % l.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.012; });
export { roundCorners, RAD };
