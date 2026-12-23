// The case back: upright wall, brushed bevel, polished rim with four slotted screws, the blasted channel with its raised
// wording, and the "drip tray": polished ribs over blasted ground with the coffee bean in a ring in the middle.
// Drawn as seen from behind (x to the right, y to 12, z towards the eye) in a group turned half a turn about y.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, merge } from '../../kit/geo.js';
import { D, cushion, grow, DEG } from './dims.js';
import { beanHalves } from './emblem.js';

const TOP = -D.backZ, LOW = TOP - D.backSunk, EDGE = -D.backEdgeZ;
const DOME = 45;                                         // the polish is never dead flat: its reflections wander as on the pictures
const dome = (r = DOME) => (x, y) => [x / r, y / r, 1];
const xy = (loop) => loop.map(p => Array.isArray(p) ? p : [p.x, p.y]);
const area = (p) => p.reduce((s, [x, y], i) => { const q = p[(i + 1) % p.length]; return s + x * q[1] - q[0] * y; }, 0) / 2;
const turned = (loop, ccw) => ((area(loop) > 0) === ccw ? loop : loop.slice().reverse());

/** A geometry from points, normals and triangles; uv in millimetres with the grain from 12 to 6. */
function made(pos, nor, idx, uv) {
  const g = new THREE.BufferGeometry(), n = new Float32Array(nor.flat());
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]); n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos.flat()), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv ? uv.flat() : pos.flatMap(p => [p[1] / BRUSH_TILE, p[0] / BRUSH_TILE])), 2));
  g.setIndex(idx);
  return g;
}
/** A flat (or, with z a function, a sloping) face inside `outline` and outside `holes`. */
function face(outline, holes = [], z = TOP, normal = dome()) {
  const o = turned(xy(outline), true), h = holes.map(k => turned(xy(k), false)), V = a => a.map(p => new THREE.Vector2(...p));
  const tri = THREE.ShapeUtils.triangulateShape(V(o), h.map(V)), all = [o, ...h].flat(), at = typeof z === 'function' ? z : () => z;
  return made(all.map(([x, y]) => [x, y, at(x, y)]), all.map(([x, y]) => normal(x, y)), tri.flat());
}
/** The wall under a face's edge. raised: the steel is inside the loop; otherwise the loop is a hole in it. Its upper edge is softened. */
function wall(loop, raised, z0 = LOW, z1 = TOP, soft = 0.7) {
  const p = turned(xy(loop), raised), n = p.length, pos = [], nor = [], idx = [], uv = [], top = typeof z1 === 'function' ? z1 : () => z1;
  let s = 0;
  for (let i = 0; i <= n; i++) {
    const a = p[(i + n - 1) % n], b = p[i % n], c = p[(i + 1) % n], one = [b[1] - a[1], a[0] - b[0]], two = [c[1] - b[1], b[0] - c[0]], u = Math.hypot(...one) || 1, v = Math.hypot(...two) || 1;
    const nx = one[0] / u + two[0] / v, ny = one[1] / u + two[1] / v, l = Math.hypot(nx, ny) || 1;
    pos.push([...b, top(...b)], [...b, z0]); nor.push([nx / l, ny / l, soft], [nx / l, ny / l, 0]); uv.push([s / BRUSH_TILE, 0], [s / BRUSH_TILE, 0.1]);
    if (i < n) { const k = 2 * i; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    s += v;
  }
  return made(pos, nor, idx, uv);
}

// --- the wording: a light, wide, square-cornered face drawn as strokes. [x, y, corner radius] in units of the letter's height
const ST = 0.15, CAP = 0.95;
const FONT = {
  A: [1.2, [[0, 0], [0.5, 1], [0.7, 1], [1.2, 0]], [[0.2, 0.3], [1, 0.3]]],
  B: [1.1, [[0, 0.5], [1.03, 0.5, 0.2], [1.03, 1, 0.24], [0, 1], [0, 0], [1.1, 0, 0.24], [1.1, 0.5, 0.24], [0.6, 0.5]]],
  C: [1.1, [[1.1, 0.7], [1.1, 1, 0.3], [0, 1, 0.34], [0, 0, 0.34], [1.1, 0, 0.3], [1.1, 0.3]]],
  D: [1.08, [[0, 0], [0, 1], [1.08, 1, 0.34], [1.08, 0, 0.34], [0, 0]]],
  E: [0.86, [[0.86, 1], [0, 1], [0, 0], [0.86, 0]], [[0, 0.51], [0.8, 0.51]]],
  H: [1.05, [[0, 0], [0, 1]], [[1.05, 0], [1.05, 1]], [[0, 0.51], [1.05, 0.51]]],
  I: [0, [[0, 0], [0, 1]]],
  L: [0.8, [[0, 1], [0, 0], [0.8, 0]]],
  M: [1.35, [[0, 0], [0, 1], [0.1, 1], [0.675, 0.04], [1.25, 1], [1.35, 1], [1.35, 0]]],
  N: [1.05, [[0, 0], [0, 1], [0.08, 1], [0.97, 0], [1.05, 0], [1.05, 1]]],
  O: [1.12, [[0.5, 0], [1.12, 0, 0.34], [1.12, 1, 0.34], [0, 1, 0.34], [0, 0, 0.34], [0.52, 0]]],
  R: [1.08, [[0, 0], [0, 1], [1.05, 1, 0.26], [1.05, 0.4, 0.22], [0, 0.4]], [[0.7, 0.4], [1.08, 0.4, 0.2], [1.08, 0]]],
  S: [1.12, [[1.08, 0.72], [1.08, 1, 0.26], [0.03, 1, 0.26], [0.03, 0.52, 0.22], [1.12, 0.52, 0.22], [1.12, 0, 0.26], [0, 0, 0.26], [0, 0.28]]],
  T: [1, [[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]]],
  W: [1.6, [[0, 1], [0.42, 0], [0.48, 0], [0.8, 0.95], [1.12, 0], [1.18, 0], [1.6, 1]]],
  Y: [1.05, [[0, 1], [0.525, 0.42], [1.05, 1]], [[0.525, 0.45], [0.525, 0]]],
  5: [1.08, [[1, 1], [0.04, 1], [0.04, 0.58], [1.08, 0.58, 0.26], [1.08, 0, 0.26], [0, 0, 0.26], [0, 0.26]]],
  0: [1.12, [[0.5, 0], [1.12, 0, 0.34], [1.12, 1, 0.34], [0, 1, 0.34], [0, 0, 0.34], [0.52, 0]]],
};
// side, and where each letter stands along it: millimetres from the side's middle, read clockwise off retro-05 made square
const WORDS = [
  [0, 'BREWMETRIC', [-5.93, -4.6, -3.42, -2, 0.31, 1.71, 2.82, 4, 4.87, 5.79]],
  [90, 'STAINLESSSTEEL', [-7.42, -6.22, -5.24, -4.48, -3.63, -2.47, -1.45, -0.25, 1.12, 3.03, 4.3, 5.41, 6.47, 7.42]],
  [180, 'WATERRESIST50M', [-8.15, -6.7, -5.85, -4.85, -3.65, -1.75, -0.58, 0.6, 1.5, 2.35, 3.65, 5.4, 6.7, 8.1]],
  [270, 'HYBRIDCHRONO', [-7.04, -5.83, -4.57, -3.26, -2.41, -1.57, 0.37, 1.67, 2.94, 4.3, 5.57, 6.87]],
];
/** A stroke's middle line with its corners rounded. */
function rounded(pts) {
  const out = [];
  pts.forEach(([x, y, r], i) => {
    if (!r) { out.push([x, y]); return; }
    const a = pts[i - 1], b = pts[i + 1], la = Math.hypot(a[0] - x, a[1] - y), lb = Math.hypot(b[0] - x, b[1] - y);
    const p = [x + (a[0] - x) * r / la, y + (a[1] - y) * r / la], q = [x + (b[0] - x) * r / lb, y + (b[1] - y) * r / lb];
    for (let k = 0; k <= 5; k++) { const t = k / 5; out.push([(1 - t) ** 2 * p[0] + 2 * t * (1 - t) * (x + (p[0] + q[0]) / 2) / 2 + t * t * q[0], (1 - t) ** 2 * p[1] + 2 * t * (1 - t) * (y + (p[1] + q[1]) / 2) / 2 + t * t * q[1]]); }
  });
  return out.filter((p, i) => !i || Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]) > 1e-4);     // a corner may start where the stroke does
}
/** A stroke as a closed outline, square at both ends. */
function stroke(line, w) {
  const l = [], r = [];
  line.forEach(([x, y], i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], u = [x - a[0], y - a[1]], v = [b[0] - x, b[1] - y];
    const lu = Math.hypot(...u) || Math.hypot(...v), lv = Math.hypot(...v) || lu, p = i ? u : v, q = i < line.length - 1 ? v : u;
    let tx = p[0] / (i ? lu : lv) + q[0] / (i < line.length - 1 ? lv : lu), ty = p[1] / (i ? lu : lv) + q[1] / (i < line.length - 1 ? lv : lu);
    const lt = Math.hypot(tx, ty), k = Math.min(1.7, 2 / lt) * w / 2;                     // the mitre, held short at sharp turns
    tx /= lt; ty /= lt; l.push([x - ty * k, y + tx * k]); r.push([x + ty * k, y - tx * k]);
  });
  return [l, r];
}
function wording(tops, sides) {
  for (const [side, text, at] of WORDS) {
    const c = D.backChannel[1], across = side % 180 === 90, R = (across ? c.Ra : c.Rb) + 1.02, off = (across ? c.a : c.b) + 1.02 - R, turn = -side * DEG;
    [...text].forEach((ch, i) => {
      const [w, ...lines] = FONT[ch], th = Math.asin(at[i] / R), kx = CAP, ky = CAP - ST;
      const put = ([x, y]) => {                                       // letter -> along the side's arc -> round to its side
        const X = (x - w / 2) * kx, Y = (y - 0.5) * ky, cx = R * Math.sin(th) + X * Math.cos(th) + Y * Math.sin(th), cy = off + R * Math.cos(th) - X * Math.sin(th) + Y * Math.cos(th);
        return [cx * Math.cos(turn) - cy * Math.sin(turn), cx * Math.sin(turn) + cy * Math.cos(turn)];
      };
      lines.forEach((pts) => {
        const [l, r] = stroke(rounded(pts).map(put), ST), n = l.length, P = [], N = [], I = [], z = TOP - 0.02;
        for (let k = 0; k < n; k++) { P.push([...l[k], z], [...r[k], z]); N.push(dome()(...l[k]), dome()(...r[k])); if (k) { const b = 2 * k; I.push(b - 2, b - 1, b, b - 1, b + 1, b); } }
        tops.push(made(P, N, I)); sides.push(wall([...l, ...r.reverse()], true, LOW - 0.02, z));
      });
    });
  }
}

export function buildBack({ F }) {
  const group = new THREE.Group(), polished = [], walls = [], brushed = [], blasted = [], dark = [];
  group.rotation.y = Math.PI;
  const edge = cushion(D.backEdge, 40, 24), rim = cushion(D.backRim, 40, 24), outer = xy(cushion(D.backChannel[0], 40, 20)), inner = xy(cushion(D.backChannel[1], 40, 20)), tray = xy(cushion(grow(D.backChannel[1], -0.5), 60, 24));

  // --- wall, bevel and rim; the screw holes bite into both the rim and the bevel
  brushed.push(wall(edge, true, -0.35, EDGE, 0.25));
  const S = D.backScrew, screws = [[-1, 1, -64], [1, 1, -16], [1, -1, -57], [-1, -1, 54]];         // [R] how each slot lies, degrees from level
  const bite = (loop) => {                                      // the loop with each screw hole's arc in place of what lies inside it
    let pts = xy(loop);
    for (const [sx, sy] of screws) {
      const c = [sx * S.x, sy * S.y], inside = pts.map(p => Math.hypot(p[0] - c[0], p[1] - c[1]) < S.hole), n = pts.length;
      const first = inside.findIndex((v, i) => v && !inside[(i + n - 1) % n]); if (first < 0) continue;
      let last = first; while (inside[(last + 1) % n]) last++;
      const cut = (p, q) => { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2, x = p[0] + (q[0] - p[0]) * m, y = p[1] + (q[1] - p[1]) * m; if (Math.hypot(x - c[0], y - c[1]) > S.hole) a = m; else b = m; } return Math.atan2(p[1] + (q[1] - p[1]) * a - c[1], p[0] + (q[0] - p[0]) * a - c[0]); };
      const a0 = cut(pts[(first + n - 1) % n], pts[first]), a1 = cut(pts[(last + 1) % n], pts[last % n]), away = Math.atan2(-c[1], -c[0]);
      let da = a1 - a0; const norm = (v) => Math.atan2(Math.sin(v), Math.cos(v)); da = norm(da);
      if (Math.cos(a0 + da / 2 - away) < 0) da -= Math.sign(da) * 2 * Math.PI;                    // round the other way
      const arc = Array.from({ length: 29 }, (_, i) => [c[0] + S.hole * Math.cos(a0 + da * i / 28), c[1] + S.hole * Math.sin(a0 + da * i / 28)]), rest = [];
      for (let i = last + 1; i < first + n; i++) rest.push(pts[i % n]);
      pts = [...rest, ...arc];
    }
    return pts;
  };
  polished.push(face(bite(rim), [outer]));
  // The bevel is a grid between the rim and the edge. A point that falls in a screw's hole is moved out to the hole's round.
  const ROWS = 14, at = [], grid = [], bend = [], cells = [], n = rim.length;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= ROWS; j++) {
    const p = rim[i % n], q = edge[i % n], t = j / ROWS;
    let x = p.x + (q.x - p.x) * t, y = p.y + (q.y - p.y) * t; const z = TOP + (EDGE - TOP) * t;
    const s = screws.find(k => Math.hypot(x - k[0] * S.x, y - k[1] * S.y) < S.hole);
    if (s) { const cx = s[0] * S.x, cy = s[1] * S.y, l = Math.hypot(x - cx, y - cy) || 1; x = cx + (x - cx) * S.hole / l; y = cy + (y - cy) * S.hole / l; }
    at.push(!!s); grid.push([x, y, z]); bend.push([(p.nx + q.nx) * 0.21, (p.ny + q.ny) * 0.21, 1]);
    if (i && j) { const d = at.length - 1, c = d - 1, b = d - ROWS - 1, a = b - 1; if (![a, b, c, d].every(k => at[k])) cells.push(a, b, c, b, d, c); }
  }
  brushed.push(made(grid, bend, cells));
  const lip = (x, y) => { let d = 0.2, z = TOP; grid.forEach((p, i) => { if (!at[i]) return; const e = Math.hypot(p[0] - x, p[1] - y); if (e < d) { d = e; z = p[2]; } }); return z - 0.01; };   // the height of a hole's edge
  const disc = (cx, cy, r, n = 48) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(i / n * 2 * Math.PI), cy + r * Math.sin(i / n * 2 * Math.PI)]);
  for (const [sx, sy, turn] of screws) {
    const c = [sx * S.x, sy * S.y], head = TOP - 0.3, a = turn * DEG, h = 0.17, t0 = Math.asin(h / S.r);
    walls.push(wall(disc(...c, S.hole), false, head - 0.5, lip, 0.4)); dark.push(face(disc(...c, S.hole + 0.05), [], head - 0.42));
    for (const k of [0, 1]) {                                        // a half of the head on each side of its slot
      const half = Array.from({ length: 25 }, (_, i) => { const t = a + k * Math.PI + t0 + (Math.PI - 2 * t0) * i / 24; return [c[0] + S.r * Math.cos(t), c[1] + S.r * Math.sin(t)]; });
      polished.push(face(half, [], head, (x, y) => [(x - c[0]) / 7 + 0.03, (y - c[1]) / 7 + 0.05, 1])); walls.push(wall(half, true, head - 0.45, head));
    }
  }

  // --- the blasted ground under everything sunk, the channel's walls and the wording
  blasted.push(face(cushion(grow(D.backChannel[0], 0.1), 40, 20), [], LOW, dome(400)));
  walls.push(wall(outer, false), wall(inner, true));
  wording(polished, walls);

  // --- the tray: ribs 0.5 wide every 1.52, inside a border 0.5 wide, broken by the ring round the bean
  const holes = [], widthAt = (y) => { let w = 0; tray.forEach((p, i) => { const q = tray[(i + 1) % tray.length]; if ((p[1] - y) * (q[1] - y) <= 0 && p[1] !== q[1]) w = Math.max(w, p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1])); }); return w; };
  const PITCH = 1.52, RIB = 0.25, [ringIn, ringOut] = D.backRing, high = tray.reduce((m, p) => Math.max(m, p[1]), 0) - 1e-4;
  const pocket = (y0, y1) => {
    const n = 16, ys = Array.from({ length: n + 1 }, (_, i) => y0 + (y1 - y0) * (1 - (1 - i / n) ** 2)), right = ys.map(y => [Math.max(0.01, widthAt(y)), y]);
    if (y0 >= ringOut) { holes.push([...right, ...right.map(([x, y]) => [-x, y]).reverse()]); return; }
    const near = ys.map(y => [Math.abs(y) < ringOut ? Math.sqrt(ringOut ** 2 - y * y) : 0.35, y]).map(([x, y]) => [Math.max(0.35, x), y]).reverse();
    holes.push([...right, ...near], [...right, ...near].map(([x, y]) => [-x, y]));
  };
  for (let k = 0; k < 7; k++) pocket(k * PITCH + RIB, (k + 1) * PITCH - RIB);
  pocket(7 * PITCH + RIB, high);
  holes.push(...holes.map(h => h.map(([x, y]) => [x, -y])));
  const well = disc(0, 0, ringIn, 96);
  polished.push(face(inner, [...holes, well]));
  walls.push(...[...holes, well].map(h => wall(h, false)));

  // --- the bean: two polished halves, more domed than the rest, standing in the ring
  for (const half of beanHalves(D.backBean)) { polished.push(face(half, [], TOP, dome(9))); walls.push(wall(half, true)); }

  const add = (name, list, material) => { const m = new THREE.Mesh(merge(list), material); m.name = `back ${name}`; group.add(m); };
  add('polish', polished, F.polished); add('walls', walls, F.polished); add('brushed', brushed, F.brushed); add('ground', blasted, F.blasted); add('holes', dark, F.dark);
  return { group };
}
