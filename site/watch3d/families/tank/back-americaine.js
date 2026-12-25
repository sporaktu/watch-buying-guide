// The Tank Américaine's case back: a plate bent with the case, its edge softly rounded, a screw in each corner, brushed from 12 to 6.
// [R] WGTA0300-5, WGTA0296-4 and WGTA0371-5 (large), WGTA0356-4 (small, gold), WSTA0116-5 and WGTA0353-4 (mini), flattened by their screws. The large and
// small ones in steel are not shown from behind: they carry the same words with STAINLESS STEEL in the place of the hallmarks, as the steel mini does,
// and no case number.
// Built facing +Z in a group turned half a turn about the 12-6 line, as back.js does; z grows away from the case there.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, BRUSH_TILE } from '../../kit/geo.js';
import { script, sans, mark } from './lettering.js';
import { engrave } from './engrave.js';
import { screws, skin } from './back-gold.js';
import { curve } from './size.js';

const SOFT = 0.35;      // the round of the plate's edge
// Places in mm: name [middle x, middle y, C's height]; a line [words, middle x, foot, cap height, length]; row: the hallmarks' line, its middle and the places in it.
const LAYOUT = {
  24.4: { name: [0, 9.5, 2.8], lines: (no) => [['AUTOMATIC', 0, -0.98, 1.01, 8.1], ['WATER RESISTANT', 0, -3.46, 1.02, 13.1], ['SWISS MADE', 0, -8.6, 1.0, 8.85], ...(no ? [['OOOOOO##', -2.45, -11.2, 1.0, 9.1], [no, 5.55, -11.2, 1.0, 3.25]] : [['OOOOOO##', 0, -11.2, 1.0, 9.1]])], row: { y: -5.5, maker: -3.9, fine: [-0.7, 3.5, 1.16], scales: 2.45, head: 3.8, steel: [-6.0, 1.02, 12.4] } },
  19.4: { name: [0, 8.34, 2.85], lines: (no) => [['WATER RESISTANT', 0, -2.57, 1.04, 13.4], ['SWISS MADE', 0, -7.05, 1.04, 8.65], ...(no ? [['OOOOOO##', -2.5, -9.47, 1.02, 9.3], [no, 5.1, -9.47, 1.02, 3.2]] : [['OOOOOO##', 0, -9.47, 1.02, 9.3]])], row: { y: -4.15, maker: -3.7, fine: [-0.9, 3.3, 1.08], scales: 1.97, head: 3.24, steel: [-4.68, 1.04, 12.6] } },
  15.2: { name: [0, 6.35, 2.25], lines: (no) => [['WATER RESISTANT', 0, -2.03, 0.82, 10], ['SWISS MADE', 0, -5.56, 1.0, 8.4], [no, 0, -6.79, 0.8, 2.4], ['OOOOOO##', 0, -8.06, 0.82, 6.95]], row: { y: -3.3, maker: -3.0, fine: [-0.3, 3.3, 1.05], scales: 2.35, head: 3.5, steel: [-3.7, 0.82, 9.35] } },
};

export function americaineBack({ D, F, model, renderer, report }) {
  const group = new THREE.Group(), X = D.backX, Y = D.backY, cr = D.backR, r = D.backScrewR, [sx, sy] = D.backScrews[0], z = curve(D.plate), base = (y) => -z(y), tilt = (y) => (base(y + 0.02) - base(y - 0.02)) / 0.04; group.name = 'back'; group.rotation.y = Math.PI;
  const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; group.add(o); };
  // a square plan whose corners are drawn in to the plate's round ones: place(), how far a spot is from the edge, and which way out it is
  const place = (x, y) => { const u = Math.abs(x) - X + cr, v = Math.abs(y) - Y + cr; if (u <= 0 || v <= 0) return [x, y]; const k = Math.max(u, v) / Math.hypot(u, v); return [Math.sign(x) * (X - cr + u * k), Math.sign(y) * (Y - cr + v * k)]; };
  const way = (x, y) => { const u = Math.abs(x) - X + cr, v = Math.abs(y) - Y + cr; if (u > 0 && v > 0) { const l = Math.hypot(u, v); return [Math.sign(x) * u / l, Math.sign(y) * v / l]; } return X - Math.abs(x) < Y - Math.abs(y) ? [Math.sign(x), 0] : [0, Math.sign(y)]; };
  const m = skin(), uv = (p) => [p[1] / BRUSH_TILE, p[0] / BRUSH_TILE], vertex = (x, y) => {
    const p = place(x, y), d = Math.min(X - Math.abs(x), Y - Math.abs(y)), t = Math.max(0, 1 - d / SOFT), a = Math.asin(Math.min(1, t)), w = way(x, y), c = Math.cos(a), s = Math.sin(a);
    return m.v([p[0], p[1], base(p[1]) - SOFT * (1 - c)], [w[0] * s, w[1] * s - tilt(p[1]) * c, c], uv(p));
  };
  const a = Math.min(r + 0.3, X - sx - SOFT, Y - sy - SOFT);
  const lines = (edge, hole) => {
    const soft = [0, 0.02, 0.07, 0.15, 0.25, SOFT].map((v) => edge - v), stops = [...soft, hole + a, hole - a], all = [...stops, ...stops.map((v) => -v)].sort((p, q) => p - q), out = [all[0]];
    for (let i = 1; i < all.length; i++) { const l = all[i] - all[i - 1]; if (l < 1e-6) continue; const n = Math.abs(Math.abs((all[i] + all[i - 1]) / 2) - hole) < 1e-6 ? 10 : Math.max(1, Math.ceil(l / 0.7)); for (let k = 1; k <= n; k++) out.push(all[i - 1] + l * k / n); }
    return out;
  };
  const xs = lines(X, sx), ys = lines(Y, sy), node = xs.map((x) => ys.map((y) => vertex(x, y))), at = [1, -1].flatMap((p) => [1, -1].map((q) => [p * sx, q * sy])), inside = (x, y) => at.some(([u, v]) => Math.abs(x - u) < a - 1e-3 && Math.abs(y - v) < a - 1e-3);
  for (let i = 1; i < xs.length; i++) for (let j = 1; j < ys.length; j++) if (!inside((xs[i] + xs[i - 1]) / 2, (ys[j] + ys[j - 1]) / 2)) { m.tri(node[i - 1][j - 1], node[i][j - 1], node[i][j]); m.tri(node[i - 1][j - 1], node[i][j], node[i - 1][j]); }
  const find = (list, v) => list.findIndex((q) => Math.abs(q - v) < 1e-5);
  for (const [u, v] of at) {
    const i0 = find(xs, u - a), j0 = find(ys, v - a), S = 10, round = [];
    for (let k = 0; k < S; k++) round.push([i0 + k, j0]); for (let k = 0; k < S; k++) round.push([i0 + S, j0 + k]); for (let k = 0; k < S; k++) round.push([i0 + S - k, j0 + S]); for (let k = 0; k <= S; k++) round.push([i0, j0 + S - k]);
    m.strip(round.map(([i, j]) => node[i][j]), round.map(([i, j]) => { const p = place(xs[i], ys[j]), w = Math.atan2(p[1] - v, p[0] - u), x = u + r * Math.cos(w), y = v + r * Math.sin(w); return m.v([x, y, base(y)], [0, -tilt(y), 1], uv([x, y])); }));
  }
  add(m.geo(), F.brushed, 'back plate');
  // the upright edge, up into the case
  const rim = [...xs.slice(0, -1).map((x) => [x, -Y]), ...ys.slice(0, -1).map((y) => [X, y]), ...xs.slice(1).reverse().map((x) => [x, Y]), ...ys.slice(1).reverse().map((y) => [-X, y])].map(([x, y]) => place(x, y)), n = rim.length;
  add(gridGeo(2, n, (i, j, o) => { o[0] = rim[j][0]; o[1] = rim[j][1]; o[2] = base(rim[j][1]) - (i ? SOFT : SOFT + 0.9); }, (i, j, o) => { o[0] = j / 12; o[1] = i / 8; }, { closedJ: true, flip: true }), F.polished, 'back edge');
  for (const [g, f, name] of screws(at.map(([x, y], i) => [x, y, 0.5 + 1.37 * i]), r, (x, y) => base(y), model.metal !== 'steel' && X < 10 ? 3 : 1, F)) add(g, f, name);

  const L = LAYOUT[2 * D.outerX], R = L.row, gold = model.metal !== 'steel';
  const { mesh, own } = engrave({ W: 2 * X - 1, H: 2 * Y - 1, top: 0, F, renderer, bend: base, words: (x, grow) => {
    const S = (t, cx, y, cap, w) => sans(x, t, cx, y - grow / 2, cap + grow, w + grow, 0.115 * cap + grow), line = 0.055 + grow;
    script(x, ...L.name, grow); for (const l of L.lines(model.no)) if (l[0]) S(...l);
    if (!gold) return S('STAINLESS STEEL', 0, ...R.steel);
    mark(x, 'maker', R.maker, R.y, 0.4, 0.8, line); S(model.metal === 'platinum' ? 'Pt 950' : 'Au 750', R.fine[0], R.y - R.fine[2] / 2, R.fine[2], R.fine[1]); mark(x, 'scales', R.scales, R.y, 0.4, 0.4, line * 0.8); mark(x, 'head', R.head, R.y, 0.44, 0.4, line * 0.8);
  } }); group.add(mesh);
  report.back = { triangles: group.children.reduce((s, o) => s + (o.geometry.index || o.geometry.attributes.position).count / 3, 0) };
  return { group, dispose() { for (const o of own) o.dispose(); } };
}
