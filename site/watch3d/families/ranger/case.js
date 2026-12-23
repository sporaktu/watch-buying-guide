// Tudor Ranger 39: mid-case, four lugs, the turned ring on the underside, and the screw-down crown with the rose.
//
// The body is a turned drum (radius caseUnderR) with one side piece at 3 and one at 9 o'clock that each run from lug tip
// to lug tip. A side piece is four sheets that share their edge points: flank, satin bevel, lug top and underside.
// Everything on it follows one curve, the side outline of a lug at its inner face (outline() below).
import * as THREE from '../../vendor/three.module.js';
import { TAU, BRUSH_TILE, gridGeo, lathe, merge, rng } from '../../kit/geo.js';
import { rose } from './emblem.js';

export default (size) => {
  const { D, lugTop, lugUnder, flankX, own } = size;

  const IN_X = D.lugGap / 2;
  const DRUM_R = D.caseUnderR;
  const BORE_R = D.rehautR + 0.3, FLOOR_Z = 4;

  // NOT IN DIMS: the lug's end on the side picture. lugTop() levels off at 1.38 and would leave a square end there; the
  // picture runs on down in one curve. (y, z), centre line at pixel 992.5.
  const TIP = own('case', 'TIP', [[22.77, 2.1], [22.99, 1.42], [23.24, 0.6], [23.41, -0.2], [23.49, -0.95], [D.lugTipY, -1.71]]);
  const OUT = D.lugTipY - 23.5;     // how much further out this size's lugs end than the 39's, on which the y below were read
  const TIP_FROM = 22.4 + OUT;  // lugTop() is followed up to here
  const TIP_ROUND = 0.3;        // NOT IN DIMS: [R] radius of the tip's bottom corner, side picture
  const SKEW = 0.2;             // NOT IN DIMS: [R] the lug top falls earlier towards the flank, by this much a mm of x: 0.18 in
                                // 1.24 at the tip on the front picture, 0.22 to 0.3 on the side picture
  const TIP_CUT_X = 1.0;        // NOT IN DIMS: [R] the bevel's width in plan at the tip, front picture
  const TIP_CUT_D = 0.6;        // NOT IN DIMS: [R] and its width on the side picture there
  const BEVEL_X = 0.55;         // NOT IN DIMS: [R] the bevel's plan width as a share of its drop along the lug: 0.4 against 0.7
  const GRAIN = 49 * Math.PI / 180; // NOT IN DIMS: [R] lug-top brushing against the 3-9 line, front picture

  const LAND = 0.6;             // NOT IN DIMS: [R] share of the pitch that is flat land, crown on the side picture
  const GROOVE = 0.24;          // NOT IN DIMS: [R] depth of the V grooves, same picture
  const BACK_R = D.crownR - 0.53;          // NOT IN DIMS: [R] where the crown's back chamfer starts, crown2.png
  const ROSE_TURN = -14.5 * Math.PI / 180; // NOT IN DIMS: [R] the rose's turn from dial-up, five barbs, side picture

  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const smooth01 = (v) => { const u = clamp01(v); return u * u * (3 - 2 * u); };
  const lerp = (a, b, t) => a + (b - a) * t;

  function part(geo, mat, name) {
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    return m;
  }

  /**
   * Give a brushed sheet its grain direction at every point. Without it the shader works the direction out triangle by
   * triangle, and the highlight breaks into a quilt of flat blocks.
   */
  function grained(g) {
    g.computeTangents();
    const t = g.attributes.tangent, n = g.attributes.normal;
    for (let i = 0; i < t.count; i++) { // a point that touches only slivers gets none: any direction in the face will do
      if (Math.hypot(t.getX(i), t.getY(i), t.getZ(i)) > 0.5) continue;
      const x = n.getX(i), y = n.getY(i), l = Math.hypot(x, y);
      if (l > 1e-3) t.setXYZW(i, -y / l, x / l, 0, 1); else t.setXYZW(i, 0, 1, 0, 1);
    }
    return g;
  }

  /** The same for a lathe about +Z, where the grain runs round. */
  function turned(g) {
    const p = g.attributes.position, T = new Float32Array(p.count * 4);
    grained(g);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), l = Math.hypot(x, y), w = g.attributes.tangent.getW(i);
      const s = g.attributes.tangent.getX(i) * -y + g.attributes.tangent.getY(i) * x < 0 ? -1 : 1;
      T.set([-y / l * s, x / l * s, 0, w], i * 4);
    }
    g.setAttribute('tangent', new THREE.BufferAttribute(T, 4));
    return g;
  }

  /** Points through pts (Catmull-Rom), n steps a span; the first and last points only steer. */
  function spline(pts, n) {
    const out = [];
    for (let i = 1; i < pts.length - 2; i++) {
      const [a, b, c, d] = [pts[i - 1], pts[i], pts[i + 1], pts[i + 2]];
      for (let k = 0; k < n; k++) {
        const t = k / n;
        out.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t
          + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)));
      }
    }
    out.push(pts[pts.length - 2]);
    return out;
  }

  /** Side outline of a lug at its inner face, y 0 to the tip: [{ y, z, ny, nz, s }], s the length along it. */
  function outline() {
    const pts = [];
    for (let y = 0; y < 13; y += 0.5) pts.push([y, lugTop(y)]);
    for (let y = 13; y < TIP_FROM - 0.01; y += 0.2) pts.push([y, lugTop(y)]);
    const end = TIP[TIP.length - 1];
    pts.push(...spline([[TIP_FROM - 0.4, lugTop(TIP_FROM - 0.4)], [TIP_FROM, lugTop(TIP_FROM)], ...TIP, [end[0], end[1] - 0.7]], 6));
    let s = 0;
    return pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (i) s += Math.hypot(p[0] - a[0], p[1] - a[1]);
      return { y: p[0], z: p[1], ny: -(b[1] - a[1]) / l, nz: (b[0] - a[0]) / l, s };
    });
  }

  /** Drop of the bevel on the side picture at the outline's y: nothing at 8, 0.47 at 15.3, widest at 20 (the 39). */
  const bevelDrop = (y) => D.lugBevel * smooth01((y - 6.5) / (13.5 + OUT));

  /** One quarter of a side piece as rows from 3 o'clock to the lug tip, all in positive x and y. */
  function quarter() {
    const C = outline(), endZ = C[C.length - 1].z;
    const plan = (c, x) => c.y - SKEW * smooth01(c.y / 13) * (x - IN_X);
    const rows = C.map((c) => {
      const tip = smooth01((c.y - 20.5 - OUT) / 2.6);
      const d = lerp(bevelDrop(c.y), TIP_CUT_D, tip);
      const e = lerp(bevelDrop(c.y) * BEVEL_X, TIP_CUT_X, tip);
      let xe = flankX(c.y) - e;
      for (let k = 0; k < 12; k++) xe = flankX(plan(c, xe)) - e;
      const yT = plan(c, xe), yE = yT - c.ny * d;
      return { c, d, xe, yT, yE, zE: c.z - c.nz * d };
    });
    const last = rows[rows.length - 1], yF = last.yE;
    // The underside rises with |y| falling, so the lower end of each line down the tip is stretched to meet it.
    const foot = (y) => lugUnder(y) + TIP_ROUND;
    const settle = (z, y) => (z >= 0.6 ? z : 0.6 + (z - 0.6) * ((foot(y) - 0.6) / (endZ - 0.6)));
    const round = (q) => { const u = clamp01(q / TIP_ROUND); return TIP_ROUND * (1 - Math.sqrt(1 - u * u)); };
    const low = (y) => lugUnder(y) + round(y - (yF - TIP_ROUND));

    const K = 9, top = [], bevel = [], flank = [];
    for (const r of rows) {
      let xi = IN_X;
      if (Math.hypot(IN_X, r.c.y) < DRUM_R) for (let k = 0; k < 14; k++) xi = Math.sqrt(Math.max(IN_X * IN_X, DRUM_R * DRUM_R - plan(r.c, xi) ** 2));
      const line = [];
      for (let k = 0; k < K; k++) {
        const x = lerp(xi, r.xe, k / (K - 1)), y = plan(r.c, x);
        line.push([x, y, settle(r.c.z, plan(last.c, Math.min(x, last.xe))), r.c.s]);
      }
      top.push(line);
      const zE = r === last ? foot(yF) : Math.max(low(r.yE), settle(r.zE, yF));
      const inner = line[K - 1], outer = [flankX(r.yE), r.yE, zE, r.c.s, 0];
      bevel.push([outer, [...inner, Math.hypot(inner[0] - outer[0], inner[1] - outer[1], inner[2] - outer[2])]]);
      // Down the tip the bevel's lower edge is upright: the flank stops where that begins, its end column is that edge.
      if (!flank.length || r.yE > flank[flank.length - 1][0][1] + 0.001) flank.push(Array.from({ length: 7 }, (_, j) => [flankX(r.yE), r.yE, lerp(low(r.yE), zE, j / 6)]));
    }

    // Underside: straight rows that bend to the tip's plan outline over the last few mm.
    const drop = D.lugTipY - yF, uB = (last.xe - IN_X) / (flankX(yF) - IN_X), yB = (D.lugTipY - last.yT) / drop;
    const shape = (u) => (u < uB ? yB * u / uB : lerp(yB, 1, (u - uB) / (1 - uB)));
    const us = [0, 0.12, 0.25, 0.38, 0.5].map(v => v * 2 * uB).concat([0.25, 0.5, 0.75, 1].map(v => lerp(uB, 1, v)));
    const marks = [], corner = Math.sqrt(DRUM_R * DRUM_R - IN_X * IN_X); // one row sits on the corner where the edge leaves the drum
    for (let y = 0; y < D.lugTipY - TIP_ROUND - 0.05; y += 0.3) marks.push(Math.abs(y - corner) < 0.15 ? corner : y);
    for (let k = 0; k <= 8; k++) marks.push(D.lugTipY - TIP_ROUND + TIP_ROUND * Math.sin(k / 8 * Math.PI / 2));
    const under = marks.map((m) => {
      const g = smooth01((m - 17 - OUT) / 4), yR = m - g * drop, xR = flankX(yR);
      const xi = Math.max(IN_X, Math.sqrt(Math.max(0, DRUM_R * DRUM_R - m * m)));
      return us.map((u) => {
        const y = m - g * drop * shape(u);
        return [lerp(xi, xR, u), y, lugUnder(y) + round(m - (D.lugTipY - TIP_ROUND))];
      });
    });
    // Inner face, a flat polygon in (y, z) from the drum to the tip and back along the underside.
    const y0 = Math.sqrt(DRUM_R * DRUM_R - IN_X * IN_X) - 0.3;
    const face = [[y0, lugTop(y0)], ...C.filter(c => c.y > y0 + 0.05).map(c => [c.y, c.z]),
      ...marks.filter(m => m > y0 + 0.05 && m < D.lugTipY).reverse().map(m => [m, lugUnder(m) + round(m - (D.lugTipY - TIP_ROUND))]), [y0, lugUnder(y0)]];
    return { rows, top, bevel, flank, under, face };
  }

  /** Mirror a quarter's rows into one sheet from tip to tip on side sx. up: columns run outwards on an upper face. */
  function sheet(q, sx, up, uv) {
    const all = q.slice(1).reverse().map(r => [r, -1]).concat(q.map(r => [r, 1]));
    // Rows run towards +y and columns inwards to outwards (or upwards), so each side needs the other winding.
    return gridGeo(all.length, q[0].length,
      (i, j, o) => { const p = all[i][0][j]; o[0] = sx * p[0]; o[1] = all[i][1] * p[1]; o[2] = p[2]; },
      (i, j, o) => uv(all[i][0][j], all[i][1], o), { flip: (sx > 0) === up });
  }

  function innerFace(poly, sx, sy) {
    const tris = THREE.ShapeUtils.triangulateShape(poly.map(p => new THREE.Vector2(p[0], p[1])), []);
    const P = [], N = [], U = [], idx = [];
    for (const [y, z] of poly) { P.push(sx * IN_X, sy * y, z); N.push(-sx, 0, 0); U.push(y / BRUSH_TILE, z / BRUSH_TILE); }
    for (const [a, b, c] of tris) {
      const ar = (poly[b][0] - poly[a][0]) * (poly[c][1] - poly[a][1]) - (poly[c][0] - poly[a][0]) * (poly[b][1] - poly[a][1]);
      if ((ar * sy > 0) === (sx < 0)) idx.push(a, b, c); else idx.push(a, c, b);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(idx);
    return g;
  }

  function body(M) {
    const q = quarter(), T = BRUSH_TILE;
    const flanks = [], bevels = [], tops = [], unders = [], faces = [];
    for (const sx of [1, -1]) {
      const fl = sheet(q.flank, sx, false, (p, sy, o) => { o[0] = sy * p[1] / T; o[1] = p[2] / T; });
      // The last rows at the tip are nearly on top of each other, so the normals come from flankX() itself.
      const fp = fl.attributes.position, fn = fl.attributes.normal;
      for (let i = 0; i < fp.count; i++) {
        const y = fp.getY(i), k = (flankX(y + 0.01) - flankX(y - 0.01)) / 0.02, l = Math.hypot(1, k);
        fn.setXYZ(i, sx / l, -k / l, 0);
      }
      flanks.push(fl);
      bevels.push(sheet(q.bevel.slice(q.rows.findIndex(r => r.d > 0.004) - 1), sx, false, (p, sy, o) => { o[0] = sy * p[3] / T; o[1] = p[4] / T; }));
      // Beside the bezel the brushing runs lengthwise and turns to the lug's slant from s 5 to 14, so the two slants do
      // not meet in a chevron at 3 and 9. Turned about the middle of that stretch, which keeps the shear small.
      tops.push(sheet(q.top, sx, true, (p, sy, o) => {
        const a = lerp(Math.PI / 2, GRAIN, smooth01((p[3] - 5) / 9)), x = p[0] - 17, y = p[3] - 9.5;
        o[0] = (Math.cos(a) * x - Math.sin(a) * y) / T; o[1] = (Math.sin(a) * x + Math.cos(a) * y) / T;
      }));
      unders.push(sheet(q.under, sx, false, (p, sy, o) => { o[0] = sy * p[1] / T; o[1] = p[0] / T; }));
      for (const sy of [1, -1]) faces.push(innerFace(q.face, sx, sy));
    }
    const cut = 0.07; // [E] width of the fine line round the underside ring
    const drum = lathe([
      [[DRUM_R, 0.08], [DRUM_R, D.caseTop]],
      [[DRUM_R, D.caseTop], [BORE_R, D.caseTop]],
      [[D.backR - 0.4, 0.4], [D.backR - 0.4, 0]],
      [[D.backR - 0.4, 0], [DRUM_R - 2.1, 0], [DRUM_R - cut, 0]],
      [[DRUM_R - cut, 0], [DRUM_R - cut, 0.08]],
    ], { segs: 200 });
    const dark = lathe([
      [[BORE_R, D.caseTop], [BORE_R, FLOOR_Z]],
      [[BORE_R, FLOOR_Z], [0, FLOOR_Z]],
      // Floor and outer wall of the cut. It stops at the drum: any wider and it shows as black wedges between the lugs.
      [[DRUM_R - cut - 0.1, 0.08], [DRUM_R, 0.08]],
      [[DRUM_R, 0.08], [DRUM_R, 0]],
    ], { segs: 120 });
    return {
      q,
      meshes: [
        part(grained(merge(flanks)), M.brushed, 'case flanks'),
        part(grained(merge(bevels)), M.satin, 'lug bevels'),
        part(grained(merge(tops)), M.brushed, 'lug tops'),
        part(grained(merge(unders)), M.brushed, 'lug undersides'),
        part(merge(faces), M.brushed, 'lug inner faces'),
        part(turned(drum), M.brushed, 'case drum and underside ring'),
        part(dark, M.dark, 'case bore'),
      ],
    };
  }

  // --- the crown, along local +Z (world +X); local z is the world x ---------------------------------------------------

  /** Loose quads and triangles with given normals. */
  function soup(color) {
    const P = [], N = [], U = [], C = [];
    const v = (p, n, uv, g) => { P.push(...p); N.push(...n); U.push(...uv); if (color) C.push(g, g, g); };
    return {
      quad(pts, ns, uvs, gs = [1, 1, 1, 1]) { for (const i of [0, 1, 2, 0, 2, 3]) v(pts[i], ns[i], uvs[i], gs[i]); },
      done() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
        if (color) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
        return g;
      },
    };
  }

  /** Lands, grooves and the two chamfer cones. Each line of a tooth ends where its radius meets a cone. */
  function teeth() {
    const R = D.crownR, V = R - GROOVE, n = D.crownFlutes, T = BRUSH_TILE;
    const front = (r) => lerp(D.crownX1, D.crownFluteX1, (r - D.crownChamferR) / (R - D.crownChamferR));
    const back = (r) => lerp(D.crownX0, D.crownFluteX0, (r - BACK_R) / (R - BACK_R));
    const pt = (r, a, z) => [r * Math.cos(a), r * Math.sin(a), z];
    const lands = soup(false), grooves = soup(true), cones = soup(false);
    const cone = (r0, z0, r1, z1, sign) => { // unit normal of a cone, as (radial, axial)
      const l = Math.hypot(r1 - r0, z1 - z0), nr = Math.abs(z1 - z0) / l, nz = sign * Math.abs(r1 - r0) / l;
      return (a) => [nr * Math.cos(a), nr * Math.sin(a), nz];
    };
    const nF = cone(D.crownChamferR, D.crownX1, R, D.crownFluteX1, 1), nB = cone(BACK_R, D.crownX0, R, D.crownFluteX0, -1);
    const step = TAU / n;
    for (let i = 0; i < n; i++) {
      const a0 = (i - LAND / 2) * step, a1 = (i + LAND / 2) * step, av = (i + 0.5) * step, a2 = a0 + step;
      const flat = (ra, a, rb, b, out, gs) => {
        const A0 = pt(ra, a, back(ra)), B0 = pt(rb, b, back(rb)), B1 = pt(rb, b, front(rb)), A1 = pt(ra, a, front(ra));
        const dx = B0[0] - A0[0], dy = B0[1] - A0[1], l = Math.hypot(dx, dy), N = [dy / l, -dx / l, 0];
        const u = (p, w) => [(i * 0.37 + w) / T, p[2] / T];
        out.quad([A0, B0, B1, A1], [N, N, N, N], [u(A0, 0), u(B0, l), u(B1, l), u(A1, 0)], gs);
      };
      flat(R, a0, R, a1, lands);
      flat(R, a1, V, av, grooves, [0.9, 0.3, 0.3, 0.9]);
      flat(V, av, R, a2, grooves, [0.3, 0.9, 0.9, 0.3]);
      for (const [ra, a, rb, b] of [[R, a0, R, a1], [R, a1, V, av], [V, av, R, a2]]) {
        const uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
        cones.quad([pt(D.crownChamferR, a, D.crownX1), pt(ra, a, front(ra)), pt(rb, b, front(rb)), pt(D.crownChamferR, b, D.crownX1)], [nF(a), nF(a), nF(b), nF(b)], uv);
        cones.quad([pt(BACK_R, b, D.crownX0), pt(rb, b, back(rb)), pt(ra, a, back(ra)), pt(BACK_R, a, D.crownX0)], [nB(b), nB(b), nB(a), nB(a)], uv);
      }
    }
    return { lands: lands.done(), grooves: grooves.done(), cones: cones.done() };
  }

  /** Outline of a line of width w with round ends. */
  function stroke(line, w) {
    const h = w / 2, n = line.length, L = [], Rr = [];
    const dir = (i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    line.forEach(([x, y], i) => { const [u, v] = dir(i); L.push([x - v * h, y + u * h]); Rr.push([x + v * h, y - u * h]); });
    const cap = (i, s) => { // half circle round an end, from the right side to the left at the far end
      const [u, v] = dir(i), out = [];
      for (let k = 1; k < 6; k++) { const t = -Math.PI / 2 + Math.PI * k / 6, c = Math.cos(t) * h * s, e = Math.sin(t) * h * s; out.push([line[i][0] + u * c - v * e, line[i][1] + v * c + u * e]); }
      return out;
    };
    return [...Rr, ...cap(n - 1, 1), ...L.reverse(), ...cap(0, -1)];
  }

  /** The rose standing on the crown's field: strokes and plate with eased edges, barbs as ridges. */
  function roseGeo() {
    const S = D.crownRoseR, E = rose(), z0 = D.crownFieldX - 0.03, h = D.crownDiscX - z0, ease = 0.05;
    // Seen from 3 o'clock with the dial up, right is +Y and up is +Z, which is local -x once the crown is turned.
    const c = Math.cos(ROSE_TURN), s = Math.sin(ROSE_TURN);
    const at = ([x, y]) => { const r = (x * c + y * s) * S, u = (y * c - x * s) * S; return [-u, r]; };
    const list = [];
    const raise = (poly, hole) => {
      const shape = new THREE.Shape(poly.map(p => new THREE.Vector2(...at(p))));
      if (hole) shape.holes.push(new THREE.Path(hole.map(p => new THREE.Vector2(...at(p)))));
      const g = new THREE.ExtrudeGeometry(shape, { depth: h - ease, bevelEnabled: true, bevelThickness: ease, bevelSize: ease, bevelOffset: -ease, bevelSegments: 1 });
      g.translate(0, 0, z0);
      list.push(g);
    };
    const circle = (r, n) => Array.from({ length: n }, (_, i) => [r * Math.cos(TAU * i / n), r * Math.sin(TAU * i / n)]);
    for (const p of E.petals) raise(stroke(p, E.petalW));
    for (const p of E.stubs) raise(stroke(p, E.petalW));
    for (const p of E.dashes) raise(stroke(p, E.dashW));
    raise(E.star, circle(E.ring, 48));
    raise(circle(E.dot, 24));
    // A barb: every outline point is joined to the ridge on its own centre line, highest at the foot, nothing at the tip.
    const P = [];
    E.barbs.forEach((b) => {
      const tip = b[0], foot = b[5], ax = foot[0] - tip[0], ay = foot[1] - tip[1], ll = ax * ax + ay * ay;
      const ridge = b.map((p) => {
        const t = clamp01(((p[0] - tip[0]) * ax + (p[1] - tip[1]) * ay) / ll);
        return [...at([tip[0] + ax * t, tip[1] + ay * t]), D.crownFieldX + (D.crownDiscX - D.crownFieldX) * Math.min(1, 0.12 + t * 1.5)];
      });
      const base = b.map(p => [...at(p), z0]);
      for (let i = 0; i < b.length; i++) {
        const j = (i + 1) % b.length;
        for (const t of [[base[i], base[j], ridge[j]], [base[i], ridge[j], ridge[i]]]) {
          const nz = (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[2][0] - t[0][0]) * (t[1][1] - t[0][1]);
          if (Math.abs(nz) < 1e-9) continue;
          for (const v of nz > 0 ? t : [t[0], t[2], t[1]]) P.push(...v);
        }
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2));
    g.computeVertexNormals();
    list.push(g);
    const out = merge(list), p = out.attributes.position, uv = out.attributes.uv;
    const shade = new Float32Array(p.count * 3); // the foot of each wall sits in its own shadow
    for (let i = 0; i < p.count; i++) {
      uv.setXY(i, p.getX(i), p.getY(i));
      shade.fill(lerp(0.25, 1, clamp01((p.getZ(i) - z0) / (h - ease))), i * 3, i * 3 + 3);
    }
    out.setAttribute('color', new THREE.BufferAttribute(shade, 3));
    return out;
  }

  /** Fine even grain, as bead blasting leaves it: one tile is 1 mm. */
  function grainMap() {
    const n = 128, r = rng(79950), h = Float32Array.from({ length: n * n }, () => r()), data = new Uint8Array(n * n * 4);
    const H = (x, y) => h[((y + n) % n) * n + ((x + n) % n)];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dx = (H(x + 1, y) - H(x - 1, y)) * 0.35, dy = (H(x, y + 1) - H(x, y - 1)) * 0.35, l = Math.hypot(dx, dy, 1);
      data.set([(-dx / l * 0.5 + 0.5) * 255, (-dy / l * 0.5 + 0.5) * 255, (1 / l * 0.5 + 0.5) * 255, 255], (y * n + x) * 4);
    }
    const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  }

  function crown(M) {
    const grain = grainMap();
    const matt = new THREE.MeshPhysicalMaterial({ color: M.polished.color, metalness: 1, roughness: 0.46, normalMap: grain, normalScale: new THREE.Vector2(0.5, 0.5) });
    const slope = matt.clone();
    slope.color = M.polished.color.clone().multiplyScalar(0.3);
    const raised = matt.clone();
    raised.vertexColors = true;
    const t = teeth(), flat = { segs: 96, tile: 1 };
    // Planar grain on the disc, so it shows no rings.
    const planar = (g) => { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getY(i)); return g; };
    const gap = D.crownX1 - 0.2, rd = 0.03;
    const disc = planar(lathe([
      [[D.crownDiscR, gap], [D.crownDiscR, D.crownRimX - rd], [D.crownDiscR - rd * 0.3, D.crownRimX - rd * 0.3], [D.crownDiscR - rd, D.crownRimX]],
      [[D.crownDiscR - rd, D.crownRimX], [D.crownStepR, D.crownRimX]],
      [[D.crownFieldR, D.crownFieldX], [1.3, D.crownFieldX], [0, D.crownFieldX]],
    ], flat));
    const step = planar(lathe([[[D.crownStepR, D.crownRimX], [D.crownFieldR, D.crownFieldX]]], flat));
    const collar = lathe([
      [[D.crownTubeR, D.crownX0 - 0.98], [D.crownTubeR, D.crownX0 + 0.05]],
      [[D.crownTubeR - 0.2, D.crownX0], [BACK_R, D.crownX0]],
    ], { segs: 96 });
    const line = lathe([
      [[D.crownDiscR - 0.1, gap], [D.crownChamferR, gap]].reverse(),
      [[D.crownChamferR, D.crownX1], [D.crownChamferR, gap]],
    ], { segs: 96 });
    const g = new THREE.Group();
    g.name = 'crown';
    g.add(
      part(t.lands, M.brushed, 'crown lands'),
      part(t.grooves, M.polishedAO, 'crown grooves'),
      part(t.cones, M.polished, 'crown chamfers'),
      part(collar, M.polished, 'crown tube'),
      part(line, M.gasket, 'crown gap line'),
      part(disc, matt, 'crown disc'),
      part(step, slope, 'crown step'),
      part(roseGeo(), raised, 'crown rose'),
    );
    g.rotation.y = Math.PI / 2;
    g.position.z = D.crownZ;
    return { group: g, dispose() { grain.dispose(); matt.dispose(); slope.dispose(); raised.dispose(); } };
  }

  function buildCase({ M, report }) {
    const group = new THREE.Group();
    group.name = 'case';
    const { q, meshes } = body(M), cr = crown(M);
    group.add(...meshes, cr.group);

    let triangles = 0, calls = 0;
    group.traverse((o) => { if (o.isMesh) { calls++; triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
    const r3 = (v) => +v.toFixed(3), last = q.rows[q.rows.length - 1];
    const box = new THREE.Box3();
    for (const m of meshes) box.expandByObject(m);
    report.case = {
      across: r3(box.max.x - box.min.x), lugToLug: r3(box.max.y - box.min.y), lowest: r3(box.min.z), highest: r3(box.max.z),
      tipFlankY: r3(last.yE), tipTopWidth: r3(last.xe - IN_X), crownFlutes: D.crownFlutes, triangles, calls,
    };
    const warn = (ok, text) => { if (!ok) report.warnings.push(`case: ${text}`); };
    warn(Math.abs(report.case.across - 2 * D.caseR) < 0.05, `${report.case.across} across`);
    warn(Math.abs(report.case.lugToLug - 2 * D.lugTipY) < 0.05, `${report.case.lugToLug} from tip to tip`);
    warn(Math.abs(box.min.z - D.lugTipUnder) < 0.1, `lowest point is ${r3(box.min.z)}`);
    warn(box.max.z < D.bezelZ0, 'the top reaches the bezel');
    warn(last.xe - IN_X > 0.5, 'the lug top is gone before the tip');
    warn(triangles <= 120000 && calls <= 25, `${triangles} triangles in ${calls} calls`);
    return { group, dispose: cr.dispose };
  }

  return { buildCase };
};
