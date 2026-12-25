// The bezel with its Roman numerals, the four claws at 3 and 9 (the "griffes"), and the domed crystal.
//
// [R] read off the maker's pictures. Heights and the claws' section come from two side-on pictures of the 28 whose cameras were solved
// from the dial's markers: 131.10.28.60.60.002 landscape 6 (102 px a mm, 2 px off) and 131.20.28.60.55.002 landscape 3 (135 px a mm, 3 to
// 6 px off); they agree to 0.1 mm. Letters come from the fronts of all three sizes, turned upright, and from the close-ups of the 28
// (134 px a mm). No such side view exists of the 25 and 29: their heights keep the 28's shape between their own lip and case top [E].
//
// The ring's top is one surface with real holes. It is laid in rows; under a numeral a row is a straight line square to its hour, and
// there is a row at the height of every corner of every letter, so each stroke cuts whole cells out of the surface and nothing
// overlaps. Between two numerals the rows are arcs. The holes get a broken rim, sloping walls and a blasted floor.
import * as THREE from '../../vendor/three.module.js';
import { DEG, BRUSH_TILE, arc, gridGeo, insetPoly, lathe, merge, polyArea, rng, roundPoly } from '../../kit/geo.js';

/** The part file for one size of the Constellation (size.js). */
export default (size) => {
  const { D, own, glassZ, bezelZ: topZ } = size;
  // ---- the ring's section ----
  const LIP_R = D.bezelIn + 0.05, LIP_Z = topZ(LIP_R), EDGE_R = D.bezelR - 0.04, FALL = (LIP_Z - topZ(EDGE_R)) / (EDGE_R - LIP_R) ** 2;   // [R]
  const STEP_Z = D.caseTop + own('bezel', 'STEP_UP', 0.06);      // [R] a fine line round the wall, just over the case
  const GASKET_R = D.glassR + 0.012, GASKET_Z = D.bezelLipZ - 0.13;   // [R] 0.1 wide between glass and lip; its height [E]
  const GAP = 0.045;          // [R] between a claw and the ring
  const BROKEN = 0.045;       // [R] the ring's polished broken edge along that gap

  // ---- the numerals ----
  // [R] r0, r1 inner and outer end; w an I's width, pitch from one I to the next; X: half its width xw, an arm across xh; V: half
  // its width vw, a leg across vh, half its blunt point va; xi, vi: middle of the X or V to the first I; round: corner radius
  const BROAD = own('bezel', 'BROAD', { r0: 11.22, r1: 12.93, w: 0.35, pitch: 0.598, xw: 0.7, xh: 0.385, xi: 1.14, vw: 0.795, vh: 0.355, va: 0.005, vi: 1.215, round: 0.045 });
  // [R] the fine drawing is the polished 28's; the polished 25 has one of its own
  const FINE = own('bezel', 'FINE', { r0: 11.22, r1: 12.94, w: 0.318, pitch: 0.6, xw: 0.672, xh: 0.365, xi: 1.16, vw: 0.768, vh: 0.342, va: 0.065, vi: 1.21, round: 0.085 });
  const EIGHT = own('bezel', 'EIGHT', 0);          // [R] VIII stands this many degrees nearer to 7
  const DEPTH = 0.11, DRAFT = 0.055;               // [R] of the engraving, and how far its walls lean in
  const INK_DEPTH = 0.018, INK_DRAFT = 0.01;       // [R] the coloured ones are filled almost to the brim
  const TOOTH = 0.9;          // [R] mm of floor to a tile of its pits: they are about 0.025 across
  const WALL_SHADE = 0.55, FLOOR_SHADE = 0.95;     // [R] light in the groove

  // ---- the claws ----
  // widest a little under the case's edge, then leaning in to the foot
  const FOOT_Z = D.clawFootZ;
  const CLAW_R = Math.hypot(D.clawX, D.clawY0 + 0.1), OVER = CLAW_R - D.bezelR;
  const WIDE_Z = D.caseTop - 0.7;                  // [R] where they are widest
  const LEAN = own('bezel', 'CLAW_LEAN', 0.97);    // [R] how far the foot stands inside that
  const CUT = D.crownR + 0.11;                     // [R] the claws at 3 are cut away in this radius round the crown's axis, and straight down from it
  const ROUND = 0.11;                              // [R] their long edges

  function part(geo, mat, name, cast = false, receive = true) {
    const m = new THREE.Mesh(geo, mat);
    m.name = name; m.castShadow = cast; m.receiveShadow = receive;
    return m;
  }

  /** Collects triangles and turns each to the side its normals look to. A vertex is [x, y, z, nx, ny, nz, u, v, grey]. */
  function sheet() {
    const V = [], I = [];
    return {
      add(v) { V.push(v); return V.length - 1; },
      tri(a, b, c) {
        const [A, B, C] = [V[a], V[b], V[c]], x1 = B[0] - A[0], y1 = B[1] - A[1], z1 = B[2] - A[2], x2 = C[0] - A[0], y2 = C[1] - A[1], z2 = C[2] - A[2];
        const X = y1 * z2 - z1 * y2, Y = z1 * x2 - x1 * z2, Z = x1 * y2 - y1 * x2;
        if (X * X + Y * Y + Z * Z < 1e-16) return;
        if (X * (A[3] + B[3] + C[3]) + Y * (A[4] + B[4] + C[4]) + Z * (A[5] + B[5] + C[5]) >= 0) I.push(a, b, c); else I.push(a, c, b);
      },
      /** The strip between two rows of vertices that run the same way; where: a number along the row for each. */
      zip(p, q, where) {
        let i = 0, j = 0;
        while (i < p.length - 1 || j < q.length - 1) {
          if (j === q.length - 1 || (i < p.length - 1 && where(p[i + 1]) <= where(q[j + 1]))) { this.tri(p[i], p[i + 1], q[j]); i++; }
          else { this.tri(p[i], q[j + 1], q[j]); j++; }
        }
      },
      done() {
        const g = new THREE.BufferGeometry(), take = (a, n) => new THREE.BufferAttribute(Float32Array.from(V.flatMap((v) => v.slice(a, a + n))), n);
        g.setAttribute('position', take(0, 3)); g.setAttribute('normal', take(3, 3)); g.setAttribute('uv', take(6, 2));
        g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(V.flatMap((v) => [v[8], v[8], v[8]])), 3));
        g.setIndex(I);
        return g;
      },
    };
  }

  /** The way the ring's top looks at (x, y). */
  function topNormal(x, y) {
    const r = Math.hypot(x, y), s = 2 * FALL * (r - LIP_R), l = Math.hypot(s, 1);
    return [s * x / r / l, s * y / r / l, 1 / l];
  }

  // ---- letters: outlines [t, v], t clockwise from the hour and v from the dial's centre, anticlockwise ----
  function letters(N) {
    const { r0, r1, w, round: q } = N, h = r1 - r0, mid = (r0 + r1) / 2, n = 3;
    const I = (t) => roundPoly([[t - w / 2, r0], [t + w / 2, r0], [t + w / 2, r1], [t - w / 2, r1]], q, n);
    // X: two arms, h high, whose middles run from -a to a
    const a = N.xw - N.xh / 2, k = 2 * a / h, up = (N.xh / 2) / k, X = (t) => roundPoly([
      [t - N.xw, r0], [t - N.xw + N.xh, r0], [t, mid - up, 0.04], [t + N.xw - N.xh, r0], [t + N.xw, r0], [t + N.xh / 2, mid, 0.02],
      [t + N.xw, r1], [t + N.xw - N.xh, r1], [t, mid + up, 0.04], [t - N.xw + N.xh, r1], [t - N.xw, r1], [t - N.xh / 2, mid, 0.02]], q, n);
    // V stands with its point outward
    const s = (N.vw - N.va) / h, notch = r0 + (N.vw - N.vh) / s, V = (t) => roundPoly([
      [t - N.vw, r0], [t - N.vw + N.vh, r0], [t, notch, 0.045], [t + N.vw - N.vh, r0], [t + N.vw, r0],
      ...(N.va > 0.02 ? [[t + N.va, r1], [t - N.va, r1]] : [[t, r1]])], q, n);
    const row = (count, from, step) => Array.from({ length: count }, (_, i) => I(from + i * step));
    // each numeral is centred on its hour by its whole width. At 4 to 8 the feet point outward, so these read against the clock.
    const xs = (count) => { const c = -(N.xi + (count - 1) * N.pitch + w / 2 - N.xw) / 2; return [X(c), ...row(count, c + N.xi, N.pitch)]; };
    const vs = (count) => { const c = (N.vi + (count - 1) * N.pitch + w / 2 - N.vw) / 2; return [V(c), ...row(count, c - N.vi, -N.pitch)]; };
    const is = (count) => row(count, -(count - 1) * N.pitch / 2, N.pitch);
    return { 1: is(1), 2: is(2), 4: is(4), 5: [V(0)], 6: vs(1), 7: vs(2), 8: vs(3), 10: [X(0)], 11: xs(1), 12: xs(2) };
  }

  /** Heights for rows: every corner's (those closer than 0.007 are one, and the corners move there), and more where they stand far apart. */
  function rowsFor(polys, widest) {
    const all = polys.flat().map((p) => p[1]).sort((a, b) => a - b), rows = [];
    for (const v of all) if (!rows.length || v - rows.at(-1) > 0.007) rows.push(v);
    for (const p of polys.flat()) p[1] = rows.reduce((b, v) => (Math.abs(v - p[1]) < Math.abs(b - p[1]) ? v : b));
    return rows.flatMap((v, i) => {
      if (i === rows.length - 1) return [v];
      const n = Math.max(1, Math.ceil((rows[i + 1] - v) / widest));
      return Array.from({ length: n }, (_, j) => v + (rows[i + 1] - v) * j / n);
    });
  }

  /** An outline drawn in by d, point for point. Where d is more than a round corner has, its points meet where the straight sides cross. */
  function shrink(P, d) {
    const Q = insetPoly(P, d).map((q) => [q[0], q[1]]), n = P.length;
    const turned = (i) => { const j = (i + 1) % n; return (Q[j][0] - Q[i][0]) * (P[j][0] - P[i][0]) + (Q[j][1] - Q[i][1]) * (P[j][1] - P[i][1]) < -1e-12; };
    for (let pass = 0; pass < 6; pass++) {
      const bad = P.map((_, i) => turned(i)), start = bad.findIndex((b, i) => b && !bad[(i + n - 1) % n]);
      if (start < 0) break;
      for (let i = start; i < start + n; i++) {
        if (!bad[i % n] || bad[(i + n - 1) % n]) continue;
        let e = i; while (bad[(e + 1) % n]) e++;
        // the sides before and after the run, each moved in by d
        const side = (k) => { const a = P[(k + n) % n], b = P[(k + 1 + n) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { o: [a[0] - u[1] * d, a[1] + u[0] * d], u }; };
        const A = side(i - 1), B = side(e + 1), det = A.u[0] * B.u[1] - A.u[1] * B.u[0];
        const t = Math.abs(det) > 1e-6 ? ((B.o[0] - A.o[0]) * B.u[1] - (B.o[1] - A.o[1]) * B.u[0]) / det : null;
        const m = t === null ? [(Q[i % n][0] + Q[(e + 1) % n][0]) / 2, (Q[i % n][1] + Q[(e + 1) % n][1]) / 2] : [A.o[0] + A.u[0] * t, A.o[1] + A.u[1] * t];
        for (let k = i; k <= e + 1; k++) Q[k % n] = [m[0], m[1]];
      }
    }
    return Q;
  }

  /** Where the outlines cross the band between two rows: pairs [t on the lower row, t on the upper row], from left to right. */
  function crossings(polys, a, b) {
    const out = [], m = (a + b) / 2;
    for (const p of polys) for (let i = 0; i < p.length; i++) {
      const A = p[i], B = p[(i + 1) % p.length];
      if ((A[1] < m) === (B[1] < m)) continue;
      const at = (v) => A[0] + (B[0] - A[0]) * (v - A[1]) / (B[1] - A[1]);
      out.push([at(a), at(b)]);
    }
    return out.sort((x, y) => x[0] + x[1] - y[0] - y[1]);
  }

  /** The whole top: { top, rims, floors, cuts }. cuts: the polished broken edges and end faces beside the claws. */
  function ring(N, ink, brushed) {
    const text = letters(N), hours = Object.keys(text).map(Number), low = N.r0 - 0.05, high = N.r1 + 0.05;
    const V = [low, ...rowsFor(Object.values(text).flat(), 0.14), high], inner = 3, outer = 3;
    const R0 = LIP_R, R1 = EDGE_R - 0.03, K = inner + V.length + outer;
    /** Height of row k over the point t of a numeral's own line: straight under the letters, bending to a circle at both edges. */
    const rowV = (k, t) => {
      if (k < inner) { const a = Math.sqrt(R0 * R0 - t * t); return a + (low - a) * k / inner; }
      if (k < inner + V.length) return V[k - inner];
      const a = Math.sqrt(R1 * R1 - t * t);
      return high + (a - high) * (k - inner - V.length + 1) / outer;
    };
    const top = sheet(), rims = sheet(), floors = sheet(), cuts = sheet();
    const along = (r) => (r - LIP_R) * (1 + (FALL * (r - LIP_R)) ** 2 * 2 / 3);      // length along the arc
    const uvR = (LIP_R + EDGE_R) / 2 / BRUSH_TILE;
    // [R] a polished ring mirrors the dark of the room where it rolls off: 175 of 255 at 0.2 from the edge, 40 on it. Painted in part, as on the claws.
    const rollOff = (r) => 1 - 0.45 * Math.min(1, Math.max(0, (r - R1 + 0.24) / 0.2)) - 0.2 * Math.min(1, Math.max(0, (R0 + 0.12 - r) / 0.12));
    // [R] a brushed ring grows lighter from the glass outward, the same at all hours: 158 of 255 at 0.2 mm from its inner edge, 197 in the middle, 221 near the
    // outer edge on 131.10.28.60.05.001 and as much on the gold ones. The even room of the brushed metal does not give that, so it is painted.
    const sweep = (r) => 0.55 + 0.93 * Math.min(0.88, Math.max(0, (r - D.bezelIn) / (D.bezelR - D.bezelIn)));
    const lay = (x, y) => {
      const r = Math.hypot(x, y); let f = Math.atan2(y, x);
      if (x < 0 && Math.abs(y) < D.clawY0 && f < 0) f += 2 * Math.PI;
      return top.add([x, y, topZ(r), ...topNormal(x, y), f * uvR, along(r) / BRUSH_TILE, brushed ? sweep(r) : rollOff(r)]);
    };
    const turn = (h) => { const a = (h * 30 - (h === 8 ? EIGHT : 0)) * DEG, c = Math.cos(a), s = Math.sin(a); return (t, v) => [t * c + v * s, v * c - t * s]; };

    // the numerals' own fields
    const sides = {};
    for (const h of hours) {
      const polys = text[h], at = turn(h), ts = polys.flat().map((p) => p[0]), M = 0.13;
      // the field's sides are straight; beside a claw they run along it, so that VIII has room
      const lean = { 2: [0, -1], 4: [1, 0], 8: [0, -1], 10: [1, 0] }[h] || [0, 0], S = Math.tan(30 * DEG);
      const from = Math.min(...ts) - M, to = Math.max(...ts) + M;
      const left = (v) => from - lean[0] * S * (v - N.r0 - 0.05), right = (v) => to - lean[1] * S * (v - N.r0 - 0.05);
      const edge = (k, side) => { let t = side(low); for (let i = 0; i < 4; i++) t = side(rowV(k, t)); return t; };
      const lines = Array.from({ length: K }, (_, k) => {
        const a = edge(k, left), b = edge(k, right), marks = [a, b];
        if (k > inner && k < inner + V.length - 1) for (const j of [k - 1, k]) for (const c of crossings(polys, rowV(j, 0), rowV(j + 1, 0))) marks.push(c[j === k ? 0 : 1]);
        const n = Math.ceil((b - a) / 0.42);
        const all = [...marks];
        for (let i = 1; i < n; i++) { const t = a + (b - a) * i / n; if (marks.every((m) => Math.abs(m - t) > 0.05)) all.push(t); }
        all.sort((x, y) => x - y);
        return all.filter((t, i) => !i || t - all[i - 1] > 1e-5).map((t) => ({ t, i: lay(...at(t, rowV(k, t))) }));
      });
      for (let k = 0; k < K - 1; k++) {
        const cut = k > inner - 1 && k < inner + V.length - 1 ? crossings(polys, rowV(k, 0), rowV(k + 1, 0)) : [];
        const stops = [[-9, -9], ...cut, [9, 9]], place = new Map();
        for (const q of [...lines[k], ...lines[k + 1]]) place.set(q.i, q.t);
        for (let i = 0; i < stops.length; i += 2) {
          const [a, b] = [stops[i], stops[i + 1]], pick = (l, e) => l.filter((q) => q.t > a[e] - 1e-5 && q.t < b[e] + 1e-5).map((q) => q.i);
          top.zip(pick(lines[k], 0), pick(lines[k + 1], 1), (q) => place.get(q));
        }
      }
      sides[h] = { left: lines.map((l, k) => at(l[0].t, rowV(k, l[0].t))), right: lines.map((l, k) => at(l.at(-1).t, rowV(k, l.at(-1).t))) };

      // rim, walls and floor of each letter
      const deep = ink ? INK_DEPTH : DEPTH, draft = ink ? INK_DRAFT : DRAFT, rim = ink ? 0.004 : 0.014;
      for (const p of polys) {
        const P = [];
        p.forEach((A, i) => {
          const B = p[(i + 1) % p.length], up = B[1] > A[1];
          if (Math.hypot(A[0] - B[0], A[1] - B[1]) < 1e-6) return;
          P.push(A);
          const between = V.filter((v) => v > Math.min(A[1], B[1]) + 1e-6 && v < Math.max(A[1], B[1]) - 1e-6);
          for (const v of up ? between : between.reverse()) P.push([A[0] + (B[0] - A[0]) * (v - A[1]) / (B[1] - A[1]), v]);
        });
        const far = insetPoly(P, 1e-3), wall = deep - rim, steep = Math.hypot(wall, draft - rim);
        const ways = P.map((A, i) => { const x = far[i][0] - A[0], y = far[i][1] - A[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; });
        const steps = [[0, 0, 0, 1], [rim * 0.4, rim * 0.18, 0.45, 1], [rim, rim * 0.85, 1, ink ? 1 : WALL_SHADE], [draft, deep, 1, ink ? 1 : WALL_SHADE * 0.85]];
        const rings = steps.map(([inset, drop, lean2, grey]) => {
          const Q = inset ? shrink(P, inset) : P;
          return Q.map((q, i) => {
            const [x, y] = at(...q), n = topNormal(x, y), [wx, wy] = at(ways[i][0], ways[i][1]), side = wall / steep * lean2, upright = 1 - lean2 + lean2 * (draft - rim) / steep;
            const m = [wx * side + n[0] * upright, wy * side + n[1] * upright, n[2] * upright], l = Math.hypot(...m);
            return rims.add([x, y, topZ(Math.hypot(x, y)) - drop, m[0] / l, m[1] / l, m[2] / l, q[0] / TOOTH, q[1] / TOOTH, grey]);
          });
        });
        for (let s = 0; s < rings.length - 1; s++) for (let i = 0; i < P.length; i++) {
          const j = (i + 1) % P.length;
          rims.tri(rings[s][i], rings[s][j], rings[s + 1][j]); rims.tri(rings[s][i], rings[s + 1][j], rings[s + 1][i]);
        }
        // the floor runs a hair under the foot of the walls
        const F = [shrink(p.filter((A, i) => { const B = p[(i + 1) % p.length]; return Math.hypot(A[0] - B[0], A[1] - B[1]) > 1e-6; }), draft - 0.006)];
        // at a sharp point its two sides may cross by a hair: there they meet
        const meet = (a, b) => { const c = crossings(F, a, b); for (let i = 0; i + 1 < c.length; i += 2) for (const e of [0, 1]) if (c[i][e] > c[i + 1][e]) c[i][e] = c[i + 1][e] = (c[i][e] + c[i + 1][e]) / 2; return c; };
        const rows = rowsFor(F, 0.24), set = rows.map((v, k) => {
          const marks = [];
          if (k) for (const c of meet(rows[k - 1], v)) marks.push(c[1]);
          if (k < rows.length - 1) for (const c of meet(v, rows[k + 1])) marks.push(c[0]);
          marks.sort((x, y) => x - y);
          return marks.filter((t, i) => !i || t - marks[i - 1] > 1e-5).map((t) => {
            const [x, y] = at(t, v);
            return { t, i: floors.add([x, y, topZ(Math.hypot(x, y)) - deep + 0.002, ...topNormal(x, y), t / TOOTH + h * 0.37, v / TOOTH, ink ? 1 : FLOOR_SHADE]) };
          });
        });
        for (let k = 0; k < rows.length - 1; k++) {
          const c = meet(rows[k], rows[k + 1]), place = new Map([...set[k], ...set[k + 1]].map((q) => [q.i, q.t]));
          for (let i = 0; i + 1 < c.length; i += 2) {
            const pick = (l, e) => l.filter((q) => q.t > c[i][e] - 1e-5 && q.t < c[i + 1][e] + 1e-5).map((q) => q.i);
            floors.zip(pick(set[k], 0), pick(set[k + 1], 1), (q) => place.get(q));
          }
        }
      }
    }

    // the plain fields between them, and the cuts beside the claws: straight lines, y = const
    const radii = Array.from({ length: K }, (_, k) => rowV(k, 0));
    const line = (y, sx) => radii.map((r) => [sx * Math.sqrt(r * r - y * y), y]);
    const fill = (A, B, n) => {
      const rows = A.map((a, k) => {
        const b = B[k], ra = Math.hypot(...a), rb = Math.hypot(...b), fa = Math.atan2(a[1], a[0]); let df = Math.atan2(b[1], b[0]) - fa;
        df -= 2 * Math.PI * Math.round(df / (2 * Math.PI));
        return Array.from({ length: n + 1 }, (_, i) => {
          if (i === 0) return lay(...a);
          if (i === n) return lay(...b);
          const r = ra + (rb - ra) * i / n, f = fa + df * i / n; return lay(r * Math.cos(f), r * Math.sin(f));
        });
      });
      for (let k = 0; k < K - 1; k++) for (let i = 0; i < n; i++) { top.tri(rows[k][i], rows[k][i + 1], rows[k + 1][i + 1]); top.tri(rows[k][i], rows[k + 1][i + 1], rows[k + 1][i]); }
    };
    /** The broken edge and the end face of the ring along the line y, whose open side is the side s of it. */
    const end = (y, s, sx) => {
      const steps = [[0, 0, 0], [0.45, 0.12, 0.5], [0.85, 0.5, 0.85], [1, 1, 1], [1, 9, 1]];
      const rows = steps.map(([o, d, lean]) => radii.map((r) => {
        const Y = y + s * BROKEN * o, x = sx * Math.sqrt(r * r - Y * Y), n = topNormal(x, Y), m = [n[0] * (1 - lean), n[1] * (1 - lean) + s * lean, n[2] * (1 - lean)], l = Math.hypot(...m);
        return cuts.add([x, Y, topZ(r) - BROKEN * d, m[0] / l, m[1] / l, m[2] / l, r / BRUSH_TILE, d * BROKEN / BRUSH_TILE, 1]);
      }));
      for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < K - 1; k++) { cuts.tri(rows[i][k], rows[i][k + 1], rows[i + 1][k + 1]); cuts.tri(rows[i][k], rows[i + 1][k + 1], rows[i + 1][k]); }
    };
    const yo = D.clawY1 + GAP + BROKEN, yi = D.clawY0 - GAP - BROKEN;
    for (const [list, y, sx] of [[[10, 11, 12, 1, 2], yo, -1], [[4, 5, 6, 7, 8], -yo, 1]]) {
      fill(line(y, sx), sides[list[0]].left, 3);
      for (let i = 1; i < list.length; i++) fill(sides[list[i - 1]].right, sides[list[i]].left, 7);
      fill(sides[list.at(-1)].right, line(y, -sx), 3);
    }
    for (const sx of [1, -1]) {
      fill(line(yi, sx), line(-yi, sx), 8);
      for (const s of [1, -1]) { end(s * yo, -s, sx); end(s * yi, s, sx); }
    }
    return { top: top.done(), rims: rims.done(), floors: floors.done(), cuts: cuts.done() };
  }

  /** The polished parts of the ring that run all the way round: its lip, its edge, the wall with the fine line at its foot. */
  function wall() {
    const o = { segs: 240 }, z = topZ(EDGE_R), under = 0.004, R = D.bezelR, dip = (r) => topZ(r) - under;
    return merge([
      lathe([[[LIP_R + 0.05, dip(LIP_R + 0.05)], [LIP_R - 0.005, dip(LIP_R)], ...arc(D.bezelIn + 0.04, LIP_Z - 0.044, 0.04, Math.PI / 2, Math.PI, 5), [D.bezelIn, D.glassEdgeZ - 0.4]]], o),
      lathe([
        [[R - 0.03, D.bezelFootZ], [R - 0.03, STEP_Z - 0.03], [R - 0.045, STEP_Z - 0.012]],     // inside the edge above, which else shows it as a dotted line from the front
        [[R - 0.045, STEP_Z - 0.012], [R - 0.07, STEP_Z], [R - 0.045, STEP_Z + 0.03]],
        [[R - 0.045, STEP_Z + 0.03], [R - 0.012, STEP_Z + 0.05], [R - 0.012, z - 0.06], ...arc(R - 0.05, z - 0.045, 0.038, 0, 60 * DEG, 5), [EDGE_R - 0.035, dip(EDGE_R - 0.035)], [EDGE_R - 0.08, dip(EDGE_R - 0.08)]],
      ], o),
    ]);
  }

  /** Pits of bead blasting: a small normal map without direction. */
  function pits(n = 128) {
    const r = rng(41), h = Float32Array.from({ length: n * n }, () => r() - 0.5), d = new Uint8Array(n * n * 4);
    const at = (x, y) => h[((y + n) % n) * n + ((x + n) % n)], H = (x, y) => at(x, y) * 2 + at(x + 1, y) + at(x - 1, y) + at(x, y + 1) + at(x, y - 1);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dx = (H(x + 1, y) - H(x - 1, y)) * 0.34, dy = (H(x, y + 1) - H(x, y - 1)) * 0.34, l = Math.hypot(dx, dy, 1), k = (y * n + x) * 4;
      d[k] = (-dx / l * 0.5 + 0.5) * 255; d[k + 1] = (-dy / l * 0.5 + 0.5) * 255; d[k + 2] = (1 / l * 0.5 + 0.5) * 255; d[k + 3] = 255;
    }
    const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    return t;
  }

  /** The metal's own colour, blasted: matt, a shade darker than the ring. */
  function blasted(metal, M) {
    const m = metal.polishedAO.clone();
    m.onBeforeCompile = metal.polishedAO.onBeforeCompile;     // a clone does not take it along
    m.roughness = 0.5; m.color.multiplyScalar(0.86);
    m.normalMap = pits(); m.normalMap.anisotropy = M.maxAniso || 1; m.normalScale = new THREE.Vector2(0.48, 0.48);
    return m;
  }

  async function buildBezel({ M, report, model, trim, surface, face }) {
    const group = new THREE.Group(); group.name = 'bezel';
    const metal = trim(model), finish = surface(model), rgb = face(model).bezelInk;
    const { top, rims, floors, cuts } = ring(finish === 'polished' ? FINE : BROAD, rgb, finish !== 'polished');
    const cut = blasted(metal, M);
    // satin lacquer. bezelInk is the colour in the maker's picture; the studio light lifts it, 0.72 brings the I at 1 back near it: mostly within 10%, pink's red 13% over, green's blue 18% under [R]
    const fill = rgb ? new THREE.MeshPhysicalMaterial({ color: new THREE.Color().setRGB(...rgb.map((v) => v / 255), THREE.SRGBColorSpace).multiplyScalar(0.72), metalness: 0, roughness: 0.42, specularIntensity: 0.5 }) : cut;
    group.add(part(top, metal[`${finish}AO`], 'bezel top'), part(merge([wall(), cuts].map((g) => { g.deleteAttribute('color'); return g; })), metal.polished, 'bezel edge', true));
    if (rgb) group.add(part(rims, cut, 'bezel numeral rims'), part(floors, fill, 'bezel numerals'));
    else group.add(part(merge([rims, floors]), cut, 'bezel numerals'));
    // the ring between lip and glass, which runs in under the glass and closes the gap to the rehaut
    // [R] it is clear enough to take the colour of the metal round it: grey on steel, tan on gold (187, 146, 115 on the front of 131.20.28.60.05.002)
    const grey = new THREE.MeshStandardMaterial({ color: 0x85898b, metalness: 0, roughness: 0.85 }), a = D.bezelIn + 0.02, g = D.glassEdgeZ;
    if (model.metal !== 'steel') grey.color.lerp(metal.polished.color, 0.6).multiplyScalar(0.72);
    group.add(part(lathe([[[a, GASKET_Z], [GASKET_R + 0.015, GASKET_Z]], [[GASKET_R + 0.015, GASKET_Z], [GASKET_R, GASKET_Z - 0.02], [GASKET_R, g - 0.02]], [[GASKET_R, g - 0.02], [D.rehautTopR - 0.06, g - 0.02], [D.rehautTopR - 0.06, g - 0.06]]], { segs: 200 }), grey, 'bezel gasket'));
    // something dark behind the hairline gaps beside the claws
    group.add(part(lathe([[[EDGE_R - 0.06, topZ(EDGE_R) - 0.32], [(EDGE_R + LIP_R) / 2, topZ((EDGE_R + LIP_R) / 2) - 0.32], [LIP_R - 0.01, LIP_Z - 0.32], [LIP_R - 0.01, LIP_Z - 0.07]]], { segs: 96 }), M.gasket, 'bezel gap shadow'));
    if (report) {
      let triangles = 0; group.traverse((o) => { if (o.isMesh) triangles += o.geometry.index.count / 3; });
      report.bezel = { triangles, edge: +topZ(EDGE_R).toFixed(3), fall: +FALL.toFixed(4) };
      if (triangles > 90000) report.warnings.push(`bezel: ${triangles} triangles, over 90000`);
      if (topZ(EDGE_R) < D.caseTop + 0.2) report.warnings.push('bezel: its edge sinks into the case');
    }
    return { group };
  }

  // ---- the claws ----
  /** Their section, from the wall inside the lip over the top and the shoulder down to the foot: { pts: [radius, z], lip, foot, shoulder }, the last three rows' numbers. */
  function clawPath() {
    const a = D.bezelIn - 0.012, up = (r) => topZ(r) + D.clawUp, roll = 0.45, pts = [[a, up(a) - 0.75], [a, up(a) - 0.4]];
    const lip = pts.length;
    for (let i = 0; i <= 8; i++) { const t = i / 8 * Math.PI / 2, r = a + roll * (1 - Math.cos(t)); pts.push([r, up(r) - 0.19 * (1 - Math.sin(t))]); }
    const b = D.bezelR - 0.03, c = [D.bezelR + 0.58 * OVER, D.caseTop - 0.02];     // the shoulder, and the soft edge under its facet [R]
    for (let i = 1; i <= 7; i++) { const r = a + roll + (b - 0.09 - a - roll) * i / 7; pts.push([r, up(r)]); }
    const shoulder = pts.length - 1, before = pts.at(-1), corner = [b + 0.01, up(b)], q = 0.42;
    for (let i = 1; i <= 5; i++) {                // the shoulder: a tight round
      const t = i / 5, e = [corner[0] + (c[0] - corner[0]) * q * 0.45, corner[1] + (c[1] - corner[1]) * q * 0.45], m = (k) => (1 - t) ** 2 * before[k] + 2 * t * (1 - t) * corner[k] + t * t * e[k];
      pts.push([m(0), m(1)]);
    }
    const s = pts.at(-1), rise = c[1] - WIDE_Z;
    for (const t of [0.4, 0.8]) pts.push([s[0] + (c[0] - s[0]) * t, s[1] + (c[1] - s[1]) * t]);
    for (let i = 1; i <= 7; i++) { const t = 1 - i / 7; pts.push([CLAW_R - (CLAW_R - c[0]) * t ** 2.1, WIDE_Z + rise * t]); }
    for (let i = 1; i <= 20; i++) { const u = i / 20; pts.push([CLAW_R - LEAN * u ** 2.2, WIDE_Z - (WIDE_Z - FOOT_Z) * u]); }
    const foot = pts.length - 1, f = pts.at(-1);
    pts.push([f[0] - 0.05, f[1] - 0.045], [f[0] - 0.12, f[1] - 0.065], [f[0] - 0.5, f[1] - 0.12]);
    return { pts, lip, foot, shoulder };
  }

  function claw(sx, sy) {
    const { pts, lip, foot, shoulder } = clawPath(), n = pts.length, len = [0];
    for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const nor = pts.map((_, i) => { const p = pts[Math.max(0, i - 1)], q = pts[Math.min(n - 1, i + 1)], x = -(q[1] - p[1]), y = q[0] - p[0], l = Math.hypot(x, y); return [x / l, y / l]; });
    // how far the corners in plan are rounded off, at the lip and at the foot
    const corner = (d, r) => (d >= r ? 0 : r - Math.sqrt(Math.max(0, r * r - (r - Math.max(0, d)) ** 2)));
    const span = pts.map((p, i) => {
      const c = corner(len[foot] - len[i], 0.16) + corner(len[i] - len[lip], 0.07), up = p[1] - D.crownZ;
      const cut = sx > 0 && i > lip + 8 && up < CUT ? (up > 0 ? Math.sqrt(CUT * CUT - up * up) : CUT) : 0;
      return [Math.max(D.clawY0, cut) + c, D.clawY1 - c, cut > D.clawY0];
    });
    // across: a skirt, a round, the face, a round, a skirt. [share of the width, in from the edge, under the face]
    const round = Array.from({ length: 6 }, (_, i) => { const t = i / 5 * Math.PI / 2; return [ROUND * (1 - Math.sin(t)), ROUND * (1 - Math.cos(t))]; }).reverse();
    const cols = [[0, 0, 9], ...round.slice().reverse().map(([a, b]) => [0, b, a]).sort((p, q) => q[2] - p[2]), ...[0.25, 0.5, 0.75].map((f) => [f, 0, 0]), ...round.map(([a, b]) => [1, b, a]).sort((p, q) => p[2] - q[2]), [1, 0, 9]];
    const at = (i, j, out) => {
      const [f, inn, down] = cols[j], [y0, y1, cut] = span[i];
      const y = f === 0 ? y0 + inn : f === 1 ? y1 - inn : y0 + ROUND + (y1 - y0 - 2 * ROUND) * f, d = down === 9 ? (f === 0 && cut ? 0.75 : 0.42) : down;
      const r = pts[i][0] - nor[i][0] * d, z = pts[i][1] - nor[i][1] * d;
      out[0] = sx * Math.sqrt(r * r - y * y); out[1] = sy * y; out[2] = z;
    };
    // [R] what a claw mirrors is dark at the roll inside, over the shoulder and along its long edges: 40 of 255 beside 200 to 230 in the
    // close-ups. The band travels with the camera, so only part of it is painted; the room gives the rest.
    const soft = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
    const shade = pts.map((_, i) => {
      const a = len[i] - len[lip], b = len[i] - len[shoulder], c = len[foot] - len[i];
      return (0.5 + 0.5 * soft((a - 0.12) / 0.4)) * (1 - 0.52 * soft((b + 0.02) / 0.09) * (1 - soft((b - 0.42) / 0.5))) * (0.6 + 0.4 * soft(c / 0.16));
    });
    const tint = (i, j, out) => { out[0] = out[1] = out[2] = shade[i] * (1 - 0.55 * soft(cols[j][2] / ROUND)); };
    return gridGeo(n, cols.length, at, (i, j, out) => { out[0] = len[i] / BRUSH_TILE; out[1] = cols[j][0] * 0.25; }, { flip: sx * sy < 0, color: tint });
  }

  async function buildClaws({ report, model, trim }) {
    const group = new THREE.Group(); group.name = 'claws';
    const g = merge([claw(1, 1), claw(1, -1), claw(-1, 1), claw(-1, -1)]);
    group.add(part(g, trim(model).polishedAO, 'claws', true));
    if (report) report.claws = { triangles: g.index.count / 3 };
    return { group };
  }

  // ---- the crystal ----
  async function buildCrystal({ M, report }) {
    const R = D.glassR, bevel = 0.15, rb = R - bevel, up = (r) => glassZ(r) + D.glassThick, rim = up(rb) - 0.12;    // [E]
    const dome = Array.from({ length: 15 }, (_, i) => { const r = rb * (1 - i / 14); return [r, up(r)]; });
    const face = M.crystal.clone(), inner = M.crystalInner.clone();
    face.specularIntensity = 0.04; inner.specularIntensity = 0.014;      // [E] coated on both sides [M]: the dial stays clear
    const outer = part(lathe([[[R, D.glassEdgeZ], [R, rim]], [[R, rim], [rb, up(rb)]], dome], { segs: 128 }), face, 'crystal', false, false);
    const under = part(lathe([Array.from({ length: 7 }, (_, i) => { const r = (R - 0.03) * i / 6; return [r, glassZ(r)]; })], { segs: 96 }), inner, 'crystal underside', false, false);
    // the shells only add light: a faint grey body on the ground edge alone keeps it to be seen against a pale dial
    const body = new THREE.MeshStandardMaterial({ color: 0xa9b1b4, roughness: 0.35, transparent: true, opacity: 0.16, depthWrite: false });
    const edge = part(lathe([[[R - 0.01, D.glassEdgeZ + 0.05], [R - 0.01, rim - 0.01]], [[R - 0.01, rim - 0.01], [rb, up(rb) - 0.012]]], { segs: 160 }), body, 'crystal edge', false, false);
    outer.renderOrder = 20; under.renderOrder = 19; edge.renderOrder = 18;
    const group = new THREE.Group(); group.name = 'crystal';
    group.add(outer, under, edge);
    if (report) report.crystal = { triangles: [outer, under, edge].reduce((s, m) => s + m.geometry.index.count / 3, 0) };
    return { group };
  }

  return { buildBezel, buildClaws, buildCrystal, bezelTopZ: topZ };
};
