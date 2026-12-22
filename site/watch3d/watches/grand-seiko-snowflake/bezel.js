// The Snowflake's bezel, its crystal and the polished ring between crystal and dial.
//
// The bezel is one turned section: a steep straight cone, a tight round, a narrow flat top and a short wall down to the
// crystal's dark seat. Its foot hangs 0.15 over the brushed case top, which draws the thin black line round it. The cone
// is dead straight in section, so it mirrors in one clean band. The crystal is domed inside and out and only adds its
// reflections to what lies under it.
import * as THREE from '../../vendor/three.module.js';
import { TAU, gridGeo, lathe, arc, merge } from '../../kit/geo.js';
import { D, glassOuter, glassInner } from './dims.js';

// Roundings: estimates by eye on side-wornandwound-1 and side-crown-wornandwound-2, where each is a thin bright line.
const FOOT_ROUND = 0.05, TOP_ROUND = 0.09, LIP_ROUND = 0.04;
const SEAT_Z = 8.2;           // [E] the dark seat between crystal and bezel, 0.55 under the bezel's top
const UNDER_R = 18.6;         // the underside runs in to here, past the case's recess wall (18.85), which closes the slit
const GLASS_BEVEL = 0.09;     // [E] polished edge of the crystal
const INNER_GLASS_R = 16.2;   // the crystal's underside is drawn to here: further out it would cut the inner ring's top
// NOT IN DIMS: the head picture and lugs-wornandwound-1 show a grey ring between the inner ring and the bezel's hairline.
const SHELF_R = 16.86, SHELF_Z = D.rehautZ1 + 0.03;
const STEP_R = 16.03, STEP_Z = 6.75;   // [E] the faint step in the inner ring, about halfway up
const SEGS = 256;
// How much the crystal gives back, set by eye so that the snow keeps its white: the kit's 0.2 lays a grey veil on it.
// Strength of the crystal's reflections. blur softens the edge of a window a little; more than this spreads a lamp into a
// white haze over the dial, and more strength washes out the markers seen from below.
const GLASS = { outer: 0.02, inner: 0.008, blur: 0.04 };

function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

/**
 * Turn a closed or open section about Z. pts: [r, z, round?] going anticlockwise (r right, z up); each corner is rounded
 * by its own radius, and every point carries the section's true normal, so flats stay flat right up to their roundings.
 */
function turned(pts, segs = SEGS) {
  const rows = [], way = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  pts.forEach((p, i) => {
    const d0 = i ? way(pts[i - 1], p) : null, d1 = i + 1 < pts.length ? way(p, pts[i + 1]) : null, r = p[2] || 0;
    if (!d0 || !d1) { const d = d0 || d1; rows.push([p[0], p[1], d[1], -d[0]]); return; }
    const turn = Math.atan2(d0[0] * d1[1] - d0[1] * d1[0], d0[0] * d1[0] + d0[1] * d1[1]);
    if (!r) { rows.push([p[0], p[1], d0[1], -d0[0]], [p[0], p[1], d1[1], -d1[0]]); return; }
    const reach = r * Math.tan(Math.abs(turn) / 2), n = Math.max(3, Math.ceil(Math.abs(turn) / 0.2)), s = Math.sign(turn);
    const a = [p[0] - d0[0] * reach, p[1] - d0[1] * reach], c = [a[0] - d0[1] * r * s, a[1] + d0[0] * r * s], a0 = Math.atan2(d0[1], d0[0]);
    for (let k = 0; k <= n; k++) { const t = a0 + turn * k / n; rows.push([c[0] + Math.sin(t) * r * s, c[1] - Math.cos(t) * r * s, Math.sin(t), -Math.cos(t)]); }
  });
  const g = gridGeo(rows.length, segs, (i, j, o) => { const t = TAU * j / segs; o[0] = rows[i][0] * Math.cos(t); o[1] = rows[i][0] * Math.sin(t); o[2] = rows[i][1]; },
    (i, j, o) => { o[0] = j / segs; o[1] = i / (rows.length - 1); }, { closedJ: true, flip: true });
  const N = g.attributes.normal;
  for (let i = 0; i < rows.length; i++) for (let j = 0; j <= segs; j++) { const t = TAU * j / segs; N.setXYZ(i * (segs + 1) + j, rows[i][2] * Math.cos(t), rows[i][2] * Math.sin(t), rows[i][3]); }
  return g;
}

/** A dome of the crystal: height z(r) out to R, with its own true normals (up). */
function dome(z, R, rings = 12, segs = 128) {
  const g = gridGeo(rings + 1, segs, (i, j, o) => { const r = R * i / rings, t = TAU * j / segs; o[0] = r * Math.cos(t); o[1] = r * Math.sin(t); o[2] = z(r); },
    (i, j, o) => { o[0] = j / segs; o[1] = i / rings; }, { closedJ: true });
  const N = g.attributes.normal, P = g.attributes.position, v = new THREE.Vector3();
  for (let k = 0; k < P.count; k++) {
    const x = P.getX(k), y = P.getY(k), r = Math.hypot(x, y), s = (z(r + 0.01) - z(Math.max(0, r - 0.01))) / (r < 0.01 ? 0.01 + r : 0.02);
    v.set(r > 1e-6 ? -s * x / r : 0, r > 1e-6 ? -s * y / r : 0, 1).normalize(); N.setXYZ(k, v.x, v.y, v.z);
  }
  return g;
}

function crystal(M) {
  // Copies: the case back's glass uses the kit's own, and is not to change with this one.
  const outer = M.crystal.clone(), inner = M.crystalInner.clone();
  outer.specularIntensity = GLASS.outer; inner.specularIntensity = GLASS.inner; outer.roughness = inner.roughness = GLASS.blur;
  const R = D.glassR, r1 = R - GLASS_BEVEL, g = new THREE.Group();
  g.name = 'crystal';
  const edge = turned([[R, SEAT_Z - 0.1], [R, D.glassEdgeZ - 0.02], [r1, glassOuter(r1)]], 128);
  const parts = [part(dome(glassInner, INNER_GLASS_R), inner, 'crystal underside'), part(merge([dome(glassOuter, r1), edge]), outer, 'crystal')];
  parts.forEach((m, i) => { m.renderOrder = 19 + i; m.castShadow = m.receiveShadow = false; g.add(m); });
  return g;
}

export async function buildBezel({ M, F, report }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  // The rounding eats into the foot's sharp corner. The corner is set out by as much, so that the bezel measures 19.1.
  const slant = Math.atan2(D.bezelTopZ - D.bezelFootZ, D.bezelR - D.bezelTopR), foot = D.bezelR + FOOT_ROUND * (Math.tan((Math.PI - slant) / 2) - 1);
  const body = turned([
    [UNDER_R, D.bezelFootZ], [foot, D.bezelFootZ, FOOT_ROUND], [D.bezelTopR, D.bezelTopZ, TOP_ROUND],
    [D.bezelInnerR, D.bezelTopZ, LIP_ROUND], [D.bezelInnerR, SEAT_Z - 0.1],
  ]);
  const seat = lathe([[[D.bezelInnerR + 0.1, SEAT_Z], [SHELF_R - 0.02, SEAT_Z]], [[SHELF_R - 0.02, SEAT_Z], [SHELF_R - 0.02, SHELF_Z - 0.1]]], { segs: 160 });
  // Under the crystal's edge the metal runs on as a flat grey ring, so that only a hairline at the bezel stays dark.
  const shelf = lathe([[[SHELF_R, SHELF_Z], [D.rehautR1 - 0.02, SHELF_Z]]], { segs: 160, shade: () => 0.6 });
  // The inner ring, from under the dial's rim up to the crystal: two cones with a faint step, facing the dial.
  const lean = (D.rehautR1 - D.rehautR0) / (D.rehautZ1 - D.dialZ);
  const ring = turned([
    [D.rehautR1 + 0.1, D.rehautZ1], [D.rehautR1, D.rehautZ1, 0.03], [STEP_R + 0.05, STEP_Z + 0.03, 0.015], [STEP_R, STEP_Z, 0.015],
    [D.rehautR0, D.dialZ + 0.01], [D.rehautR0 - 0.04 * lean, D.dialZ - 0.15],
  ], 160);
  const glass = crystal(M);
  group.add(part(body, F.tiMirror, 'bezel'), part(ring, F.tiMirror, 'inner ring', { cast: false }), part(shelf, F.tiMirrorAO, 'ring under the crystal', { cast: false }), part(seat, F.dark, 'crystal seat', { cast: false }), glass);

  if (report) {
    let triangles = 0;
    group.traverse((o) => { if (o.isMesh) triangles += o.geometry.index.count / 3; });
    const box = new THREE.Box3().setFromObject(group.children[0]), g = new THREE.Box3().setFromObject(glass);
    report.bezel = { triangles, widest: +box.max.x.toFixed(3), top: +box.max.z.toFixed(3), glassTop: +g.max.z.toFixed(3), coneDegrees: +(Math.atan2(D.bezelTopZ - D.bezelFootZ, D.bezelR - D.bezelTopR) * 360 / TAU).toFixed(1), glass: GLASS };
    const warn = (ok, text) => { if (!ok) report.warnings.push(`bezel: ${text}`); };
    warn(Math.abs(box.max.x - D.bezelR) < 0.01, `widest at r ${box.max.x.toFixed(3)}, not ${D.bezelR}`);
    warn(Math.abs(box.max.z - D.bezelTopZ) < 0.005, `its top is at ${box.max.z.toFixed(3)}, not ${D.bezelTopZ}`);
    warn(Math.abs(g.max.z - D.glassTop) < 0.005, `the crystal's top is at ${g.max.z.toFixed(3)}, not ${D.glassTop}`);
    warn(triangles <= 30000, `${triangles} triangles`);
  }
  return { group };
}
