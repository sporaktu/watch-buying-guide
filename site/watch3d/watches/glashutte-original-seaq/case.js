// The SeaQ's mid-case, lugs and crown. No crown guards, no drilled lugs; nothing here moves.
//
// The lug tops are TURNED: their height depends on the distance from the middle of the watch, topAt(r), and their grain
// follows the bezel. Each quarter of the case is one upright wall that runs along the flank, round the lug's end and
// back along its inner face, with a polished bevel over it; top and underside are cut to that wall's own edge points,
// so every edge is closed.
import * as THREE from '../../vendor/three.module.js';
import { TAU, BRUSH_TILE, gridGeo, lathe, arc, roundPoly, bevelPlate, flatRing, planarUV, rng, merge } from '../../kit/geo.js';
import { D, flankX } from './dims.js';
import { doubleG } from './logo.js';

// NOT IN DIMS: heights measured on press-timew-blue-side-crown-04 with a perspective camera fitted to the bezel's bars,
// the tooth ring, the crown and the lug tips (within about 0.15 mm).
const TOP_Z = 4.05;               // case top under the bezel (dims caseTop 4.55)
const TURN_R = 19.5, TURN_DROP = 4.95, TURN_RUN = 6.55, TURN_POWER = 1.545;   // the turned lug top (dims lugTop(y))
const UNDER = [[0, 0], [12, 0], [13, -0.08], [15, -0.46], [16.8, -0.9], [18.2, -1.32], [19.7, -1.92], [20.8, -2.45], [21.9, -2.9], [22.9, -3.08], [23.75, -3.1]];
const BEVEL = [[0, 0.65], [8, 0.62], [11, 0.5], [14.3, 0.37], [17.3, 0.31], [20.2, 0.26], [22, 0.16], [23.2, 0.05]];   // [y, height]
const BEVEL_LEAN = 0.5;           // the bevel's width seen from above, as a share of its height (mono-15, nylon-04)
const END_Y = 23.2;               // the end face runs back to here at the lug's outer corner (mono-15)
const CROWN_X0 = 19.7, CROWN_X1 = 23.3;   // fluted barrel to end face (dims 18.55 and 22.0); also front pictures mono-14, -15
const FLUTES = 15;                // dims 24: an ellipse through the twelve hollows seen round the crown's face in the
                                  // maker's back render fits 15 to the turn; the side photograph counts 15 as well
const FLUTE_DEPTH = 0.24;

const IN_X = D.lugGap / 2;
const RING_R = 18.2;              // the lug tops start here, well under the bezel
const WALL_R = 18.5;              // the round case between the lugs; the end link runs 0.2 into it
const BREAK = 0.05;               // the small polished edge everywhere else
const ROOT_Y = 15.1;              // the lug's inner face starts here, inside the round case

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth01 = (v) => { const u = clamp01(v); return u * u * (3 - 2 * u); };

/** A smooth curve through [x, y] points that never overshoots them. */
function curve(pts) {
  const n = pts.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  for (let i = 0; i < n; i++) {
    if (i === 0) m.push(d[0]); else if (i === n - 1) m.push(d[n - 2]);
    else m.push(d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  }
  return (x) => {
    if (x <= pts[0][0]) return pts[0][1];
    if (x >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0; while (x > pts[i + 1][0]) i++;
    const h = pts[i + 1][0] - pts[i][0], t = (x - pts[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * pts[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}
const underAt = curve(UNDER), bevelAt = curve(BEVEL);
const topAt = (r) => TOP_Z - TURN_DROP * Math.pow(Math.max(0, r - TURN_R) / TURN_RUN, TURN_POWER);
const topSlope = (r) => -(TURN_DROP * TURN_POWER / TURN_RUN) * Math.pow(Math.max(0, r - TURN_R) / TURN_RUN, TURN_POWER - 1);

function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

/**
 * A surface from rows of points, turned to face the way `out(point)` points. `normal(point)`, where the exact one is
 * known, replaces the normals worked out from the points. uv(point, i, j) is in mm, U along the grain.
 */
function sheet(rows, uv, out, normal = null) {
  const build = (flip) => gridGeo(rows.length, rows[0].length,
    (i, j, o) => { const p = rows[i][j]; o[0] = p[0]; o[1] = p[1]; o[2] = p[2]; },
    (i, j, o) => { const t = uv(rows[i][j], i, j); o[0] = t[0] / BRUSH_TILE; o[1] = t[1] / BRUSH_TILE; }, { flip });
  let g = build(false);
  const P = g.attributes.position, N = g.attributes.normal;
  let s = 0;
  for (let i = 0; i < P.count; i++) {
    const o = out([P.getX(i), P.getY(i), P.getZ(i)]);
    s += N.getX(i) * o[0] + N.getY(i) * o[1] + N.getZ(i) * o[2];
  }
  if (s < 0) g = build(true);
  if (normal) {
    const p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { const v = normal([p.getX(i), p.getY(i), p.getZ(i)]); n.setXYZ(i, v[0], v[1], v[2]); }
  }
  return g;
}

/**
 * The wall's plan in the quarter between 12 and 3 o'clock: from 3 o'clock along the flank, round the lug's outer corner,
 * across its end and round the inner corner, back along the inner face. Each point has its outward normal, the length
 * so far, and the bevel over it (b wide, h tall). `a` and `b` mark where the end face, corners included, starts and stops.
 */
function plan() {
  const pts = [], tip = roundPoly([[flankX(20), 20, 0], [flankX(END_Y), END_Y, 0.16], [IN_X, D.lugTipY, 0.14], [IN_X, ROOT_Y, 0]], 0, 7);
  const first = tip.findIndex(p => p[1] > 20.01), yA = tip[first][1];
  const nFlank = 64;
  for (let i = 0; i < nFlank; i++) { const y = yA * (i / nFlank); pts.push([flankX(y), y]); }
  const a = pts.length;
  let b = 0;
  const run = tip.slice(first).filter(p => p[1] > ROOT_Y - 1e-6 && !(Math.abs(p[0] - flankX(20)) < 1e-9 && p[1] === 20));
  run.forEach((p, i) => {
    if (i) {
      const q = run[i - 1], l = Math.hypot(p[0] - q[0], p[1] - q[1]), n = Math.ceil(l / 0.35);
      if (i === run.length - 1) b = pts.length - 1;       // the inner corner's last point
      for (let k = 1; k < n; k++) pts.push([q[0] + (p[0] - q[0]) * k / n, q[1] + (p[1] - q[1]) * k / n]);
    }
    pts.push(p);
  });
  let s = 0;
  const out = pts.map((p, i) => {
    const u = pts[Math.max(0, i - 1)], v = pts[Math.min(pts.length - 1, i + 1)];
    const dx = v[0] - u[0], dy = v[1] - u[1], l = Math.hypot(dx, dy);
    if (i) s += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
    const h = i < a ? bevelAt(p[1]) : BREAK, w = i < a ? Math.max(BREAK, h * BEVEL_LEAN) : BREAK;
    return { x: p[0], y: p[1], nx: i ? dy / l : 1, ny: i ? -dx / l : 0, s, h, b: w };
  });
  return { pts: out, a, b };
}

/**
 * The points of a quarter's top or underside, cut to the wall's edge. `inset(p)` is the edge's distance in from the wall.
 * Rows run across the lug from the flank to the inner face; the last few bend to follow the oblique end.
 */
function field({ pts, a, b }, r0, inset, z) {
  const at = (p) => { const d = inset(p); return [p.x - p.nx * d, p.y - p.ny * d]; };
  const end = pts.slice(a, b + 1).map(at), E0 = end[0], E1 = end[end.length - 1];
  const cx = E1[0] - E0[0], cy = E1[1] - E0[1], cl = cx * cx + cy * cy;
  const f = end.map(p => clamp01(((p[0] - E0[0]) * cx + (p[1] - E0[1]) * cy) / cl));
  f[0] = 0; f[f.length - 1] = 1;
  const rows = [];
  for (let i = 0; i <= a; i++) {
    const o = at(pts[i]), w = smooth01((o[1] - 18.5) / (E0[1] - 18.5)), y = o[1] + (E1[1] - E0[1]) * w;
    const rx = Math.sqrt(Math.max(0, r0 * r0 - y * y));
    const q = [Math.max(E1[0], rx), y];
    rows.push(f.map((t, j) => {
      const x = o[0] + (q[0] - o[0]) * t + (end[j][0] - E0[0] - cx * t) * w;
      const v = o[1] + (q[1] - o[1]) * t + (end[j][1] - E0[1] - cy * t) * w;
      return [x, v, z(x, v)];
    }));
  }
  return rows;
}

// The bevel's section, bottom to top: steep, then rolling over at its upper edge, which is what catches the light.
const HIGH = [[0, 1], [0.16, 0.62], [0.36, 0.32], [0.64, 0.11], [1, 0]];

/** One quarter of the case, mirrored into place by sx and sy. */
function quarter(P, sx, sy) {
  const put = ([x, y, z]) => [sx * x, sy * y, z];
  const { pts } = P;
  const lines = pts.map((p) => {
    const d = BREAK + 0.01, zb = underAt(p.y - p.ny * d), zt = topAt(Math.hypot(p.x - p.nx * p.b, p.y - p.ny * p.b));
    const off = (k, z) => put([p.x - p.nx * k, p.y - p.ny * k, z]);
    return { p, low: [off(d, zb), off(0, zb + d)], wall: [off(0, zb + d), off(0, zt - p.h)], high: HIGH.map(([u, v]) => off(p.b * u, zt - p.h * v)) };
  });
  const side = (key) => sheet(lines.map(l => l[key]), (q, i) => [q[2], sx * sy * lines[i].p.s], () => [0, 0, 0]);
  // The wall faces away from the lug's own middle line, which `out` cannot say from a point alone: use the plan's normal.
  const facing = (key) => {
    const g = side(key), N = g.attributes.normal, n = lines[0][key].length;
    let s = 0;
    lines.forEach((l, i) => { for (let j = 0; j < n; j++) s += N.getX(i * n + j) * sx * l.p.nx + N.getY(i * n + j) * sy * l.p.ny; });
    if (s >= 0) return g;
    return gridGeo(lines.length, n, (i, j, o) => { const q = lines[i][key][j]; o[0] = q[0]; o[1] = q[1]; o[2] = q[2]; },
      (i, j, o) => { o[0] = lines[i][key][j][2] / BRUSH_TILE; o[1] = sx * sy * lines[i].p.s / BRUSH_TILE; }, { flip: true });
  };
  const turned = (q) => { const r = Math.hypot(q[0], q[1]), k = topSlope(r), l = Math.hypot(k, 1); return [-k * q[0] / r / l, -k * q[1] / r / l, 1 / l]; };
  const under = (q) => { const y = Math.abs(q[1]), k = (underAt(y + 0.01) - underAt(y - 0.01)) / 0.02, l = Math.hypot(k, 1); return [0, Math.sign(q[1]) * k / l, -1 / l]; };
  const top = field(P, RING_R, p => p.b, (x, y) => topAt(Math.hypot(x, y))).map(r => r.map(put));
  const low = field(P, D.bandR1 - 0.1, () => BREAK + 0.01, (x, y) => underAt(y)).map(r => r.map(put));
  return {
    wall: facing('wall'), edges: [facing('high'), facing('low')],
    top: sheet(top, q => [21 * Math.atan2(q[1], q[0]), Math.hypot(q[0], q[1])], () => [0, 0, 1], turned),
    under: sheet(low, q => [21 * Math.atan2(q[1], q[0]), Math.hypot(q[0], q[1])], () => [0, 0, -1], under),
    lines,
  };
}

/** The round case between the lugs, at 12 (sy 1) or 6. */
function between(sy) {
  const strip = (prof, uv, out) => sheet(prof.map(([r, z]) => {
    const row = [];
    for (let k = -20; k <= 20; k++) { const x = (IN_X + 0.02) * (k / 20); row.push([x, sy * Math.sqrt(r * r - x * x), z]); }
    return row;
  }), uv, out);
  return {
    top: strip([[RING_R, TOP_Z], [WALL_R - 0.08, TOP_Z]], q => [21 * Math.atan2(q[1], q[0]), Math.hypot(q[0], q[1])], () => [0, 0, 1]),
    wall: strip([[WALL_R, TOP_Z - 0.08], [WALL_R, 0]], q => [q[2], q[0]], () => [0, sy, 0]),
    edge: strip([[WALL_R - 0.08, TOP_Z], [WALL_R, TOP_Z - 0.08]], q => [q[0], q[2]], () => [0, sy, 1]),
    floor: strip([[WALL_R, 0], [D.bandR1, 0]], q => [q[0], q[1]], () => [0, 0, -1]),
  };
}

// The figures of the case number: strokes in a box one unit tall, traced by eye from the maker's back render.
const ring = (x, y, r, a0, a1, n = 14) => arc(x, y, r, a0 * TAU / 360, a1 * TAU / 360, n);
const FIGURES = {
  1: [[[0.12, 0.76], [0.36, 1], [0.36, 0]]],
  2: [[...ring(0.28, 0.73, 0.27, 170, -38), [0, 0], [0.56, 0]]],
  3: [[...ring(0.27, 0.76, 0.24, 155, -90), ...ring(0.27, 0.27, 0.27, 88, -155)]],
  7: [[[0, 1], [0.55, 1], [0.2, 0]]],
  8: [ring(0.28, 0.76, 0.24, -90, 270, 20), ring(0.28, 0.26, 0.26, 90, 450, 20)],
  9: [[...ring(0.28, 0.71, 0.28, 0, 360, 22), [0.54, 0.5], [0.42, 0.2], [0.24, 0]]],
};
const CASE_NUMBER = '132897';

/** The case number on the underside of the lug between 12 and 3, reading along the polished band towards 12. */
function caseNumber() {
  const cap = 0.92, pitch = 0.72, slant = 0.21, half = 0.05, a = 49 * TAU / 360, r = 19.15;
  const P = [], N = [];
  const on = ([u, v]) => {
    const x = r * Math.sin(a) - Math.cos(a) * u + Math.sin(a) * v, y = r * Math.cos(a) + Math.sin(a) * u + Math.cos(a) * v;
    return [x, y, underAt(y) - 0.012];
  };
  [...CASE_NUMBER].forEach((ch, i) => {
    const x0 = (i - CASE_NUMBER.length / 2) * pitch + 0.08;
    for (const line of FIGURES[ch]) {
      const L = line.map(([x, y]) => [x0 + x * cap + slant * (y - 0.5) * cap, (y - 0.1) * cap]);
      const side = L.map((p, k) => {
        const q = L[Math.max(0, k - 1)], w = L[Math.min(L.length - 1, k + 1)];
        const d0 = [p[0] - q[0], p[1] - q[1]], d1 = [w[0] - p[0], w[1] - p[1]], l0 = Math.hypot(...d0), l1 = Math.hypot(...d1);
        const n0 = l0 > 1e-6 ? [-d0[1] / l0, d0[0] / l0] : [-d1[1] / l1, d1[0] / l1], n1 = l1 > 1e-6 ? [-d1[1] / l1, d1[0] / l1] : n0;
        const k2 = half / Math.max(0.45, 1 + n0[0] * n1[0] + n0[1] * n1[1]);
        const n = [(n0[0] + n1[0]) * k2, (n0[1] + n1[1]) * k2];
        return [on([p[0] + n[0], p[1] + n[1]]), on([p[0] - n[0], p[1] - n[1]])];
      });
      // seen from behind, u runs right and v up: this order faces -Z
      for (let k = 1; k < side.length; k++) {
        const [A, B] = side[k - 1], [C, E] = side[k];
        for (const t of [[A, B, E], [A, E, C]]) for (const q of t) { P.push(...q); N.push(0, 0, -1); }
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  return g;
}

/** How deep a flute is cut at this angle: 1 in the middle of the round hollow, near 0 on the domed ridge beside it. */
function flute(phi) {
  const u = Math.abs((((FLUTES * phi / TAU) % 1) + 1) % 1 - 0.5), w = 0.3125, edge = 0.2;
  if (u < w) return edge + (1 - edge) * (1 - (u / w) ** 2);
  return edge * ((0.5 - u) / (0.5 - w)) ** 2;
}

/** Fine blasted grain for the disc behind the crown's double-G, as a bump map. */
function grainMap() {
  const n = 256, next = rng(1311), px = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) { const v = 60 + 195 * next(); px[4 * i] = px[4 * i + 1] = px[4 * i + 2] = v; px[4 * i + 3] = 255; }
  const t = new THREE.DataTexture(px, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

/**
 * The crown, built along +Z from the middle of the watch and laid along +X: a neck, a fluted barrel whose hollows run
 * out through both ends, and a polished rim standing proud of it round a grained disc with the raised double-G.
 */
function crown(M, F) {
  const R = D.crownR, n = FLUTES, depth = FLUTE_DEPTH, x0 = CROWN_X0, x1 = CROWN_X1, end = x1 - 0.55;
  const barrel = [];
  for (let i = 0; i <= 4; i++) barrel.push([2.36 + (R - 2.36) * (i / 4), x0 + 0.3 * (i / 4)]);
  barrel.push([R, x0 + 1.2], [R, end - 0.1], [R - 0.03, end - 0.03], [R - 0.1, end]);
  for (let i = 1; i <= 5; i++) barrel.push([R - 0.1 - 0.36 * (i / 5), end + 0.1 * (i / 5)]);
  const body = lathe([barrel], {
    segs: n * 32,
    mod: (r, z, phi) => [Math.min(r, R - depth * flute(phi)), z],
    shade: (r, z, phi) => 1 - 0.35 * flute(phi) * clamp01((r - 2.5) / 0.12),
  });
  const rim = lathe([
    [[2.36, x0], [2.2, x0]].reverse(),
    [[2.2, 18.2], [2.2, x0 + 0.02]],
    [[2.4, end + 0.08], [2.36, end + 0.14], [2.31, x1 - 0.12], ...arc(2.2, x1 - 0.1, 0.1, 0.1, Math.PI / 2, 5)],
    [[2.2, x1], [1.96, x1]],
    [[1.96, x1], [1.9, x1 - 0.13]],
  ], { segs: 120 });
  const floor = planarUV(flatRing(0.001, 1.93, x1 - 0.12, { segs: 72 }), 1.93);
  const blasted = F.grain.clone();
  blasted.bumpMap = grainMap(); blasted.bumpScale = 1.6;
  // sunk inside its rim, so darker than the letters that stand up from it
  blasted.vertexColors = true;
  floor.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(floor.attributes.position.count * 3).fill(0.55), 3));
  // The pair lies along 12-6 with the letters' feet to the case back, as the maker's back render shows it.
  const logo = merge(doubleG(1.52).map(o => bevelPlate(o.map(([x, y]) => [-y, x]), x1 - 0.16, x1 + 0.02, 0.05)));
  const g = new THREE.Group();
  g.name = 'crown';
  g.add(part(body, M.polishedAO, 'crown flutes'), part(rim, M.polished, 'crown rim and neck'), part(floor, blasted, 'crown disc'),
    part(logo, F.relief, 'crown double-G'));
  g.rotation.y = Math.PI / 2;
  g.position.set(0, 0, D.crownZ);
  return g;
}

function triangles(group) {
  let n = 0;
  group.traverse((o) => { if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  return Math.round(n);
}

export async function buildCase({ M, F, report }) {
  const group = new THREE.Group();
  group.name = 'case';
  const P = plan();
  const Q = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sy]) => quarter(P, sx, sy)), B = [between(1), between(-1)];
  const inner = 17;                 // inside this the case is a closed dark well under the dial
  const deck = lathe([[[RING_R, TOP_Z], [inner, TOP_Z]]], { segs: 160 });
  const well = lathe([[[inner, TOP_Z], [inner, 3]], [[inner, 3], [0, 3]]], { segs: 96 });
  // The polished band under the flank, a little domed so that it carries a line of light instead of one flat mirror.
  const band = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8; band.push([D.bandR1 + (D.bandR0 - D.bandR1) * t + 0.12 * t * (1 - t), D.bandZ + 0.06 + (0.1 - D.bandZ - 0.06) * t]); }
  const bandGeo = lathe([[[D.backR - 0.3, D.bandZ], [D.bandR1 - 0.05, D.bandZ], [D.bandR1, D.bandZ + 0.06]], band], { segs: 240 });
  group.add(
    part(merge([...Q.map(q => q.wall), ...B.map(b => b.wall)]), M.brushed, 'case flanks and lug ends'),
    part(merge([...Q.flatMap(q => q.edges), ...B.map(b => b.edge)]), M.polished, 'case bevels'),
    part(merge([...Q.map(q => q.top), ...B.map(b => b.top), deck]), M.brushed, 'lug tops'),
    part(merge([...Q.map(q => q.under), ...B.map(b => b.floor)]), M.brushed, 'lug undersides'),
    part(bandGeo, M.polished, 'case band'),
    part(well, F.shadow, 'case well', { cast: false }),
    part(caseNumber(), F.shadow, 'case number', { cast: false }),
    crown(M, F),
  );

  // Figures taken off the built rows.
  const r2 = (v) => +v.toFixed(2);
  const L = Q[0].lines, tip = L.reduce((m, l) => Math.max(m, l.p.y), 0);
  const thin = Math.min(...L.map(l => l.wall[1][2] - l.wall[0][2]));
  const figures = {
    across: r2(2 * Math.max(...L.map(l => l.p.x))), lugToLug: r2(2 * tip), lowest: r2(Math.min(...L.map(l => l.low[0][2]))),
    wallHeightLeast: r2(thin), crownReach: CROWN_X1, crownUnderTeeth: r2(D.toothZ0 - D.crownZ - D.crownR), triangles: triangles(group),
  };
  if (report) report.case = figures;
  const warn = (ok, text) => { if (!ok && report) report.warnings.push(`case: ${text}`); };
  warn(Math.abs(figures.across - 2 * D.caseR) <= 0.05, `the case is ${figures.across} across, not ${2 * D.caseR}`);
  warn(Math.abs(figures.lugToLug - 2 * D.lugTipY) <= 0.12, `the lugs are ${figures.lugToLug} tip to tip, not ${2 * D.lugTipY}`);
  warn(thin >= 1.4, `the wall is only ${figures.wallHeightLeast} tall at its lowest`);
  warn(figures.crownUnderTeeth >= 0.2, 'the crown reaches the bezel\'s teeth');
  warn(TOP_Z < D.stepZ0 && D.dialZ - TOP_Z >= 0.2, 'the case top reaches the bezel or the dial');
  warn(underAt(D.barY) < D.barZ - 0.5 && topAt(Math.hypot(IN_X, D.barY)) > D.barZ + 1, 'the spring bar is not inside the lug');
  return { group };
}
