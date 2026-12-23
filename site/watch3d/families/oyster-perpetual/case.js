// The mid-case with its four lugs, and the screw-down crown on its tube. No crown guards, nothing here moves.
//
// Each side of the case is one body from the 12 o'clock lug tip to the 6 o'clock one, made of rows of points that all its
// surfaces share: the brushed top, which follows lugTop() and rolls over the end of the lug; the underside; one tall
// polished flank, bowed a little in its height along flankX(); the lug's flat inner face; and a narrow polished round
// along every edge between them. Surfaces that meet use the same points, so there are no gaps and no loose ends.
// The crown is 24 straight-sided teeth cut off by a cone at each end, a smooth bevel, and a flat disc with the coronet
// and one bar in relief; the crown of the hundred years' watches has 100 where the bar is.
import * as THREE from '../../vendor/three.module.js';
import { TAU, BRUSH_TILE, lathe, merge } from '../../kit/geo.js';
import { coronetOutline } from './coronet.js';
import { FACES } from './faces.js';
import { sans, cutNormals } from './print.js';

/** The part file for one size of the Oyster Perpetual (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D, lugTop, lugSlope, lugUnder, topAt, underAt, flankX } = size;
  const IN_X = D.lugGap / 2;
  // Estimates, from the three-quarter photographs.
  const EDGE = 0.11;            // radius of the polished round between flank and top, and flank and underside
  const EDGE_IN = 0.06;         // and at the lug's inner face
  const NOSE = size.own('case', 'NOSE', 1.6);   // the top rolls over the lug's end within this length...
  const NOSE_UNDER = size.own('case', 'NOSE_UNDER', 0.9);   // ...and the underside rolls up to meet it within this
  const NOSE_POWER = 2.3;       // 2 is an ellipse, more is squarer
  const NOSE_Z = size.own('case', 'NOSE_Z', -0.35);   // height at which the two rolls meet
  const FLANK_IN_UNDER = 0.45;  // the flank's lower edge lies this far inside its widest line
  const NOSE_ROWS = 26, STEP = 0.25, FLANK_POINTS = 21, TOP_POINTS = 9, UNDER_POINTS = D.flankLow ? 25 : TOP_POINTS, EDGE_POINTS = 5;
  const TOP_IN_R = D.bezelBaseR - 1.1;   // the case top runs in to here, under the bezel
  const UNDER_IN_R = D.backR - 0.2;
  const OPEN_R = size.own('case', 'OPEN_R', 17.1), SHELF_Z = 5.45;     // the middle is open above this height inside this radius

  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const smooth01 = (v) => { const u = clamp01(v); return u * u * (3 - 2 * u); };
  const norm = (n) => { const l = Math.hypot(n[0], n[1], n[2]) || 1; return [n[0] / l, n[1] / l, n[2] / l]; };

  /** A grid of points { p, n, uv }, wound to face its own normals. Triangles without area are left out. */
  function surface(rows) {
    const ni = rows.length, nj = rows[0].length, P = [], N = [], U = [], idx = [];
    for (const row of rows) for (const v of row) { P.push(...v.p); N.push(...v.n); U.push(...(v.uv || [0, 0])); }
    const tri = (a, b, c) => {
      const A = a * 3, B = b * 3, C = c * 3;
      const u = [P[B] - P[A], P[B + 1] - P[A + 1], P[B + 2] - P[A + 2]], v = [P[C] - P[A], P[C + 1] - P[A + 1], P[C + 2] - P[A + 2]];
      const x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0];
      if (Math.hypot(x, y, z) < 1e-9) return;
      const d = x * (N[A] + N[B] + N[C]) + y * (N[A + 1] + N[B + 1] + N[C + 1]) + z * (N[A + 2] + N[B + 2] + N[C + 2]);
      if (d >= 0) idx.push(a, b, c); else idx.push(a, c, b);
    };
    for (let i = 0; i < ni - 1; i++) {
      for (let j = 0; j < nj - 1; j++) {
        const a = i * nj + j, b = a + nj;
        tri(a, b, a + 1); tri(b, b + 1, a + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(idx);
    return g;
  }

  function part(geo, mat, name) {
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }

  // ---- mid-case and lugs ----

  const END_SLOPE = (D.lugTipY - D.lugTipOuterY) / (flankX(D.lugTipOuterY) - IN_X);
  /** The lug's end line in plan: slightly slanted, from the inner corner to the outer one. */
  const endAt = (x) => D.lugTipY - END_SLOPE * (x - IN_X);

  /** Height and outward normal of the top (dir 1) or the underside (dir -1) at x > 0 and any y. */
  function skin(x, y, dir) {
    const a = Math.abs(y), sy = y < 0 ? -1 : 1, up = dir > 0, len = up ? NOSE : NOSE_UNDER, h = 1e-3;
    const at = up ? topAt : underAt, base = at(x, a), lean = up ? D.lugLean : D.flankLow;
    const slope = up && !lean ? lugSlope(a) : (at(x, a + h) - at(x, a - h)) / (2 * h);
    const across = lean ? (at(x + h, a) - at(x - h, a)) / (2 * h) : 0;
    const w = Math.min(1, (a - endAt(x) + len) / len);
    if (w <= 0) return { z: base, n: norm([-across * dir, -slope * dir * sy, dir]) };
    const p = NOSE_POWER, H = Math.abs(base - NOSE_Z), u = Math.pow(Math.max(0, 1 - Math.pow(w, p)), 1 / p);
    const gw = Math.pow(w, p - 1) / len, gu = Math.pow(u, p - 1) / H;
    return { z: NOSE_Z + dir * H * u, n: norm([gw * END_SLOPE - gu * u * across * dir, sy * (gw - gu * u * slope * dir), dir * gu]) };
  }

  /** The y of the rows, from one tip's outer corner to the other's; close together round the noses. */
  function rowMarks() {
    const yE = D.lugTipOuterY, y0 = yE - NOSE, half = [];
    for (let k = 0; k <= NOSE_ROWS; k++) half.push(k === NOSE_ROWS ? y0 : y0 + NOSE * Math.pow(Math.cos((Math.PI / 2) * k / NOSE_ROWS), 2 / NOSE_POWER));
    const n = Math.round(y0 / STEP);
    for (let k = 1; k <= n; k++) half.push(y0 * (1 - k / n));
    return half.concat(half.slice(0, -1).reverse().map(v => -v));
  }

  /** How far the flank's upper edge lies inside its widest line: next to nothing at 3 o'clock, most half way down the lug. */
  const flankIn = (y) => 0.05 + 0.25 * smooth01(Math.abs(y) / 17);

  /** The outline's point and its outward normal in plan. */
  function outline(y) {
    const h = 1e-3, dx = (flankX(y + h) - flankX(y - h)) / (2 * h), l = Math.hypot(1, dx);
    return { x: flankX(y), nx: 1 / l, ny: -dx / l };
  }

  function rail(s, marks) {
    const mirror = (p) => [s * p[0], p[1], p[2]];
    const v = (p, n, uv) => ({ p: mirror(p), n: mirror(n), uv });
    const y0 = D.lugTipOuterY - NOSE, leanY = D.lugTipOuterY - 5.25;   // from leanY out the rows turn to lie along the slanted end

    // Each row's edges. The rounded edge is an arc about c from the flank's normal nf to the skin's normal n; the flank's
    // end of it lies on the flank at outline position yb, the skin's end is the point t.
    const rows = marks.map((m) => {
      const sy = m < 0 ? -1 : 1, a = Math.abs(m), row = { m };
      const size = clamp01((skin(flankX(m), m, 1).z - skin(flankX(m), m, -1).z) / 4.5);
      const H = Math.max(0.05, size * 4.5);
      for (const [key, dir, most] of [['top', 1, flankIn(m)], ['under', -1, FLANK_IN_UNDER]]) {
        const inset = most * size * size, tilt = 4 * inset / H;
        let yb = m, e = null;
        for (let k = 0; k < 14; k++) {
          const o = outline(yb), nf = norm([o.nx, o.ny, dir * tilt]);
          const tx0 = e ? e.t[0] : o.x - o.nx * (inset + EDGE);
          const ty = sy * (a + (endAt(tx0) - D.lugTipOuterY) * clamp01((a - leanY) / (y0 - leanY)));
          const sk = skin(tx0, ty, dir);
          const tx = o.x - o.nx * inset - EDGE * nf[0] + EDGE * sk.n[0];
          yb = ty - EDGE * sk.n[1] + EDGE * nf[1] + o.ny * inset;
          e = { t: [tx, ty, sk.z], n: sk.n, nf, c: [tx - EDGE * sk.n[0], ty - EDGE * sk.n[1], sk.z - EDGE * sk.n[2]], yb, inset };
        }
        e.f = [0, 1, 2].map(i => e.c[i] + EDGE * e.nf[i]);
        row[key] = e;
      }
      return row;
    });

    const arcRow = (c, r, n0, n1) => Array.from({ length: EDGE_POINTS }, (_, j) => {
      const q = j / (EDGE_POINTS - 1), n = norm([0, 1, 2].map(i => n0[i] * Math.cos(q * Math.PI / 2) + n1[i] * Math.sin(q * Math.PI / 2)));
      const e = j === 0 ? n0 : j === EDGE_POINTS - 1 ? n1 : n;
      return v([0, 1, 2].map(i => c[i] + r * e[i]), e);
    });

    const flank = surface(rows.map(({ top, under }) => Array.from({ length: FLANK_POINTS }, (_, j) => {
      if (j === 0) return v(under.f, under.nf);
      if (j === FLANK_POINTS - 1) return v(top.f, top.nf);
      const t = j / (FLANK_POINTS - 1), o = outline(under.yb + (top.yb - under.yb) * t), H = Math.max(0.05, top.f[2] - under.f[2]);
      const q = t < 0.5 ? under.inset * (1 - 2 * t) ** 2 : top.inset * (2 * t - 1) ** 2;
      const dq = (t < 0.5 ? -4 * under.inset * (1 - 2 * t) : 4 * top.inset * (2 * t - 1)) / H;
      const y = under.yb + (top.yb - under.yb) * t;
      return v([o.x - o.nx * q, y - o.ny * q, under.f[2] + (top.f[2] - under.f[2]) * t], norm([o.nx, o.ny, dq]));
    })));

    const edges = [], skins = {}, inner = {};
    for (const [key, dir, R] of [['top', 1, TOP_IN_R], ['under', -1, UNDER_IN_R]]) {
      edges.push(surface(rows.map(r => arcRow(r[key].c, EDGE, r[key].nf, r[key].n))));
      let along = 0, last = null;
      const grid = rows.map((r) => {
        const e = r[key], sy = r.m < 0 ? -1 : 1, a = Math.abs(e.t[1]);
        // Across the lug each row lies parallel to the slanted end; nearer the middle of the case it runs square.
        const lean = clamp01((Math.abs(r.m) - leanY) / (y0 - leanY));
        const xi = Math.max(IN_X + EDGE_IN, Math.sqrt(Math.max(0, R * R - a * a)));
        if (last) along += Math.hypot(e.t[1] - last[1], e.t[2] - last[2]);
        last = e.t;
        const across = dir > 0 ? TOP_POINTS : UNDER_POINTS;
        return Array.from({ length: across }, (_, j) => {
          const q = j / (across - 1), uv = (x) => [along / BRUSH_TILE, x / BRUSH_TILE];
          if (j === across - 1) return { ...v(e.t, e.n, uv(e.t[0])), raw: e };
          const x = xi + (e.t[0] - xi) * q, y = sy * (a + (endAt(x) - endAt(e.t[0])) * lean), k = skin(x, y, dir);
          return { ...v([x, y, k.z], k.n, uv(x)), raw: { t: [x, y, k.z], n: k.n } };
        });
      });
      skins[key] = surface(grid);
      inner[key] = grid.map(g => g[0].raw);
    }

    // The lug's inner face, from just behind the wall to the tip, with its own two fine edges.
    const faces = [];
    for (const sy of [1, -1]) {
      const pick = rows.map((_, i) => i).filter(i => sy * inner.top[i].t[1] > D.wallY - 0.35);
      const nIn = [-1, 0, 0], mid = {};
      for (const key of ['top', 'under']) {
        const cs = pick.map((i) => { const { t, n } = inner[key][i]; return { c: [t[0] - EDGE_IN * n[0], t[1] - EDGE_IN * n[1], t[2] - EDGE_IN * n[2]], n }; });
        edges.push(surface(cs.map(({ c, n }) => arcRow(c, EDGE_IN, nIn, n))));
        mid[key] = cs.map(({ c }) => [c[0] - EDGE_IN, c[1], c[2]]);
      }
      faces.push(surface(mid.top.map((t, i) => Array.from({ length: 9 }, (_, j) => {
        const b = mid.under[i], q = j / 8, p = [0, 1, 2].map(k => b[k] + (t[k] - b[k]) * q);
        return v(p, nIn, [p[1] / BRUSH_TILE, p[2] / BRUSH_TILE]);
      }))));
    }
    return { polished: [flank, ...edges], top: skins.top, under: skins.under, faces, rows };
  }

  /** What closes the body between the lugs at 12 and 6: the flat wall, and the case top and underside behind it. */
  function between() {
    const walls = [], tops = [], floors = [], half = IN_X + EDGE_IN;
    let wall12 = null;
    const xs = Array.from({ length: 25 }, (_, j) => -half + 2 * half * j / 24);
    for (const sy of [1, -1]) {
      const grid = (ts, at, n, uv) => surface(ts.map(t => xs.map((x) => { const p = at(x, t); return { p, n: typeof n === 'function' ? n(p) : n, uv: uv(p) }; })));
      const long = (p) => [p[1] / BRUSH_TILE, p[0] / BRUSH_TILE];
      // Inside OPEN_R nothing may stand above SHELF_Z, where the dial and the bezel's inner parts are: the wall ends there
      // in a shelf. Only the two corners beside the lugs rise nearly to the case top.
      const ground = (y) => lugTop(y) - 0.15;   // sunk, so that the end link's top covers it
      const zu = underAt(0, D.wallY), flat = (p) => [p[0] / BRUSH_TILE, p[2] / BRUSH_TILE];
      // the wall at 12 carries the engraving, so it is a piece of its own, mapped from corner to corner as read from outside
      if (sy > 0) wall12 = grid([0, 0.5, 1], (x, t) => [x, D.wallY, zu + (SHELF_Z - zu) * t], [0, 1, 0], (p) => [(half - p[0]) / (2 * half), (p[2] - zu) / (SHELF_Z - zu)]);
      else walls.push(grid([0, 0.5, 1], (x, t) => [x, sy * D.wallY, zu + (SHELF_Z - zu) * t], [0, sy, 0], flat));
      tops.push(grid([0, 1], (x, t) => [x, sy * (OPEN_R - 1.5 + (D.wallY - OPEN_R + 1.5) * t), SHELF_Z], [0, 0, 1], long));
      const x0 = Math.sqrt(OPEN_R ** 2 - D.wallY ** 2), circle = (x) => Math.sqrt(OPEN_R ** 2 - x * x);
      for (const s of [1, -1]) {
        const cx = Array.from({ length: 13 }, (_, j) => x0 + (half - x0) * j / 12), up = [0, 0.5, 1];
        const corner = (at, n, uv) => surface(up.map(t => cx.map((x) => { const p = at(x, t); p[0] *= s; return { p, n: n(p), uv: uv(p) }; })));
        walls.push(corner((x, t) => [x, sy * D.wallY, SHELF_Z + (ground(D.wallY) - SHELF_Z) * t], () => [0, sy, 0], flat));
        walls.push(corner((x, t) => [x, sy * circle(x), SHELF_Z + (ground(circle(x)) - SHELF_Z) * t], (p) => [-p[0] / OPEN_R, -p[1] / OPEN_R, 0], flat));
        tops.push(corner((x, t) => { const y = circle(x) + (D.wallY - circle(x)) * t; return [x, sy * y, ground(y)]; }, (p) => skin(IN_X, p[1], 1).n, long));
      }
      floors.push(grid([0, 0.5, 1], (x, t) => { const yi = Math.sqrt(UNDER_IN_R ** 2 - x * x), y = yi + (D.wallY - yi) * t; return [x, sy * y, underAt(x, y)]; }, (p) => skin(D.flankLow ? Math.abs(p[0]) : IN_X, p[1], -1).n, long));
    }
    return { walls, wall12, tops, floors };
  }

  /**
   * The wall between the lugs at 12, as on one dealer's photographs of three 124300s with the bracelet off: the reference, a milled
   * slot for the end link, and under it ORIG. ROLEX DESIGN. The end link covers all of it. The wall at 6 stays plain: no
   * picture of it was found. engrave(ref) cuts the reference, the one thing here that differs between versions of one case.
   */
  function engravedWall(M) {
    const half = IN_X + EDGE_IN, zu = underAt(0, D.wallY), k = 1536 / (2 * half), c = document.createElement('canvas');
    c.width = 1536; c.height = Math.round((SHELF_Z - zu) * k);
    const x = c.getContext('2d', { willReadFrequently: true });
    const steel = M.satin.clone();
    steel.map = null; steel.normalMap = new THREE.CanvasTexture(c); steel.normalMap.anisotropy = M.maxAniso; steel.normalScale.setScalar(1);
    steel.color.multiplyScalar(0.8);   // what the brushing's own picture takes off the satin beside it
    let cut = '';
    const engrave = (ref) => {
      if (ref === cut) return;
      cut = ref;
      x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
      let seed = 7;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 1400; i++) {   // the grain runs along the wall
        x.fillStyle = `rgba(255,255,255,${0.02 + 0.05 * rnd()})`;
        x.fillRect(rnd() * c.width - 200, Math.floor(rnd() * c.height), 150 + 500 * rnd(), 1);
      }
      x.setTransform(k, 0, 0, -k, c.width / 2, c.height + zu * k);   // mm: to the reader's right, and height z
      x.fillStyle = 'rgba(255,255,255,0.6)'; x.fillRect(-6.65, 1.95, 13.3, 1.2);
      x.fillStyle = '#fff';
      [...ref].forEach((ch, i) => { const at = (i - 2.5) * 1.35; sans(x, ch, at - 0.31, at + 0.31, 4.35, 0.84, 0.12); });
      const wide = { I: 0.13, '.': 0.13, L: 0.52, E: 0.56, ' ': 0.1 }, text = [...'ORIG. ROLEX DESIGN'], w = (ch) => wide[ch] || 0.66;
      const gap = (9.8 - text.reduce((s, ch) => s + w(ch), 0)) / (text.length - 1);
      let at = -4.9;
      for (const ch of text) { if (ch !== ' ') sans(x, ch, at, at + w(ch), 0.75, 0.82, 0.14); at += w(ch) + gap; }
      x.setTransform(1, 0, 0, 1, 0, 0);
      cutNormals(x, c.width, c.height, 4, 6);
      steel.normalMap.needsUpdate = true;
    };
    return { steel, engrave };
  }

  // ---- crown: built along +Z from the case's centre (z here is the watch's x), then laid along +X ----

  // NOT IN DIMS: crownX0 20.32 is where the teeth have full height; behind that the crown tapers back to about x 19.98,
  // measured on the front picture (half height 2.95 at x 20.2, 2.65 at x 20.0).
  // All of it is this crown's; a size with the same crown nearer the middle gives only how far (MOVED), one with another crown its own table.
  const MOVED = size.own('case', 'CROWN_MOVED', 0), CROWN = size.own('case', 'CROWN', {
    valley: 2.62, back: [20.07, 20.27], front: [21.8, 21.5],   // x at the valley and at the crest
    backX: 19.98, backR: 2.3, discX: 22.35, discR: 2.2, tubeR: 1.95, emblem: 1,
    bevel: [[2.62, 21.8], [2.525, 21.93], [2.455, 22.05], [2.4, 22.15], [2.33, 22.25], [2.21, 22.31]],
    shoulder: [[2.3, 19.98], [2.44, 19.985], [2.55, 20.02], [2.605, 20.1]],
  });
  const TEETH = { r: D.crownR, valley: CROWN.valley, back: CROWN.back.map(x => x + MOVED), front: CROWN.front.map(x => x + MOVED) };
  const BACK_X = CROWN.backX + MOVED, BACK_R = CROWN.backR;
  const LAND = 0.05, FLOOR = 0.03;   // shares of a pitch: only the fine worn line on a sharp crest and in a sharp valley
  // NOT IN DIMS: crownX1 is the top of the relief. The disc it stands on is lower, where the front picture's bevel ends.
  const DISC_X = CROWN.discX + MOVED, DISC_R = CROWN.discR;
  const TUBE_R = CROWN.tubeR;

  function crownTeeth() {
    const parts = [], cones = [], { r: R, valley: V, back, front } = TEETH, pitch = TAU / D.crownFlutes;
    const at = (r, phi, z) => [r * Math.cos(phi), r * Math.sin(phi), z];
    const xOf = (r, [xv, xc]) => xv + (xc - xv) * (r - V) / (R - V);
    // [share of the pitch, radius]: half floor, side, crest, side, half floor
    const shape = [[0, V], [FLOOR / 2, V], [0.5 - LAND / 2, R], [0.5 + LAND / 2, R], [1 - FLOOR / 2, V], [1, V]];
    // [normal at the valley, normal at the crest]: at the valley it is the shoulder's own, so the two read as one surface
    const backN = [[0.8, 0, -0.6], norm([back[1] - back[0], 0, -(R - V)])], frontN = [[0.8, 0, 0.6], norm([front[0] - front[1], 0, R - V])];
    for (let k = 0; k < D.crownFlutes; k++) {
      // a crest at 12 o'clock, as on the front picture
      const phi0 = Math.PI / 2 + (k - 0.5) * pitch;
      for (let f = 0; f < 5; f++) {
        const [ua, ra] = shape[f], [ub, rb] = shape[f + 1], pa = phi0 + ua * pitch, pb = phi0 + ub * pitch;
        const A = at(ra, pa, 0), B = at(rb, pb, 0), n = norm([B[1] - A[1], A[0] - B[0], 0]);
        parts.push(surface([0, 1].map(e => [[ra, pa], [rb, pb]].map(([r, p]) => ({ p: at(r, p, xOf(r, e ? front : back)), n })))));
      }
      // where the end cones cut the tooth: this is what gives the flutes their pointed ends
      for (const [end, n] of [[back, backN], [front, frontN]]) {
        cones.push(surface([1, 2, 3, 4].map((i) => {
          const [u, r] = shape[i], p = phi0 + u * pitch;
          const nn = (m) => [m[0] * Math.cos(p), m[0] * Math.sin(p), m[2]];
          return [{ p: at(V - 0.03, p, xOf(V - 0.03, end)), n: nn(n[0]) }, { p: at(r, p, xOf(r, end)), n: nn(r > V ? n[1] : n[0]) }];
        })));
      }
    }
    return merge([shaded(merge(parts), 0.55, (x, y) => (Math.hypot(x, y) - V) / 0.25), shaded(merge(cones), 1, () => 1)]);
  }

  function crownBody() {
    // the smooth bevel: carries the cone's slope on, flattens, then turns over to the disc
    const pts = CROWN.bevel.map(([r, z]) => [r, z + MOVED]), last = pts[pts.length - 1];
    const curve = new THREE.CatmullRomCurve3(pts.map(([r, z]) => new THREE.Vector3(r, z, 0))).getPoints(28).map(p => [p.x, p.y]);
    const back = CROWN.shoulder.map(([r, z]) => [r, z + MOVED]);
    const shoulder = new THREE.CatmullRomCurve3(back.map(([r, z]) => new THREE.Vector3(r, z, 0))).getPoints(14).map(p => [p.x, p.y]);
    const vN = TEETH.valley - 0.015;
    return lathe([
      [[TUBE_R - 0.1, BACK_X], [BACK_R, BACK_X]],
      shoulder,
      [[vN, back[back.length - 1][1]], [vN, TEETH.front[0]]],
      curve,
      [last, [DISC_R - 0.03, DISC_X]],
    ], { segs: 192 });
  }

  const crownDisc = () => lathe([[[DISC_R - 0.03, DISC_X], [1.4, DISC_X], [0.7, DISC_X], [0, DISC_X]]], { segs: 192 });

  /** Give every point a grey between dark and 1, by shade(x, y, z) from 0 to 1: the shadow in the flutes and round the relief. */
  function shaded(g, dark, shade) {
    const P = g.attributes.position, C = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) C.fill(dark + (1 - dark) * clamp01(shade(P.getX(i), P.getY(i), P.getZ(i))), i * 3, i * 3 + 3);
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    return g;
  }

  /**
   * The coronet over one bar, standing on the disc with softly rounded tops. The height is read off a fine grid from the
   * distance to the outline: it rises within PILLOW of the edge and dips just under the disc outside it, so the disc
   * itself trims the outline clean. Size and place are read off the three-quarter photograph from the crown side.
   * hundred: the coronet over 100, as on the two-tone of the hundred years: a 1 with a flag and two round noughts, read off the
   * retailer's square side view of 134303-0001 [R], in the coronet's own units.
   */
  const PILLOW = 0.15, BALL = 0.205, BAR = { y: -1.56, a: 0.55, b: 0.12 };
  const ONE = [[-0.742, -1.116], [-0.742, -1.929], [-1, -1.929], [-1, -1.434], [-1.177, -1.434], [-1.197, -1.333], [-1.05, -1.262], [-0.975, -1.116]];
  const NOUGHTS = { x: [-0.242, 0.747], y: -1.522, r: 0.369, b: 0.066 };
  function crownEmblem(hundred = false) {
    const nBall = 22, { body, hole } = coronetOutline(2.85, 0, 0.42, { nBall }), top = D.crownX1 - DISC_X, rise = 0.8 * top;
    const step = 0.015, nx = 194, ny = hundred ? 274 : 250, X = (i) => (i - nx / 2) * step, Y = (j) => (hundred ? -2.11 : -1.75) + j * step, W = nx + 1;
    const segs = [body, hole, ...(hundred ? [ONE] : [])].flatMap(poly => poly.map((p, i) => [p, poly[(i + 1) % poly.length]]));
    // the balls' centres: coronetOutline draws 13 points of base, then ball (nBall + 1) and valley (7) in turn, and a
    // ball's middle lies on the line from its far point through the middle of its neck
    const balls = [0, 1, 2, 3, 4].map((k) => {
      const i = 13 + k * (nBall + 8), a = body[i], b = body[i + nBall / 2], c = body[i + nBall];
      const m = [(a[0] + c[0]) / 2 - b[0], (a[1] + c[1]) / 2 - b[1]], l2 = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
      const t = l2 / (2 * (m[0] ** 2 + m[1] ** 2));
      return [b[0] + m[0] * t, b[1] + m[1] * t];
    });
    let d = new Float64Array(W * (ny + 1));
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const x = X(i), y = Y(j);
      let best = Infinity, inside = false;
      for (const [[ax, ay], [bx, by]] of segs) {
        const ux = bx - ax, uy = by - ay, t = clamp01(((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy || 1));
        best = Math.min(best, (x - ax - ux * t) ** 2 + (y - ay - uy * t) ** 2);
        if ((ay > y) !== (by > y) && x < ax + ux * (y - ay) / uy) inside = !inside;
      }
      const mark = hundred ? Math.max(...NOUGHTS.x.map((cx) => NOUGHTS.b - Math.abs(Math.hypot(x - cx, y - NOUGHTS.y) - NOUGHTS.r)))
        : Math.min(BAR.a - Math.abs(x), BAR.b - Math.abs(y - BAR.y));
      d[j * W + i] = Math.max((inside ? 1 : -1) * Math.sqrt(best), mark);
    }
    // soften the ridge down the middle of each prong; a straight edge stays where it is
    for (let pass = 0; pass < 3; pass++) for (const o of [1, W]) {
      d = d.map((v, k) => (k < W || k >= d.length - W || k % W === 0 || k % W === nx ? v : (d[k - o] + 2 * v + d[k + o]) / 4));
    }
    const slope = rise * Math.PI / 2 / PILLOW;
    const z = d.map(v => (v < 0 ? slope * v : rise * Math.sin(Math.PI / 2 * Math.min(1, v / PILLOW))));
    // the balls stand a little higher and wider than the prongs, as on the photograph
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const k = j * W + i, e = BALL - Math.min(...balls.map(([x, y]) => Math.hypot(X(i) - x, Y(j) - y)));
      if (e > 0) { z[k] = Math.max(z[k], top * Math.sin(Math.PI / 2 * e / BALL)); d[k] = Math.max(d[k], e); }
      else if (e > -2 * step) z[k] = Math.max(z[k], top * Math.PI / 2 * e / BALL);
    }
    const P = [], N = [], C = [], index = [], ids = new Map();
    const id = (i, j) => {
      const k = j * W + i;
      if (!ids.has(k)) {
        ids.set(k, P.length / 3);
        P.push(X(i), Y(j), DISC_X + z[k]);
        N.push(...norm([(z[k - 1] - z[k + 1]) / (2 * step), (z[k - W] - z[k + W]) / (2 * step), 1]));
        const c = 0.45 + 0.55 * smooth01(d[k] / 0.07);   // the shadow where it meets the disc
        C.push(c, c, c);
      }
      return ids.get(k);
    };
    for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const k = j * W + i;
      if (Math.max(d[k], d[k + 1], d[k + W], d[k + W + 1]) <= 0) continue;
      const a = id(i, j), b = id(i + 1, j), c = id(i + 1, j + 1), e = id(i, j + 1);
      index.push(a, b, c, a, c, e);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setIndex(index);
    // Over 100 the coronet is a little larger and stands higher, in proportion to the crown [R].
    if (hundred) return g.scale(0.333 * D.crownR, 0.333 * D.crownR, 1).translate(0, 0.0573 * D.crownR, 0);
    return CROWN.emblem === 1 ? g : g.scale(CROWN.emblem, CROWN.emblem, 1);
  }

  /**
   * A stated trick, as on the bezel and the hands: the crown's end mirrors a small neutral room of its own. Straight out from
   * the crown it is pale, for the disc; round the sides it is bright toward one side and dark toward the other, so that
   * the coronet's sloped edges stand out from the disc.
   */
  function crownRoom(renderer) {
    const toward = new THREE.Vector3(0, 0.85, 0.53).normalize(), d = new THREE.Vector3();
    const ball = new THREE.SphereGeometry(10, 192, 96), p = ball.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      d.fromBufferAttribute(p, i).normalize();
      const side = 0.03 + 1.05 * smooth01((d.dot(toward) + 0.12) / 0.3);
      const v = side + (0.92 - side) * smooth01((d.x - 0.38) / 0.2);
      c.set([v, v, v * 1.01], i * 3);
    }
    ball.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const paint = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, toneMapped: false });
    const scene = new THREE.Scene();
    scene.add(new THREE.Mesh(ball, paint));
    const pmrem = new THREE.PMREMGenerator(renderer), target = pmrem.fromScene(scene, 0, 0.1, 50, { size: 256 });
    pmrem.dispose(); ball.dispose(); paint.dispose();
    return target;
  }

  function crown(M, room) {
    const steel = M.polishedAO.clone(), plate = M.polished.clone();
    steel.name = 'crown coronet'; plate.name = 'crown disc';
    for (const m of [steel, plate]) { m.envMap = room.texture; m.envMapIntensity = 1; }
    plate.roughness = 0.25;
    const tube = M.dark.clone();
    tube.name = 'crown tube';
    const g = new THREE.Group();
    g.name = 'crown';
    // the flutes and the shoulder mirror the shared studio: in the photograph they are hard black and white, only the disc is pale
    g.add(part(merge([crownTeeth(), shaded(crownBody(), 1, () => 1)]), M.polishedAO, 'crown body'),
      part(crownDisc(), plate, 'crown disc'),
      part(crownEmblem(), steel, 'crown coronet'),
      part(lathe([[[TUBE_R, BACK_X - 0.78], [TUBE_R, BACK_X + 0.1]]], { segs: 64 }), tube, 'crown tube'));
    g.rotation.y = Math.PI / 2;
    g.position.set(0, 0, D.crownZ);
    return g;
  }

  function buildCase({ M, F, renderer, report }) {
    const room = crownRoom(renderer);
    const group = new THREE.Group(), wall = engravedWall(M);
    group.name = 'case';
    const marks = rowMarks(), right = rail(1, marks), left = rail(-1, marks), mid = between();
    group.add(
      part(merge([...right.polished, ...left.polished]), M.polished, 'case flanks and edges'),
      part(merge([right.top, left.top, ...mid.tops]), M.brushed, 'case and lug tops'),
      part(merge([right.under, left.under, ...mid.floors]), M.brushed, 'case underside'),
      part(merge([...right.faces, ...left.faces, ...mid.walls]), M.satin, 'lug inner faces and wall'),
      crown({ ...M, polishedAO: F.fluted }, room),
      part(mid.wall12, wall.steel, 'case wall at 12, engraved'),
    );

    const box = new THREE.Box3(), r3 = (v) => +v.toFixed(3);
    let triangles = 0;
    group.children.slice(0, 4).forEach(m => box.expandByObject(m));
    group.traverse((o) => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
    const topAt3 = Math.min(...right.rows.filter(r => Math.abs(r.m) < 0.3).map(r => r.top.t[0]));
    report.case = { across: r3(box.max.x - box.min.x), tipToTip: r3(box.max.y - box.min.y), topEdgeAt3: r3(topAt3), triangles };
    const warn = (ok, text) => { if (!ok) report.warnings.push(`case: ${text}`); };
    warn(Math.abs(report.case.across - 2 * D.caseR) < 0.03, `the case is ${report.case.across} across`);
    warn(Math.abs(report.case.tipToTip - 2 * D.lugTipY) < 0.03, `the lugs are ${report.case.tipToTip} tip to tip`);
    warn(topAt3 >= D.bezelR, `the bezel overhangs the top edge at 3 o'clock (${r3(topAt3)})`);
    warn(BACK_X > D.caseR + 0.03, 'the crown touches the flank');
    // Gold in a two-metal version: the crown, all but its tube.
    const gilded = F.wearer(['crown body', 'crown disc', 'crown coronet'].map(name => [group.getObjectByName(name), 'crown']));
    // What stands under the coronet goes with the dial: made when it is first worn, and kept.
    const coronet = group.getObjectByName('crown coronet'), emblems = { bar: coronet.geometry };
    const mark = ({ dial }) => {
      const kind = FACES[dial].hundred ? 'hundred' : 'bar';
      coronet.geometry = emblems[kind] = emblems[kind] || crownEmblem(kind === 'hundred');
    };
    return {
      group, wear: (model) => { gilded(model); mark(model); wall.engrave(model.ref.slice(0, 6)); },
      dispose: () => { room.dispose(); for (const g of Object.values(emblems)) g.dispose(); },
    };
  }

  return { buildCase };
};
