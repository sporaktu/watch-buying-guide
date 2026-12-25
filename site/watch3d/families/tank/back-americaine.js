// The Tank Américaine's case back: a plate bent with the case, its edge softly rounded, a screw in each corner, brushed from 12 to 6.
// [R] WGTA0300-5, WGTA0296-4 and WGTA0371-5 (large), WGTA0356-4 (small, gold), WSTA0116-5 and WGTA0353-4 (mini), flattened by their screws. The large and
// small ones in steel are not shown from behind: they carry the same words with STAINLESS STEEL in the place of the hallmarks, as the steel mini does,
// and no case number.
// The skeleton's [R] WHTA0040-5 and WHTA0041-5: the same plate with a window, its words running round it, and a five-sided socket instead of the screw at 6
// away from the crown. The platinum one's picture says Au 750 too, and so does this one.
// Built facing +Z in a group turned half a turn about the 12-6 line, as back.js does; z grows away from the case there.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, roundPoly, BRUSH_TILE } from '../../kit/geo.js';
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

// The skeleton's words, each line turned the way it runs: a quarter turn reads from 6 to 12 with its tops towards the crown, minus a quarter the other way round.
const ROUND = [[Math.PI / 2, 'WATER RESISTANT', -0.08, 9.62, 0.82, 10.5], [-Math.PI / 2, 'SWISS MADE', -2.58, 8.72, 0.92, 7.05], [-Math.PI / 2, '4667', 4.62, 8.72, 0.9, 2.37], [0, 'OOOOOO##', -3.93, -17.86, 0.76, 7.1], [0, 'Au 750', 3.58, -17.7, 0.69, 1.96]];
const MARKS = [['maker', 2.03, -17.38, 0.33, 0.54], ['scales', 5.44, -17.37, 0.4, 0.46], ['head', 6.77, -17.32, 0.5, 0.45]], NAME = [0, 17.5, 1.62], SOCKET = 1.2;

export function americaineBack({ M, D, F, model, renderer, report }) {
  const group = new THREE.Group(), X = D.backX, Y = D.backY, cr = D.backR, r = D.backScrewR, [sx, sy] = D.backScrews[0], z = curve(D.plate), base = (y) => -z(y), tilt = (y) => (base(y + 0.02) - base(y - 0.02)) / 0.04; group.name = 'back'; group.rotation.y = Math.PI;
  const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; group.add(o); };
  // a square plan whose corners are drawn in to the plate's round ones: place(), how far a spot is from the edge, and which way out it is
  const place = (x, y) => { const u = Math.abs(x) - X + cr, v = Math.abs(y) - Y + cr; if (u <= 0 || v <= 0) return [x, y]; const k = Math.max(u, v) / Math.hypot(u, v); return [Math.sign(x) * (X - cr + u * k), Math.sign(y) * (Y - cr + v * k)]; };
  const way = (x, y) => { const u = Math.abs(x) - X + cr, v = Math.abs(y) - Y + cr; if (u > 0 && v > 0) { const l = Math.hypot(u, v); return [Math.sign(x) * u / l, Math.sign(y) * v / l]; } return X - Math.abs(x) < Y - Math.abs(y) ? [Math.sign(x), 0] : [0, Math.sign(y)]; };
  const m = skin(), uv = (p) => [p[1] / BRUSH_TILE, p[0] / BRUSH_TILE], vertex = (x, y) => {
    const p = place(x, y), d = Math.min(X - Math.abs(x), Y - Math.abs(y)), t = Math.max(0, 1 - d / SOFT), a = Math.asin(Math.min(1, t)), w = way(x, y), c = Math.cos(a), s = Math.sin(a);
    return m.v([p[0], p[1], base(p[1]) - SOFT * (1 - c)], [w[0] * s, w[1] * s - tilt(p[1]) * c, c], uv(p));
  };
  const a = Math.min(r + 0.3, X - sx - SOFT, Y - sy - SOFT), b = SOCKET + 0.03, wr = D.windowR;
  const lines = (edge, hole, open) => {
    const soft = [0, 0.02, 0.07, 0.15, 0.25, SOFT].map((v) => edge - v), stops = [...soft, hole + a, hole - a, ...(open ? [hole - b, open, open - wr] : [])], all = [...stops, ...stops.map((v) => -v)].sort((p, q) => p - q), out = [all[0]];
    for (let i = 1; i < all.length; i++) { const l = all[i] - all[i - 1]; if (l < 1e-6) continue; const n = Math.abs(Math.abs((all[i] + all[i - 1]) / 2) - hole) < 1e-6 ? 10 : Math.max(1, Math.ceil(l / 0.7)); for (let k = 1; k <= n; k++) out.push(all[i - 1] + l * k / n); }
    return out;
  };
  const wx = D.window ? D.windowX : 0, wy = D.window ? D.windowY : 0, xs = lines(X, sx, wx), ys = lines(Y, sy, wy), node = xs.map((x) => ys.map((y) => vertex(x, y))), at = [1, -1].flatMap((p) => [1, -1].map((q) => [p * sx, q * sy]));
  // each hole and the box of the grid it is cut out of; the socket is so wide that its box ends on the plate's soft edge
  const socket = ([u, v]) => D.window && u > 0 && v < 0, holes = at.map(([u, v]) => (socket([u, v]) ? [u, v, SOCKET, sx - b, X - 0.07, 0.07 - Y, b - sy] : [u, v, r, u - a, u + a, v - a, v + a]));
  const inside = (x, y) => (Math.abs(x) < wx && Math.abs(y) < wy) || holes.some(([, , , x0, x1, y0, y1]) => x > x0 && x < x1 && y > y0 && y < y1);
  for (let i = 1; i < xs.length; i++) for (let j = 1; j < ys.length; j++) if (!inside((xs[i] + xs[i - 1]) / 2, (ys[j] + ys[j - 1]) / 2)) { m.tri(node[i - 1][j - 1], node[i][j - 1], node[i][j]); m.tri(node[i - 1][j - 1], node[i][j], node[i - 1][j]); }
  const find = (list, v) => list.findIndex((q) => Math.abs(q - v) < 1e-5), flat = (x, y) => m.v([x, y, base(y)], [0, -tilt(y), 1], uv([x, y]));
  for (const [u, v, R, x0, x1, y0, y1] of holes) {
    const i0 = find(xs, x0), i1 = find(xs, x1), j0 = find(ys, y0), j1 = find(ys, y1), round = [];
    for (let i = i0; i < i1; i++) round.push([i, j0]); for (let j = j0; j < j1; j++) round.push([i1, j]); for (let i = i1; i > i0; i--) round.push([i, j1]); for (let j = j1; j >= j0; j--) round.push([i0, j]);
    m.strip(round.map(([i, j]) => node[i][j]), round.map(([i, j]) => { const p = place(xs[i], ys[j]), w = Math.atan2(p[1] - v, p[0] - u); return flat(u + R * Math.cos(w), v + R * Math.sin(w)); }));
  }
  if (D.window) for (const p of [1, -1]) for (const q of [1, -1]) {      // the window's round corners
    const c = flat(p * wx, q * wy), arc = Array.from({ length: 9 }, (_, k) => { const t = Math.PI / 2 * k / 8; return flat(p * (wx - wr + wr * Math.cos(t)), q * (wy - wr + wr * Math.sin(t))); });
    for (let k = 1; k < arc.length; k++) m.tri(c, arc[k - 1], arc[k]);
  }
  add(m.geo(), F.brushed, 'back plate');
  // the upright edge, up into the case
  const rim = [...xs.slice(0, -1).map((x) => [x, -Y]), ...ys.slice(0, -1).map((y) => [X, y]), ...xs.slice(1).reverse().map((x) => [x, Y]), ...ys.slice(1).reverse().map((y) => [-X, y])].map(([x, y]) => place(x, y)), n = rim.length;
  add(gridGeo(2, n, (i, j, o) => { o[0] = rim[j][0]; o[1] = rim[j][1]; o[2] = base(rim[j][1]) - (i ? SOFT : SOFT + 0.9); }, (i, j, o) => { o[0] = j / 12; o[1] = i / 8; }, { closedJ: true, flip: true }), F.polished, 'back edge');
  for (const [g, f, name] of screws(at.map(([x, y], i) => [x, y, 0.5 + 1.37 * i]).filter((p) => !socket(p)), r, (x, y) => base(y), model.metal !== 'steel' && X < 10 ? 3 : 1, F)) add(g, f, name);

  const glass = [];
  if (D.window) {
    // --- the window: a step in the plate, a lip the crystal lies on, the wall down to the movement
    const LIP = 0.45, STEP = 0.5, fine = (list) => list.flatMap(([x, y], i) => { const [u, v] = list[(i + 1) % list.length], k = Math.max(1, Math.ceil(Math.hypot(u - x, v - y) / 0.8)); return Array.from({ length: k }, (_, q) => [x + (u - x) * q / k, y + (v - y) * q / k]); });
    const square = (x, y, round) => fine(roundPoly([[-x, -y], [x, -y], [x, y], [-x, y]], round, 8)), outer = square(wx, wy, wr), inner = outer.map(([x, y]) => [x * (wx - LIP) / wx, y * (wy - LIP) / wy]), N = outer.length;
    const wall = (list, top, foot) => gridGeo(2, N, (i, j, o) => { [o[0], o[1]] = list[j]; o[2] = i ? top(list[j][1]) : foot(list[j][1]); }, (i, j, o) => { o[0] = j / 12; o[1] = i / 8; }, { closedJ: true });
    add(wall(outer, base, (y) => base(y) - STEP), F.soft, 'back window'); add(wall(inner, (y) => base(y) - STEP, () => -0.3), F.soft, 'back window wall');
    const lip = skin(), row = (list) => [...list, list[0]].map(([x, y]) => lip.v([x, y, base(y) - STEP], [0, -tilt(y), 1])); lip.strip(row(outer), row(inner)); add(lip.geo(), F.satin, 'back window lip');
    // the plate's inside, which one sees past the movement from the front
    const under = skin(), flush = (list) => [...list, list[0]].map(([x, y]) => under.v([x, y, -0.3], [0, 0, -1])); under.strip(flush(inner), flush(outer.map(([x, y]) => [x * (X - 0.4) / wx, y * (Y - 0.4) / wy]))); add(under.geo(), F.satin, 'back inside');
    const pane = M.crystal.clone(), g = new THREE.PlaneGeometry(2 * wx - 0.06, 2 * wy - 0.06, 1, 40), q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, base(q.getY(i)) - 0.05); g.computeVertexNormals(); pane.specularIntensity = 0.1; glass.push(pane);
    const o = new THREE.Mesh(g, pane); o.name = 'crystal back'; o.renderOrder = 18; group.add(o);
    // --- the five-sided socket: a round hole, a floor in it with a five-sided opening, its sides and bottom
    const [u, v] = at.find(socket), z0 = base(v), turn = (n, R, t = 0) => Array.from({ length: n }, (_, i) => [u + R * Math.cos(t + 2 * Math.PI * i / n), v + R * Math.sin(t + 2 * Math.PI * i / n)]);
    const tube = (list, hi, lo) => { const k = skin(), n = list.length; for (let i = 0; i < n; i++) { const [p, e] = [list[i], list[(i + 1) % n]], w = [u - (p[0] + e[0]) / 2, v - (p[1] + e[1]) / 2, 0]; k.strip([k.v([...p, hi(p[1])], w), k.v([...e, hi(e[1])], w)], [k.v([...p, lo], w), k.v([...e, lo], w)]); } return k.geo(); };
    const floor = skin(), ring = (list) => [...list, list[0]].map(([x, y]) => floor.v([x, y, z0 - 0.3], [0, 0, 1])), five = turn(5, 1.0), along = Array.from({ length: 40 }, (_, i) => { const s = i / 8, k = Math.floor(s), f = s - k, p = five[k], e = five[(k + 1) % 5]; return [p[0] + (e[0] - p[0]) * f, p[1] + (e[1] - p[1]) * f]; });
    floor.strip(ring(along.map(([x, y]) => { const w = Math.atan2(y - v, x - u); return [u + SOCKET * Math.cos(w), v + SOCKET * Math.sin(w)]; })), ring(along));
    add(tube(turn(40, SOCKET), base, z0 - 0.32), F.soft, 'back socket hole'); add(floor.geo(), F.engraved, 'back socket floor'); add(tube(five, () => z0 - 0.3, z0 - 0.8), F.polished, 'back socket sides');
    const bottom = new THREE.CircleGeometry(1.0, 5); bottom.translate(u, v, z0 - 0.78); add(bottom, F.soft, 'back socket bottom');
  }

  const L = LAYOUT[2 * D.outerX], R = L.row, gold = model.metal !== 'steel';
  const { mesh, own } = engrave({ W: 2 * X - 1, H: 2 * Y - 1, top: 0, F, renderer, bend: base, words: (x, grow) => {
    const S = (t, cx, y, cap, w) => sans(x, t, cx, y - grow / 2, cap + grow, w + grow, 0.115 * cap + grow), line = 0.055 + grow;
    if (D.window) {
      for (const [turn, t, cx, y, cap, w] of ROUND) { x.save(); x.rotate(turn); S(t, cx, y, cap, w); x.restore(); }
      for (const [name, cx, cy, rx, ry] of MARKS) mark(x, name, cx, cy, rx, ry, line * 0.8); return script(x, ...NAME, grow);
    }
    script(x, ...L.name, grow); for (const l of L.lines(model.no)) if (l[0]) S(...l);
    if (!gold) return S('STAINLESS STEEL', 0, ...R.steel);
    mark(x, 'maker', R.maker, R.y, 0.4, 0.8, line); S(model.metal === 'platinum' ? 'Pt 950' : 'Au 750', R.fine[0], R.y - R.fine[2] / 2, R.fine[2], R.fine[1]); mark(x, 'scales', R.scales, R.y, 0.4, 0.4, line * 0.8); mark(x, 'head', R.head, R.y, 0.44, 0.4, line * 0.8);
  } }); group.add(mesh);
  report.back = { triangles: group.children.reduce((s, o) => s + (o.geometry.index || o.geometry.attributes.position).count / 3, 0) };
  return { group, dispose() { for (const o of [...own, ...glass]) o.dispose(); } };
}
