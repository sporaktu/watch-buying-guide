// The mid-case: a round brushed band, four slim lugs that flow out of it in one skin and curve down, the polished bevel along each lug's
// outer edge, the polished wall between the lugs, the bright step round the case back, a dark inside, and the two spring bars.
// One quarter (x > 0, y > 0) is built and mirrored. From the front the lug is an outline (OUT); from the side two curves (dims.js).
// Marks: [R] read off a picture, [E] estimate. "Card" is the maker's 20mm_Black_Strap_Product_Card.png, straight on, 19.26 px a mm.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, lathe, merge, BRUSH_TILE, DEG, TAU } from '../../kit/geo.js';
import { D, lugTop, lugUnder } from './dims.js';

const R = D.bandR, T = D.bandTop;
const EDGE = 0.06;            // [E] the hairline bevel along the band's top
const FOOT = 0.1;             // [E] the bevel along its foot, and the lugs', this wide and EDGE high
const SIDE = 0.117;          // the same bevel measured sideways where the lug leaves the band, 31 degrees round
const Y0 = 9.8;               // [E] here the flank starts to leave the circle; the lug shows from under the bezel at 12.5
// NOT IN DIMS: the lug's outer edge, [|y|, x]. [R] card, the four lugs averaged to cancel its small tilt, plus 0.05 for their distance
// behind the bezel; Worn & Wound's straight front (17.29 px a mm) gives the same within 0.05. Before 12.5 it is under the bezel: [E].
const OUT = [[12.5, 14.72], [13, 14.34], [13.5, 14.0], [14, 13.73], [14.5, 13.47], [15, 13.24], [15.5, 13.02], [16, 12.82], [17, 12.45], [18, 12.15], [19, 11.92], [20, 11.72], [21, 11.57], [21.7, 11.44], [22.25, 11.32]];
// NOT IN DIMS: the polished bevel along the outer edge: its width seen from the front, and its depth square to the lug's top. [R] card and
// side-crop.png: a hairline at the band, 0.25 at mid-lug, and at the tip it takes the corner off (from x 11.4 to 10.85).
const WIDE = [[12.6, 0.07], [14, 0.09], [16, 0.15], [18, 0.22], [20, 0.3], [21, 0.36], [21.7, 0.42], [22.25, 0.46]];
const DEEP = [[12.6, EDGE], [14, 0.11], [16, 0.22], [18, 0.34], [20, 0.45], [21.4, 0.54], [22.25, 0.56]];
const TIP_FACET = 21.2, TIP_Z = -1.12;   // NOT IN DIMS: [R] 01WMB_3.png, the underside's last millimetre is a separate polished facet; its lean is [E]
const END = 21.6;             // [R] card: beyond this the lug's top is its polished end
const IN = 0.07;              // [R] the bright line along the lug's inner edge
const ROOT = 0.3;             // [R] card, the rounded corner between lug and band
const HOLES = { crown: 1.5, pusher: 1.3 };   // [E] radii of the holes in the band

const mix = (a, b, t) => a + (b - a) * t;
const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
const circle = (y, r = R) => Math.sqrt(Math.max(0, r * r - y * y));
/** A smooth line through [v, w] points that never swings past them (monotone cubic). */
function curve(pts) {
  const n = pts.length, s = [], m = [];
  for (let i = 0; i < n - 1; i++) s.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? s[0] : i === n - 1 ? s[n - 2] : s[i - 1] * s[i] <= 0 ? 0 : 2 * s[i - 1] * s[i] / (s[i - 1] + s[i]));
  return (v) => {
    if (v <= pts[0][0]) return pts[0][1];
    if (v >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0; while (v > pts[i + 1][0]) i++;
    const h = pts[i + 1][0] - pts[i][0], t = (v - pts[i][0]) / h, u = 1 - t;
    return pts[i][1] * (1 + 2 * t) * u * u + h * m[i] * t * u * u + pts[i + 1][1] * t * t * (3 - 2 * t) - h * m[i + 1] * t * t * u;
  };
}
/** fn from a to b with its small unevenness averaged out over about w: readings a tenth of a millimetre out show as waves in polished steel. Both ends stay. */
function eased(fn, a, b, w) {
  const n = 240, m = Math.max(1, Math.round(w / 2 / (b - a) * n)), at = (v, i) => (i < 0 ? 2 * v[0] - v[-i] : i > n ? 2 * v[n] - v[2 * n - i] : v[i]);
  let v = span(a, b, n).map(fn);
  for (let k = 0; k < 3; k++) v = v.map((_, i) => { let s = 0; for (let j = -m; j <= m; j++) s += at(v, i + j); return s / (2 * m + 1); });
  return (x) => { const f = Math.min(n - 1e-9, Math.max(0, (x - a) / (b - a) * n)), i = Math.floor(f); return mix(v[i], v[i + 1], f - i); };
}
/** A sheet through rows of points, turned to face `toward`. uv(p, i, j) in mm, u along the grain. */
function sheet(P, toward, uv = (p) => [p[1], p[0]]) {
  const make = (flip) => gridGeo(P.length, P[0].length, (i, j, o) => { [o[0], o[1], o[2]] = P[i][j]; }, (i, j, o) => { const t = uv(P[i][j], i, j); o[0] = t[0] / BRUSH_TILE; o[1] = t[1] / BRUSH_TILE; }, { flip });
  const g = make(false), n = g.attributes.normal;
  let sum = 0; for (let i = 0; i < n.count; i++) sum += n.getX(i) * toward[0] + n.getY(i) * toward[1] + n.getZ(i) * toward[2];
  return sum < 0 ? make(true) : g;
}
function mirrored(g, sx, sy) {
  if (sx > 0 && sy > 0) return g;
  const o = g.clone(), uv = o.attributes.uv, ix = o.index.array;
  for (const name of ['position', 'normal']) { const a = o.attributes[name]; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * sx, a.getY(i) * sy); }
  if (sy < 0) for (let i = 0; i < uv.count; i++) uv.setX(i, -uv.getX(i));
  if (sx * sy < 0) for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
  return o;
}
/** True normals for a piece of the band: straight out from the axis. */
function radial(g) {
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const l = Math.hypot(p.getX(i), p.getY(i)); n.setXYZ(i, p.getX(i) / l, p.getY(i) / l, 0); }
  return g;
}
/** A piece of the band from angle a0 to a1 (degrees) with a round hole of radius rh at (deg, z); the hole's dark wall and floor go to `dark`. */
function holed(a0, a1, deg, hz, rh, dark) {
  const x0 = (a0 - deg) * DEG * R, x1 = (a1 - deg) * DEG * R, y0 = EDGE - hz, y1 = T - EDGE - hz, angles = Array.from({ length: 72 }, (_, i) => TAU * i / 72 + 0.01);
  for (const [x, y] of [[x1, y1], [x0, y1], [x0, y0], [x1, y0]]) angles.push((Math.atan2(y, x) + TAU) % TAU);
  angles.sort((p, q) => p - q);
  const reach = (t) => { const c = Math.cos(t), s = Math.sin(t); return Math.min(c > 0 ? x1 / c : x0 / c, s > 0 ? y1 / s : y0 / s); };
  const on = (t, d, r, o) => { const w = deg * DEG + d * Math.cos(t) / R; o[0] = r * Math.cos(w); o[1] = r * Math.sin(w); o[2] = hz + d * Math.sin(t); };
  const at = (j) => angles[j % angles.length];
  dark.push(gridGeo(2, angles.length, (i, j, o) => on(at(j), rh, i ? R : R - 1, o), (i, j, o) => { o[0] = o[1] = 0; }, { closedJ: true }),
    gridGeo(2, angles.length, (i, j, o) => on(at(j), i ? rh : 0.001, R - 1, o), (i, j, o) => { o[0] = o[1] = 0; }, { closedJ: true }));
  return radial(gridGeo(9, angles.length, (i, j, o) => on(at(j), mix(rh, reach(at(j)), i / 8), R, o),
    (i, j, o) => { const d = mix(rh, reach(at(j)), i / 8); o[0] = (deg * DEG * R + d * Math.cos(at(j))) / BRUSH_TILE; o[1] = (hz + d * Math.sin(at(j))) / BRUSH_TILE; }, { closedJ: true }));
}

function quarter() {
  const satin = [], shiny = [], X = [1, 0.3, 0], UP = [0, 0.3, 1], DOWN = [0, 0, -1];
  // the outline: on the circle up to Y0, the measured line from Y1 on, and between them one curve that takes up the slope of both
  const Y1 = 13.4, seen = eased(curve(OUT), 12.5, D.lugTipY, 1.4), x0 = circle(Y0), m0 = -Y0 / x0, x1 = seen(Y1), m1 = (seen(Y1 + 0.1) - seen(Y1 - 0.1)) / 0.2;
  const out = (y) => {
    if (y <= Y0) return circle(y);
    if (y >= Y1) return seen(y);
    const h = Y1 - Y0, t = (y - Y0) / h, u = 1 - t; return x0 * (1 + 2 * t) * u * u + h * m0 * t * u * u + x1 * t * t * (3 - 2 * t) - h * m1 * t * t * u;
  };
  const wide = eased(curve(WIDE), 8, D.lugTipY, 1.6), deep = eased(curve(DEEP), 8, D.lugTipY, 1.6), sole0 = eased(lugUnder, 8, D.lugTipY, 1.6);
  const under = (y) => (y <= TIP_FACET ? Math.min(0, sole0(y)) : mix(sole0(TIP_FACET), TIP_Z, (y - TIP_FACET) / (D.lugTipY - TIP_FACET)));

  // the lug's top from the side, by its own length t, because it ends upright
  const knots = [[11.6, T], [12.6, T], ...[14, 16.2, 18.6, 20.3, 21.4, 21.95].map((y) => [y, lugTop(y)]), [D.lugTipY, lugTop(D.lugTipY)], [D.lugTipY, TIP_Z]], len = [0];
  for (let i = 1; i < knots.length; i++) len.push(len[i - 1] + Math.hypot(knots[i][0] - knots[i - 1][0], knots[i][1] - knots[i - 1][1]));
  const all = len[len.length - 1], ty = eased(curve(knots.map((k, i) => [len[i], k[0]])), 0, all, 1.3), tz = eased(curve(knots.map((k, i) => [len[i], k[1]])), 0, all, 1.3);
  const row = (y, z, ny, nz) => ({ y, z, back: (d) => [y - ny * d, z - nz * d] });
  const rows = [...span(Y0, 11.6, 9).slice(0, -1).map((y) => row(y, T, 0, 1)), ...[...span(0, all, 84), ...span(0, all, 1200).filter((t, i) => i % 3 === 0 && ty(t) > 16.1 && ty(t) < 16.7)].sort((p, q) => p - q).map((t) => {
    const a = Math.max(0, t - 0.15), b = Math.min(all, t + 0.15), dy = ty(b) - ty(a), dz = tz(b) - tz(a), l = Math.hypot(dy, dz); return row(ty(t), tz(t), -dz / l, dy / l);
  })];
  for (const r of rows) { [r.fy, r.fz] = r.back(deep(r.y)); r.x = out(r.fy); r.in = out(r.y) - wide(r.y); }
  const last = rows[rows.length - 1]; last.fz = under(last.fy);
  let run = R * Math.asin(Y0 / R);                         // the grain runs on from the band
  rows.forEach((r, i) => { if (i) run += Math.hypot(r.x - rows[i - 1].x, r.fy - rows[i - 1].fy); r.s = run; r.low = Math.min(under(r.fy) + EDGE, r.fz - 1e-3); });

  const flank = sheet(rows.map((r) => span(r.low, r.fz, 6).map((z) => [r.x, r.fy, z])), X, (p, i) => [rows[i].s, p[2]]), fn = flank.attributes.normal;
  for (let j = 0; j < 7; j++) fn.setXYZ(j, circle(Y0) / R, Y0 / R, 0);   // the first row's normals are the band's, or the seam shows in the brushing
  satin.push(flank);
  shiny.push(sheet(rows.map((r) => [[r.x, r.fy, r.fz], [r.in, r.y, r.z]]), [0.7, 0.3, 0.7]));
  shiny.push(sheet(rows.map((r) => [[r.x, r.fy, r.low], [r.x - SIDE, r.fy, under(r.fy)]]), [0.7, 0, -0.7]));

  // the inner side: round the case up to the corner, round the corner, then straight to the tip
  const cx = D.lugX - ROOT, cy = circle(cx, R + ROOT), yLow = cy - ROOT;
  const inner = (y, r) => (y < yLow ? circle(y, r) : y < cy ? cx + Math.sqrt(Math.max(0, ROOT * ROOT - (y - cy) ** 2)) : D.lugX);
  const lip = ROOT + IN, topIn = (y) => (y > cy ? D.lugX + IN : y > cy - lip ? cx + Math.sqrt(lip * lip - (y - cy) ** 2) : circle(y, R - EDGE));
  const topRow = (r) => { const a = topIn(r.y); return span(Math.min(a, r.in - 0.005), r.in, 5).map((x) => [x, r.y, r.z]); };
  const cut = rows.findIndex((r) => r.y > END), grain = (p, i) => [rows[i].s, p[0]];
  satin.push(sheet(rows.slice(0, cut + 1).map(topRow), UP, grain));
  shiny.push(sheet(rows.slice(cut).map(topRow), [0, 1, 0.3]));
  const arm = rows.filter((r) => r.y > cy + 0.02), first = { y: cy, z: lugTop(cy), back: (d) => [cy, lugTop(cy) - d] }, side = [first, ...arm];
  shiny.push(sheet(side.map((r) => [[D.lugX + IN, r.y, r.z], [D.lugX, ...r.back(IN)]]), [-0.7, 0, 0.7]));
  satin.push(sheet(side.map((r) => { const [y, z] = r.back(IN), lo = under(y); return span(Math.min(lo, z - 1e-3), z, 4).map((q) => [D.lugX, y, q]); }), [-1, 0, 0], (p) => [p[1], p[2]]));
  const turn = span(0, Math.atan2(-cy, -cx), 10).map((a) => [cx + ROOT * Math.cos(a), cy + ROOT * Math.sin(a)]);
  shiny.push(sheet(turn.map(([x, y]) => [[x, y, lugTop(y) - IN], [x, y, under(y)]]), [-0.7, 0.7, 0]));
  shiny.push(sheet(turn.map(([x, y]) => { const l = Math.hypot(x - cx, y - cy); return [[x + (x - cx) / l * IN, y + (y - cy) / l * IN, lugTop(y)], [x, y, lugTop(y) - IN]]; }), [-0.3, 0.3, 0.8]));

  // underneath: flat and brushed, then the small polished facet at the tip; a riser where it stands below the case's rim
  const reach = (y) => (y <= last.fy ? out(y) - SIDE : mix(out(last.fy) - SIDE, last.in, (y - last.fy) / (last.y - last.fy)));
  const sole = (ys) => sheet(ys.map((y) => { const b = reach(y), a = Math.min(inner(y, R - FOOT), b - 0.002); return span(a, b, 4).map((x) => [x, y, under(y)]); }), DOWN);
  satin.push(sole([...span(10.4, yLow, 20).slice(0, -1), ...span(yLow, cy, 6).slice(0, -1), ...span(cy, TIP_FACET, 14)]));
  shiny.push(sole([...span(TIP_FACET, last.fy, 4).slice(0, -1), last.fy, D.lugTipY]));
  shiny.push(sheet(span(12.9, cy, 12).map((y) => [[circle(y, R - FOOT), y, 0.05], [circle(y, R - FOOT), y, under(y)]]), [-0.7, -0.7, 0]));
  return { satin, shiny };
}

export function buildCase({ F, report }) {
  const group = new THREE.Group(), satin = [], shiny = [], dark = [], q = quarter();
  for (const sx of [1, -1]) for (const sy of [1, -1]) { for (const g of q.satin) satin.push(mirrored(g, sx, sy)); for (const g of q.shiny) shiny.push(mirrored(g, sx, sy)); }
  // the band beside the lugs: three holed pieces on the crown's side, one plain piece opposite
  const a = Math.asin(Y0 / R) / DEG;
  satin.push(holed(-11, 11, 0, D.crownZ, HOLES.crown, dark), holed(11, a, D.pusherDeg, D.pusherZ, HOLES.pusher, dark), holed(-a, -11, -D.pusherDeg, D.pusherZ, HOLES.pusher, dark));
  satin.push(radial(sheet(span(180 - a, 180 + a, 40).map((w) => span(EDGE, T - EDGE, 4).map((z) => [R * Math.cos(w * DEG), R * Math.sin(w * DEG), z])), [-1, 0, 0], (p) => [-R * Math.atan2(p[1], -p[0]), p[2]])));
  // the wall between the lugs is polished [R] wrist-side.png, 01WMB_3.png; it starts inside the lugs
  const w0 = Math.asin(12.35 / R), wall = (from) => lathe([[[R, EDGE], [R, T - EDGE]]], { segs: 72, phi0: from, phiLen: Math.PI - 2 * w0 });
  shiny.push(wall(w0), wall(Math.PI + w0));
  // the band's edges, its flat top under the bezel, and the foot with the bright step round the back
  const seat = D.backR + 0.05;
  shiny.push(lathe([[[R, T - EDGE], [R - EDGE, T]], [[R - EDGE, T], [17.5, T]], [[R - FOOT, 0], [R, EDGE]], [[18.42, 0], [R - FOOT, 0]], [[18.36, 0.06], [18.42, 0]], [[seat + 0.05, 0.06], [18.36, 0.06]], [[seat, 0.11], [seat + 0.05, 0.06]], [[seat, 1], [seat, 0.11]]], { segs: 200 }));
  // the inside: a wall that faces both ways, a floor ring over the back's rim and one under the dial
  dark.push(lathe([[[17.6, T - 0.02], [17.6, 0.9]], [[17.7, 0.9], [17.7, T - 0.02]], [[15.7, 0.95], [18.1, 0.95]], [[18.1, 0.98], [15.7, 0.98]], [[15.7, 4.4], [17.7, 4.4]], [[17.7, 4.43], [15.7, 4.43]]], { segs: 120 }));

  const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; group.add(o); return o; };
  add(merge(satin), F.satin, 'case brushed'); add(merge(shiny), F.steel, 'case polished'); add(merge(dark), F.dark, 'case inside');
  // the spring bars: a tube stepped down to the thin ends that stand in the lugs [E]
  const h = D.lugX - 0.3, r = D.barR, e = 0.08, half = [[[0.32, h + 0.75], [0.32, h]], [[0.32, h], [r - e, h]], [[r - e, h], [r, h - e]]];
  const flip = half.map((l) => l.map(([x, z]) => [x, -z]).reverse());
  const bar = lathe([...half, [[r, h - e], [r, e - h]], ...flip].map((l) => (l[0][1] >= l[1][1] ? l.slice().reverse() : l)), { segs: 24 });
  bar.rotateY(Math.PI / 2);
  for (const s of [1, -1]) add(bar, F.steel, 'spring bar').position.set(0, s * D.barY, D.barZ);

  const triangles = group.children.reduce((n, m) => n + m.geometry.index.count / 3, 0), box = new THREE.Box3().setFromObject(group);
  if (report) {
    report.case = { triangles };
    if (triangles > 45000) report.warnings.push(`case: ${triangles} triangles, over 45000`);
    if (Math.abs(box.max.y - D.lugTipY) > 0.03 || Math.abs(box.min.y + D.lugTipY) > 0.03) report.warnings.push(`case: the lugs reach y ${box.max.y.toFixed(2)}`);
    group.traverse((o) => { if (o.isMesh && [...o.geometry.attributes.position.array, ...o.geometry.attributes.normal.array].some((v) => !Number.isFinite(v))) report.warnings.push(`case: ${o.name} has a broken point`); });
  }
  return { group };
}
