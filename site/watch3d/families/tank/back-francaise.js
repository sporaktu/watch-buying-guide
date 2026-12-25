// The Tank Française's case back: a flat field with round corners, a wide slope all round it whose corners are soft, four slotted screws in the
// slope's corners, brushed from 12 to 6. [R] WSTA0067-8 (the large one), flattened by its four screws; the small and medium ones' backs are not
// shown anywhere, so they carry the same plate in their own measures and no case number.
// Built facing +Z in a group turned half a turn about the 12-6 line, as back.js does; z grows away from the case there.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, BRUSH_TILE } from '../../kit/geo.js';
import { script, sans } from './lettering.js';
import { engrave } from './engrave.js';
import { screws, skin } from './back-gold.js';

// [words, middle x, foot of the line, cap height, length], mm. OOOOOOXX is the maker's own stand-in for the serial number.
const LARGE = { name: [0.1, 7.14, 2.4], lines: (no) => [['AUTOMATIC', 0.05, -1.35, 1.04, 8.25], ['WATER RESISTANT', 0.05, -3.1, 1.04, 13.2], ['SWISS MADE', 0.05, -4.86, 1.04, 8.85], ['STAINLESS STEEL', 0.05, -6.65, 1.04, 12.5], ['OOOOOOXX', -2.06, -8.43, 1.04, 9.55], [no, 5.75, -8.43, 1.04, 3.12]] };
/** [E] The quartz ones: the same words without AUTOMATIC and the number, at the size the Must's quartz back gives them. */
const quartz = (D, gold) => { const k = D.fieldX / 11.3; return { name: [0, 5.6 * k + 0.5, 2.4 * k + 0.1], lines: () => [['WATER RESISTANT', 0, -1.9 * k, 1.04 * k, 13.2 * k], ['SWISS MADE', 0, -3.7 * k, 1.04 * k, 8.85 * k], ...(gold ? [['Au 750', 0, -5.5 * k, 1.1 * k, 3.4 * k]] : [['STAINLESS STEEL', 0, -5.5 * k, 1.04 * k, 12.5 * k]]), ['OOOOOO##', 0, -7.3 * k, 1.04 * k, 9.55 * k]] }; };

const ARC = 36, SIDE = 14, ROWS = 14;      // steps round a corner, along a side, across the slope
/** A rectangle with round corners as ARC + SIDE points a quarter: [x, y, way out x, way out y]; two of them match point by point. */
const outline = (X, Y, r) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([p, q], k) => {
  const c = [p * (X - r), q * (Y - r)], a0 = k * Math.PI / 2, arc = Array.from({ length: ARC + 1 }, (_, i) => { const a = a0 + i / ARC * Math.PI / 2, u = Math.cos(a), v = Math.sin(a); return [c[0] + r * u, c[1] + r * v, u, v]; });
  const e = arc[ARC], to = k % 2 ? [e[0], -e[1]] : [-e[0], e[1]]; return [...arc, ...Array.from({ length: SIDE - 1 }, (_, i) => [e[0] + (to[0] - e[0]) * (i + 1) / SIDE, e[1] + (to[1] - e[1]) * (i + 1) / SIDE, e[2], e[3]])];
});

export function francaiseBack({ D, F, model, renderer, report }) {
  const group = new THREE.Group(), EDGE = -D.backEdgeZ, TOP = -D.backZ, r = D.backScrewR; group.name = 'back'; group.rotation.y = Math.PI;
  const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; group.add(o); };
  const inner = outline(D.fieldX, D.fieldY, D.fieldR), rim = outline(D.backX, D.backY, D.backR), n = rim.length, m = skin(), uv = (p) => [p[1] / BRUSH_TILE, p[0] / BRUSH_TILE];
  const spot = (j, t) => [0, 1].map((c) => inner[j][c] + (rim[j][c] - inner[j][c]) * t);
  const lean = (j) => { const a = inner[j], b = rim[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]), w = [b[2], b[3]], s = (TOP - EDGE) / Math.max(0.3, (b[0] - a[0]) * w[0] + (b[1] - a[1]) * w[1]); return [w[0] * s, w[1] * s, 1, l]; };
  // the slope: rows from the field out to the rim, with a round hole for each screw
  const node = rim.map((_, j) => { const w = lean(j); return Array.from({ length: ROWS + 1 }, (_, i) => { const t = i / ROWS, p = spot(j, t); return m.v([p[0], p[1], TOP - (TOP - EDGE) * t], [w[0], w[1], 1], uv(p)); }); });
  const at = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([p, q]) => [p * D.backScrews[0][0], q * D.backScrews[0][1]]), far = (j, i, c) => { const p = spot((j + n) % n, i / ROWS); return Math.hypot(p[0] - c[0], p[1] - c[1]); }, tAt = new Map(), gone = new Set();
  at.forEach((c, k) => {
    // the cells to cut: grown from the one the screw stands on until every corner on their outline is clear of the hole
    let best = [0, 0, 99]; for (let j = k * (ARC + SIDE) - 4; j <= k * (ARC + SIDE) + ARC + 4; j++) for (let i = 0; i <= ROWS; i++) { const d = far(j, i, c); if (d < best[2]) best = [j, i, d]; }
    let [j0, i0] = best, j1 = j0 + 1, i1 = i0 + 1; j0--; i0--; const clear = r + 0.05;
    for (let turn = 0; turn < 80; turn++) {
      const row = (i) => { for (let j = j0; j <= j1; j++) if (far(j, i, c) < clear) return false; return true; }, col = (j) => { for (let i = i0; i <= i1; i++) if (far(j, i, c) < clear) return false; return true; };
      let grown = false; if (!row(i0) && i0 > 1) { i0--; grown = true; } if (!row(i1) && i1 < ROWS - 1) { i1++; grown = true; } if (!col(j0)) { j0--; grown = true; } if (!col(j1)) { j1++; grown = true; } if (!grown) break;
    }
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) gone.add(`${(j + n) % n} ${i}`);
    const round = []; for (let j = j0; j < j1; j++) round.push([j, i0]); for (let i = i0; i < i1; i++) round.push([j1, i]); for (let j = j1; j > j0; j--) round.push([j, i1]); for (let i = i1; i > i0; i--) round.push([j0, i]); round.push([j0, i0]);
    const mid = Math.round((best[0] + n) % n), w = lean(mid % n), z0 = TOP - (TOP - EDGE) * best[1] / ROWS, p0 = spot(mid % n, best[1] / ROWS), plane = (x, y) => z0 - w[0] * (x - p0[0]) - w[1] * (y - p0[1]); tAt.set(c, plane);
    m.strip(round.map(([j, i]) => node[(j + n) % n][i]), round.map(([j, i]) => { const p = spot((j + n) % n, i / ROWS), a = Math.atan2(p[1] - c[1], p[0] - c[0]), x = c[0] + r * Math.cos(a), y = c[1] + r * Math.sin(a); return m.v([x, y, plane(x, y)], [w[0], w[1], 1], uv([x, y])); }));
  });
  for (let j = 0; j < n; j++) for (let i = 0; i < ROWS; i++) if (!gone.has(`${j} ${i}`)) { const a = node[j], b = node[(j + 1) % n]; m.tri(a[i], b[i], b[i + 1]); m.tri(a[i], b[i + 1], a[i + 1]); }
  const hub = m.v([0, 0, TOP], [0, 0, 1], [0, 0]), flat = inner.map((p) => m.v([p[0], p[1], TOP], [0, 0, 1], uv(p))); for (let j = 0; j < n; j++) m.tri(hub, flat[j], flat[(j + 1) % n]);
  add(m.geo(), F.brushed, 'back plate');
  const wall = [[0, -0.6], [0, EDGE - 0.05], [0.012, EDGE - 0.015], [0.04, EDGE + 0.02]];
  add(gridGeo(wall.length, n, (i, j, o) => { o[0] = rim[j][0] - rim[j][2] * wall[i][0]; o[1] = rim[j][1] - rim[j][3] * wall[i][0]; o[2] = wall[i][1]; }, (i, j, o) => { o[0] = j / 12; o[1] = i / 8; }, { closedJ: true, flip: true }), F.polished, 'back edge');
  const height = (x, y) => tAt.get(at.find(([u, v]) => Math.hypot(x - u, y - v) < r + 0.3))(x, y);
  for (const [g, f, name] of screws(at.map(([x, y], i) => [x, y, 0.6 + 1.31 * i]), r, height, 1, F)) add(g, f, name);

  const W = model.back === 'francaise-auto' ? LARGE : quartz(D, model.metal !== 'steel');
  const { mesh, own } = engrave({ W: 2 * D.fieldX - 0.5, H: 2 * D.fieldY - 0.5, top: TOP, F, renderer, words: (x, grow) => {
    script(x, ...W.name, grow); for (const [t, cx, y, cap, w] of W.lines(model.no)) if (t) sans(x, t, cx, y - grow / 2, cap + grow, w + grow, 0.11 * cap + grow);
  } }); group.add(mesh);
  report.back = { triangles: group.children.reduce((s, o) => s + (o.geometry.index || o.geometry.attributes.position).count / 3, 0) };
  return { group, dispose() { for (const o of own) o.dispose(); } };
}
