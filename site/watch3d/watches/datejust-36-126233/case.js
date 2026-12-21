// The polished Oystersteel case: mid-case and lugs, crown tube, the ring the crystal sits on, and the crystal.
//
// One quarter of the body is worked out as surfaces with exact normals and mirrored to the other three; only the flat
// under the crown differs between the two sides. Seen from the side the body is one closed curve, from the case top
// down the lug, round the tip and back along the underside. That curve is swept across the lug (the "sheet") and cut
// by the flank; a strip along the cut is the bright chamfer on top and a fine broken edge everywhere else.
import * as THREE from '../../vendor/three.module.js';
import { TAU, lathe, merge } from '../../kit/geo.js';
import { D, lugTop, lugUnder } from './dims.js';

const IN = D.lugGap / 2;

// --- figures read from the pictures -----------------------------------------------------------------------------
// NOT IN DIMS: the outline from above. flankX() is 0.1 too narrow along the case and 0.4 at the lug tips; this curve
// is within 0.07 of eighteen points read off _front.png between |y| 2.4 and 21.1.
const OUT_A = 0.45005, OUT_C = 8.5, OUT_B = 0.40777;
const outline = (y) => D.caseR - OUT_A * (Math.hypot(y, OUT_C) - OUT_C) + OUT_B * Math.pow(y / 21, 4);
// NOT IN DIMS: the tip's outer corner is 0.35 further in than the inner one (0.36 at 12, 0.33 at 6), not 0.9.
const TIP_BACK = 0.35, SKEW = TIP_BACK / (D.lugTipX - IN);
// NOT IN DIMS: a shallow flat for the crown to close on. No picture shows its edge, so it stays inside the crown's
// outline (|y| under 2.6), and its edge is spread so that no line shows from the side.
const CROWN_FLAT = 17.86;
// NOT IN DIMS: the round wall between the lugs, just inside the bezel's edge.
const WALL_R = 17.65;

// NOT IN DIMS: the lug from the side, read off case-side-crown-profile-5.jpg through its fitted camera (b/case/camfit2.py)
// on both right-hand lugs. The top leaves lugTop() at |y| 14.5 and rolls down in one curve like a quarter of an
// ellipse, furthest out at z -0.7; below that the tip curls in by 0.35 to a small rounded point. The underside drops
// 1.5 times as far as lugUnder().
const UNDER_DEEPER = 1.5, BULGE_Z = -0.7, CURL = 0.35;

const BOW = 0.8;                       // the flank is a shallow barrel, widest at BELLY of its height
const BELLY = 0.62;
const TURN_Y = 14.5;                   // where the lug's top leaves lugTop() and starts its roll into the tip
const TIP_CORNER = 0.12;               // round at the point of the foot
const FINE = 0.09, UNDER_EDGE = 0.08, INNER_EDGE = 0.06;   // broken edges: round the tip, underneath, inside the lugs

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];

// lugTop and lugUnder start to fall with an infinitely sharp bend, which polished steel shows as a crease. Easing
// the distance over 0.8 mm takes it out and moves the curve by 0.03 at most.
const eased = (y, from) => { const t = y - from; return from + (t + Math.hypot(t, 0.8)) / 2; };
const topAt = (e) => lugTop(Math.min(eased(e, D.lugRootY), D.lugTipY));
const underAt = (e) => UNDER_DEEPER * lugUnder(Math.min(eased(e, 13), D.lugTipY));

/** Plan width of the chamfer down the lug's outer top edge: 0.45 beside the case, gone at the tip, thin at 3 and 9. */
function chamferW(y) {
  const w = (0.15 + 0.31 * smooth(0, 9, y)) * (1 - Math.pow(clamp((y - 12) / 9.2, 0, 1), 3));
  return (w + FINE + Math.hypot(w - FINE, 0.03)) / 2;
}

/** The skew that slopes the lug's tip in plan. It fades out towards the case, where the lug's top is square to y. */
const skew = (e) => SKEW * smooth(14, 20.5, e);

/** Outer face of the flank: x at (y, z), y >= 0. flat = true on the crown's side. */
function flankAt(y, z, flat) {
  const o = outline(y), e = y + skew(y) * (o - IN), zt = topAt(e), zb = underAt(e), h = zt - zb;
  const q = (z - zb) / h - BELLY;
  const x = o - BOW * (h / D.caseTop) * q * q;
  if (!flat) return x;
  const d = x - CROWN_FLAT;
  return CROWN_FLAT + (d - Math.hypot(d, 0.05)) / 2;
}

function flankNormal(y, z, flat) {
  const h = 1e-3;
  const fy = (flankAt(y + h, z, flat) - flankAt(Math.abs(y - h), z, flat)) / (2 * h);
  const fz = (flankAt(y, z + h, flat) - flankAt(y, z - h, flat)) / (2 * h);
  return unit([1, -fy, -fz]);
}

/** Normal of the sheet at x on the line through the side view's point s. */
function sheetNormal(s, x) {
  const dk = (skew(s.e + 1e-3) - skew(s.e - 1e-3)) / 2e-3;
  return unit([s.ne * skew(s.e), s.ne, s.nz * (1 - dk * (x - IN))]);
}

/** The point of the flank on the line of the sheet that crosses x = IN at (e, z). */
function onFlank(e, z, flat) {
  const k = skew(e);
  let x = 13;
  for (let i = 0; i < 9; i++) x = flankAt(Math.max(0, e - k * (x - IN)), z, flat);
  return [x, Math.max(0, e - k * (x - IN)), z];
}

// --- the side view ------------------------------------------------------------------------------------------------
/** The curve in two halves of equal length that meet at the foot of the tip: points { e, z, ne, nz, top }. */
function sideCurve(ys) {
  const at = (e, z, dx, dz, top) => { const l = Math.hypot(dx, dz) || 1; return { e, z, ne: -dz / l, nz: dx / l, top }; };
  const slope = (f, e) => (f(e + 1e-3) - f(e - 1e-3)) / 2e-3;
  const bez = (p, t) => {
    const u = 1 - t, b = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t], d = [3 * u * u, 6 * u * t, 3 * t * t];
    const f = (i) => b[0] * p[0][i] + b[1] * p[1][i] + b[2] * p[2][i] + b[3] * p[3][i];
    const g = (i) => d[0] * (p[1][i] - p[0][i]) + d[1] * (p[2][i] - p[1][i]) + d[2] * (p[3][i] - p[2][i]);
    return [f(0), f(1), g(0), g(1)];
  };
  const Y = D.lugTipY, m = slope(topAt, TURN_Y), zt = topAt(TURN_Y);
  const roll = [[TURN_Y, zt], [TURN_Y + 3.4, zt + 3.4 * m], [Y, BULGE_Z + 3.8], [Y, BULGE_Z]];
  // The point of the foot, the way up the tip face from it, and the round that joins it to the underside.
  const foot = [Y - CURL, underAt(Y - CURL)], up = [0.48, 0.877], y1 = foot[0] - TIP_CORNER;
  const above = (d) => [foot[0] + up[0] * d, foot[1] + up[1] * d];
  const curl = [[Y, BULGE_Z], [Y, BULGE_Z - 0.35], above(TIP_CORNER + 0.3), above(TIP_CORNER)];
  const corner = [above(TIP_CORNER), above(TIP_CORNER * 0.45), [foot[0] - TIP_CORNER * 0.45, underAt(foot[0] - TIP_CORNER * 0.45)], [y1, underAt(y1)]];
  const NR = 44, NK = 8, NC = 6;
  const A = ys.map(e => at(e, topAt(e), 1, slope(topAt, e), true));
  const B = ys.map(e => at(e, underAt(e), -1, -slope(underAt, e), false));
  for (let i = 1; i <= NR + NK; i++) {
    A.push(at(...(i <= NR ? bez(roll, i / NR) : bez(curl, (i - NR) / NK)), true));
    const e = TURN_Y + (y1 - TURN_Y) * i / (NR + NK);
    B.push(at(e, underAt(e), -1, -slope(underAt, e), false));
  }
  for (let i = 1; i <= NC / 2; i++) { A.push(at(...bez(corner, i / NC), true)); B.push(at(...bez(corner, 1 - i / NC), false)); }
  return [A, B];
}

// --- meshes from rows of points with their normals ------------------------------------------------------------------
/** Rows of { p, n } to a mesh, mirrored to the quarter (sx, sy). Each triangle is wound to agree with its normals. */
function skin(rows, sx = 1, sy = 1) {
  const nj = rows[0].length, P = [], N = [], idx = [];
  for (const row of rows) for (const { p, n } of row) { P.push(sx * p[0], sy * p[1], p[2]); N.push(sx * n[0], sy * n[1], n[2]); }
  const v = (A, i) => [A[3 * i], A[3 * i + 1], A[3 * i + 2]];
  const tri = (a, b, c) => {
    const p = v(P, a), q = v(P, b), r = v(P, c);
    const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], w = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
    const f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (Math.hypot(...f) < 1e-9) return;
    let s = 0;
    for (const k of [a, b, c]) { const n = v(N, k); s += f[0] * n[0] + f[1] * n[1] + f[2] * n[2]; }
    if (s >= 0) idx.push(a, b, c); else idx.push(a, c, b);
  };
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < nj; j++) {
    const a = i * nj + j, b = a + nj;
    tri(a, b, b + 1); tri(a, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(P.length / 3 * 2).fill(0), 2));
  g.setIndex(idx);
  return g;
}

/** A flat strip from the line `a` to the line `b`, its first and last `soft` mm turned into the faces it joins. */
function bevel(a, b, softA, softB) {
  const rows = [[], [], [], []];
  for (let i = 0; i < a.length; i++) {
    const p = a[i].p, q = b[i].p, i0 = Math.max(0, i - 1), i1 = Math.min(a.length - 1, i + 1);
    const t = [0, 1, 2].map(k => a[i1].p[k] + b[i1].p[k] - a[i0].p[k] - b[i0].p[k]), w = [0, 1, 2].map(k => q[k] - p[k]);
    let n = unit([t[1] * w[2] - t[2] * w[1], t[2] * w[0] - t[0] * w[2], t[0] * w[1] - t[1] * w[0]]);
    const m = unit([0, 1, 2].map(k => a[i].n[k] + b[i].n[k]));
    if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) n = n.map(c => -c);
    const l = Math.hypot(...w) || 1;
    rows[0].push(a[i]);
    rows[1].push({ p: mix(p, q, Math.min(0.35, softA / l)), n });
    rows[2].push({ p: mix(p, q, 1 - Math.min(0.35, softB / l)), n });
    rows[3].push(b[i]);
  }
  return rows;
}

/** The quarter of the body at x > 0, y > 0 (flat = the crown's side), as rows for skin(). */
function quarter(flat) {
  const ys = [];
  for (let y = 0; y < TURN_Y - 0.1; y += 0.2) ys.push(y);
  ys.push(TURN_Y);
  const halves = sideCurve(ys);
  const edge = (s) => {   // where the side curve meets the flank: the broken edge's foot on the flank, its head on the sheet
    const w = s.top ? chamferW(onFlank(s.e, s.z, flat)[1]) : UNDER_EDGE, deep = s.top ? w * (1 + 0.2 * smooth(FINE, 0.3, w)) : w;
    const k = skew(s.e);
    const low = onFlank(s.e - s.ne * deep, s.z - s.nz * deep, flat), x = onFlank(s.e, s.z, flat)[0] - w;
    return { a: { p: low, n: flankNormal(low[1], low[2], flat) }, b: { p: [x, Math.max(0, s.e - k * (x - IN)), s.z], n: sheetNormal(s, x) } };
  };
  const [A, B] = halves.map(h => h.map(edge));
  const out = [];

  const NZ = 18;
  out.push(Array.from({ length: NZ + 1 }, (_, i) => A.map((a, j) => {
    const p = a.a.p, q = B[j].a.p, t = i / NZ, y = p[1] + (q[1] - p[1]) * t, z = p[2] + (q[2] - p[2]) * t;
    return i === 0 ? a.a : i === NZ ? B[j].a : { p: [flankAt(y, z, flat), y, z], n: flankNormal(y, z, flat) };
  })));

  // Once round: down the top, round the tip and back along the underside.
  const loop = [...halves[0], ...halves[1].slice(0, -1).reverse()], E = [...A, ...B.slice(0, -1).reverse()];
  out.push(bevel(E.map(e => e.a), E.map(e => e.b), 0.03, 0.05));

  const holeR = D.caseHoleR + 0.1, root = Math.sqrt(holeR * holeR - IN * IN);   // where the opening's edge crosses x = IN
  const inner = loop.map((s, i) => {
    const x = s.e < root ? Math.sqrt(holeR * holeR - s.e * s.e) : IN + INNER_EDGE;
    return { p: [x, s.e - skew(s.e) * (x - IN), s.z], n: sheetNormal(s, x) };
  });
  const NX = 3;
  out.push(Array.from({ length: NX + 1 }, (_, i) => loop.map((s, j) => {
    const p = mix(inner[j].p, E[j].b.p, i / NX);
    return { p, n: sheetNormal(s, p[0]) };
  })));

  // The lug's inner face, flat at x = IN, from inside the round wall to the tip.
  const from = ys.findIndex(y => y > root + 0.2), face = [-1, 0, 0];
  const drop = (s) => ({ p: [IN, s.e - s.ne * INNER_EDGE, s.z - s.nz * INNER_EDGE], n: face });
  const lugLoop = loop.slice(from, loop.length - from), lugInner = inner.slice(from, inner.length - from);
  out.push(bevel(lugLoop.map(drop), lugInner, 0.015, 0.015));
  out.push([halves[0].slice(from).map(drop), halves[1].slice(from).map(drop)]);
  return out;
}

// --- the round parts --------------------------------------------------------------------------------------------------
/** The round wall between the lugs with the case top and underside behind it, and the ring that holds the crystal. */
function rings() {
  const R = WALL_R, H = D.caseHoleR, z1 = D.caseTop - 0.02, out = [];
  for (const mid of [TAU / 4, 3 * TAU / 4]) out.push(lathe([
    [[H + 0.6, 0.02], [R - 0.08, 0.02]],
    [[R - 0.08, 0.02], [R, 0.1]],
    [[R, 0.1], [R, z1 - 0.06]],
    [[R, z1 - 0.06], [R - 0.06, z1]],
    [[R - 0.06, z1], [H + 0.05, z1]],
  ], { segs: 90, phi0: mid - TAU / 9, phiLen: TAU * 2 / 9 }));
  const S = D.seatR0, Z = D.seatZ, wide = D.bezelInnerR + 0.15;
  out.push(lathe([
    [[H, 0.02], [D.backR - 0.2, 0.02]],
    [[H + 0.3, z1 - 0.1], [H + 0.3, Z - 0.02]],                 // shuts the slit under the bezel
    [[wide, Z], [S + 0.05, Z]],
    [[S + 0.05, Z], [S, Z - 0.05]],
    [[S, Z - 0.05], [S, Z - 0.25]],
    [[S, Z - 0.25], [H, Z - 0.25]],
    [[H, Z - 0.25], [H, 0.02]],
  ], { segs: 200 }));
  return out;
}

/** The steel collar the crown screws down on: fine teeth round it, from inside the flank into the crown. */
function crownTube() {
  const TEETH = 60, r1 = D.crownTubeR, r0 = r1 - 0.12, x0 = CROWN_FLAT - 0.08, x1 = D.crownX0 + 0.08, out = [];
  for (let i = 0; i < 2 * TEETH; i++) {
    const a = TAU * i / (2 * TEETH), b = TAU * (i + 1) / (2 * TEETH), ra = i % 2 ? r1 : r0, rb = i % 2 ? r0 : r1;
    const p = [ra * Math.cos(a), D.crownZ + ra * Math.sin(a)], q = [rb * Math.cos(b), D.crownZ + rb * Math.sin(b)];
    const n = unit([0, q[1] - p[1], p[0] - q[0]]);
    out.push(skin([[{ p: [x0, ...p], n }, { p: [x1, ...p], n }], [{ p: [x0, ...q], n }, { p: [x1, ...q], n }]]));
  }
  return out;
}

// --- the crystal ----------------------------------------------------------------------------------------------------
/**
 * The body of the sapphire's edge. The reflecting shells only add light, so the edge would vanish against a bright
 * page; this lays a thin grey over what is behind it, more where it is seen aslant. The colour is not tone mapped.
 */
function glassBody(floor, gain) {
  return new THREE.ShaderMaterial({
    name: 'crystal edge',
    uniforms: { tint: { value: new THREE.Color(0x8a959c) }, floor: { value: floor }, gain: { value: gain } },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 tint; uniform float floor; uniform float gain; varying vec3 vN; varying vec3 vV;
      void main() {
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        gl_FragColor = vec4(tint, floor + gain * f * f);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  });
}

/** Flat sapphire with a chamfered edge. The lens (lens.js) draws after it, at render order 5. */
function crystal(M) {
  const R = D.glassR, c = D.glassChamfer, T = D.glassTop, U = D.glassUnder;
  // Copies: lens.js uses the kit's own crystal materials. The kit's strength lays a bright panel over a tipped dial.
  const face = M.crystal.clone(), inner = M.crystalInner.clone();
  for (const [m, k] of [[face, 0.012], [inner, 0.006]]) {
    m.specularIntensity = k;
    m.specularColor?.setRGB(1.15, 1.34, 1.6);
  }
  const shell = lathe([
    [[R, U], [R, T - c]],
    [[R, T - c], [R - c, T]],
    [[R - c, T], [R - c - 0.2, T], [0.2, T], [0, T]],
  ], { segs: 200 });
  const under = lathe([[[0, U], [0.2, U], [R - 0.25, U], [R - 0.05, U]]], { segs: 160 });
  const edge = lathe([
    [[R - 0.03, U + 0.05], [R - 0.03, T - c - 0.01]],
  ], { segs: 200 });
  // The chamfer is a light grey ring in the front picture (about 235 of 255). Lit, so that it goes dark at night.
  const ring = lathe([[[R - 0.03, T - c - 0.01], [R - c - 0.01, T - 0.03]]], { segs: 200 });
  const pale = new THREE.MeshStandardMaterial({ name: 'crystal chamfer', color: 0xe4eaec, roughness: 0.45, metalness: 0,
    transparent: true, opacity: 0.5, depthWrite: false });
  return [
    part(edge, glassBody(0.2, 0.3), 'crystal edge', 2),
    part(ring, pale, 'crystal chamfer', 2),
    part(under, inner, 'crystal underside', 3),
    part(shell, face, 'crystal', 4),
  ];
}

function part(geo, material, name, glassOrder = 0) {
  const m = new THREE.Mesh(geo, material);
  m.name = name;
  m.castShadow = m.receiveShadow = !glassOrder;
  m.renderOrder = glassOrder;
  return m;
}

export function buildCase({ M, report }) {
  const warn = (text) => (report.warnings ||= []).push(`case: ${text}`);
  const plain = quarter(false), crowned = quarter(true);
  const geos = [...rings(), ...crownTube()];
  for (const sy of [1, -1]) {
    geos.push(...plain.map(rows => skin(rows, -1, sy)), ...crowned.map(rows => skin(rows, 1, sy)));
  }
  const steel = merge(geos);
  for (const key of ['position', 'normal']) {
    if (steel.attributes[key].array.some(v => !Number.isFinite(v))) warn(`the steel has a ${key} that is not a number`);
  }
  steel.computeBoundingBox();
  const { min, max } = steel.boundingBox;
  if (Math.abs(max.y - D.lugTipY) > 0.03 || Math.abs(min.y + D.lugTipY) > 0.03) warn(`lug to lug is ${(max.y - min.y).toFixed(2)}, not ${2 * D.lugTipY}`);
  if (Math.abs(min.x + D.caseR) > 0.03) warn(`the case reaches x ${min.x.toFixed(2)}, not ${-D.caseR}`);
  const tip = outline(D.lugTipY - TIP_BACK);
  if (Math.abs(tip - D.lugTipX) > 0.1) warn(`the lug tip's outer corner is at x ${tip.toFixed(2)}, not ${D.lugTipX}`);
  if (WALL_R > D.bezelR) warn('the wall between the lugs stands out past the bezel');

  const group = new THREE.Group();
  group.name = 'case';
  group.add(part(steel, M.polished, 'case'), ...crystal(M));
  return { group };
}
