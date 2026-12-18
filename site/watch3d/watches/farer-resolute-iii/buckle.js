// The steel pin buckle of the leather strap: a brushed frame whose far bar is a broad plate sloping away from the
// strap, with Farer's "A" raised and polished at its middle and a seat cut for the tang's tip; two arms back to the
// pivot bar; and the polished, flat tang with its loop round that bar.
// Built in the buckle's own frame and then laid on the strap from solveStrap(): x runs across the strap, `a` along
// it from the pivot bar towards the far bar, `o` outward (away from the wrist).
//
// Sizes. band.js gives the pivot bar, the point F where the far bar rests on the long piece, the strap's width and
// the hole the tang is in. Everything else is measured on Farer's two pictures of this buckle (the close-up of the A
// and the buckle with its keeper) against the 18 mm strap passing through it, and is an estimate to about a tenth
// of the figure: the pictures are oblique, and the slope of the far bar comes from how the A's axis turns against
// the arms in the close-up.
import * as THREE from '../../vendor/three.module.js';
import { DEG, BRUSH_TILE, gridGeo, lathe, arc, roundPoly, merge, xform } from '../../kit/geo.js';
import { STRAP, solveStrap } from './band.js';

// ---- the frame
const SIDE_AIR = 0.2;         // air between each arm and the strap's edge
const ARM_W = 1.9;            // an arm's width in plan
const ARM_T = 2.0;            // an arm's thickness at the pivot bar
const TIP_BACK = 1.3;         // the arms run on this far behind the pivot bar's axis
const TIP_R = 0.3;            // the round on an arm's end
const SLOPE = 17;             // the far bar's top falls away from its crest by this many degrees
const PLATE = 6.4;            // the sloping face, in plan, from the far bar's inner edge to its shoulder
const SHOULDER_T = 1.45;      // the far bar's thickness at the shoulder
const BEVEL = 1.3;            // beyond the shoulder a bevel runs out to a soft point at the middle: its reach there,
const BEVEL_HALF = 9.6;       // how far each side of the middle it runs,
const BEVEL_DROP = 0.8;       // and how far it falls at the middle
const RELIEF = 0.8;           // the far bar's underside is relieved by this much at its inner edge,
const RELIEF_LEN = 4.5;       // easing down to the leather over this length
const CORNER_R = 3.2;         // the outer corners in plan
const INNER_R = 0.05;         // the opening's corners are all but sharp
const EDGE_R = 0.3;           // the round on the top edges
const UNDER_R = 0.2;          // and on the underside's
const CREST = 0.08;           // how far the crest between arm and far bar is softened
const ROLL = 0.18;            // the sloping face rolls over by this much more as it nears the shoulder
const AIR = 0.07;             // between the far bar and the leather it rests on
const SEAT = { half: 1.3, len: 1.7, depth: 0.4 };   // the seat for the tang's tip, cut into the crest

// ---- the A: an arrowhead with a notch, its counter the same shape again; y runs from the tip to the leg ends
const A_HALF = 2.82;          // half its width across the leg ends
const A_LONG = 4.96;          // tip to leg ends
const A_LEG_IN = 1.94;        // the inner corner of each leg end, from the axis
const A_NOTCH = 3.85;         // the notch's corner, from the tip
const A_COUNTER = { tip: 1.68, half: 0.95, base: 3.31, notch: 2.96 };
const A_LEGS = 1.65;          // the leg ends, in plan, from the far bar's inner edge
const A_RAISE = 0.22;         // it stands this proud of the plate
const A_SINK = 0.2;           // and is sunk this far into it
const A_BEVEL = 0.06;         // the break on its top edge
const A_DOME = 0.08;          // its polished face is this much higher at the middle, so that it does not mirror one thing

// ---- the tang
const TANG_W = 2.0;           // a flat strip, this wide
const TANG_T = 0.8;           // and this thick
const TANG_HOLE = [1.5, 0.7]; // its width and thickness where it passes through the strap's hole
const TANG_RHO = 0.18;        // the round on its four edges
const TANG_CROWN = 0.04;      // its outer face is this much higher at the middle than at the edges
const TANG_GAP = 0.03;        // between the tang and the seat's floor
const TANG_REACH = 1.4;       // the tip's end, in plan, from the far bar's inner edge

const mesh = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; return m; };
const loose = g => (g.index ? g.toNonIndexed() : g);
const smooth = t => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
const triangles = g => (g.index ? g.index.count : g.attributes.position.count) / 3;

/** A polyline resampled to n + 1 points evenly spaced along its length. */
function resample(poly, n) {
  const len = [0];
  for (let i = 1; i < poly.length; i++) len.push(len[i - 1] + Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]));
  const out = [];
  let k = 0;
  for (let i = 0; i <= n; i++) {
    const want = len[len.length - 1] * i / n;
    while (k < poly.length - 2 && len[k + 1] < want) k++;
    const t = (want - len[k]) / (len[k + 1] - len[k] || 1);
    out.push([poly[k][0] + (poly[k + 1][0] - poly[k][0]) * t, poly[k][1] + (poly[k + 1][1] - poly[k][1]) * t]);
  }
  return out;
}

/** Point and direction on a cubic Bezier curve. */
function bezier(p, t) {
  const u = 1 - t;
  const f = k => u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k];
  const d = k => 3 * u * u * (p[1][k] - p[0][k]) + 6 * u * t * (p[2][k] - p[1][k]) + 3 * t * t * (p[3][k] - p[2][k]);
  return { at: [f(0), f(1)], dir: [d(0), d(1)] };
}

/** Six times the volume a mesh encloses: negative when its faces are wound inside out. */
function signedVolume(g) {
  const p = g.attributes.position, ix = g.index;
  let v = 0;
  for (let t = 0; t < ix.count; t += 3) {
    const a = ix.getX(t), b = ix.getX(t + 1), c = ix.getX(t + 2);
    const ax = p.getX(a), ay = p.getY(a), az = p.getZ(a), bx = p.getX(b), by = p.getY(b), bz = p.getZ(b), cx = p.getX(c), cy = p.getY(c), cz = p.getZ(c);
    v += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
  }
  return v;
}

/** A skin over rings of points (each ring closed), wound so that it faces outward. */
function skin(rings, uv) {
  const nj = rings[0].length;
  const make = flip => gridGeo(rings.length, nj, (i, j, out) => { const p = rings[i][j]; out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; },
    (i, j, out) => { if (uv) uv(rings[i][j % nj], out); else { out[0] = 0; out[1] = 0; } }, { closedJ: true, flip });
  const g = make(false);
  return signedVolume(g) < 0 ? make(true) : g;
}

/** The A as a shape: outline and counter, in millimetres, the tip at the origin and the legs towards +y. */
function logoShape() {
  const pts = poly => poly.map(p => new THREE.Vector2(p[0], p[1]));
  const outer = roundPoly([
    [0, 0, 0.1], [A_HALF, A_LONG, 0.12], [A_LEG_IN, A_LONG, 0.12], [0, A_NOTCH, 0.1], [-A_LEG_IN, A_LONG, 0.12], [-A_HALF, A_LONG, 0.12],
  ], 0.1, 4);
  const counter = roundPoly([
    [0, A_COUNTER.tip, 0.05], [A_COUNTER.half, A_COUNTER.base, 0.05], [0, A_COUNTER.notch, 0.05], [-A_COUNTER.half, A_COUNTER.base, 0.05],
  ], 0.05, 3);
  const shape = new THREE.Shape(pts(outer));
  shape.holes.push(new THREE.Path(pts(counter)));
  return shape;
}

export async function buildBuckle({ M, F, renderer, frozen, report }) {
  void F; void renderer; void frozen;
  const warn = msg => report.warnings.push(`buckle: ${msg}`);
  const strap = solveStrap();
  for (const f of strap.failures) warn(`band.js: ${f}`);
  const B = strap.buckle, L = strap.loop(B.uP);
  // the strap's own frame at the pivot bar: along the strap, and outward
  const local = p => {
    const dy = p[0] - B.P[0], dz = p[1] - B.P[1];
    return [dy * L.ty + dz * L.tz, dy * L.ny + dz * L.nz];
  };
  const farBar = local(B.F);
  if (Math.abs(farBar[0] - STRAP.frameLen) > 0.01) warn(`the far bar is ${farBar[0].toFixed(2)} from the pivot bar, not the frame's length ${STRAP.frameLen}`);

  // the long piece as the buckle meets it: its centre line, its normal and its outer face, by distance from the pivot bar
  const sP = 2 * strap.half - B.uP;
  const leather = [];
  for (let a = -3; a <= 22; a += 0.05) {
    const s = sP - a, c = strap.long.centre(s), thick = strap.long.thick(s);
    const at = local([c.y, c.z]), n = [c.ny * L.ty + c.nz * L.tz, c.ny * L.ny + c.nz * L.nz];
    const prev = leather[leather.length - 1];
    leather.push({ at, n, thick, half: strap.long.width(s) / 2, face: [at[0] + n[0] * thick / 2, at[1] + n[1] * thick / 2],
      run: prev ? prev.run + Math.hypot(at[0] - prev.at[0], at[1] - prev.at[1]) : 0 });
  }
  /** The height of the long piece's outer face at distance a from the pivot bar. */
  const faceAt = a => {
    let k = 0;
    while (k < leather.length - 2 && leather[k + 1].face[0] < a) k++;
    const p = leather[k].face, q = leather[k + 1].face, t = Math.min(1, Math.max(0, (a - p[0]) / (q[0] - p[0] || 1)));
    return p[1] + (q[1] - p[1]) * t;
  };

  // ------------------------------------------------------------------------------------------ the frame
  const half = Math.max(STRAP.widthBuckle, strap.short.width(B.uP), strap.long.width(sP)) / 2;
  const IN_X = STRAP.widthBuckle / 2 + SIDE_AIR, OUT_X = IN_X + ARM_W;
  const BAR_IN = farBar[0] - STRAP.frameBarR;                    // the far bar's inner edge
  const UNDER = farBar[1] - STRAP.frameBarR + AIR;               // its underside where it rests on the leather
  const tanG = Math.tan(SLOPE * DEG);
  const TOP = UNDER + SHOULDER_T + ROLL + tanG * PLATE;          // the crest, before it is softened
  const armTopK = (TOP - ARM_T / 2) / BAR_IN;                    // the arms rise from the pivot bar to the crest
  const armUnderK = (UNDER + RELIEF + ARM_T / 2) / BAR_IN;
  // the outer edge in plan, by distance from the inner edge: straight between the rounded corners, and the bevel's point
  const bevelV = x => {
    const ax = Math.abs(x), c = 2.5, e = 0.15;
    if (ax >= BEVEL_HALF) return 0;
    const v = 1 - (Math.hypot(ax, c) - c) / (Math.hypot(BEVEL_HALF, c) - c);
    return (Math.hypot(v, e) - e) / (Math.hypot(1, e) - e);
  };
  const cornerD = x => {
    const t = Math.abs(x) - (OUT_X - CORNER_R);
    return t <= 0 ? PLATE : PLATE - CORNER_R + Math.sqrt(Math.max(0, CORNER_R * CORNER_R - t * t));
  };
  const outerD = x => cornerD(x) + BEVEL * bevelV(x);
  const seat = (x, d) => SEAT.depth * (1 - smooth((Math.abs(x) - SEAT.half + 0.1) / 0.2)) * (1 - smooth((d - SEAT.len + 0.1) / 0.2));
  /** The plate's own top (no seat) at distance d from the inner edge. */
  const plateTop = d => TOP - tanG * d - ROLL * Math.pow(Math.min(1, Math.max(0, d) / PLATE), 3);
  /** The frame's top surface at a point in plan. */
  const top = (x, a) => {
    const d = a - BAR_IN, h1 = TOP + armTopK * d, h2 = plateTop(d);
    let h = (h1 + h2) / 2 - Math.hypot((h1 - h2) / 2, CREST);
    if (d > 0) h -= seat(x, d);
    if (d > PLATE) {
      const v = bevelV(x), ext = BEVEL * v;
      if (ext > 1e-3) h -= BEVEL_DROP * Math.sqrt(v) * Math.pow(Math.min(1, (d - PLATE) / ext), 1.5);
    }
    return h;
  };
  /** And its underside. */
  const under = (x, a) => {
    const d = a - BAR_IN;
    return d <= 0 ? -ARM_T / 2 + armUnderK * a : UNDER + RELIEF * (1 - smooth(d / RELIEF_LEN));
  };

  // Stations round the frame: each is a line in plan from the opening's edge (i) to the outside (o), and the section
  // is walked along it: top with its two rounds, outer wall, underside, inner wall.
  const RT = 5, RB = 4, NT = 25, NB = 8, WALL = 2;
  const FIXED = [0.6, 1.0, SEAT.len - 0.4, SEAT.len - 0.2, SEAT.len - 0.12, SEAT.len - 0.04, SEAT.len + 0.04, SEAT.len + 0.12, SEAT.len + 0.2, SEAT.len + 0.4, SEAT.len + 0.8];
  const NJ = 2 * (RT + 1) + NT + 2 * WALL + 2 * (RB + 1) + NB;
  const ring = (st) => {
    const ix = st.i[0], ia = st.i[1], wide = Math.hypot(st.o[0] - ix, st.o[1] - ia), ux = (st.o[0] - ix) / wide, ua = (st.o[1] - ia) / wide;
    const out = [];
    if (st.pole) {
      const x = ix + ux * wide / 2, a = ia + ua * wide / 2, o = (top(x, a) + under(x, a)) / 2;
      for (let j = 0; j < NJ; j++) out.push([x, a, o, 0]);
      return out;
    }
    const q = st.inset || 0, mix = st.mix || 0, w0 = q, w1 = wide - q;
    const zt = w => top(ix + ux * w, ia + ua * w) - q, zb = w => under(ix + ux * w, ia + ua * w) + q;
    const rad = (r, w) => Math.max(0.02, Math.min(r - q, 0.45 * (zt(w) - zb(w)), 0.45 * (w1 - w0)));
    const rTi = rad(EDGE_R, w0), rTo = rad(EDGE_R, w1), rBi = rad(UNDER_R, w0), rBo = rad(UNDER_R, w1);
    const put = (w, o) => out.push([ix + ux * w, ia + ua * w, o, zt(w) - o]);
    const turn = k => { const phi = (Math.PI / 2) * k; return [1 - Math.cos(phi), 1 - Math.sin(phi)]; };
    // the top: a round that drops from the surface to the wall at each edge, and between them points placed where
    // the surface turns (the seat's end, the shoulder, the bevel)
    for (let k = 0; k <= RT; k++) { const [t, f] = turn(k / RT); put(w0 + rTi * t, zt(w0 + rTi * t) - rTi * f); }
    const a0 = w0 + rTi, a1 = w1 - rTo, s = Math.min(1, (a1 - a0) / (FIXED[FIXED.length - 1] + 0.7));
    const b0 = a0 + (FIXED[FIXED.length - 1] - EDGE_R) * s, b1 = Math.max(b0 + 0.01, Math.min(PLATE, a1 - 0.05));
    for (let k = 0; k < NT; k++) {
      const even = a0 + (a1 - a0) * (k + 1) / (NT + 1);
      const placed = k < FIXED.length ? a0 + (FIXED[k] - EDGE_R) * s
        : k < FIXED.length + 8 ? b0 + (b1 - b0) * (k - FIXED.length + 1) / 8
          : b1 + (a1 - b1) * (k - FIXED.length - 7) / 7;
      const w = even + (placed - even) * mix;
      put(w, zt(w));
    }
    for (let k = RT; k >= 0; k--) { const [t, f] = turn(k / RT); put(w1 - rTo * t, zt(w1 - rTo * t) - rTo * f); }
    const zTo = zt(w1) - rTo, zBo = zb(w1) + rBo;
    for (let k = 1; k <= WALL; k++) put(w1, zTo + (zBo - zTo) * k / (WALL + 1));
    for (let k = 0; k <= RB; k++) { const [t, f] = turn(k / RB); put(w1 - rBo * t, zb(w1 - rBo * t) + rBo * f); }
    const c0 = w1 - rBo, c1 = w0 + rBi;
    for (let k = 1; k <= NB; k++) { const w = c0 + (c1 - c0) * k / (NB + 1); put(w, zb(w)); }
    for (let k = RB; k >= 0; k--) { const [t, f] = turn(k / RB); put(w0 + rBi * t, zb(w0 + rBi * t) + rBi * f); }
    const zBi = zb(w0) + rBi, zTi = zt(w0) - rTi;
    for (let k = 1; k <= WALL; k++) put(w0, zBi + (zTi - zBi) * k / (WALL + 1));
    return out;
  };

  // the right-hand arm from its end, the corner fanned about the opening's corner, then the far bar
  const right = [];
  const arm = (a, inset = 0, pole = false) => ({ i: [IN_X, a], o: [OUT_X, a], inset, pole });
  right.push(arm(-TIP_BACK, 0, true), arm(-TIP_BACK, TIP_R + 0.35));
  for (let k = 0; k <= 5; k++) { const psi = (Math.PI / 2) * k / 5; right.push(arm(-TIP_BACK + TIP_R * (1 - Math.cos(psi)), TIP_R * (1 - Math.sin(psi)))); }
  for (const a of [-0.4, 0.6, 2, 3.5, 5, 6.5, 8, 9, 9.6]) if (a > -TIP_BACK + TIP_R + 0.1 && a < BAR_IN - 0.5) right.push(arm(a));
  for (const back of [0.35, 0.2, INNER_R]) right.push(arm(BAR_IN - back));
  const FAN = 26;
  const psi1 = Math.acos((IN_X - INNER_R - (OUT_X - CORNER_R)) / CORNER_R);
  const outerCorner = resample([
    [OUT_X, BAR_IN - INNER_R], ...arc(OUT_X - CORNER_R, BAR_IN + PLATE - CORNER_R, CORNER_R, 0, psi1, 24),
  ], FAN);
  for (let k = 1; k < FAN; k++) {
    const th = (Math.PI / 2) * k / FAN;
    right.push({ i: [IN_X - INNER_R + INNER_R * Math.cos(th), BAR_IN - INNER_R + INNER_R * Math.sin(th)], o: outerCorner[k], mix: smooth(k / FAN) });
  }
  const xs = [];
  for (let k = 0; k <= 15; k++) xs.push(IN_X - INNER_R + (SEAT.half + 0.35 - (IN_X - INNER_R)) * k / 15);
  for (const dx of [0.2, 0.14, 0.08, 0.02, -0.04, -0.1, -0.16, -0.25]) xs.push(SEAT.half + dx);
  xs.push(0.7, 0.4, 0.2, 0.08);
  const bar = x => ({ i: [x, BAR_IN], o: [x, BAR_IN + outerD(x)], mix: 1 });
  const stations = [...right, ...xs.map(bar), bar(0), ...xs.slice().reverse().map(x => bar(-x)),
    ...right.slice().reverse().map(s => ({ ...s, i: [-s.i[0], s.i[1]], o: [-s.o[0], s.o[1]] }))];
  // Brushed in one pass along the strap, as the close-up shows: the grain runs along `a`. The top is mapped flat;
  // down the walls the map is sheared by the depth below the top, the way that leaves no wall with a collapsed map.
  const frame = skin(stations.map(ring), (p, out) => {
    out[0] = (p[1] - 0.6 * p[3]) / BRUSH_TILE;
    out[1] = (p[0] - 0.6 * Math.min(1, Math.max(-1, p[0] / 2)) * p[3]) / BRUSH_TILE;
  });

  // the pivot bar between the arms
  const pivot = xform(lathe([[[STRAP.barR, -IN_X - 0.4], [STRAP.barR, IN_X + 0.4]]], { segs: 40 }), { ry: Math.PI / 2 });

  // ------------------------------------------------------------------------------------------- the A
  // raised on the sloping plate, its tip towards the outer edge and its notch towards the tang
  const dLegs = A_LEGS, dTip = A_LEGS + A_LONG * Math.cos(SLOPE * DEG);
  const fall = Math.atan2(plateTop(dLegs) - plateTop(dTip), dTip - dLegs);
  const deep = A_RAISE + A_SINK;
  const logo = loose(new THREE.ExtrudeGeometry(logoShape(), { depth: deep - 2 * A_BEVEL, bevelEnabled: true, bevelThickness: A_BEVEL, bevelSize: A_BEVEL,
    bevelOffset: -A_BEVEL, bevelSegments: 1, steps: 1, curveSegments: 1 }));
  logo.translate(0, 0, A_BEVEL - A_SINK);
  // the face is very slightly domed, with the dome's own normals, so that it reflects as one polished surface
  const DOME_R = Math.hypot(A_HALF, A_LONG) * 0.62, domeAt = [0, A_LONG * 0.58];
  const lp = logo.attributes.position, face = [];
  for (let i = 0; i < lp.count; i++) {
    face.push(lp.getZ(i) > A_RAISE - 1e-4);
    if (face[i]) lp.setZ(i, A_RAISE + A_DOME * (1 - (Math.pow(lp.getX(i) - domeAt[0], 2) + Math.pow(lp.getY(i) - domeAt[1], 2)) / (DOME_R * DOME_R)));
  }
  logo.computeVertexNormals();
  const ln = logo.attributes.normal;
  for (let i = 0; i < lp.count; i++) {
    if (!face[i]) continue;
    const gx = 2 * A_DOME * (lp.getX(i) - domeAt[0]) / (DOME_R * DOME_R), gy = 2 * A_DOME * (lp.getY(i) - domeAt[1]) / (DOME_R * DOME_R), l = Math.hypot(gx, gy, 1);
    ln.setXYZ(i, gx / l, gy / l, 1 / l);
  }
  logo.applyMatrix4(new THREE.Matrix4().makeBasis(
    new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, -Math.cos(fall), Math.sin(fall)), new THREE.Vector3(0, Math.sin(fall), Math.cos(fall)),
  ).setPosition(0, BAR_IN + dTip, plateTop(dTip)));

  // --------------------------------------------------------------------------------------------- the tang
  // A flat strip. It leaves its loop round the pivot bar along the strap, turns up through the hole square to the
  // leather (narrower there, to pass the hole), comes over in a curve and lies along the seat in the far bar's crest.
  const sHole = B.tangS, hole = strap.long.centre(sHole), holeAt = local([hole.y, hole.z]);
  const holeN = [hole.ny * L.ty + hole.nz * L.tz, hole.ny * L.ny + hole.nz * L.nz];
  const reach = strap.long.thick(sHole) / 2 + 0.4;
  const enter = [holeAt[0] - reach * holeN[0], holeAt[1] - reach * holeN[1]];
  const leave = [holeAt[0] + reach * holeN[0], holeAt[1] + reach * holeN[1]];
  const LOOP_R = STRAP.barR + 0.03 + TANG_T;
  const HW = TANG_W / 2, HT = TANG_T / 2, HOLE_HW = TANG_HOLE[0] / 2, HOLE_HT = TANG_HOLE[1] / 2;
  // the seat's floor as a straight line, and the tang lying on it
  const seatDir = [Math.cos(SLOPE * DEG), -Math.sin(SLOPE * DEG)], seatN = [Math.sin(SLOPE * DEG), Math.cos(SLOPE * DEG)];
  const onSeat = d => [BAR_IN + d + seatN[0] * (HT + TANG_GAP), TOP - SEAT.depth - tanG * d + seatN[1] * (HT + TANG_GAP)];
  const S0 = onSeat(0.15), tipRun = (TANG_REACH - 0.15) / seatDir[0] - TANG_RHO;
  const line = [];
  const rise = [[(STRAP.barR + LOOP_R) / 2, 0.2], [2.4, 0.2], [enter[0] - 1.1 * holeN[0], enter[1] - 1.1 * holeN[1]], enter];
  for (let k = 0; k < 20; k++) { const t = k / 20, w = smooth(t / 0.7); line.push({ ...bezier(rise, t), hw: HW + (HOLE_HW - HW) * w, ht: HT + (HOLE_HT - HT) * w }); }
  for (let k = 0; k < 4; k++) line.push({ at: [enter[0] + (leave[0] - enter[0]) * k / 4, enter[1] + (leave[1] - enter[1]) * k / 4], dir: holeN, hw: HOLE_HW, ht: HOLE_HT });
  const over = [leave, [leave[0] + 0.8 * holeN[0], leave[1] + 0.8 * holeN[1]], [S0[0] - 2.8 * seatDir[0], S0[1] - 2.8 * seatDir[1]], S0];
  for (let k = 0; k < 44; k++) { const t = k / 44, w = smooth((t - 0.04) / 0.22); line.push({ ...bezier(over, t), hw: HOLE_HW + (HW - HOLE_HW) * w, ht: HOLE_HT + (HT - HOLE_HT) * w }); }
  for (let k = 0; k <= 3; k++) line.push({ at: [S0[0] + seatDir[0] * tipRun * k / 3, S0[1] + seatDir[1] * tipRun * k / 3], dir: seatDir, hw: HW, ht: HT });
  // the tip: its edges rounded over, then a flat end
  const end = line[line.length - 1].at;
  const tipAt = e => [end[0] + seatDir[0] * e, end[1] + seatDir[1] * e];
  for (let k = 1; k <= 5; k++) {
    const psi = (Math.PI / 2) * k / 5, cut = TANG_RHO * (1 - Math.cos(psi));
    line.push({ at: tipAt(TANG_RHO * Math.sin(psi)), dir: seatDir, hw: HW - cut, ht: HT - cut, rho: Math.max(0.01, TANG_RHO - cut) });
  }
  line.push({ at: tipAt(TANG_RHO), dir: seatDir, hw: (HW - TANG_RHO) * 0.5, ht: (HT - TANG_RHO) * 0.5, rho: 0.01 });
  line.push({ at: tipAt(TANG_RHO), dir: seatDir, hw: 0, ht: 0, rho: 0 });
  const tangRing = (st) => {
    const l = Math.hypot(st.dir[0], st.dir[1]), ta = st.dir[0] / l, to = st.dir[1] / l, out = [];
    const rho = Math.max(0, Math.min(st.rho == null ? TANG_RHO : st.rho, st.ht - 0.02, st.hw - 0.02));
    const put = (sx, sn) => {
      if (sn > 0 && st.hw > 0) sn += TANG_CROWN * (1 - Math.pow(sx / st.hw, 2)) * Math.min(1, st.ht / HT);
      out.push([sx, st.at[0] - sn * to, st.at[1] + sn * ta]);
    };
    const corner = (c, sgx, sgn) => { for (let k = 0; k <= 4; k++) { const ang = (c * 90 + 22.5 * k) * DEG; put(sgx * (st.hw - rho) + rho * Math.cos(ang), sgn * (st.ht - rho) + rho * Math.sin(ang)); } };
    corner(0, 1, 1);
    for (const f of [0.5, 0, -0.5]) put((st.hw - rho) * f, st.ht);
    corner(1, -1, 1); corner(2, -1, -1);
    for (const f of [-0.5, 0, 0.5]) put((st.hw - rho) * f, -st.ht);
    corner(3, 1, -1);
    return out;
  };
  const tang = skin(line.map(tangRing), null);
  // its loop round the pivot bar
  const loop = xform(lathe([[
    [STRAP.barR + 0.03, -HW],
    ...arc(LOOP_R - 0.25, -HW + 0.25, 0.25, -Math.PI / 2, 0, 6),
    ...arc(LOOP_R - 0.25, HW - 0.25, 0.25, 0, Math.PI / 2, 6),
    [STRAP.barR + 0.03, HW],
  ]], { segs: 48 }), { ry: Math.PI / 2 });

  // -------------------------------------------------------------------------------------------- checks
  // the frame passes the strap
  const armClear = IN_X - half;
  if (armClear < 0.05) warn(`the frame's opening (${(2 * IN_X).toFixed(2)}) is too narrow for the strap it must pass (${(2 * half).toFixed(2)})`);
  // the far bar rests on the long piece, without cutting into it
  const fp = frame.attributes.position;
  let barGap = Infinity;
  for (let i = 0; i < fp.count; i++) {
    const x = fp.getX(i), a = fp.getY(i);
    if (Math.abs(x) < half && a > BAR_IN - 0.5) barGap = Math.min(barGap, fp.getZ(i) - faceAt(a));
  }
  if (barGap < 0.03) warn(`the far bar passes ${(0.03 - barGap).toFixed(3)} too close to the long piece (gap ${barGap.toFixed(3)})`);
  if (barGap > 0.12) warn(`the far bar floats ${barGap.toFixed(2)} off the long piece`);
  // the tang's tip lies in its seat on the far bar
  const tp = tang.attributes.position, tipD = tipAt(TANG_RHO)[0] - BAR_IN;
  let tipGap = Infinity;
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i), a = tp.getY(i);
    if (a > BAR_IN + EDGE_R) tipGap = Math.min(tipGap, tp.getZ(i) - top(x, a));
  }
  if (!(tipD > 0.6 && tipD < SEAT.len - 0.1) || tipGap > 0.1 || tipGap < 0.005 || HW > SEAT.half - 0.15) {
    warn(`the tang does not rest on the far bar (its tip is ${tipD.toFixed(2)} past the bar's inner edge, ${tipGap.toFixed(3)} off the seat)`);
  }
  // the tang goes through the long piece only inside its hole
  let holeRun = 0, best = Infinity;
  for (const row of leather) { const d = Math.hypot(row.at[0] - holeAt[0], row.at[1] - holeAt[1]); if (d < best) { best = d; holeRun = row.run; } }
  let poke = -Infinity;
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i), a = tp.getY(i), o = tp.getZ(i);
    let near = leather[0], dist = Infinity;
    for (const row of leather) { const d = Math.hypot(row.at[0] - a, row.at[1] - o); if (d < dist) { dist = d; near = row; } }
    const off = (a - near.at[0]) * near.n[0] + (o - near.at[1]) * near.n[1];
    if (Math.abs(off) < near.thick / 2 + 0.02) poke = Math.max(poke, Math.hypot(near.run - holeRun, x) - STRAP.holeR);
  }
  if (poke > -0.04) warn(`the tang is ${(poke + 0.04).toFixed(2)} too large for the strap's hole (it must clear the leather by 0.04)`);
  if (LOOP_R > B.foldR) warn(`the tang's loop (r ${LOOP_R.toFixed(2)}) is larger than the strap's fold (r ${B.foldR})`);

  // ------------------------------------------------------------------------------------------- assembly
  const group = new THREE.Group();
  group.name = 'buckle';
  group.add(mesh(frame, M.brushed, 'buckle-frame'));
  group.add(mesh(logo, M.polished, 'buckle-logo'));
  group.add(mesh(merge([tang, loop].map(loose)), M.polished, 'buckle-tang'));
  group.add(mesh(pivot, M.satin, 'buckle-pivot-bar'));

  let count = 0;
  group.traverse(o => { if (o.isMesh) count += triangles(o.geometry); });
  report.buckle = {
    triangles: Math.round(count),
    opening: +(2 * IN_X).toFixed(2), width: +(2 * OUT_X).toFixed(2), length: +(TIP_BACK + BAR_IN + outerD(0)).toFixed(2),
    barInner: +BAR_IN.toFixed(2), barOuter: +(BAR_IN + outerD(0)).toFixed(2), crest: +(TOP - CREST).toFixed(2),
    armClear: +armClear.toFixed(3), barGap: +barGap.toFixed(3), tipGap: +tipGap.toFixed(3), holeClear: +(-poke).toFixed(3),
  };

  // lay it on the strap: x across, then along the strap, then outward
  const place = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, L.ty, L.tz), new THREE.Vector3(0, L.ny, L.nz));
  place.setPosition(0, B.P[0], B.P[1]);
  group.applyMatrix4(place);
  group.updateMatrixWorld(true);
  const where = new THREE.Vector3(0, farBar[0], farBar[1]).applyMatrix4(group.matrixWorld);
  if (Math.hypot(where.y - B.F[0], where.z - B.F[1]) > 1e-6) warn('the frame does not land on the strap\'s far bar');
  return { group };
}
