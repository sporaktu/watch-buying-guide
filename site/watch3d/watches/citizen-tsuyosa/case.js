// The mid-case. A round case whose two sides run on as straight tangents to the lugs' tips. Top and lug facets are brushed 12 to 6;
// the chamfer along the side and the side itself are polished in one piece from tip to tip; the underside and the drum below it are
// turned, so their grain runs round. The crown sits in a scoop. Built face by face: every face but the side is flat, so each is one
// polygon with its true normal, and edges stay crisp as on the macros (1260_4, 1260_5, 1260_9).
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, lathe, merge, BRUSH_TILE } from '../../kit/geo.js';
import { D, DEG, flankX, topAt, chamferAt, underAt } from './dims.js';

const EASE = 0.05;             // [E] the polished edges are eased by a hair, which draws their bright line
const NECK = D.grooveR - 0.3;  // the top runs in under the bezel
const SHADE_R = 18.68;         // the top is shaded from the neck out to here
const POCKET = 2.75;           // [R] the scoop's radius on the side: 0.15 round the crown (1260_4). NOT IN DIMS: D.crownPocketR 3.0 would cut the chamfer
const FLOOR = 18.7;            // the scoop's floor, along the crown's axis: just inside the drum where the scoop is deepest
const sT = D.caseR * D.tangentA * DEG;   // arc from 3 o'clock to where the straight side begins

/** The side in plan, by its length s from 3 o'clock (positive towards 12): the point and the way it faces. */
function side(s) {
  const a = Math.abs(s), g = s < 0 ? -1 : 1, t = D.tangentA * DEG;
  if (a <= sT) { const p = a / D.caseR; return [D.caseR * Math.cos(p), g * D.caseR * Math.sin(p), Math.cos(p), g * Math.sin(p)]; }
  const e = a - sT;
  return [D.caseR * Math.cos(t) - e * Math.sin(t), g * (D.caseR * Math.sin(t) + e * Math.cos(t)), Math.cos(t), g * Math.sin(t)];
}
const sOf = (y) => { const a = Math.abs(y), yT = D.caseR * Math.sin(D.tangentA * DEG); return Math.sign(y) * (a <= yT ? D.caseR * Math.asin(a / D.caseR) : sT + (a - yT) / Math.cos(D.tangentA * DEG)); };

const LONG = (x, y) => [y / BRUSH_TILE, x / BRUSH_TILE];                                                  // grain 12 to 6
const ROUND = (x, y) => [Math.atan2(y, x) * 19 / BRUSH_TILE, Math.hypot(x, y) / BRUSH_TILE];             // turned
/** A face over a polygon in plan, z(x, y) giving its height (a plane, or a cone with ROUND); up: it faces +Z. shade gives its grey. */
function plane(pts, z, up, uvOf, shade = () => 1) {
  const tri = THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(p[0], p[1])), []), P = [], U = [], C = [], idx = [];
  for (const [x, y] of pts) { const c = shade(x, y); P.push(x, y, z(x, y)); U.push(...uvOf(x, y)); C.push(c, c, c); }
  for (const [a, b, c] of tri) {
    const ccw = (pts[b][0] - pts[a][0]) * (pts[c][1] - pts[a][1]) - (pts[c][0] - pts[a][0]) * (pts[b][1] - pts[a][1]) > 0;
    if (ccw === up) idx.push(a, b, c); else idx.push(a, c, b);
  }
  if (uvOf === ROUND) finer(P, U, C, idx, uvOf, z);
  return made(P, U, C, idx);
}
/** Split triangles until no edge is over 1.4 mm: the turned grain runs round, and across a large triangle it would run straight. */
function finer(P, U, C, idx, uvOf, z) {
  const long = (a, b) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1]), mids = new Map();
  const mid = (a, b) => {
    const key = a < b ? `${a},${b}` : `${b},${a}`;
    if (!mids.has(key)) { const h = (A, k) => (A[a * 3 + k] + A[b * 3 + k]) / 2; mids.set(key, P.length / 3); const x = h(P, 0), y = h(P, 1); C.push(h(C, 0), h(C, 1), h(C, 2)); P.push(x, y, z(x, y)); U.push(...uvOf(x, y)); }
    return mids.get(key);
  };
  const todo = []; for (let i = 0; i < idx.length; i += 3) todo.push([idx[i], idx[i + 1], idx[i + 2]]);
  idx.length = 0;
  while (todo.length) {
    const t = todo.pop(), l = [long(t[0], t[1]), long(t[1], t[2]), long(t[2], t[0])], k = l.indexOf(Math.max(...l));
    if (l[k] <= 1.4) { idx.push(...t); continue; }
    const a = t[k], b = t[(k + 1) % 3], c = t[(k + 2) % 3], m = mid(a, b);
    todo.push([a, m, c], [m, b, c]);
  }
}
/** A flat face from corners in space, listed anticlockwise as seen from outside. */
function wall(q, grey = 1) {
  const u = new THREE.Vector3().subVectors(q[1], q[0]).normalize(), P = [], U = [], C = [], idx = [];
  q.forEach((p, i) => { const d = new THREE.Vector3().subVectors(p, q[0]), g = Array.isArray(grey) ? grey[i] : grey; P.push(p.x, p.y, p.z); U.push(d.dot(u) / BRUSH_TILE, Math.sqrt(Math.max(0, d.lengthSq() - d.dot(u) ** 2)) / BRUSH_TILE); C.push(g, g, g); if (i > 1) idx.push(0, i - 1, i); });
  return made(P, U, C, idx);
}
function made(P, U, C, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const v3 = (x, y, z) => new THREE.Vector3(x, y, z), steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
/** Points round a circle from angle a to b, radians. */
const arcXY = (r, a, b, n) => steps(a, b, n).map(t => [r * Math.cos(t), r * Math.sin(t)]);

/** Where on the straight flank the radius is ra. */
const flankAt = (ra) => D.caseR * Math.sin(D.tangentA * DEG) + Math.sqrt(ra * ra - D.caseR * D.caseR) * Math.cos(D.tangentA * DEG);
/** Where, at x, the turned underside meets the leaning end face. */
const endY = (x) => { let y = D.footY1; for (let i = 0; i < 40; i++) { const r = Math.hypot(x, y), z = D.flankZ + (D.lugZ - D.flankZ) * Math.min(1, Math.max(0, (r - D.footRiseR) / (D.footR - D.footRiseR))); y = D.footY1 + (z - D.lugZ) / (D.tipZ - D.lugZ) * (D.lugY - D.footY1); } return y; };

/** One quarter of the case: mx, my mirror it. scoop: this is the quarter with the crown. */
function quarter(mx, my, scoop, out) {
  const flip = mx * my < 0, m = (p) => [p[0] * mx, p[1] * my], top = (x, y) => topAt(y), inner = (y) => flankX(y) - chamferAt(y).w;
  const { lugY, fallY, notchY, notchHalf, footY1 } = D, yRise = flankAt(D.footRiseR), yFoot = flankAt(D.footR), notchEnd = endY(notchHalf), turn = (l) => (flip ? l.slice().reverse() : l);

  // Top, from the shaded ring out to the chamfer; then the lug's facet.
  // Its outer edge has the same points as the chamfer's rows below.
  const sF = sOf(fallY), sL = sOf(lugY), sU = sOf(yRise), sA = sOf(yFoot), sB = sOf(footY1), rows = (...runs) => runs.flatMap(([a, b, n], i) => steps(a, b, n).slice(i ? 1 : 0));
  const flat = scoop ? [[0, SCOOP.mid - SCOOP.half - 0.5, 26], [SCOOP.mid - SCOOP.half - 0.5, SCOOP.mid + SCOOP.half + 0.5, 14], [SCOOP.mid + SCOOP.half + 0.5, sU, 8]] : [[0, sU, 44]], slope = [[sF, sA, 8], [sA, sB, 6], [sB, sL, 6]];
  const brink = (s) => { const y = side(s)[1]; return [inner(y), y]; }, dark = (x, y) => { const r = Math.hypot(x, y); return r < SHADE_R + 0.01 ? 0.97 : 1; };
  const outer = rows(...flat, [sU, sF, 6]).map(brink);
  out.brushed.push(plane(turn([...outer, [0, fallY], ...arcXY(SHADE_R, Math.PI / 2, 0, 40)].map(m)), top, true, LONG, dark));
  out.brushed.push(plane(turn([[0, fallY], ...rows(...slope).map(brink), [notchHalf, lugY], [notchHalf, notchY], [0, notchY]].map(m)), top, true, LONG));

  // The side: chamfer, eased edge and flank in one section, from 3 o'clock to the lug's tip; a crease where the lug's facet begins.
  const section = (s, k) => {          // k: 0..1 chamfer, 1..2 the eased edge, 2..3 flank; returns point
    const [x, y] = side(s), c = chamferAt(y), t = topAt(y), e = Math.min(EASE, c.w * 0.4), z1 = t - c.h, z0 = Math.min(underAt(x, y), z1);
    let d, z;
    if (k <= 1) { const f = k * (1 - e / Math.max(c.w, 1e-6)); d = c.w * (1 - f); z = t - c.h * f; }
    else if (k <= 2) { const f = k - 1; d = e * (1 - f) ** 2; z = t - c.h * (1 - e / Math.max(c.w, 1e-6)) * (1 - f) - (c.h + e) * f; if (c.w < 1e-6) { d = 0; z = z1; } }
    else { d = 0; const a = Math.min(z1, Math.max(z0, z1 - e)); z = a + (z0 - a) * (k - 2); }
    return [x - d, y, z];              // set in straight across, as the top's edge is, so that the two meet all along
  };
  const ks = [0, 0.5, 0.96, 1, 1.5, 2, 2.03, 2.5, 3], sG = m([0, 1])[1];
  const run = (s0, s1, n, k0, k1) => {
    const cols = ks.filter(k => k >= k0 - 1e-9 && k <= k1 + 1e-9), ss = steps(s0, s1, n);
    out.polished.push(gridGeo(ss.length, cols.length, (i, j, o) => { const p = section(ss[i], cols[j]); o[0] = p[0] * mx; o[1] = p[1] * sG; o[2] = p[2]; },
      (i, j, o) => { o[0] = ss[i] / BRUSH_TILE; o[1] = cols[j] / BRUSH_TILE; }, { flip: !flip, color: (i, j, o) => { o[0] = o[1] = o[2] = 1; } }));
  };
  if (!scoop) run(...flat[0], 0, 3);
  else {
    // Round the scoop the flank is one polygon in (s, z), cut by the arch; its chamfer runs on unbroken above.
    const { mid, half, arch } = SCOOP, a = mid - half - 0.5, b = mid + half + 0.5, zt = D.topZ - D.chamferH - EASE;
    run(...flat[0], 0, 3); run(...flat[2], 0, 3); run(...flat[1], 0, 2.03);
    const poly = [...steps(a, b, 14).map(s => [s, zt - 0.03 * (zt - D.flankZ)]).reverse(), [a, D.flankZ], ...arch, [b, D.flankZ]];
    const tri = THREE.ShapeUtils.triangulateShape(poly.map(p => new THREE.Vector2(p[0], p[1])), []), P = [], U = [], C = [], N = [], idx = [];
    for (const [s, z] of poly) { const [x, y, nx, ny] = side(s); P.push(x * mx, y * sG, z); N.push(nx * mx, ny * sG, 0); U.push(s / BRUSH_TILE, z / BRUSH_TILE); C.push(1, 1, 1); }
    for (const [i, j, k] of tri) {
      const ccw = (poly[j][0] - poly[i][0]) * (poly[k][1] - poly[i][1]) - (poly[k][0] - poly[i][0]) * (poly[j][1] - poly[i][1]) > 0;
      if (ccw !== flip) idx.push(i, j, k); else idx.push(i, k, j);
    }
    const g = made(P, U, C, idx); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); out.polished.push(g);
  }
  run(sU, sF, 6, 0, 3); for (const part of slope) run(...part, 0, 3);

  // The underside, all turned: a flat ring from the drum out, a cone, the lug's flat foot; then the leaning end face.
  const r = D.lowerR1 - 0.1, grey = (x, y) => (Math.hypot(x, y) < r + 0.3 ? 0.75 : 1), at = (ra, x) => Math.sqrt(ra * ra - x * x), ang = (p) => Math.atan2(p[1], p[0]);
  const ring = (ra, p0, p1) => arcXY(ra, ang(p0), ang(p1), 16), flank = (y0, y1, n) => steps(y0, y1, n).map(y => [flankX(y), y]), bend = [notchHalf, notchEnd];
  const edge = flank(0, yRise, 30), rim = arcXY(r, Math.acos(notchHalf / r), 0, 34), p1r = [flankX(yRise), yRise], outerArc = ring(D.footRiseR, p1r, [notchHalf, at(D.footRiseR, notchHalf)]);
  if (scoop) {
    const [p0, p1] = SCOOP.feet, q0 = SCOOP.inward(p0, r), q1 = SCOOP.inward(p1, r), a0 = ang(q0), a1 = ang(q1);
    out.turned.push(plane(turn([...edge.filter(p => p[1] < p0[1]), p0, q0, ...rim.filter(p => ang(p) < a0)].map(m)), underAt, false, ROUND, grey));
    out.turned.push(plane(turn([p1, ...edge.filter(p => p[1] > p1[1]), ...outerArc.slice(1), ...rim.filter(p => ang(p) > a1), q1].map(m)), underAt, false, ROUND, grey));
  } else out.turned.push(plane(turn([...edge, ...outerArc.slice(1), ...rim].map(m)), underAt, false, ROUND, grey));
  const xF = at(D.footR, footY1), cone = ring(D.footR, [flankX(yFoot), yFoot], [xF, footY1]);
  out.turned.push(plane(turn([...flank(yRise, yFoot, 5), ...cone.slice(1), ...steps(xF, notchHalf, 6).slice(1).map(x => [x, endY(x)]), ...outerArc.slice().reverse().slice(0, -1)].map(m)), underAt, false, ROUND));
  out.turned.push(plane(turn([...flank(yFoot, footY1, 3), ...cone.slice().reverse().slice(0, -1)].map(m)), underAt, false, ROUND));
  const low = [flankX(footY1), ...steps(xF, notchHalf, 6)].map(x => [x, endY(x), underAt(x, endY(x))]), tip = [[notchHalf, lugY, D.tipZ], [flankX(lugY), lugY, D.tipZ]];
  out.turned.push(wall(turn([...low, ...tip].map(p => v3(p[0] * mx, p[1] * my, p[2])))));

  // The notch: its side wall, and half of its inner end. Both face into the notch: seen when the bracelet is hidden.
  const n = [[notchY, topAt(notchY)], [notchY, D.flankZ], [at(D.footRiseR, notchHalf), D.flankZ], [bend[1], underAt(...bend)], [lugY, D.tipZ]].map(([y, z]) => v3(notchHalf * mx, y * my, z));
  out.turned.push(wall(turn(n.reverse()), 0.5));
  const e = [[0, topAt(notchY)], [0, D.flankZ], [notchHalf, D.flankZ], [notchHalf, topAt(notchY)]].map(([x, z]) => v3(x * mx, notchY * my, z));
  out.turned.push(wall(turn(e.reverse()), 0.4));
}

/** The scoop for the crown, on the straight side below 3 o'clock, all in the quarter's own mirrored frame (y counted towards the lug). */
const SCOOP = (() => {
  const a = (D.crownA - 90) * DEG, ax = [Math.cos(a), Math.sin(a)], t = D.tangentA * DEG, lean = a - t;
  const mid = sT + D.caseR * Math.tan(lean), drop = D.crownZ - D.flankZ, half = Math.sqrt(POCKET * POCKET - drop * drop), a0 = Math.PI + Math.asin(drop / POCKET);
  const arch = steps(a0, -Math.asin(drop / POCKET), 40).map(u => [mid + POCKET * Math.cos(u) / Math.cos(lean), D.crownZ + POCKET * Math.sin(u)]);
  const P = (s) => { const p = side(s); return [p[0], p[1]]; };
  const along = (p, far) => { const d = far - (p[0] * ax[0] + p[1] * ax[1]); return [p[0] + ax[0] * d, p[1] + ax[1] * d]; };
  /** From p straight in along the crown's axis to a circle of radius r. */
  const off = (p) => p[1] * ax[0] - p[0] * ax[1], inward = (p, r) => along(p, Math.sqrt(r * r - off(p) ** 2));
  return { ax, mid, half: half + 0.05, arch, feet: [P(arch[0][0]), P(arch[arch.length - 1][0])], P, along, inward, off };
})();

export async function buildCase({ F, report }) {
  const group = new THREE.Group(), out = { brushed: [], polished: [], turned: [] };
  for (const mx of [1, -1]) for (const my of [1, -1]) quarter(mx, my, mx > 0 && my < 0, out);
  const add = (list, mat, name) => { const g = merge(list.map(x => { const q = x.index ? x.toNonIndexed() : x; if (!q.attributes.color) q.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(q.attributes.position.count * 3).fill(1), 3)); return q; })), o = new THREE.Mesh(g, mat); o.name = name; group.add(o); return o; };

  // The ring of the top beside the bezel's neck, in its shade.
  out.brushed.push(gridGeo(6, 160, (i, j, o) => { const r = NECK + (SHADE_R + 0.004 - NECK) * i / 5, a = Math.PI * 2 * j / 160; o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = D.topZ; },
    (i, j, o) => { const r = NECK + (SHADE_R - NECK) * i / 5, a = Math.PI * 2 * j / 160; [o[0], o[1]] = LONG(r * Math.cos(a), r * Math.sin(a)); }, { closedJ: true, color: (i, j, o) => { o[0] = o[1] = o[2] = [0.35, 0.35, 0.45, 0.72, 0.9, 0.97][i]; } }));
  // The drum, brushed round: a steep cone up to the flank's lower edge. It gives way to the notches, and ends on the scoop's own edge.
  const axis = (D.crownA - 90) * DEG, cone = (z) => D.lowerR + (D.lowerR1 - D.lowerR) * (z - 0.12) / (D.flankZ - 0.12), [o0, o1] = SCOOP.feet.map(SCOOP.off), deep = D.crownZ - D.flankZ;
  // The scoop's edge on the cone, from foot to foot: o is the offset from the crown's axis, z the height there, a the angle clockwise from 3.
  const cut = steps(-1, 1, 48).map((t) => { const w = Math.sin(t * Math.PI / 2), z = D.crownZ - Math.sqrt(POCKET * POCKET - w * w * (POCKET * POCKET - deep * deep)), o = (o0 + o1) / 2 + w * (o1 - o0) / 2; return { o, z, a: axis + Math.asin(o / cone(z)) }; });
  const a0 = cut[0].a, a1 = cut[48].a, plain = Math.round((Math.PI * 2 - (a1 - a0)) * 19.7 / 0.23);
  const columns = [...cut.slice().reverse(), ...steps(0, 1, plain).slice(1, -1).map(t => ({ a: a0 - t * (Math.PI * 2 - (a1 - a0)), z: D.flankZ }))];   // anticlockwise
  const height = (i, j) => 0.12 + (columns[j].z - 0.12) * i / 14;
  out.turned.push(gridGeo(15, columns.length, (i, j, o) => {
    const z = height(i, j), a = -columns[j].a; let q = cone(z);
    if (Math.abs(q * Math.cos(a)) < D.notchHalf + 0.05) q = Math.min(q, (D.notchY - 0.02) / Math.abs(Math.sin(a)));
    o[0] = q * Math.cos(a); o[1] = q * Math.sin(a); o[2] = z;
  }, (i, j, o) => { const n = columns.length; o[0] = (-columns[j % n].a / (Math.PI * 2) + (j >= n ? 1 : 0)) * 14; o[1] = height(i, j % n) * 1.12 / BRUSH_TILE; },
  { closedJ: true, flip: true, color: (i, j, o) => { o[0] = o[1] = o[2] = height(i, j) > D.flankZ - 0.17 ? 0.7 : 1; } }));
  out.turned.push(lathe([[[D.backR - 0.3, 0], [D.lowerR - 0.12, 0]], [[D.lowerR - 0.12, 0], [D.lowerR, 0.12]]], { segs: 220, shade: (r) => (r < D.backR + 0.1 ? 0.5 : 1) }));

  // The scoop's wall and floor.
  const { arch, P, along } = SCOOP, wallAt = (i, j) => { const [s, z] = arch[i], p = P(s), q = j ? along(p, FLOOR) : p; return [q[0], -q[1], z]; };
  out.polished.push(gridGeo(arch.length, 2, (i, j, o) => { [o[0], o[1], o[2]] = wallAt(i, j); }, (i, j, o) => { o[0] = i / 9; o[1] = j / 9; }, { color: (i, j, o) => { o[0] = o[1] = o[2] = j ? 0.12 : 0.6; } }));
  const mid = along(P(SCOOP.mid), FLOOR), hub = v3(mid[0], -mid[1], D.flankZ);
  for (let i = 0; i + 1 < arch.length; i++) out.polished.push(wall([hub, v3(...wallAt(i, 1)), v3(...wallAt(i + 1, 1))], 0.12));
  // The same below the flank, from the drum's edge in.
  const { ax } = SCOOP, lowAt = (i, j) => { const c = cut[i], d = j ? FLOOR : Math.sqrt(cone(c.z) ** 2 - c.o ** 2); return [ax[0] * d - ax[1] * c.o, -(ax[1] * d + ax[0] * c.o), c.z]; };
  out.polished.push(gridGeo(cut.length, 2, (i, j, o) => { [o[0], o[1], o[2]] = lowAt(i, j); }, (i, j, o) => { o[0] = i / 9; o[1] = j / 9; }, { flip: true, color: (i, j, o) => { o[0] = o[1] = o[2] = j ? 0.12 : 0.6; } }));
  for (let i = 0; i + 1 < cut.length; i++) out.polished.push(wall([hub, v3(...lowAt(i + 1, 1)), v3(...lowAt(i, 1))], 0.12));

  add(out.brushed, F.brushedAO, 'case top'); add(out.turned, F.brushedAO, 'case underside'); add(out.polished, F.polishedAO, 'case side');
  const box = new THREE.Box3().setFromObject(group), size = box.getSize(new THREE.Vector3());
  report.warnings = report.warnings || [];
  if (Math.abs(size.x - 2 * D.caseR) > 0.02 || Math.abs(size.y - 2 * D.lugY) > 0.02) report.warnings.push(`case: ${size.x.toFixed(2)} by ${size.y.toFixed(2)}, not ${2 * D.caseR} by ${2 * D.lugY}`);
  return { group };
}
