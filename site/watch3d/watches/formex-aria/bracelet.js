// The Aria's titanium bracelet: twelve one-piece links on each half, the quick-release end tab that hides between the
// lugs, and the slotted screws in the side of the five links next to the clasp. The loop is band.js's, a link's shape is
// link.js's; the two engraved clasp links and everything folded under them are clasp.js's.
//
// The half towards 12 is built; the half towards 6 is the same merged geometry turned half a turn about the watch's axis,
// as the real two halves are alike. Each finish is one mesh a half: 2 x 4 draws.
import * as THREE from '../../vendor/three.module.js';
import { bothSides } from '../../kit/both-sides.js';
import { gridGeo, lathe, merge, roundPoly, BRUSH_TILE } from '../../kit/geo.js';
import { BAND, linkSide, solveBand } from './band.js';
import { D, flankLow } from './dims.js';
import { makeLink, placer, tongue, PAD_IN, PAD_OUT } from './link.js';

export const BRACELET = BAND;

// This file's own figures, mm. [R] read off a photograph, [E] estimate.
const TAB_HALF = 9.55;       // [R] half the end tab's width; the recess between the lugs is 9.85
const TAB_GAP = 0.25;        // [R] dark line between its hollow inner edge and the back plate
const TAB_OUT = 21.15;       // [E] |y| of its outer edge, where link 0's own pad takes over: draped, the two meet at an angle
const TAB_LOW = 0.06;        // [E] its face lies this far inside the line of the lugs' undersides
const TAB_THICK = 1.1;       // [E]
const PIN_X = 7.85, PIN_Y = 20.0, PIN_R = 0.8, PIN_NECK = 0.46, PIN_PROUD = 1.05;   // [R] the two quick-release pins on it
const SCREW_R = 0.75, SCREW_IN = 0.95, SCREW_SLOT = 0.13;          // [R] side screws: radius, distance from the link's far end
const SCREW_PROUD = 0.03;

/** Vertical bar by the lathe's rules: r and z along it, as a geometry about the +Z axis. */
const turned = (runs, segs = 40) => lathe(runs, { segs });

/** A slotted head about +Z, face at z 0, its slot along x: two half discs with the slot's walls and floor between. */
export function slottedHead(r, { slot = SCREW_SLOT, deep = 0.3, edge = 0.06, low = -0.5, segs = 20 } = {}) {
  const top = [], side = [], dark = [];
  for (const m of [1, -1]) {
    const a0 = Math.asin(slot / r), a1 = Math.PI - a0, ri = r - edge, b0 = Math.asin(slot / ri), b1 = Math.PI - b0;
    const rim = (i, rr, u0, u1) => { const a = u0 + (u1 - u0) * i / segs; return [rr * Math.cos(a), m * rr * Math.sin(a)]; };
    // the face: strips from the slot's edge to the rim
    top.push(gridGeo(segs + 1, 2, (i, j, t) => { const p = rim(i, ri, b0, b1); t[0] = p[0]; t[1] = j ? p[1] : m * slot; t[2] = 0; }, (i, j, t) => { const p = rim(i, ri, b0, b1); t[0] = p[0] / BRUSH_TILE; t[1] = (j ? p[1] : m * slot) / BRUSH_TILE; }, { flip: m > 0 }));
    side.push(gridGeo(segs + 1, 2, (i, j, t) => { const p = j ? rim(i, r, a0, a1) : rim(i, ri, b0, b1); t[0] = p[0]; t[1] = p[1]; t[2] = j ? -edge : 0; }, (i, j, t) => { t[0] = i * 0.1; t[1] = j * 0.02; }, { flip: m > 0 }));
    side.push(gridGeo(segs + 1, 2, (i, j, t) => { const p = rim(i, r, a0, a1); t[0] = p[0]; t[1] = p[1]; t[2] = j ? low : -edge; }, (i, j, t) => { t[0] = i * 0.1; t[1] = j * 0.05; }, { flip: m > 0 }));
    dark.push(gridGeo(2, 2, (i, j, t) => { t[0] = (i ? 1 : -1) * ri; t[1] = m * slot; t[2] = j ? -deep : 0; }, (i, j, t) => { t[0] = i; t[1] = j; }, { flip: m > 0 }));
  }
  dark.push(gridGeo(2, 2, (i, j, t) => { t[0] = (i ? 1 : -1) * ri2(r, edge); t[1] = (j ? 1 : -1) * slot; t[2] = -deep; }, (i, j, t) => { t[0] = i; t[1] = j; }));
  return { top, side, dark };
}
const ri2 = (r, edge) => r - edge;

/** The end tab of the 12 half, in the watch's frame: { ti, pol, gap }. */
function endTab(L) {
  const out = { ti: [], pol: [], gap: [] }, at = placer(L, 0), v = linkSide(L, 0);
  const low = (y) => flankLow(y) + TAB_LOW, y0 = 18, y1 = TAB_OUT, slope = Math.atan2(low(20.5) - low(19), 1.5), n = [-Math.sin(slope), Math.cos(slope)], dir = [Math.cos(slope), Math.sin(slope)];
  const place = (x, s, h, t) => { t[0] = x; t[1] = y0 + s * dir[0] + h * n[0]; t[2] = low(20.5) + (y0 - 20.5) * dir[1] / dir[0] + s * dir[1] + h * n[1]; return t; }, S = (y) => (y - y0) / dir[0];
  // its outline: round corners outside, the inner edge hollowed to follow the cushion of the case back
  const pow = Math.log(2) / Math.log((D.backX + D.backY) / 2 / D.backCorner), edge = (x) => D.backY * (1 - Math.abs(x / D.backX) ** pow) ** (1 / pow) + TAB_GAP;
  const inside = Array.from({ length: 15 }, (_, i) => { const x = -TAB_HALF + 2 * TAB_HALF * i / 14; return [x, S(edge(x)), i % 14 ? 0 : 0.6]; });
  const outline = (d) => roundPoly([...inside.map(([x, s, r]) => [x * (1 - d / TAB_HALF), s + d, r]), [TAB_HALF - d, S(y1) - d, 1.6 - d], [-TAB_HALF + d, S(y1) - d, 1.6 - d]], 0, 8);
  const poly = outline(0), inner = outline(0.1), b = 0.1, N = poly.length;
  const wall = (list, A, a, B, c) => list.push(gridGeo(N, 2, (i, j, t) => { const p = j ? B[i] : A[i]; place(p[0], p[1], j ? c : a, t); }, (i, j, t) => { t[0] = (j ? c : a) / BRUSH_TILE; t[1] = i / N; }, { closedI: true }));
  wall(out.ti, inner, 0, poly, b); wall(out.ti, poly, b, poly, TAB_THICK);
  const cap = (h, up, from) => {
    const g = new THREE.ShapeGeometry(new THREE.Shape(from.map(p => new THREE.Vector2(p[0], p[1])))), P = g.attributes.position, U = g.attributes.uv, K = g.attributes.normal, t = [], f = up ? 1 : -1;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), s = P.getY(i); place(x, s, h, t); P.setXYZ(i, ...t); U.setXY(i, s / BRUSH_TILE, x / BRUSH_TILE); K.setXYZ(i, 0, f * n[0], f * n[1]); }
    if (!up) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const q = I[i]; I[i] = I[i + 1]; I[i + 1] = q; } }
    return g;
  };
  out.ti.push(cap(0, false, inner), cap(TAB_THICK, true, poly));
  // the two pins on its face, each on a neck in a slot that runs across: the 3 o'clock one has a slotted head, the other a plain one [R]
  const face = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, -dir[0], -dir[1]), new THREE.Vector3(0, -n[0], -n[1]));
  for (const m of [1, -1]) {
    const M = face.clone().setPosition(...place(m * PIN_X, S(PIN_Y), 0, [])), top = M.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, PIN_PROUD)), thick = 0.6;
    if (m > 0) {
      const h = slottedHead(PIN_R, { slot: 0.13, deep: 0.3, edge: 0.11, low: -thick }), up = top.clone().multiply(new THREE.Matrix4().makeRotationZ(1.9));
      for (const g of [...h.top, ...h.side]) out.pol.push(g.applyMatrix4(up));
      for (const g of h.dark) out.gap.push(g.applyMatrix4(up));
    } else out.pol.push(turned([[[PIN_R, -thick], [PIN_R, -0.11]], [[PIN_R, -0.11], [PIN_R - 0.11, 0]], [[PIN_R - 0.11, 0], [0.001, 0]]]).applyMatrix4(top));
    out.pol.push(turned([[[PIN_NECK, -thick - PIN_PROUD], [PIN_NECK, -thick + 0.02]], [[PIN_NECK, -thick], [PIN_R, -thick]]]).applyMatrix4(top));
    const slot = roundPoly([[-1.95, -0.42], [1.05, -0.42], [1.05, 0.42], [-1.95, 0.42]], 0.05, 2);   // its inner end is the longer one
    const g = new THREE.ShapeGeometry(new THREE.Shape((m > 0 ? slot : slot.map(p => [-p[0], p[1]]).reverse()).map(p => new THREE.Vector2(...p))));
    g.translate(0, 0, 0.015); g.applyMatrix4(M); out.gap.push(g);
  }
  // the tongue that carries the tab through the case's notch into link 0, bent at joint 0
  out.ti.push(...tongue(L, 0, { from: v.start(0) - PAD_IN, to: PAD_OUT, low: -0.4 }), ...tongue(L, 0, { from: 0.7, to: PAD_OUT, top: -0.3, round: 0.5 }));
  return out;
}

/** One screw in the side face of link k (the 9 o'clock side of the 12 half), in the watch's frame. */
function sideScrew(L, k) {
  const at = placer(L, k), v = linkSide(L, k), s = v.len - SCREW_IN, hw = BAND.half[k] + (BAND.half[k + 1] - BAND.half[k]) * s / v.len, c = at(-hw - SCREW_PROUD, s, (BAND.up - BAND.chamferDrop - BAND.down) / 2 + 0.05);
  const o = at(0, 0, 0), along = at(0, 1, 0), S = new THREE.Vector3(0, along[1] - o[1], along[2] - o[2]), X = new THREE.Vector3(-1, 0, 0);
  const m = new THREE.Matrix4().makeBasis(S, new THREE.Vector3().crossVectors(X, S), X).setPosition(...c).multiply(new THREE.Matrix4().makeRotationZ((k * 47 % 60 - 30) * Math.PI / 180));
  const h = slottedHead(SCREW_R, { deep: SCREW_PROUD - 0.015 });   // the slot's floor lies just over the link's side, which has no hole
  const ring = turned([[[SCREW_R + 0.05, -0.02], [SCREW_R - 0.02, -0.02]]]);   // the dark line round it
  return { pol: [...h.top, ...h.side].map(g => g.applyMatrix4(m)), gap: [...h.dark, ring].map(g => g.applyMatrix4(m)) };
}

/** Meshes of a set of geometry lists by finish, merged; shared by both halves. */
export function finishMeshes(parts, F, name) {
  const mats = { ti: F.ti, ao: F.tiAO, pol: F.pol, gap: F.gap }, out = [];
  for (const [key, mat] of Object.entries(mats)) {
    const list = parts.flatMap(p => p[key] || []);
    if (!list.length) continue;
    const m = new THREE.Mesh(merge(list), mat);
    m.name = `${name} ${key}`; m.castShadow = key !== 'gap'; m.receiveShadow = key !== 'ao';   // ao: its shade is painted, see link.js
    out.push(m);
  }
  return out;
}

// F is left out only by tools/watch3d-loopcheck.mjs, which runs this in node to read report.bracelet.
export function buildBracelet({ F = {}, report }) {
  const { L, failures, summary } = solveBand();
  if (report) {
    report.bracelet = summary;
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...failures.map(f => `bracelet: ${f}`));
  }
  const group = new THREE.Group();
  group.name = 'bracelet';
  const parts = [endTab(L)];
  for (let k = 0; k < BAND.segments; k++) parts.push(makeLink(L, k, { tab: k === 0 }));
  for (let k = BAND.segments - BAND.screws; k < BAND.segments; k++) parts.push(sideScrew(L, k));
  const meshes = finishMeshes(parts, F, 'links');
  const twelve = new THREE.Group(), six = new THREE.Group();
  twelve.name = 'links 12'; six.name = 'links 6'; six.rotation.z = Math.PI;
  for (const m of meshes) { twelve.add(m); six.add(m.clone()); }
  group.add(twelve, six);
  bothSides(group, 'links ti');
  return { group };
}
