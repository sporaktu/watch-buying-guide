// The Royal's integrated case and its crown. No lugs: the body runs out to a solid end at 12 and at 6, with two square
// slots in each for the bracelet's slim rows. Nothing here moves.
//
// The top is a satin cone falling from the bezel, cut at each end by one flat satin facet; both borders are solved, not
// sampled, so the crease is one clean curve. The facet rolls over a round nose into the underside. Each polished flank is
// ONE surface from the 12 o'clock end to the 6 o'clock one, with a soft edge and no separate bevel: the pictures show
// none (side-level, fratello_side_01 and _02, watchadvice_crown_01). Top, ends and underside use the flank's own edge points.
// The slots are open underneath: the slim row leaves downwards at 52 degrees, through the underside.
// The real underside carries a reference and a serial number; ours is plain, as this size's marking is not confirmed.
//
// Marks: [R] measured on a picture, [E] estimated.
import * as THREE from '../../vendor/three.module.js';
import { TAU, BRUSH_TILE, gridGeo, lathe, merge } from '../../kit/geo.js';
import { LINK_FLOOR, brightSteel, litSteel, wearer } from './finish.js';
import { shield, windows, DIAL_HALF } from './emblem.js';

/** The part file for one size of the Royal (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D, own, flankX, coneZ, underZ } = size;

  const SLOT_LIT = 0.4, SLOT_DARK = 0.08, SLOT_FADE = 1.6;   // [E] brightness of the slots' steel at the top edge, and at this depth and below
  const EDGE = 0.08;            // [E] radius of the flank's soft edges
  const BOW = 0.1;              // [E] how far the flank's edges stand in from its middle: the horizon bends in side-level
  const TOP_IN_R = own('case', 'TOP_IN_R', 16.4), CONE_IN_R = D.bezelR - 0.15;   // the top runs in under the bezel to here; the cone proper starts here
  const UNDER_IN_R = D.backR - 0.3;
  const CREASE = 0.05;          // [E] width of the soft band each side of the cone and facet border

  // Crown, along its axis from D.crownX0. All [R] off front-centred.png at 28.67 px a mm unless marked.
  const TEETH = D.crownTeeth;
  const VALLEY_R = own('case', 'VALLEY_R', 3.0);
  const LAND = 0.1;             // [E] share of a pitch left as a small flat on each tooth
  const TEETH_END = own('case', 'TEETH_END', 1.7), POINT = own('case', 'POINT', 0.24);        // the teeth's length, and how far their points slope back at each end
  // the end is domed; its middle is at D.crownX1
  const { r: DOME_R, z0: DOME_Z0, z1: DOME_Z1 } = own('case', 'DOME', { r: 2.3, z0: 2.04, z1: 2.27 }), RELIEF = own('case', 'RELIEF', 0.13);   // RELIEF [E]
  // the smooth collar beyond the teeth, over the raised rim and down to the end: [radius, along the axis]
  const COLLAR = own('case', 'COLLAR', [[2.96, 1.64], [2.93, 1.75], [2.86, 1.86], [2.76, 1.99], [2.66, 2.08], [2.57, 2.13], [2.48, 2.14], [2.41, 2.12], [2.35, 2.07]]);
  const TUBE_R = own('case', 'TUBE_R', 2.45);
  const SHIELD_H = own('case', 'SHIELD_H', 4.0);         // [R] fratello_side_01: 0.61 of the crown's width
  const SHIELD_POINT = -1;      // [R] the point towards 6 (-1), as both press side views show it; a screw-down crown may stop anywhere

  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));

  function part(geo, mat, name, cast = false) {
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    m.castShadow = cast; m.receiveShadow = true;
    return m;
  }

  /** A surface from rows of [x, y, z, nx, ny, nz, u, v] (u and v in mm, u along the grain), wound to face its normals. */
  function sheet(rows) {
    const ni = rows.length, nj = rows[0].length, P = [], N = [], U = [], idx = [];
    for (const row of rows) for (const p of row) { P.push(p[0], p[1], p[2]); N.push(p[3], p[4], p[5]); U.push(p[6] / BRUSH_TILE, p[7] / BRUSH_TILE); }
    const tri = (a, b, c) => {
      const e = [0, 1, 2].map(k => P[b * 3 + k] - P[a * 3 + k]), f = [0, 1, 2].map(k => P[c * 3 + k] - P[a * 3 + k]);
      const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      if (Math.hypot(...n) < 1e-10) return;
      const d = [0, 1, 2].reduce((s, k) => s + n[k] * (N[a * 3 + k] + N[b * 3 + k] + N[c * 3 + k]), 0);
      if (d > 0) idx.push(a, b, c); else idx.push(a, c, b);
    };
    for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) {
      const a = i * nj + j, b = a + nj;
      tri(a, b, b + 1); tri(a, b + 1, a + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(idx);
    return g;
  }
  /** The same rows mirrored left to right (sx) and top to bottom (sy). */
  const mirror = (rows, sx, sy) => rows.map(r => r.map(p => [p[0] * sx, p[1] * sy, p[2], p[3] * sx, p[4] * sy, p[5], p[6] * sy, p[7] * sx]));

  // ---- the end's section in (y, z): facet, nose, underside
  const S = D.facetSlope, K = Math.hypot(S, 1), FACET_Z = coneZ(0, D.facetY);
  const facetAt = (y) => FACET_Z - S * (Math.abs(y) - D.facetY);
  // The nose is the one circle that touches the facet, the end (endY) and the lowest level (noseZ).
  const NOSE_R = (FACET_Z - S * (D.endY - D.facetY) - D.noseZ) / (K + 1 - S);
  const NOSE_Y = D.endY - NOSE_R, NOSE_CZ = D.noseZ + NOSE_R;
  const TAN_A = Math.atan2(1, S), TAN_Y = NOSE_Y + NOSE_R * Math.cos(TAN_A);   // where the facet runs into it
  const FN = [0, S / K, 1 / K];

  const topAt = (x, y) => {
    const a = Math.abs(y);
    return a > TAN_Y ? NOSE_CZ + Math.sqrt(Math.max(0, NOSE_R ** 2 - (a - NOSE_Y) ** 2)) : Math.min(coneZ(x, y), facetAt(y));
  };
  const botAt = (y) => {
    const a = Math.abs(y);
    return a > NOSE_Y ? NOSE_CZ - Math.sqrt(Math.max(0, NOSE_R ** 2 - (a - NOSE_Y) ** 2)) : underZ(y);
  };
  const underN = (y) => { const h = 1e-3, s = (underZ(y + h) - underZ(y - h)) / (2 * h), l = Math.hypot(s, 1); return [0, s / l, -1 / l]; };
  const shrink = (y) => clamp01((topAt(flankX(y), y) - botAt(y)) / 0.6);   // the soft edges close up at the very end
  const bowAt = (y) => BOW * ((topAt(flankX(y), y) - botAt(y)) / D.caseTop) ** 2;   // one curvature all along, however low the flank
  const edgeX = (y) => flankX(y) - EDGE * shrink(y) - bowAt(y);
  /** Where the facet cuts the cone, at x. */
  function crossY(x) {
    let a = D.facetY - 1.6, b = D.endY - 0.3;
    for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (facetAt(m) > coneZ(x, m)) a = m; else b = m; }
    return (a + b) / 2;
  }
  let cornerY = (D.facetY + D.endY) / 2;
  for (let i = 0; i < 40; i++) cornerY = crossY(edgeX(cornerY));
  const cornerX = edgeX(cornerY);

  const NOSE_A = [...span(0, TAN_A, 5), ...span(TAN_A, Math.PI / 2, 9).slice(1)];   // angles round the nose, from its foremost point
  const HALF_Y = (() => {   // the flank's rows from the 12 o'clock end to the middle
    const ys = NOSE_A.map(a => NOSE_Y + NOSE_R * Math.cos(a));
    ys.push(...span(NOSE_Y, cornerY, 4).slice(1), ...span(cornerY, D.slotUnderY, 2).slice(1), ...span(D.slotUnderY, D.underY, 14).slice(1));
    ys.push(...span(Math.PI / 2, 0, 44).map(a => UNDER_IN_R * Math.sin(a)));
    return ys;
  })();
  const ALL_Y = [...HALF_Y, ...HALF_Y.slice(0, -1).reverse().map(y => -y)];

  const slotIn = D.slotX - D.slotW / 2, slotOut = D.slotX + D.slotW / 2;
  const SEGS = { mid: span(-slotIn, slotIn, 12), slot: span(slotIn, slotOut, 5), side: span(slotOut, cornerX, 14) };

  function flanks() {
    const arcN = 5, midN = 8;
    return merge([1, -1].map((s) => {
      const rows = ALL_Y.map((y) => {
        const x = flankX(y), k = shrink(y), bow = bowAt(y), zt = topAt(edgeX(y), y), zb = botAt(y), e = Math.min(EDGE * k, (zt - zb) / 2), out = [];
        for (let i = 0; i <= arcN; i++) { const a = (Math.PI / 2) * (i / arcN); out.push([x - bow - e * (1 - Math.sin(a)) - (EDGE * k - e), y, zb + e * (1 - Math.cos(a))]); }
        for (let i = 1; i < midN; i++) { const v = i / midN; out.push([x - bow * (2 * v - 1) ** 2, y, lerp(zb + e, zt - e, v)]); }
        for (let i = 0; i <= arcN; i++) { const a = (Math.PI / 2) * (1 - i / arcN); out.push([x - bow - e * (1 - Math.sin(a)) - (EDGE * k - e), y, zt - e * (1 - Math.cos(a))]); }
        return out;
      });
      return gridGeo(rows.length, rows[0].length,
        (i, j, o) => { const p = rows[i][j]; o[0] = s * p[0]; o[1] = p[1]; o[2] = p[2]; },
        (i, j, o) => { o[0] = rows[i][j][1] / BRUSH_TILE; o[1] = rows[i][j][2] / BRUSH_TILE; }, { flip: s > 0 });
    }));
  }

  /** The satin cone, from under the bezel out to the flanks' edges and the facets' borders, and the flat ring inside it. */
  function coneTop() {
    const rim = [];   // the outer border, clockwise from the 12 o'clock end of the crown side: [x, y, on a facet's border]
    const side = ALL_Y.filter(y => Math.abs(y) <= cornerY + 1e-9);
    const xs = [...SEGS.side.slice(1).reverse(), ...SEGS.slot.slice(1).reverse(), ...SEGS.mid.slice().reverse(), ...SEGS.slot.slice(1).map(x => -x), ...SEGS.side.slice(1).map(x => -x)];
    side.forEach(y => rim.push([edgeX(y), y, false]));
    xs.forEach(x => rim.push([x, -crossY(x), true]));
    side.slice().reverse().forEach(y => rim.push([-edgeX(y), y, false]));
    xs.slice().reverse().forEach(x => rim.push([x, crossY(x), true]));
    const c = D.coneSlope, l = Math.hypot(c, 1);
    const rows = rim.map(([x, y, crease]) => {
      const r1 = Math.hypot(x, y), ux = x / r1, uy = y / r1, len = r1 - CONE_IN_R;
      const n = [c * ux / l, c * uy / l, 1 / l], sy = Math.sign(y);
      const m = [n[0], n[1] + sy * FN[1], n[2] + FN[2]], ml = Math.hypot(...m);
      return [0, 0.25, 0.5, 0.75, Math.max(0.8, 1 - CREASE / len), 1].map((t) => {
        const r = CONE_IN_R + len * t, q = crease && t === 1 ? m.map(v => v / ml) : n;
        return [ux * r, uy * r, coneZ(ux * r, uy * r), ...q, uy * r, ux * r];
      });
    });
    const ring = Array.from({ length: 121 }, (_, i) => [TOP_IN_R, CONE_IN_R + 0.05].map((r) => {
      const a = TAU * i / 120, x = r * Math.cos(a), y = r * Math.sin(a);
      return [x, y, D.caseTop - 0.02, 0, 0, 1, y, x];
    }));
    return merge([sheet(rows), sheet(ring)]);
  }

  /** The ends: facet, nose and the rising underside back to underY, cut out for the slots. */
  function ends() {
    const c = D.coneSlope, l = Math.hypot(c, 1), out = [];
    // Round the nose from the facet's foot, over the foremost point, to the bottom.
    const turn = [...NOSE_A.slice(0, 6).reverse().slice(1), ...NOSE_A.slice(1).map(a => -a)];
    const under = HALF_Y.filter(y => y < NOSE_Y - 1e-9 && y >= D.underY - 1e-9);
    const facetLen = (y0, y) => (y - y0) * K;
    const segment = (xs, xAt, stopY) => {
      // xAt(j, y): the column's x at a height y; stopY: the slot's edge, or none
      const rows = [], y1 = stopY ?? TAN_Y;
      const y0s = xs.map(crossY);
      for (const t of [0, -1, 0.25, 0.5, 0.75, 1]) {
        rows.push(xs.map((x, j) => {
          const f = t === -1 ? CREASE / (y1 - y0s[j]) : t, y = lerp(y0s[j], y1, f), xx = xAt(j, y, y0s[j], f);
          let n = FN;
          if (t === 0) { const r = Math.hypot(x, y); const m = [c * x / r / l, c * y / r / l + FN[1], 1 / l + FN[2]], q = Math.hypot(...m); n = m.map(v => v / q); }
          return [xx, y, facetAt(y), ...n, facetLen(D.facetY, y), xx];
        }));
      }
      let u = facetLen(D.facetY, TAN_Y);
      const down = [];
      if (stopY === null) {
        let last = TAN_A;
        for (const a of turn) {
          u += Math.abs(a - last) * NOSE_R; last = a;
          const y = NOSE_Y + NOSE_R * Math.cos(a), z = NOSE_CZ + NOSE_R * Math.sin(a);
          rows.push(xs.map((_, j) => [xAt(j, y), y, z, 0, Math.cos(a), Math.sin(a), u, xAt(j, y)]));
        }
      }
      under.filter(y => stopY === null || y <= D.slotUnderY + 1e-9).forEach((y) => {
        const row = xs.map((_, j) => [xAt(j, y), y, underZ(y), ...underN(y), u + (NOSE_Y - y), xAt(j, y)]);
        (stopY === null ? rows : down).push(row);
      });
      return stopY === null ? [rows] : [rows, down];
    };
    const mid = segment(SEGS.mid, (j) => SEGS.mid[j], null);
    const slot = segment(SEGS.slot, (j) => SEGS.slot[j], D.slotY);
    const n = SEGS.side.length - 1;
    const side = segment(SEGS.side, (j, y, y0 = y, f = 1) => lerp(slotOut, edgeX(y) + (cornerX - edgeX(y0)) * (1 - f), j / n), null);
    for (const sy of [1, -1]) {
      mid.forEach(r => out.push(sheet(mirror(r, 1, sy))));
      for (const sx of [1, -1]) [...slot, ...side].forEach(r => out.push(sheet(mirror(r, sx, sy))));
    }
    return merge(out);
  }

  /** The flat underside between the ends, from just inside the back's edge out to the flanks. */
  function underside() {
    // The grain carries on from the ends' own, so it is counted round the nose; the two halves meet at y 0.
    const u0 = (TAN_Y - D.facetY) * K + NOSE_R * (TAN_A + Math.PI / 2) + NOSE_Y;
    const ys = HALF_Y.filter(y => y <= D.underY + 1e-9);
    const rows = ys.map((y) => {
      const xi = Math.sqrt(Math.max(0, UNDER_IN_R ** 2 - y * y)), xe = edgeX(y);
      return [0, 0.33, 0.67, 1].map(t => { const x = lerp(xi, xe, t); return [x, y, underZ(y), 0, 0, -1, u0 - y, x]; });
    });
    return merge([1, -1].flatMap(sx => [1, -1].map(sy => sheet(mirror(rows, sx, sy)))));
  }

  /** The four slots' steel walls, darker with depth, and a narrow ledge along each side so no light comes up beside the slim row. */
  function slots() {
    const outline = [];   // from the slot's edge underneath, round the nose, up to its edge on the facet
    span(D.slotUnderY, NOSE_Y, 5).forEach(y => outline.push([y, underZ(y)]));
    [...NOSE_A.slice(1).reverse().map(a => -a), ...NOSE_A.slice(0, 6)].forEach(a => outline.push([NOSE_Y + NOSE_R * Math.cos(a), NOSE_CZ + NOSE_R * Math.sin(a)]));
    span(TAN_Y, D.slotY, 4).forEach(y => outline.push([y, facetAt(y)]));
    const a = outline[0], b = outline[outline.length - 1], out = [];
    const wn = [b[1] - a[1], -(b[0] - a[0])], wl = Math.hypot(...wn);
    const back = span(0, 1, 6).map(t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]).map(p => [slotIn, slotOut].map(x => [x, p[0], p[1], 0, wn[0] / wl, wn[1] / wl, x, p[1]]));
    const wall = (x, nx) => outline.map((p, i) => { const t = i / (outline.length - 1); const i0 = [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; return span(0, 1, 4).map(f => [lerp(i0[0], p[0], f), lerp(i0[1], p[1], f)]).map(q => [x, q[0], q[1], nx, 0, 0, q[0], q[1]]); });
    const ledge = (x0, x1, nz) => [D.slotUnderY - 0.05, NOSE_Y + 0.4].map(y => [x0, x1].map(x => [x, y, D.noseZ + 0.26, 0, 0, nz, y, x]));
    const all = [back, wall(slotIn, 1), wall(slotOut, -1)];
    for (const nz of [1, -1]) all.push(ledge(slotIn, slotIn + 0.12, nz), ledge(slotOut - 0.12, slotOut, nz));
    for (const sx of [1, -1]) for (const sy of [1, -1]) all.forEach(r => out.push(sheet(mirror(r, sx, sy))));
    const g = merge(out), p = g.attributes.position, c = [];
    for (let i = 0; i < p.count; i++) { const v = lerp(SLOT_LIT, SLOT_DARK, clamp01((topAt(D.slotX, p.getY(i)) - p.getZ(i)) / SLOT_FADE) ** 0.7); c.push(v, v, v); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    return g;
  }

  const domeZ = (r) => DOME_Z1 - (DOME_Z1 - DOME_Z0) * (r / DOME_R) ** 2;

  /** The teeth: each has two flat sides, a narrow land, and a sloping face at each end, which gives the pointed flutes. */
  function teeth() {
    const P = [], N = [], U = [], C = [], R = D.crownR, pitch = TAU / TEETH;
    const at = (r, a, z) => [r * Math.cos(a), r * Math.sin(a), z];
    const quad = (q, shades) => {
      const e = [0, 1, 2].map(k => q[1][k] - q[0][k]), f = [0, 1, 2].map(k => q[2][k] - q[0][k]);
      const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n);
      for (const k of [0, 1, 2, 0, 2, 3]) { P.push(...q[k]); N.push(n[0] / l, n[1] / l, n[2] / l); U.push(q[k][2] / BRUSH_TILE, q[k][1] / BRUSH_TILE); C.push(shades[k], shades[k], shades[k]); }
    };
    const lo = 0.5;   // the valleys are shaded, as they see little of the room
    for (let i = 0; i < TEETH; i++) {
      const a = i * pitch, v0 = a - pitch / 2, v1 = a + pitch / 2, l0 = a - LAND * pitch / 2, l1 = a + LAND * pitch / 2;
      const z0 = 0, z1 = TEETH_END, r0 = POINT, r1 = TEETH_END - POINT, V = VALLEY_R;
      quad([at(V, v0, z0), at(R, l0, r0), at(R, l0, r1), at(V, v0, z1)], [lo, 1, 1, lo]);
      quad([at(R, l0, r0), at(R, l1, r0), at(R, l1, r1), at(R, l0, r1)], [1, 1, 1, 1]);
      quad([at(R, l1, r0), at(V, v1, z0), at(V, v1, z1), at(R, l1, r1)], [1, lo, lo, 1]);
      quad([at(V, v0, z1), at(R, l0, r1), at(R, l1, r1), at(V, v1, z1)], [0.8, 1, 1, 0.8]);
      quad([at(V, v1, z0), at(R, l1, r0), at(R, l0, r0), at(V, v0, z0)], [lo, 1, 1, lo]);
    }
    const g = new THREE.BufferGeometry();
    for (const [k, v, s] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s));
    return g;
  }

  const DOME_K = 2 * (DOME_Z1 - DOME_Z0) / DOME_R ** 2;
  const domeN = (x, y) => { const l = Math.hypot(DOME_K * x, DOME_K * y, 1); return [DOME_K * x / l, DOME_K * y / l, 1 / l]; };
  /** The domed end, with exact normals (a lathe's middle point would catch a stray reflection). */
  const dome = () => sheet(Array.from({ length: 9 }, (_, i) => Array.from({ length: 97 }, (_, j) => {
    const q = DOME_R * (1 - i / 8), a = TAU * j / 96, x = q * Math.cos(a), y = q * Math.sin(a);
    return [x, y, domeZ(q), ...domeN(x, y), x, y];
  })));

  /** Average the normals of points that coincide and face nearly the same way, so curved edges shine in one line. */
  function soften(g, cos = 0.85) {
    const p = g.attributes.position, n = g.attributes.normal, at = new Map(), out = new Float32Array(n.array.length);
    for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 1e4)).join(); if (!at.has(k)) at.set(k, []); at.get(k).push(i); }
    for (const set of at.values()) for (const i of set) {
      const s = [0, 0, 0], a = [n.getX(i), n.getY(i), n.getZ(i)];
      for (const j of set) { const b = [n.getX(j), n.getY(j), n.getZ(j)]; if (a[0] * b[0] + a[1] * b[1] + a[2] * b[2] > cos) b.forEach((v, k) => { s[k] += v; }); }
      const l = Math.hypot(...s) || 1;
      s.forEach((v, k) => { out[i * 3 + k] = v / l; });
    }
    n.array.set(out);
  }

  /** The shield in relief: its outline with the three windows left open, bent over the dome. */
  function crownShield() {
    const fine = (poly) => poly.flatMap((p, i) => {   // no side longer than 0.25, so it can follow the dome
      const q = poly[(i + 1) % poly.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.25));
      return Array.from({ length: n }, (_, k) => new THREE.Vector2(lerp(p[0], q[0], k / n), lerp(p[1], q[1], k / n)));
    });
    const o = { half: DIAL_HALF, n: 24 }, bevel = 0.1;
    const s = new THREE.Shape(fine(shield(SHIELD_H, 0, 0, o)));
    s.holes = windows(SHIELD_H, 0, 0, o).map(w => new THREE.Path(fine(w)));
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 1 });
    soften(g);
    g.rotateZ(SHIELD_POINT > 0 ? Math.PI : 0);
    const p = g.attributes.position, n = g.attributes.normal, top = 0.1 + bevel;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      if (n.getZ(i) > 0.99) n.setXYZ(i, ...domeN(x, y));
      p.setZ(i, p.getZ(i) - top + RELIEF + domeZ(Math.hypot(x, y)));
    }
    return g;
  }

  /** Crown: built along +Z from its inner face, then laid along +X. */
  function crown(M, metal) {
    const body = lathe([
      [[VALLEY_R - 1, 0.0], [VALLEY_R - 0.02, 0.0]],
      [...COLLAR, [DOME_R, DOME_Z0]],
    ], { segs: 96 });
    const tube = lathe([[[TUBE_R, -0.9], [TUBE_R, 0.05]]], { segs: 64 });
    const g = new THREE.Group();
    g.name = 'crown';
    g.add(part(teeth(), metal.polishedAO, 'crown teeth'), part(merge([body, dome()]), metal.polished, 'crown end'),
      part(crownShield(), metal.polished, 'crown shield'), part(tube, metal.tube || M.polished, 'crown tube'));
    g.rotation.y = Math.PI / 2;
    g.position.set(D.crownX0, 0, D.crownZ);
    return g;
  }

  async function buildCase({ M, report, rooms, coat }) {
    const warn = (text) => { if (report) (report.warnings ??= []).push(`case: ${text}`); };
    const group = new THREE.Group();
    group.name = 'case';
    const satin = litSteel(M.satin);
    group.add(
      part(flanks(), brightSteel(M.polished, rooms), 'case flanks', true),
      part(coneTop(), satin, 'case top', true),
      part(ends(), litSteel(M.satin, LINK_FLOOR), 'case ends', true),
      part(underside(), satin, 'case underside'),
      part(slots(), M.brushedAO, 'case slots'),
    );
    // Own checks: nothing past the end or below the nose, where the bracelet's first steel link starts.
    const box = new THREE.Box3();
    group.children.filter(m => m.isMesh).forEach(m => { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); });
    if (box.max.y > D.endY + 1e-3 || box.min.y < -D.endY - 1e-3) warn(`reaches ${box.max.y.toFixed(3)}, past its end at ${D.endY}`);
    if (box.min.z < D.noseZ - 1e-3) warn(`hangs to ${box.min.z.toFixed(3)}, below its nose at ${D.noseZ}`);
    if (!(NOSE_R > 0.6 && NOSE_R < 2)) warn(`the nose radius came out at ${NOSE_R.toFixed(2)}`);
    if (Math.abs(crossY(0) - D.facetY) > 0.01) warn('the facet does not meet the cone where it was measured');
    return { group, ...wearer(group.children, coat) };
  }

  async function buildCrown({ M, model, trim }) { return { group: crown(M, trim(model)) }; }

  return { buildCase, buildCrown };
};
