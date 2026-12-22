// The mid-case, in one coordinate frame with everything else (z 0 is its underside): the brushed deck that runs down to the
// lug tips, the polished bevel round it, the brushed flanks with the polished bevel under them, the closed underside with a
// slot between each pair of lugs, the spring bars in those slots, a dark floor under the dial, the crown and the two pushers.
// Every surface is a grid on the outlines of dims.js with its true normals, so bezel, back and bracelet meet it.
import * as THREE from '../../vendor/three.module.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { BRUSH_TILE, TAU } from '../../kit/geo.js';
import { D, DEG, cushion, grow, flankX, flankN, deck, deckSlope, flankFoot, underWidth } from './dims.js';
import { beanHalves } from './emblem.js';

// NOT IN DIMS: 15 slots, not 18. Their edges on retro-01 against R sin(angle): off by 4 px (R 559) for 15, by 41 px for 18.
const SLOTS = 15, SLOT_W = 0.53, SLOT_X = 19.36, SLOT_AT = -6.6 * DEG;   // NOT IN DIMS: width, middle and turn, same picture
const SLOT_DEEP = 0.32, BEAN_H = 3.4, BEAN_DEEP = 0.12, DOME = 0.045;                  // bean NOT IN DIMS: site-01, 0.57 of the crown's diameter; depths and the end's slight dome [E]
const HEAD_L = 3.0, STEM_R = 1.55;        // NOT IN DIMS: the pusher's length and the thinner stem behind it, retro-01 and site-16
const WELL_R = 2.5, WELL_L = 4.1;         // NOT IN DIMS: the round well in the flank it goes into, site-01 and retro-04; its depth [E]
const EASE = 0.12, SOFT = 0.05, RIM = 0.07;        // [E] the least bevel on any edge, the round beside it, the well's bright edge
const T = D.tipY, R1 = D.footR, FLOOR_Z = 4.9, AZ = D.axisZ;
const up = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

/**
 * A surface from a grid. at(i, j) gives [x, y, z]; out(p, i, j) its normal, or with `rough` only the side it faces: the normal is
 * then taken from the grid. uv(p, i, j) is mm along and across the grain; shade a grey level. clamp moves points after that.
 */
function sheet(ni, nj, at, out, { rough = false, uv = null, shade = null, clamp = null } = {}) {
  const P = [], N = [], U = [], C = [], idx = [], g = [], n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), o = new THREE.Vector3();
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) g.push(at(i, j));
  const q = (i, j) => g[Math.max(0, Math.min(ni - 1, i)) * nj + Math.max(0, Math.min(nj - 1, j))];
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) {
    const p = q(i, j), w = o.set(...out(p, i, j)).normalize();
    if (rough) {
      a.set(...q(i + 1, j)).sub(b.set(...q(i - 1, j))); n.set(...q(i, j + 1)).sub(b.set(...q(i, j - 1))); n.crossVectors(a, n);
      if (n.lengthSq() < 1e-16) n.copy(w); else n.normalize().multiplyScalar(n.dot(w) < 0 ? -1 : 1);
    } else n.copy(w);
    const c = clamp ? clamp(p, i, j) : p, t = uv ? uv(p, i, j) : [0, 0], s = shade ? shade(p, i, j) : 1;
    P.push(...c); N.push(n.x, n.y, n.z); U.push(t[0] / BRUSH_TILE, t[1] / BRUSH_TILE); C.push(s, s, s);
  }
  const v = (k) => new THREE.Vector3(P[3 * k], P[3 * k + 1], P[3 * k + 2]);
  const tri = (i, j, k) => {
    const A = v(i), c = v(j).sub(A).cross(v(k).sub(A)); if (c.lengthSq() < 1e-14) return;
    const d = [i, j, k].reduce((s, m) => s + c.x * N[3 * m] + c.y * N[3 * m + 1] + c.z * N[3 * m + 2], 0);
    if (d > 0) idx.push(i, j, k); else idx.push(i, k, j);
  };
  for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) { const k = i * nj + j; tri(k, k + nj, k + 1); tri(k + nj, k + nj + 1, k + 1); }
  return raw(P, N, U, C, idx);
}
function raw(P, N, U, C, idx) {
  const g = new THREE.BufferGeometry();
  for (const [name, A, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(A, n));
  return g.setIndex(idx);
}
/** A flat face in the plane x = const looking to +x, from an outline and holes in (y, z). `dome` turns its normals outwards per mm from the axis. */
function face(outline, holes, x, dome = 0) {
  const all = [outline, ...holes].flat(), v2 = (p) => p.map(q => new THREE.Vector2(...q)), tris = THREE.ShapeUtils.triangulateShape(v2(outline), holes.map(v2));
  return raw(all.flatMap(([y, z]) => [x, y, z]), all.flatMap(([y, z]) => { const l = Math.hypot(1, dome * y, dome * (z - AZ)); return [1 / l, dome * y / l, dome * (z - AZ) / l]; }), all.flatMap(p => p.map(c => c / BRUSH_TILE)), all.flatMap(() => [1, 1, 1]),
    tris.flatMap(([a, b, c]) => ((all[b][0] - all[a][0]) * (all[c][1] - all[a][1]) - (all[c][0] - all[a][0]) * (all[b][1] - all[a][1]) > 0 ? [a, b, c] : [a, c, b])));
}
/** a to b to c to d with the corners at b and c rounded; works in the plane and in space. */
function soft(a, b, c, d, n = 4) {
  const l = far(b, c), p = mix(b, c, Math.min(0.45, far(a, b) / l)), q = mix(c, b, Math.min(0.45, far(c, d) / l));
  const bend = (u, v, w) => up(0, 1, n).map(t => mix(mix(u, v, t), mix(v, w, t), t));
  return [...bend(a, b, p), ...bend(q, c, d)];
}
/** A body of revolution about the line x = across, y = 0, z = AZ along x. run: [radius, x], out: which way it faces, roughly. */
const turned = (run, out, n = 72) => sheet(n + 1, run.length, (i, j) => { const a = TAU * (i % n) / n; return [run[j][1], run[j][0] * Math.sin(a), AZ + run[j][0] * Math.cos(a)]; },
  (p, i) => { const a = TAU * i / n; return [out[1], out[0] * Math.sin(a), out[0] * Math.cos(a)]; }, { rough: run.length > 2 || run[0][0] !== run[1][0] });

// --- the case's own lines
const TOP = soft([-D.bevelOut - 0.066, 0], [-D.bevelOut, 0], [0, -D.bevelDown], [0, -D.bevelDown - SOFT]);      // the upper bevel: [out from the flank, down from the deck]
const IN = -TOP[0][0], hi = (y) => deck(y) - D.bevelDown - SOFT;                                                 // where the deck and the flank begin
const foot = (y) => Math.hypot(flankFoot(y), EASE), under = (y) => Math.hypot(underWidth(y), EASE);
const yArc = T - R1, rIn = R1 - EASE - SOFT, yFlank = T - EASE - SOFT;                                          // the lug's round foot; the flank's outline inside it
const low = (y) => { const v = Math.abs(y); return v <= yArc ? foot(y) + SOFT : R1 - Math.sqrt(Math.max(0, rIn ** 2 - (v - yArc) ** 2)); };
const run = []; { let s = 0; for (let i = 0; i <= 420; i++) { const y = i * 0.05; run.push(s); s += 0.05 * Math.hypot(1, deckSlope(y + 0.025)); } }
const along = (y) => { const v = Math.abs(y) / 0.05, k = Math.min(419, Math.floor(v)); return Math.sign(y) * (run[k] + (run[k + 1] - run[k]) * (v - k)); };   // mm along the deck's grain
const seat = grow(D.bezelIn, D.bezelWall - 0.12);        // the wall the bezel stands on; it shows at 12 and 6, where the deck falls away
/** A cushion's distance from the middle at an angle. */
function reach(c) {
  const p = cushion(c, 40, 30).map(q => [Math.atan2(q.y, q.x), Math.hypot(q.x, q.y)]).sort((a, b) => a[0] - b[0]);
  return (t) => { const a = Math.atan2(Math.sin(t), Math.cos(t)); let k = p.findIndex(q => q[0] > a); if (k <= 0) k = p.length; const A = p[k - 1], B = k < p.length ? p[k] : [p[0][0] + TAU, p[0][1]]; const f = a < A[0] ? 0 : (a - A[0]) / (B[0] - A[0]); return A[1] + (B[1] - A[1]) * f; };
}

function deckSheet() {
  const hole = reach(grow(D.bezelIn, 0.3)), wall = reach(grow(D.bezelIn, D.bezelWall)), yEnd = T - IN, corner = Math.atan2(yEnd, flankX(yEnd) - IN);
  const q = [...up(0, corner, 46), ...up(corner, Math.PI / 2, 24).slice(1)], half = [...q, ...q.slice(0, -1).reverse().map(a => Math.PI - a)], t = [...half, ...half.slice(1).map(a => a + Math.PI)];
  const edge = (a) => { const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); let lo = 5, h = yEnd / Math.max(s, 1e-9); if (h * c <= flankX(yEnd) - IN + 1e-9) return h; h = 30; for (let i = 0; i < 40; i++) { const m = (lo + h) / 2; if (m * c < flankX(m * s) - IN) lo = m; else h = m; } return lo; };
  const ends = t.map(a => [hole(a), edge(a), wall(a)]);
  return sheet(t.length, 17, (i, j) => { const r = ends[i][0] + (ends[i][1] - ends[i][0]) * j / 16, y = r * Math.sin(t[i]); return [r * Math.cos(t[i]), y, deck(y)]; },
    ([, y]) => [0, -deckSlope(y) * Math.sign(y), 1], {
      uv: ([x, y]) => [along(y), x],
      // the bezel stands over the deck and darkens it where the deck falls away under it
      shade: ([x, y], i) => 1 - 0.5 * Math.min(1, 0.3 + (D.bezelFoot - deck(y)) / 0.9) * Math.exp(-Math.max(0, Math.hypot(x, y) - ends[i][2]) / 0.55),
    });
}
/** The upper bevel: along both flanks and round both ends, mitred at the lug tips. */
function upperBevel() {
  const g = [], u = up(-1, 1, 150);
  for (const s of [1, -1]) {
    g.push(sheet(u.length, TOP.length, (i, j) => { const y = u[i] * (T + TOP[j][0]); return [s * (flankX(y) + TOP[j][0]), y, deck(y) + TOP[j][1]]; }, () => [s, 0, 1], { rough: true }));
    g.push(sheet(2, TOP.length, (i, j) => { const y = T + TOP[j][0]; return [(i ? 1 : -1) * (flankX(y) + TOP[j][0]), s * y, deck(y) + TOP[j][1]]; }, () => [0, s, 1], { rough: true }));
  }
  return g;
}

// --- the pushers' wells: round holes along the pushers' own axis, cut through the flank and the bevel under it
const ax = [Math.cos(D.pusherAngle * DEG), Math.sin(D.pusherAngle * DEG)], side = ([x, y]) => -(x - D.pusherEnd[0]) * ax[1] + (y - D.pusherEnd[1]) * ax[0];
const wellPoint = (r, a, t) => { const c = r * Math.cos(a); return [D.pusherEnd[0] + t * ax[0] - c * ax[1], D.pusherEnd[1] + t * ax[1] + c * ax[0], AZ + r * Math.sin(a)]; };
const solid = ([x, y, z]) => { const d = flankX(y) - x, f = foot(y); return d > 0 && z > f * (1 - d / under(y)); };
const mouth = (r, a) => { let lo = -WELL_L, h = 0; if (!solid(wellPoint(r, a, lo))) return lo; for (let i = 0; i < 40; i++) { const m = (lo + h) / 2; if (solid(wellPoint(r, a, m))) lo = m; else h = m; } return lo; };
const rimR = WELL_R + RIM, wellY = (c) => { let lo = 2, h = 16; for (let i = 0; i < 50; i++) { const m = (lo + h) / 2; if (side([flankX(m), m]) < rimR * c) lo = m; else h = m; } return lo; };
const wellZ = (y) => Math.sqrt(Math.max(0, rimR ** 2 - side([flankX(y), y]) ** 2));             // half the well's height in the flank at y

/** Between the crown and the flank, and round the wells, less light gets in. */
const flankShade = ([, y, z]) => 1 - 0.5 * Math.exp(-Math.max(0, Math.hypot(y, z - AZ) - D.crownR) / 0.4);
function flank(s, wells) {
  const piece = (ys, a, b, rows = 9) => sheet(ys.length, rows, (i, j) => { const y = ys[i], z0 = a(y); return [s * flankX(y), y, z0 + (Math.max(z0, b(y)) - z0) * j / (rows - 1)]; },
    ([, y]) => { const n = flankN(y); return [s * n[0], n[1], 0]; }, { uv: ([, y, z]) => [z, y], shade: s > 0 ? flankShade : null });
  const end = up(0, 90, 8).slice(1).map(a => yArc + rIn * Math.sin(a * DEG)), plain = (a, b) => up(a, b, Math.max(2, Math.ceil((b - a) / 0.35)));
  if (!wells) return [piece([...end.slice().reverse().map(y => -y), ...plain(-yArc, yArc), ...end], low, hi)];
  const ya = wellY(-1), yb = wellY(1), cut = (y) => AZ - wellZ(y) - low(y);
  const cross = (from, to) => { let a = from, b = to; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (cut(m) > 0) a = m; else b = m; } return a; };
  const mid = wellY(0), c1 = cross(ya, mid), c2 = cross(yb, mid), ring = up(-1, 1, 36).map(t => wellY(Math.sin(t * Math.PI / 2)));
  const cols = [...ring, c1, c2].sort((a, b) => a - b), g = [piece(plain(-ya, ya), low, hi, 13)];
  for (const k of [1, -1]) {
    const flip = (ys) => (k > 0 ? ys : ys.map(y => -y).reverse()), low2 = (y) => AZ - wellZ(Math.abs(y)), top2 = (y) => AZ + wellZ(Math.abs(y));
    g.push(piece(flip([yb, ...plain(yb, yArc).slice(1), ...end]), low, hi), piece(flip(cols), top2, hi), piece(flip(cols.filter(y => y <= c1)), low, low2), piece(flip(cols.filter(y => y >= c2)), low, low2));
  }
  return { list: g, cols: [...cols.flatMap(y => [-y, y])] };
}

/** The outline seen from the side: y, z, and which way the steel lies. Up one lug's end, along the underside, up the other. */
function outline(extra = []) {
  const half = [...up(0, 90, 8).map(a => ({ y: yArc + R1 * Math.sin(a * DEG), z: R1 * (1 - Math.cos(a * DEG)), n: [-Math.sin(a * DEG), Math.cos(a * DEG)] })), { y: T, z: hi(T) + EASE, n: [-1, 0] }];
  const flat = [...new Set([...up(-yArc, yArc, 110), ...extra])].filter(y => Math.abs(y) < yArc - 1e-6).sort((a, b) => a - b).map(y => ({ y, z: 0, n: [0, 1], flat: true }));
  return [...half.map(p => ({ ...p, y: -p.y, n: [-p.n[0], p.n[1]] })).reverse(), ...flat, ...half];
}
/** The bevel under the flank; it narrows to a plain eased edge round the feet. `cols`: where the wells need a column. */
function lowerBevel(s, cols) {
  const line = outline(cols || []), rows = line.map(({ y, z, n, flat }) => {
    const f = flat ? foot(y) : EASE, w = flat ? under(y) : EASE, in_ = (d) => { const Y = y + n[0] * d; return [flankX(Y), Y, z + n[1] * d]; }, skin = (d) => [flankX(y) - d, y, z];
    return soft(in_(f + SOFT), in_(f), skin(w), skin(w + SOFT));
  });
  // inside a well the bevel starts where the well's round leaves it
  const inside = ([x, y, z]) => side([x, Math.abs(y)]) ** 2 + (z - AZ) ** 2 < rimR ** 2 - 1e-9 && x > 14;
  const starts = rows.map(r => { let k = 0; if (!cols || !inside(r[0])) return null; while (k < r.length - 1 && inside(r[k + 1])) k++; let a = r[k], b = r[Math.min(k + 1, r.length - 1)]; for (let i = 0; i < 30; i++) { const m = mix(a, b, 0.5); if (inside(m)) a = m; else b = m; } return { k, p: b }; });
  return sheet(rows.length, rows[0].length, (i, j) => { const p = rows[i][j]; return [s * p[0], p[1], p[2]]; }, (p, i) => [s, -line[i].n[0], -line[i].n[1]], {
    rough: true, clamp: (p, i, j) => (starts[i] && j <= starts[i].k ? [s * starts[i].p[0], starts[i].p[1], starts[i].p[2]] : p),
  });
}
/** The wells' turned walls and floors: steel, lit at the mouth and in shadow at the bottom. */
function wells(k) {
  const n = 72, a = (i) => TAU * i / n, turn = ([x, y, z]) => [x, k * y, z], bright = [], steel = [];
  const outer = [], inner = []; for (let i = 0; i <= n; i++) { outer.push(mouth(rimR, a(i % n))); inner.push(Math.max(-WELL_L, mouth(WELL_R, a(i % n)) - RIM)); }
  const away = (i, r, t) => { const c = r * Math.cos(a(i)); return turn([t * ax[0] - c * ax[1], t * ax[1] + c * ax[0], r * Math.sin(a(i))]); };
  bright.push(sheet(n + 1, 2, (i, j) => turn(wellPoint(j ? WELL_R : rimR, a(i % n), j ? inner[i] : outer[i])), (p, i) => away(i, -0.7, 0.7)));
  const deep = (i, j) => inner[i] + (-WELL_L - inner[i]) * j / 5;
  steel.push(sheet(n + 1, 6, (i, j) => turn(wellPoint(WELL_R, a(i % n), deep(i, j))), (p, i) => away(i, -1, 0), { uv: (p, i, j) => [WELL_R * a(i), deep(i, j)], shade: (p, i, j) => 0.25 + 0.7 * Math.exp(-(inner[i] - deep(i, j)) / 0.7) }));
  steel.push(sheet(n + 1, 2, (i, j) => turn(wellPoint(j ? 0.5 : WELL_R, a(i % n), -WELL_L)), (p, i) => away(i, 0, 1), { uv: (p, i, j) => [WELL_R * a(i), j * 2], shade: () => 0.25 }));
  return { bright, steel };
}

// --- the underside: flat, brushed 12 to 6, up over the lugs' round feet to the end faces; and the slots
function underside() {
  const E = 0.08, sx = D.slotX + E, sy = D.slotY - E, sr = D.slotR + E, edge = (y) => flankX(y) - (Math.abs(y) < yArc ? under(y) : EASE) - SOFT, brushed = [], polished = [], roof = D.slotTop, dim = (p) => 0.95 - 0.5 * p[2] / D.slotTop;    // the slot darkens towards its roof
  const ys = up(-sy, sy, 60);
  brushed.push(sheet(ys.length, 2, (i, j) => [(j ? 1 : -1) * edge(ys[i]), ys[i], 0], () => [0, 0, -1], { uv: ([x, y]) => [y, x] }));
  const arc = up(0, 90, 10).map(a => a * DEG), path = [...arc.map(a => [sy + sr * (1 - Math.cos(a)), 0, 0, -1, sx - sr + sr * Math.sin(a)]), ...up(sy + sr, yArc, 6).slice(1).map(y => [y, 0, 0, -1, sx]),
    ...arc.slice(1).map(a => [yArc + R1 * Math.sin(a), R1 * (1 - Math.cos(a)), Math.sin(a), -Math.cos(a), sx]), [T, roof, 1, 0, sx]];
  let s = path[0][0]; const len = path.map((p, i) => (i ? (s += Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1])) : s));
  const cornerPath = up(-1, 1, 12).map(t => [t * (sx - sr), sy]);
  for (const k of [1, -1]) {
    for (const h of [1, -1]) {
      brushed.push(sheet(path.length, 2, (i, j) => [h * (j ? edge(path[i][0]) : path[i][4]), k * path[i][0], path[i][1]], (p, i) => [0, k * path[i][2], path[i][3]], { uv: ([x], i) => [k * len[i], x] }));
      // the slot's eased edge, then its wall up to the roof: round the inner corner, along the lug, up the lug's end
      const into = path.map(([y, z, ny, nz], i) => (i < arc.length ? [D.slotX - D.slotR + D.slotR * Math.sin(arc[i]), sy + sr - D.slotR * Math.cos(arc[i]), E] : [D.slotX, y - ny * E, z - nz * E]));
      polished.push(sheet(path.length, 2, (i, j) => { const p = j ? into[i] : [path[i][4], path[i][0], path[i][1]]; return [h * p[0], k * p[1], p[2]]; },
        (p, i) => { const a = i < arc.length ? arc[i] : Math.PI / 2; return [-h * Math.sin(a), k * (Math.cos(a) + path[i][2]), path[i][3]]; }));
      brushed.push(sheet(path.length - 1, 2, (i, j) => [h * into[i][0], k * into[i][1], j ? roof : into[i][2]], (p, i) => { const a = i < arc.length ? arc[i] : Math.PI / 2; return [-h * Math.sin(a), k * Math.cos(a), 0]; }, { uv: ([, y, z]) => [z, y], shade: dim }));
    }
    polished.push(sheet(cornerPath.length, 2, (i, j) => [cornerPath[i][0], k * (j ? D.slotY : sy), j ? E : 0], () => [0, k, -1]));
    brushed.push(sheet(2, 2, (i, j) => [(i ? 1 : -1) * (D.slotX - D.slotR), k * D.slotY, j ? roof : E], () => [0, k, 0], { uv: ([x, , z]) => [z, x], shade: dim }));
    brushed.push(sheet(2, 2, (i, j) => [(i ? 1 : -1) * D.slotX, k * (j ? T : D.slotY), roof], () => [0, 0, -1], { uv: ([x, y]) => [y, x], shade: dim }));
    brushed.push(sheet(2, 2, (i, j) => [(i ? 1 : -1) * edge(T), k * T, j ? hi(T) + 0.01 : roof], () => [0, k, 0], { uv: ([x, , z]) => [k * (len[len.length - 1] + z - roof), x] }));
  }
  return { brushed, polished };
}
/** Quick-release spring bars: a rod from lug to lug, a barrel at each end, and the two knobs a fingernail draws together. */
function springBars() {
  const g = [], bar = (y, z, pts, h) => { for (let m = 0; m < pts.length - 1; m++) { const [r0, x0] = pts[m], [r1, x1] = pts[m + 1]; g.push(sheet(21, 2, (i, j) => { const a = TAU * i / 20, r = j ? r1 : r0; return [h * (j ? x1 : x0), y + r * Math.sin(a), z + r * Math.cos(a)]; }, (p, i) => { const a = TAU * i / 20; return [h * (r0 - r1), Math.abs(x1 - x0) * Math.sin(a), Math.abs(x1 - x0) * Math.cos(a)]; })); } };
  for (const y of [D.barY, -D.barY]) for (const h of [1, -1]) {
    bar(y, D.barZ, [[0.36, 0], [0.36, 6.4], [0.45, 6.45], [0.45, 7.2], [0.55, 7.2], [0.62, 7.28], [0.62, 9.45], [0.54, 9.53], [0.36, 9.53], [0.36, 10.1]], h);       // [E] sizes; places on retro-05
    const knob = [[0.5, 0.45], [0.55, 0.3], [0.55, -0.7], [0.48, -0.86], [0.3, -0.95], [0.001, -0.98]];                                                              // NOT IN DIMS: the knob at x 5.5, retro-05
    g.push(sheet(21, knob.length, (i, j) => { const a = TAU * i / 20; return [h * 5.5 + knob[j][0] * Math.cos(a), y + knob[j][0] * Math.sin(a), D.barZ + knob[j][1]]; }, (p, i, j) => { const a = TAU * i / 20; return [Math.cos(a), Math.sin(a), j > 2 ? -1 : 0]; }, { rough: true }));
  }
  return g;
}

/** Polished barrel with round-ended slots, broad bevel, and the end with the bean's halves sunk in it; both grounds blasted. */
function crown() {
  const R = D.crownR, x0 = 18.2, x1 = D.crownX1 - 0.06, r = SLOT_W / 2, a = D.crownSlotL / 2 - r, polished = [], slots = [], bean = [], end = [], dark = [], H = Math.PI / SLOTS * R;
  const back = x0 - SLOT_X, front = x1 - SLOT_X;
  // round a slot: [point on its middle line, direction outwards], with the directions that meet the panel's corners among them
  const dirs = (s, reachX) => [...up(-90, 90, 14).map(d => d * DEG), Math.atan2(H, reachX), -Math.atan2(H, reachX)].sort((p, q) => p - q).map(d => [s * a, s * Math.cos(d), s * Math.sin(d)]);
  const ring = [...dirs(1, front - a), ...up(a, -a, 6).slice(1, -1).map(x => [x, 0, 1]), ...dirs(-1, -back - a), ...up(-a, a, 6).slice(1, -1).map(x => [x, 0, -1])]; ring.push(ring[0]);
  const out = ([x, dx, ds]) => { const t = Math.min(dx > 1e-6 ? (front - x) / dx : dx < -1e-6 ? (back - x) / dx : 99, Math.abs(ds) > 1e-6 ? H / Math.abs(ds) : 99); return [x + t * dx, t * ds]; };
  for (let k = 0; k < SLOTS; k++) {
    const mid = SLOT_AT + TAU * k / SLOTS, on = (x, s, rr) => { const b = mid + s / R; return [SLOT_X + x, rr * Math.sin(b), AZ + rr * Math.cos(b)]; }, radial = ([, y, z]) => [0, y, z - AZ];
    const at = ([x, dx, ds], d, rr) => on(x + d * dx, d * ds, rr), inward = (i) => { const [, dx, ds] = ring[i]; return [-dx, -ds * Math.cos(mid), ds * Math.sin(mid)]; };
    polished.push(sheet(ring.length, 4, (i, j) => { const p = out(ring[i]), d = r + 0.035, q = [ring[i][0] + d * ring[i][1], d * ring[i][2]], t = j / 3; return on(q[0] + (p[0] - q[0]) * t, q[1] + (p[1] - q[1]) * t, R); }, radial));
    polished.push(sheet(ring.length, 2, (i, j) => at(ring[i], j ? r : r + 0.035, j ? R - 0.035 : R), (p, i) => { const n = inward(i), q = radial(p); return [n[0], n[1] + q[1] / R, n[2] + q[2] / R]; }));
    polished.push(sheet(ring.length, 2, (i, j) => at(ring[i], r, j ? R - SLOT_DEEP : R - 0.035), (p, i) => inward(i)));
    slots.push(sheet(ring.length, 2, (i, j) => (j ? on(ring[i][0], 0, R - SLOT_DEEP) : at(ring[i], r, R - SLOT_DEEP)), radial));
  }
  polished.push(turned([[2.3, D.crownX0], [2.78, D.crownX0]], [0, -1]), turned([[2.78, D.crownX0], [R, x0]], [1, -1]));
  polished.push(turned(soft([R, x1], [R, D.crownX1], [D.crownFaceR, D.crownEnd], [D.crownFaceR - SOFT, D.crownEnd]), [1, 1], 120));
  // the end: seen from 3 o'clock with the dial up, 12 is on the right, so the bean's x is y here and its height z
  const halves = beanHalves(BEAN_H).map(h => h.map(([x, y]) => [x, AZ + y])), rim = up(0, 1, 120).slice(0, -1).map(t => [(D.crownFaceR - SOFT) * Math.cos(TAU * t), AZ + (D.crownFaceR - SOFT) * Math.sin(TAU * t)]);
  end.push(face(rim, halves, D.crownEnd, DOME));
  for (const h of halves) {
    bean.push(face(h, [], D.crownEnd - BEAN_DEEP));
    const loop = [...h, h[0]], n = h.length;
    polished.push(sheet(n + 1, 2, (i, j) => [D.crownEnd - j * BEAN_DEEP, ...loop[i]], (p, i) => { const u = h[(i + n - 1) % n], v = h[(i + 1) % n]; return [0, -(v[1] - u[1]), v[0] - u[0]]; }));   // inwards: left of an anticlockwise outline
  }
  dark.push(turned([[1.75, 16.6], [1.75, D.crownX0 + 0.05]], [1, 0], 48));         // the tube it turns on
  return { polished, slots, bean, end, dark };
}
/** A pusher, its end's middle at the origin and its axis along +x. */
function pusherGeo() {
  const r = D.pusherR, e = 0.32, h = 0.09, shift = (g) => g.translate(0, 0, -AZ), lip = up(0, 90, 8).map(a => [r - e + e * Math.cos(a * DEG), -h - e + e * Math.sin(a * DEG)]);
  const cap = up(1, 0, 6).map(t => [Math.max(0.001, (r - e) * t), -h * t * t]);          // a hair domed [E], so that no reflection fills the whole end
  return mergeGeometries([
    turned([[STEM_R - 0.1, -HEAD_L], [r - 0.12, -HEAD_L]], [0, -1]), turned([[r - 0.12, -HEAD_L], [r, 0.12 - HEAD_L]], [1, -1]), turned([[r, 0.12 - HEAD_L], [r, -h - e]], [1, 0]),
    turned(lip, [1, 1]), turned(cap, [0, 1]), turned([[STEM_R, -HEAD_L - 1.9], [STEM_R, -HEAD_L + 0.1]], [1, 0], 48)].map(shift), false);
}

export async function buildCase({ F, chrono, frozen = false, report }) {
  const group = new THREE.Group(), add = (list, material, name, to = group) => { const m = new THREE.Mesh(list.isBufferGeometry ? list : mergeGeometries(list, false), material); m.name = name; m.castShadow = m.receiveShadow = true; to.add(m); return m; };
  const right = flank(1, true), base = underside(), knob = crown(), holes = [wells(1), wells(-1)];
  const wall = cushion(seat, 30, 20), floor = cushion(grow(D.bezelIn, 0.38), 30, 20), ring = (p) => [...p, p[0]];
  const seatWall = sheet(wall.length + 1, 2, (i, j) => { const p = ring(wall)[i]; return [p.x, p.y, j ? D.bezelFoot - 0.02 : deck(p.y) - 0.25]; }, (p, i) => { const q = ring(wall)[i]; return [q.nx, q.ny, 0]; }, { uv: ([x, y, z]) => [z, Math.atan2(y, x) * 17], shade: () => 0.55 });
  add([deckSheet(), ...flank(-1, false), ...right.list, ...base.brushed, ...holes.flatMap(h => h.steel), seatWall], F.brushedAO, 'case brushed');
  add([...upperBevel(), lowerBevel(1, right.cols), lowerBevel(-1, null), ...base.polished, ...holes.flatMap(h => h.bright), ...springBars()], F.polished, 'case polished');
  add([...knob.dark,
    sheet(floor.length + 1, 2, (i, j) => (j ? [0, 0, FLOOR_Z] : [ring(floor)[i].x, ring(floor)[i].y, FLOOR_Z]), () => [0, 0, 1]),
    sheet(floor.length + 1, 2, (i, j) => { const p = ring(floor)[i]; return [p.x, p.y, j ? deck(p.y) - 0.01 : FLOOR_Z]; }, (p, i) => { const q = ring(floor)[i]; return [-q.nx, -q.ny, 0]; })], F.dark, 'case dark');
  // On the photographs the bean is lighter than the end round it, which mirrors something dark, and the slots are darker than both.
  const pale = F.blasted.clone(), dull = F.blasted.clone(); pale.color.set(0xe2e3e4); pale.roughness = 0.7; dull.color.set(0x77787c);
  add(knob.polished, F.polished, 'crown'); add(knob.end, F.plate, 'crown end'); add(knob.bean, pale, 'crown bean'); add(knob.slots, dull, 'crown slots');

  // The pushers slide along their own axis: in while held, out again by a spring.
  const geo = pusherGeo(), rest = [1, -1].map(k => new THREE.Vector3(D.pusherEnd[0], k * D.pusherEnd[1], AZ)), state = [1, -1].map((k, i) => {
    const object = new THREE.Group(); object.name = k > 0 ? 'pusher start' : 'pusher reset'; object.position.copy(rest[i]); object.rotation.z = k * D.pusherAngle * DEG;
    add(geo, F.polished, `${object.name} steel`, object); group.add(object);
    return { object, k, in: 0, held: false, due: false };
  });
  const place = (s, i) => s.object.position.set(rest[i].x - s.in * D.pusherTravel * ax[0], rest[i].y - s.in * D.pusherTravel * ax[1] * s.k, AZ);
  const press = state.map(s => ({ object: s.object, down() { s.held = s.due = true; if (s.k > 0) chrono.startStop(); else chrono.reset(); }, up() { s.held = false; } }));
  const tick = (date, dt) => {
    if (frozen) return;
    state.forEach((s, i) => {
      const was = s.in, inwards = s.held || s.due;           // a quick tap still goes all the way in
      s.in = Math.max(0, Math.min(1, s.in + (inwards ? dt / 0.05 : -dt / 0.12))); if (s.in === 1) s.due = false;
      if (s.in !== was) place(s, i);
    });
  };
  for (const m of group.children) if (m.isMesh && m.geometry.attributes.position.array.some(v => !Number.isFinite(v))) report.warnings.push(`case: ${m.name} has points that are not numbers`);
  return { group, press, tick, dispose() { pale.dispose(); dull.dispose(); } };
}
