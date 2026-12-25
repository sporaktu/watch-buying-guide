// The Heure H's single tour strap: flat leather with a painted edge and a slanting saddle stitch, folded round the bar at the case and round
// the buckle's hidden bar, six real holes, and two loops. Where it runs and how wide it is come from band.js, the leathers from leathers.js.
//
// A piece is a band between its outside and its inside, R from its middle line either way, closed by a half round where it is folded. Its
// long edges are rounded by EASE and painted: the hide ends where the paint begins.
import * as THREE from '../../vendor/three.module.js';
import { TAU, gridGeo, merge } from '../../kit/geo.js';
import { solveStrap } from './band.js';
import { LEATHERS, LINING, TILE, PX, grain, even } from './leathers.js';

const EASE = 0.32, CROWN = 0.1;                  // [E] the rounded edge; how much the outside falls from its middle to its edges
const CELL = 1.5, MIDDLE = 1.05;                 // half the square worked round a hole; half the plain strip down the short piece
const THREAD = 0.19, LEAN = 0.34;                // [R] the thread's half width; how far a stitch leans across the strap
const LOOP = { thick: 0.95, clear: 0.14, crease: 0.55 };      // [E] a loop's leather and its air; [R] a line pressed in along each of its edges

const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
const smooth = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
/** gridGeo wound so that its middle faces the way `out` points. */
export function sheet(ni, nj, pos, uv, out) {
  const g = gridGeo(ni, nj, pos, uv), n = g.attributes.normal.array; let d = 0;
  for (let i = 0; i < n.length; i += 3) d += n[i] * out[0] + n[i + 1] * out[1] + n[i + 2] * out[2];
  return d < 0 ? gridGeo(ni, nj, pos, uv, { flip: true }) : g;
}

/** The strap in both its lengths: a strap named '...-double' goes twice round the wrist (band.js, TWICE). */
export default (size) => {
  const made = {}, by = (model) => { const k = /-double$/.test(model.strap) ? 'double' : 'single'; return (made[k] ||= strapOf(solveStrap(size, k === 'double' ? { double: {} } : {}))); };
  return { buildStrap: (a) => by(a.model).buildStrap(a), solved: solveStrap(size) };
};

function strapOf(S) {
  const { o, B } = S;
  /** One piece: its line, half width, outside and inside at s, its length, and which way s runs away from the fold at the case. flat: laid out
   *  straight, x across, y along from the case, z outwards, with the same corners in the same order (kit/wrist-twice.js asks for it). */
  const LAID = (s) => ({ P: [s, 0], T: [1, 0], N: [0, 1], x: 0 });
  const piece = (name, flat = false) => {
    const long = name === 'long', end = long ? S.long : S.uP, at = flat ? LAID : long ? S.longLine : S.shortLine, half = long ? S.longHalf : (s) => S.width(s) / 2;
    const fat = (s) => Math.max(1 - smooth(s / 4), long ? 0 : 1 - smooth((end - s) / 4));
    const R = (s) => { const f = S.faces(s); return { mid: ((f.top - f.under) / 2) * (1 - fat(s)), r: ((f.top + f.under) / 2) * (1 - fat(s)) + o.foldR * fat(s) }; };
    const ease = (w) => Math.min(EASE, w * 0.6), crown = (s) => CROWN * (1 - fat(s));
    /** A point on the band: x across, side 1 outside or -1 inside, `inset` below the surface. */
    const put = (s, x, side, inset, t) => {
      const q = at(s), { mid, r } = R(s), w = half(s), fall = side > 0 && w > 0 ? crown(s) * Math.min(1, Math.abs(x) / w) ** 2 : 0, h = mid + side * (r - inset) - fall;
      t[0] = x + (q.x || 0); t[1] = q.P[0] + q.N[0] * h; t[2] = q.P[1] + q.N[1] * h;
    };
    /** A point on a fold: at the case (s 0, away along -T) or at the buckle (s end, away along +T); a 0 is the outside, 1 the inside. */
    const fold = (s, away, x, a, inset, t) => {
      const q = at(s), { mid, r } = R(s), c = Math.cos(a * Math.PI) * (r - inset) + mid, d = Math.sin(a * Math.PI) * (r - inset) * away;
      t[0] = x + (q.x || 0); t[1] = q.P[0] + q.N[0] * c + q.T[0] * d; t[2] = q.P[1] + q.N[1] * c + q.T[1] * d;
    };
    return { name, long, flat, end, at, half, ease, put, fold, R };
  };

  /** The leather of one piece, by what it is made of: { hide, lining, edge } lists of geometry. */
  function leather(p) {
    const out = { hide: [], lining: [], edge: [] }, holes = p.long ? S.holeS : [], step = 0.8, cuts = new Set([0, p.end]);
    const inner = (s) => { const w = p.half(s); return w - p.ease(w); };
    for (let s = step; s < p.end; s += step) cuts.add(s);
    if (p.long) for (let i = 1; i <= 21; i++) cuts.add(p.end - B.tip * (1 - i / 24) ** 1.6 * 0.5);
    const inCell = (s) => holes.some((h) => Math.abs(s - h) < CELL - 1e-6);
    let list = [...cuts].filter((s) => !inCell(s));
    const tans = range(-1, 1, 8).map((k) => Math.tan((k * Math.PI) / 4));
    for (const h of holes) list.push(...tans.map((k) => h + CELL * k));
    list = list.sort((a, b) => a - b).filter((s, i, all) => !i || s - all[i - 1] > 1e-4);
    const mid = (s) => Math.min(p.long ? CELL : MIDDLE, inner(s) * 0.5), uv = (s, x, t) => { t[0] = s / TILE; t[1] = x / TILE; };
    const facing = (s, side) => { const q = p.at(s); return [0, q.N[0] * side, q.N[1] * side]; };
    const strip = (to, ss, x0, x1, nx, side) => to.push(...chunks(ss).map((c) => sheet(c.length, nx + 1, (i, j, t) => p.put(c[i], x0(c[i]) + ((x1(c[i]) - x0(c[i])) * j) / nx, side, 0, t), (i, j, t) => uv(c[i], x0(c[i]) + ((x1(c[i]) - x0(c[i])) * j) / nx, t), facing(c[c.length >> 1], side))));
    for (const [side, to] of [[1, out.hide], [-1, out.lining]]) {
      for (const k of [1, -1]) strip(to, list, (s) => k * mid(s), (s) => k * inner(s), 5, side);
      // the middle: plain between the holes, and a ring of its own round each hole
      let run = []; const runs = [];
      for (const s of list) { if (inCell(s)) { if (run.length > 1) runs.push(run); run = []; } else { run.push(s); } if (holes.some((h) => Math.abs(s - (h - CELL)) < 1e-6)) { runs.push(run); run = []; } }
      if (run.length > 1) runs.push(run);
      for (const r of runs) strip(to, r, (s) => -mid(s), mid, 4, side);
      for (const h of holes) {
        const edge = (i) => { const q = Math.floor((i % 32) / 8), k = tans[i % 8]; return [[1, k], [-k, 1], [-1, -k], [k, -1]][q].map((v) => v * CELL); }, spot = (i, j) => { const e = edge(i), l = Math.hypot(...e), m = 1 - j / 3, r = B.holeR / l; return [h + e[0] * (r + (1 - r) * m), e[1] * (r + (1 - r) * m)]; };
        to.push(sheet(33, 4, (i, j, t) => { const [s, x] = spot(i, j); p.put(s, x, side, 0, t); }, (i, j, t) => uv(...spot(i, j), t), facing(h, side)));
      }
    }
    for (const h of holes) out.edge.push(gridGeo(33, 2, (i, j, t) => { const a = (TAU * (i % 32)) / 32; p.put(h + B.holeR * Math.cos(a), B.holeR * Math.sin(a), j ? 1 : -1, 0, t); }, (i, j, t) => uv(i / 8, j, t), { flip: !p.flat }));   // its wall faces the middle of the hole
    // the painted edges, round from the outside to the inside
    const arcs = [...range(0, 1, 4).map((a) => [1, a]), ...range(1, 0, 4).map((a) => [-1, a])];
    const rim = (s, k, [side, a]) => { const w = p.half(s), e = p.ease(w); return [k * (w - e + e * Math.sin((a * Math.PI) / 2)), side, e * (1 - Math.cos((a * Math.PI) / 2))]; };
    for (const k of [1, -1]) for (const c of chunks(list)) out.edge.push(sheet(c.length, arcs.length, (i, j, t) => { const [x, side, inset] = rim(c[i], k, arcs[j]); p.put(c[i], x, side, inset, t); }, (i, j, t) => uv(c[i], j / 9, t), [k, 0, 0]));
    if (p.long) out.edge.push(sheet(3, 2, (i, j, t) => p.put(p.end, (i - 1) * p.half(p.end), j ? 1 : -1, 0, t), (i, j, t) => uv(i, j, t), [0, ...p.at(p.end).T]));   // the blunt end of the point
    // the folds
    for (const [s, away] of p.long ? [[0, -1]] : [[0, -1], [p.end, 1]]) {
      const q = p.at(s), w = p.half(s), e = p.ease(w), m = 16, far = [0, q.T[0] * away, q.T[1] * away];
      for (const [x0, x1] of [[e - w, w - e]]) out.hide.push(sheet(m + 1, 9, (i, j, t) => p.fold(s, away, x0 + ((x1 - x0) * j) / 8, i / m, 0, t), (i, j, t) => uv(s + away * i * 0.26, x0 + ((x1 - x0) * j) / 8, t), far));
      for (const k of [1, -1]) {
        out.edge.push(sheet(m + 1, 5, (i, j, t) => { const a = (j / 4) * (Math.PI / 2); p.fold(s, away, k * (w - e + e * Math.sin(a)), i / m, e * (1 - Math.cos(a)), t); }, (i, j, t) => uv(i, j, t), [k, far[1], far[2]]));
        out.edge.push(sheet(m + 1, 2, (i, j, t) => p.fold(s, away, k * w, i / m, j ? p.R(s).r - 1e-3 : e, t), (i, j, t) => uv(i, j, t), [k, 0, 0]));
      }
    }
    return out;
  }
  /** A long list in overlapping stretches, so that each sheet is turned the right way however far the strap bends. */
  const chunks = (list, most = 24) => { const out = []; for (let i = 0; i < list.length - 1; i += most) out.push(list.slice(i, i + most + 1)); return out.filter((c) => c.length > 1); };

  /** The saddle stitch along both edges, seen from the outside and the inside. */
  function thread(p) {
    const list = [], to = p.long ? p.end - B.tip * 0.62 : p.end - 6, inX = B.stitchIn, n = Math.floor((to - 5) / B.stitch), sides = 7, turns = 10;
    for (let i = 0; i <= n; i++) for (const k of [1, -1]) for (const side of [1, -1]) {
      const s = 5 + (i + 0.5) * B.stitch, x = (v) => k * Math.max(0.9, p.half(v) - inX), a = B.stitch * 0.4;
      const path = range(0, 1, turns).map((v) => { const u = Math.sin(Math.PI * v) ** 0.55, e = s + a * (2 * v - 1); return { s: e, x: x(e) + LEAN * (v - 0.5) * side, up: THREAD * (1.25 * u - 1), r: THREAD * (0.55 + 0.45 * u) }; });
      list.push(gridGeo(turns + 1, sides + 1, (g, j, t) => { const q = path[g], w = (TAU * (j % sides)) / sides; p.put(q.s, q.x + q.r * Math.cos(w), side, -(q.up + q.r * 0.8 * Math.sin(w)), t); }, (g, j, t) => { t[0] = g / 4; t[1] = j / sides; }, { flip: (side < 0) !== (p.long && !p.flat) }));       // the long piece runs the other way, so its threads turn the other way
    }
    return merge(list);
  }
  /** A loop round both pieces, its middle `from` mm from the buckle's bar on the short piece. */
  function loop(from) {
    const u = S.uP - from, q = S.shortLine(u), w = S.width(u) / 2 + LOOP.clear, s = 2 * S.half - u, low = -S.faces(u).under - LOOP.clear, high = S.lift(s) + S.faces(s).top + LOOP.clear, r = 0.5, L = B.loopW, line = [];
    const corner = (cx, ch, a0) => { for (const a of range(a0, a0 + Math.PI / 2, 6)) line.push([cx + r * Math.cos(a), ch + r * Math.sin(a), Math.cos(a), Math.sin(a)]); };
    corner(w - r, high - r, 0); corner(r - w, high - r, Math.PI / 2); corner(r - w, low + r, Math.PI); corner(w - r, low + r, 1.5 * Math.PI); line.push(line[0]);
    const c = LOOP.crease, T = LOOP.thick, rows = [[0, 0], [0, T - 0.15], [0.06, T - 0.04], [0.15, T], [c - 0.12, T], [c, T - 0.07], [c + 0.12, T], [L - c - 0.12, T], [L - c, T - 0.07], [L - c + 0.12, T], [L - 0.15, T], [L - 0.06, T - 0.04], [L, T - 0.15], [L, 0]];
    const pos = (list) => (i, j, t) => { const [x, h, nx, nh] = line[i], [a, up] = list[j], X = x + nx * up, H = h + nh * up, d = a - L / 2; t[0] = X; t[1] = q.P[0] + q.N[0] * H + q.T[0] * d; t[2] = q.P[1] + q.N[1] * H + q.T[1] * d; };
    const uv = (i, j, t) => { t[0] = i / 6; t[1] = j / 6; }, g = gridGeo(line.length, rows.length, pos(rows), uv), k = 3 * (3 * rows.length + 6), nn = g.attributes.normal.array, out = [Math.SQRT1_2, q.N[0] * Math.SQRT1_2, q.N[1] * Math.SQRT1_2];
    const flip = nn[k] * out[0] + nn[k + 1] * out[1] + nn[k + 2] * out[2] < 0;
    return [flip ? gridGeo(line.length, rows.length, pos(rows), uv, { flip }) : g, gridGeo(line.length, 2, pos([[0, 0], [L, 0]]), uv, { flip: !flip })];
  }

  async function buildStrap({ M, model, report }) {
    const group = new THREE.Group(), K = LEATHERS[model.strap.replace(/-double$/, '')]; group.name = 'strap';
    if (!K) throw new Error(`no leather called ${model.strap}`);
    report.warnings.push(...S.failures.map((f) => `strap: ${f}`)); report.strap = S.summary;
    const tile = new THREE.DataTexture(grain(K.grain), PX, PX); tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.generateMipmaps = true; tile.minFilter = THREE.LinearMipmapLinearFilter; tile.magFilter = THREE.LinearFilter; tile.anisotropy = M.maxAniso || 8; tile.needsUpdate = true;
    const skin = (color, depth, roughness) => even(new THREE.MeshPhysicalMaterial({ color, roughness, metalness: 0, normalMap: depth ? tile : null, normalScale: new THREE.Vector2(depth, depth) }));
    const hide = skin(K.hide, K.depth, K.rough), lining = skin(LINING, 0.25, 0.72), edge = skin(K.edge, 0, 0.5), sewn = skin(K.thread, 0, 0.75);
    const add = (name, list, material) => { const m = new THREE.Mesh(merge(list), material); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); return m; };
    for (const name of ['short', 'long']) {
      const p = piece(name), g = leather(p);
      const made = { hide: add(`strap-${name}, hide`, g.hide, hide), lining: add(`strap-${name}, lining`, g.lining, lining), edge: add(`strap-${name}, edge`, g.edge, edge), thread: add(`strap-${name}, thread`, [thread(p)], sewn) };
      if (!p.long || !S.twice) continue;
      let laid = null; const flat = () => (laid ||= { ...leather(piece(name, true)), thread: [thread(piece(name, true))] });
      for (const [k, m] of Object.entries(made)) m.userData.straight = () => merge(flat()[k]);      // it goes round twice: in the open hand it hangs from this
    }
    add('strap-loops, leather', B.loops.flatMap(loop), hide);
    return { group };
  }
  return { buildStrap };
}
