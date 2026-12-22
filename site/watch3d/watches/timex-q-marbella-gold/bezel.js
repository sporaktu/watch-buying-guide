// Everything above the case outside the dial: the round gold bezel with its circular-brushed flat top, the polished bevel
// with four flat facets cut in it, the plain upright skirt underneath, the four round bolts in their recesses, and the flat
// mineral crystal. The bezel is one closed ring of its own: the case only carries it. Sizes come from dims.js.
//
// A facet is a flat triangle: two corners on the foot of the bevel, one near its top. Between the two lower corners the
// foot itself is straight (bezelFoot in dims.js), so the skirt under a facet is flat as well.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, DEG, TAU, lathe, merge } from '../../kit/geo.js';
import { D, bezelFoot } from './dims.js';

const EDGE = 0.07;            // [E] the softened edges: they carry the bright line round the bezel
const HOLE_DEEP = 0.5;        // [E] depth of a bolt's recess
const HOLE_EDGE = 0.07;       // [R] its rim is broken
const BOLT_CUT = 0.13, BOLT_CUT_DEEP = 0.11;   // [R] the cut edge of a bolt
const BOLT_ANGLES = [30, 150, 210, 330];
const PATCH = 7.2;            // degrees each side of a bolt that are gridded round its recess
const GLASS_BEVEL = 0.12;     // [E]
const GLASS_REFLECT = 0.05;   // [E] the shell only adds light, so the dial keeps its tone through it
const STEP = 1.2;             // degrees between columns, fine enough that the outline is round at full screen

/** Every angle the ring is cut at (degrees): even steps, with the corners of the facets hit exactly. */
const ANGLES = (() => {
  const all = [];
  for (const base of [0, 180]) for (const [a, m] of [[D.facetA0, 1], [D.facetApex, 1], [D.facetA1, 1], [D.facetA0, -1], [D.facetApex, -1], [D.facetA1, -1]]) all.push((base + m * a + 360) % 360);
  all.sort((a, b) => a - b);
  const out = [];
  all.forEach((a, i) => {
    const b = i + 1 < all.length ? all[i + 1] : all[0] + 360, n = Math.max(2, Math.ceil((b - a) / STEP));
    for (let k = 0; k < n; k++) out.push(a + (b - a) * k / n);
  });
  return out;
})();

const at = (a, r, z) => [r * Math.cos(a * DEG), r * Math.sin(a * DEG), z];
const mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
const quarter = (a) => { const q = ((a % 180) + 180) % 180; return q > 90 ? 180 - q : q; };
const inFacet = (a) => { const q = quarter(a); return q > D.facetA0 + 1e-6 && q < D.facetA1 - 1e-6; };

const TOP_R = D.bezelTopR + EDGE * 0.7, TOP_Z = D.bezelTop - EDGE;          // upper edge of the bevel, under its softened edge
const FOOT_Z = D.bezelSkirtZ + EDGE * 0.6;                                   // and its lower one
const bevelR = (z) => D.bezelR + (TOP_R - D.bezelR) * (z - FOOT_Z) / (TOP_Z - FOOT_Z);
const APEX_Z = FOOT_Z + (TOP_Z - FOOT_Z) * (D.bezelR - D.facetApexR) / (D.bezelR - TOP_R);

/** Lower edge of the bevel's cone at angle a: its foot, or the upper edge of the facet there, a straight line in space. */
function coneFoot(a) {
  if (!inFacet(a)) return at(a, D.bezelR, FOOT_Z);
  const q = quarter(a), side = q < D.facetApex ? D.facetA0 : D.facetA1;
  const P = at(side, D.bezelR, FOOT_Z), Q = at(D.facetApex, D.facetApexR, APEX_Z), c = Math.cos(q * DEG), s = Math.sin(q * DEG);
  const t = (P[1] * c - P[0] * s) / ((P[1] - Q[1]) * c - (P[0] - Q[0]) * s), p = mix(P, Q, t);      // where the line crosses this heading
  return at(a, Math.hypot(p[0], p[1]), p[2]);
}

/** Collects triangles with their own normals, so flat faces stay flat and round ones stay round. */
function builder() {
  const P = [], N = [], U = [], C = [];
  const push = (p, n, uv, c) => { P.push(...p); N.push(...n); U.push(...uv); C.push(c, c, c); };
  return {
    /** A strip between two rings of points [point, normal, uv, grey], one pair per column. */
    strip(lo, hi) {
      for (let i = 0; i + 1 < lo.length; i++) for (const v of [lo[i], lo[i + 1], hi[i + 1], lo[i], hi[i + 1], hi[i]]) push(v[0], v[1], v[2] || [0, 0], v[3] ?? 1);
    },
    flat(p, q, r) {
      const u = q.map((v, i) => v - p[i]), v = r.map((w, i) => w - p[i]);
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1;
      for (const w of [p, q, r]) push(w, n.map((x) => x / l), [w[0] / BRUSH_TILE, w[1] / BRUSH_TILE], 1);
    },
    geo(colour) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      if (colour) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      return g;
    },
  };
}

/** The polished outside: skirt, bevel, facets, and the two softened edges. */
function outside() {
  const b = builder(), col = [...ANGLES, ANGLES[0] + 360];
  const slope = Math.atan2(TOP_Z - FOOT_Z, D.bezelR - TOP_R), cr = Math.sin(slope), cz = Math.cos(slope);   // outward normal of the cone
  const radial = (a, r, z) => { const l = Math.hypot(r, z); return [r / l * Math.cos(a * DEG), r / l * Math.sin(a * DEG), z / l]; };
  // the skirt faces straight out, square to the chord where the foot is straight
  const face = (a, z, side) => {
    if (!inFacet(a + side * 1e-3)) return radial(a, 1, z);
    const q = ((a % 360) + 360) % 360, m = (D.facetA0 + D.facetA1) / 2, mids = [m, 180 - m, 180 + m, 360 - m];
    return radial(mids.reduce((p, c) => (Math.abs(c - q) < Math.abs(p - q) ? c : p)), 1, z);
  };
  for (let i = 0; i + 1 < col.length; i++) {
    const a = col[i], c = col[i + 1], pair = (f) => [f(a, 1), f(c, -1)];
    const r = (x) => bezelFoot(x), low = D.bezelZ0 + 0.05;
    b.strip(pair((x, s) => [at(x, r(x) - 0.05, D.bezelZ0), face(x, -1, s)]), pair((x, s) => [at(x, r(x), low), face(x, -0.3, s)]));
    b.strip(pair((x, s) => [at(x, r(x), low), face(x, 0, s)]), pair((x, s) => [at(x, r(x), D.bezelSkirtZ - EDGE * 0.4), face(x, 0, s)]));
    b.strip(pair((x, s) => [at(x, r(x), D.bezelSkirtZ - EDGE * 0.4), face(x, 0, s)]), pair((x, s) => [at(x, r(x), FOOT_Z), face(x, 0.55, s)]));
    b.strip(pair((x) => [coneFoot(x), radial(x, cr, cz)]), pair((x) => [at(x, TOP_R, TOP_Z), radial(x, cr, cz)]));
    // the softened edge between bevel and top, in three steps
    let was = [TOP_R, TOP_Z, cr, cz];
    for (let k = 1; k <= 3; k++) {
      const t = k / 3, s = [TOP_R + (D.bezelTopR - EDGE * 0.4 - TOP_R) * t, TOP_Z + EDGE * Math.sin(t * Math.PI / 2), cr * (1 - t), cz + (1 - cz) * t];
      const p = was; b.strip(pair((x) => [at(x, p[0], p[1]), radial(x, p[2], p[3])]), pair((x) => [at(x, s[0], s[1]), radial(x, s[2], s[3])]));
      was = s;
    }
  }
  const cuts = builder();
  for (let i = 0; i + 1 < col.length; i++) {        // each facet: the flat between its straight foot and its two upper edges
    const a = col[i], c = col[i + 1];
    if (!inFacet((a + c) / 2)) continue;
    const p = at(a, bezelFoot(a), FOOT_Z), q = at(c, bezelFoot(c), FOOT_Z), P = coneFoot(a), R = coneFoot(c);
    if (quarter(a) !== D.facetA0 && quarter(a) !== D.facetA1 && inFacet(a)) cuts.flat(p, q, P);
    if (inFacet(c)) cuts.flat(q, R, inFacet(a) ? P : p);
  }
  return { ring: b.geo(false), facets: cuts.geo(false) };
}

const TOP_IN = D.bezelR0 + EDGE, TOP_OUT = D.bezelTopR - EDGE * 0.4;
const REPS = Math.round(TAU * D.boltR / BRUSH_TILE);
const topUV = (a, r) => [a / 360 * REPS, r / BRUSH_TILE];

/** The flat top with four round openings, brushed in circles about the dial. */
function top() {
  const b = builder(), up = [0, 0, 1], v = (a, r, grey = 1) => [at(a, r, D.bezelTop), up, topUV(a, r), grey];
  const R = D.boltHoleR + HOLE_EDGE;
  for (let i = 0; i < 4; i++) {
    const c = BOLT_ANGLES[i], next = i < 3 ? BOLT_ANGLES[i + 1] : BOLT_ANGLES[0] + 360;
    const a0 = c + PATCH, a1 = next - PATCH, n = Math.ceil((a1 - a0) / STEP), line = (r) => Array.from({ length: n + 1 }, (_, k) => v(a0 + (a1 - a0) * k / n, r));
    b.strip(line(TOP_OUT), line(TOP_IN));
    // round the opening: from its rim out to the edge of the patch, along rays from the bolt's centre
    const w = PATCH * DEG * D.boltR, out = TOP_OUT - D.boltR, inn = TOP_IN - D.boltR, rings = 5, P = [];
    const rays = Array.from({ length: 73 }, (_, j) => TAU * j / 72);                       // and one into each corner of the patch
    rays.push(...[[out, w], [inn, w], [inn, -w], [out, -w]].map(([p, q]) => (Math.atan2(q, p) + TAU) % TAU)); rays.sort((p, q) => p - q);
    for (const t of rays) {
      const x = D.boltR + R * Math.cos(t), y = R * Math.sin(t);
      const ra = Math.atan2(y, x) / DEG, rr = Math.hypot(x, y);
      const dx = Math.cos(t), dy = Math.sin(t);
      const reach = Math.min(dx > 1e-9 ? out / dx : dx < -1e-9 ? inn / dx : 1e9, Math.abs(dy) > 1e-9 ? w / Math.abs(dy) : 1e9);
      const oa = dy * reach / D.boltR / DEG, or = D.boltR + dx * reach;
      P.push(Array.from({ length: rings + 1 }, (_, k) => { const f = k / rings; return v(c + ra + (oa - ra) * f, rr + (or - rr) * f, k === 0 ? 0.8 : 1); }));
    }
    for (let k = 0; k < rings; k++) b.strip(P.map((p) => p[k]).reverse(), P.map((p) => p[k + 1]).reverse());
  }
  // The grain's direction is given, not left to the shader: worked out per triangle it jumps from one to the next, and the
  // brushing showed a spoke at every seam between them.
  const g = b.geo(true), P = g.attributes.position, T = new Float32Array(P.count * 4);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), l = Math.hypot(x, y); T.set([-y / l, x / l, 0, -1], i * 4); }
  g.setAttribute('tangent', new THREE.BufferAttribute(T, 4));
  return g;
}

/** The inner edge and the wall down to the ring round the dial. */
const inside = () => lathe([
  [[TOP_IN, D.bezelTop], [D.bezelR0 + EDGE * 0.3, D.bezelTop - EDGE * 0.3], [D.bezelR0, D.bezelTop - EDGE]],
  [[D.bezelR0, D.bezelTop - EDGE], [D.bezelR0, D.ringZ1 - 0.1]],
], { segs: 240 });

/** One recess and its bolt about the origin, top at z = 0: { hole, well, bolt }. */
function boltParts() {
  const R = D.boltHoleR, r = D.boltHeadR;
  return {
    rim: lathe([[[R + HOLE_EDGE, 0], [R + HOLE_EDGE * 0.3, -HOLE_EDGE * 0.3], [R, -HOLE_EDGE]]], { segs: 72 }),
    well: lathe([[[R, -HOLE_EDGE], [R, -HOLE_DEEP]], [[R, -HOLE_DEEP], [r - 0.05, -HOLE_DEEP]]], { segs: 64 }),
    bolt: lathe([
      [[r, -HOLE_DEEP], [r, -BOLT_CUT_DEEP]],
      [[r, -BOLT_CUT_DEEP], [r - BOLT_CUT, -0.005]],
      [[r - BOLT_CUT, -0.005], [0, -0.005]],
    ], { segs: 72 }),
  };
}

function part(geo, mat, name, cast = false, receive = true) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

/** A flat mineral crystal with a small cut edge, standing 0.65 above the bezel. Every mesh name starts with 'crystal'. */
function crystal(M) {
  const R = D.glassR, z = D.glassTop, b = GLASS_BEVEL, g = new THREE.Group();
  g.name = 'crystal';
  M.crystal.specularIntensity = GLASS_REFLECT;
  M.crystalInner.specularIntensity = GLASS_REFLECT * 0.3;
  const shell = lathe([
    [[R, D.glassUnder], [R, z - b]],
    [[R, z - b], [R - b, z]],
    [[R - b, z], [R * 0.7, z], [R * 0.35, z], [0, z]],
  ], { segs: 180 });
  const under = lathe([[[0, D.glassUnder], [6, D.glassUnder], [R - 0.05, D.glassUnder]]], { segs: 120 });
  // The shells only add light, so against a pale page the edge would vanish: a faint grey body, on the edge alone.
  const body = new THREE.MeshStandardMaterial({ color: 0x8a9088, roughness: 0.4, transparent: true, opacity: 0.22, depthWrite: false });
  const edge = lathe([[[R - 0.02, D.bezelTop - 0.2], [R - 0.02, z - b]], [[R - 0.02, z - b], [R - b, z - 0.02]]], { segs: 180 });
  const a = part(shell, M.crystal, 'crystal', false, false), u = part(under, M.crystalInner, 'crystal underside', false, false), e = part(edge, body, 'crystal edge', false, false);
  a.renderOrder = 20; u.renderOrder = 19; e.renderOrder = 18;
  g.add(a, u, e);
  return g;
}

const LIP_R0 = 12.86, LIP_R1 = 13.17, LIP_Z = 6.56;   // [R] the pale gold lip the glass sits on, a fine dark line outside it (w1.png)

export async function buildBezel({ M, report, gold }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  const { ring, facets } = outside(), shade = gold.polished.clone(), seal = M.gasket.clone(), bolt = boltParts();
  seal.color.set('#6a5530');      // the line round the glass is dark brown in w1.png, (132, 111, 71) at its darkest [R]
  shade.color.multiplyScalar(0.3); shade.emissiveIntensity *= 0.4;      // the bottom of a recess is dark in every picture [R]
  group.add(
    part(ring, gold.polished, 'bezel bevel and skirt', true), part(facets, gold.polished, 'bezel facets', true),
    part(top(), gold.brushed, 'bezel top', true), part(inside(), gold.polished, 'bezel inner wall'),
    part(lathe([[[14.5, D.bezelZ0], [D.bezelR - 0.05, D.bezelZ0]]], { segs: 160 }), M.dark, 'bezel underside'),
    part(lathe([[[D.bezelR0 + 0.03, D.bezelTop - 0.32], [LIP_R1 - 0.03, D.bezelTop - 0.32]]], { segs: 160 }), seal, 'gasket'),
    part(lathe([[[LIP_R1, LIP_Z], [LIP_R0, LIP_Z - 0.2]], [[LIP_R0, LIP_Z - 0.2], [LIP_R0, LIP_Z - 0.32]]], { segs: 200 }), gold.polished, 'glass seat'));
  const at4 = (geo, mat, name, cast) => part(merge(BOLT_ANGLES.map((a) => geo.clone().translate(...at(a, D.boltR, D.bezelTop)))), mat, name, cast);
  group.add(at4(bolt.rim, gold.polished, 'bolt rims'), at4(bolt.well, shade, 'bolt recesses'), at4(bolt.bolt, gold.polished, 'bolts', true), crystal(M));
  if (report) {
    const P = ring.attributes.position;
    let widest = 0, high = -Infinity;
    for (let i = 0; i < P.count; i++) { widest = Math.max(widest, Math.hypot(P.getX(i), P.getY(i))); high = Math.max(high, P.getZ(i)); }
    report.bezel = { widest: +widest.toFixed(3), top: +high.toFixed(3) };
    if (Math.abs(widest - D.bezelR) > 0.01) report.warnings.push(`bezel: widest at r ${widest.toFixed(3)}, not ${D.bezelR}`);
    if (Math.abs(high - D.bezelTop) > 0.01) report.warnings.push(`bezel: its top is at z ${high.toFixed(3)}, not ${D.bezelTop}`);
  }
  return { group };
}
