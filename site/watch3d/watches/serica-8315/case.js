// The head's steel and glass: mid-case and four lyre lugs, crown, crystal and what it stands on, the dark inside.
//
// A lug is four walls round one plan: the brushed flank (flankX), a rounded corner, the polished end face, and the satin
// inner face at half the lug gap. The brushed top (lugTop) and the polished facet close it above, the polished underside
// (lugUnder) below. Everything is built for x > 0, y > 0 and mirrored; `sheet` turns each copy to face outwards.
//
// The end face is hollow to the front and to the back (maker's pictures of both sides show a strip of it beyond the lug's
// crisp edges): it bulges in the middle of its height, where the watch is 46.5 long, and ends below in a flat bevel.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, gridGeo, lathe, merge } from '../../kit/geo.js';
import { D, flankX, lugTop, flankTop, ridgeX, lugUnder } from './dims.js';
import { BRACELET } from './band.js';

const IN = D.lugGap / 2;
const TIP = {
  back: 0.35,          // [R] the top edge of the end face stands this far behind its bulge (front picture)
  under: 0.42,         // [R] and the upper edge of the bevel this far (back picture)...
  crease: 1.0,         // [R] ...and its lower edge, on the underside, this far
  bevelH: 0.55,        // [E] height of that bevel
  corner: 0.16,        // [R] the upright corner between flank and end face is rounded off over this length
  bulge: 0.45,         // [E] height of the bulge, from the top, as a part of the face
};
const EDGE = 0.045;    // [R] bright line along the top edges
const FOOT = 0.04;     // [E] the same along the flank's lower edge
const TIP_Y = 20.2;    // from here on the flank is fitted to the lug's end
const STEP = 0.32;     // spacing of the stations along a flank
const HOLE = { r: 0.62, bore: 0.52, deep: 1.3 };   // [E] spring-bar hole: no picture shows it
// The polished slope round the back, [r, z] from the flank inwards: the two dark rings of the back picture are at 18.77
// and 18.25, the bright flat lip next to the back at 18.1.
const SLOPE = [[[D.caseR, 0], [19.1, -0.17], [18.84, -0.4]], [[18.84, -0.4], [18.72, -0.74]], [[18.72, -0.74], [18.5, -0.85], [18.27, -0.91]], [[18.27, -0.91], [D.underR, D.underZ]], [[D.underR, D.underZ], [17.96, D.underZ]]];
const ROOT_R = 18.9;                              // [E] the case wall over the lugs' roots
const SEAT_R = 15.28, SEAT_Z = 8.27;               // the tube the crystal stands on, inside the bezel's wall
const GLASS = { outer: 0.13, inner: 0.07, soft: 0.06, round: 0.5 };   // reflection of the two shells; radius of the tall edge

const T = BRUSH_TILE;
const smooth = (v) => { const u = Math.min(1, Math.max(0, v)); return u * u * (3 - 2 * u); };
const mix = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

/** A surface through rows of points, turned to face `out(p)`; `normal(p, i, j)` replaces the worked-out normals, `even`
 *  averages them over that many rows either way, so that a long polished face mirrors straight lines straight. */
function sheet(rows, uv, out, { normal = null, color = null, even = 0 } = {}) {
  const make = (flip) => gridGeo(rows.length, rows[0].length, (i, j, o) => { const p = rows[i][j]; o[0] = p[0]; o[1] = p[1]; o[2] = p[2]; },
    (i, j, o) => { const t = uv(rows[i][j], i, j); o[0] = t[0]; o[1] = t[1]; }, { flip, color: color ? (i, j, o) => { o[0] = o[1] = o[2] = color(rows[i][j]); } : null });
  let g = make(false), sum = 0;
  const P = g.attributes.position, N = g.attributes.normal;
  for (let k = 0; k < P.count; k++) { const d = out([P.getX(k), P.getY(k), P.getZ(k)]); sum += d[0] * N.getX(k) + d[1] * N.getY(k) + d[2] * N.getZ(k); }
  if (sum < 0) { g.dispose(); g = make(true); }
  if (normal) {
    const M = g.attributes.normal, w = rows[0].length;
    rows.forEach((row, i) => row.forEach((p, j) => { const n = normal(p, i, j), l = Math.hypot(...n); M.setXYZ(i * w + j, n[0] / l, n[1] / l, n[2] / l); }));
  }
  if (even) {
    const N = g.attributes.normal, w = rows[0].length, h = rows.length, old = Float32Array.from(N.array);
    for (let i = 0; i < h; i++) for (let j = 0; j < w; j++) {
      const reach = Math.min(even, i, h - 1 - i), n = [0, 0, 0];
      for (let k = -reach; k <= reach; k++) for (let c = 0; c < 3; c++) n[c] += old[((i + k) * w + j) * 3 + c] * (reach + 1 - Math.abs(k));
      const l = Math.hypot(...n); N.setXYZ(i * w + j, n[0] / l, n[1] / l, n[2] / l);
    }
  }
  return g;
}

// ---- mid-case and lugs ----

const slant = (D.lugTipY - D.lugTipOuterY) / (flankX(D.lugTipOuterY) - IN);
const tipY = (x) => D.lugTipY - slant * (x - IN);                       // the end face's bulge
/** The corner of flank and end face, `back` behind the bulge. */
function cornerAt(back) { let x = flankX(D.lugTipOuterY); for (let k = 0; k < 20; k++) x = flankX(tipY(x) - back); return [x, tipY(x) - back]; }
const slopeZ = (r) => { const p = SLOPE[0]; for (let i = 0; i < p.length - 1; i++) if (r >= p[i + 1][0]) return mix(p[i][1], p[i + 1][1], (p[i][0] - r) / (p[i][0] - p[i + 1][0])); return p[p.length - 1][1]; };
/** Lower edge of the flank: the lug's underside, or the slope where the outline dips inside the case's circle. */
const footZ = (y) => { const r = Math.hypot(flankX(y), y); return Math.min(lugUnder(y), r < D.caseR ? slopeZ(r) : 0); };
/** The lug's underside, crowned by 0.05 across so that it never mirrors one flat patch. */
const underZ = (x, y) => { const f = (x - IN) / (flankX(y) - IN); return lugUnder(y) - 0.05 * 4 * f * (1 - f) * smooth((y - 13) / 4); };
const planN = (y) => { const h = 1e-3, m = (flankX(y + h) - flankX(Math.max(0, y - h))) / (y < h ? y + h : 2 * h), l = Math.hypot(1, m); return y < h ? [1, 0] : [1 / l, -m / l]; };

/** Everything the quarter x > 0, y > 0 is made of, as rows of points. */
function quarter() {
  // Levels down the end face: how far behind the bulge, and the height for a given top and foot.
  const levels = [];
  for (let k = 0; k <= 12; k++) {
    const w = k / 12, b = TIP.bulge;
    levels.push({ back: w < b ? TIP.back * (1 - w / b) ** 2 : TIP.under * ((w - b) / (1 - b)) ** 2, z: (top, foot) => mix(top, foot + TIP.bevelH, w) });
  }
  const main = levels.length;
  for (let k = 1; k <= 4; k++) {
    const q = k / 4, swell = 0.05 * Math.sin(Math.PI * q);
    levels.push({ back: mix(TIP.under, TIP.crease, q) - swell, z: (top, foot) => foot + TIP.bevelH * (1 - q) - swell });
  }

  // The rim: the path along the top edge of the walls, from 3 o'clock round the corner to the inner tip.
  const c0 = cornerAt(TIP.back), yA = c0[1] - TIP.corner, xB = c0[0] - TIP.corner, endY = (x) => tipY(x) - TIP.back;
  let yE = endY(IN); for (let k = 0; k < 20; k++) yE = endY(ridgeX(yE));
  const u = []; { const n = Math.round(yA / STEP); for (let i = 0; i <= n; i++) u.push(yA * i / n); }
  const inset = (p, n) => [p[0] - n[0] * EDGE, p[1] - n[1] * EDGE, p[2]];
  const ln = Math.hypot(1, slant), endN = [slant / ln, 1 / ln];
  const flankRim = u.map(y => ({ p: [flankX(y), y, flankTop(y)], n: planN(y) }));
  const E = u.map(y => { const e = y + (yE - 0.16 - yA) * smooth((y - 15.5) / (yA - 15.5)); return [Math.min(ridgeX(e), flankX(e) - 0.085), e, lugTop(e)]; });
  const Eend = [ridgeX(yE), yE - EDGE, lugTop(yE - EDGE)], B = [xB, endY(xB), flankTop(endY(xB))];
  const facetRows = u.map((y, i) => [E[i], inset(flankRim[i].p, flankRim[i].n)]).concat([[Eend, inset(B, endN)]]);
  const K = 7, facet = facetRows.map(([e, t]) => {
    const w = t[0] - e[0], row = [];
    for (let k = 0; k <= K; k++) { const f = k / K, p = mix3(e, t, f), s = 0.012 * w * 4 * f * (1 - f); row.push([p[0] + s * 0.4, p[1], p[2] + s]); }
    return row;
  });

  // Columns of the end face, from the inner corner outwards: their points on the top edge.
  const wallTop = facet[facet.length - 1].map((p, k) => [k === K ? B[0] : p[0], endY(k === K ? B[0] : p[0]), p[2] - EDGE]);
  wallTop.unshift([IN, endY(IN), lugTop(endY(IN)) - EDGE]);
  const reach = (l) => cornerAt(l.back)[0];
  const end = wallTop.map((p) => levels.map((l, i) => {
    const f = (p[0] - IN) / (xB - IN), x = p[0] + f * (reach(l) - c0[0]), swell = 0.03 * 4 * f * (1 - f) * Math.min(1, i / 3, (levels.length - 1 - i) / 3), y = tipY(x) - l.back + swell;
    const foot = underZ(x, tipY(x) - TIP.crease);
    return [x, y, l.z(p[2], foot)];
  }));
  const side = levels.map(l => {                                       // the flank's edge at the corner
    const y = cornerAt(l.back)[1] - TIP.corner, top = flankTop(yA) - EDGE, foot = footZ(cornerAt(TIP.crease)[1] - TIP.corner);
    return [flankX(y), y, l.z(top, foot)];
  });
  const corner = levels.map((l, i) => {
    const a = side[i], b = end[end.length - 1][i], c = cornerAt(l.back), m = [c[0], c[1], (a[2] + b[2]) / 2], row = [];
    for (let k = 0; k <= 5; k++) { const t = k / 5; row.push(mix3(mix3(a, m, t), mix3(m, b, t), t)); }
    return row;
  });

  // The flank: straight columns up to TIP_Y, then a patch fitted between them and the corner.
  const rim = [...side].reverse(), len = [0];
  for (let k = 1; k < rim.length; k++) len.push(len[k - 1] + Math.hypot(rim[k][1] - rim[k - 1][1], rim[k][2] - rim[k - 1][2]));
  const v = len.map(l => l / len[len.length - 1]), top = (y) => flankTop(y) - EDGE, foot = (y) => footZ(y) + (y < TIP_Y ? FOOT : FOOT * (1 - smooth((y - TIP_Y) / 0.8)));
  const flank = u.filter(y => y < TIP_Y - STEP / 2).concat([TIP_Y]).map(y => v.map(t => [flankX(y), y, mix(foot(y), top(y), t)]));
  const L = flank[flank.length - 1], last = rim.length - 1, N = 12;
  for (let i = 1; i <= N; i++) {
    const s = i / N, yb = mix(TIP_Y, rim[0][1], s), yt = mix(TIP_Y, rim[last][1], s), b = [0, yb, foot(yb)], t = [0, yt, top(yt)];
    flank.push(v.map((w, j) => {
      const at = (c) => mix(L[j][c], rim[j][c], s) + mix(b[c], t[c], w) - mix(mix(L[0][c], L[last][c], w), mix(rim[0][c], rim[last][c], w), s);
      return i === N ? [...rim[j]] : [flankX(at(1)), at(1), at(2)];
    }));
  }

  // The lug's underside, from under the slope to the bevel.
  const under = [], Y0 = 9.4;
  for (let i = 0; i <= 44; i++) {
    const row = [], s = i / 44;
    for (let k = 0; k <= 10; k++) {
      let x = 12, y = 12;
      for (let n = 0; n < 12; n++) {
        const yEnd = tipY(x) - TIP.crease; y = mix(Y0, yEnd, s);
        const xi = Math.max(IN, Math.sqrt(Math.max(0, 18.5 * 18.5 - y * y))), xo = flankX(y) - FOOT * (1 - smooth((y - TIP_Y) / 0.8));
        x = mix(xi, Math.max(xi, xo), k / 10);
      }
      row.push([x, y, underZ(x, y)]);
    }
    under.push(row);
  }
  const brushedTop = facet.map((row, i) => {
    const e = row[0], isEnd = i === facet.length - 1, xi = Math.max(IN + EDGE, Math.sqrt(Math.max(0, 18.6 * 18.6 - e[1] * e[1]))), out = [];
    for (let k = 0; k <= 4; k++) { const x = mix(xi, e[0], k / 4), y = isEnd ? endY(x) - EDGE : e[1]; out.push([x, y, isEnd ? lugTop(y) : e[2]]); }
    return out;
  });
  return { facet, flankRim, wallTop, end, main, corner, flank, under, brushedTop, B, side };
}

/** The lug's inner face, flat, with a real hole for the spring bar. */
function innerFace(q, put) {
  const from = Math.sqrt(D.caseEndR ** 2 - IN * IN) - 0.3, low = [], high = [], to = D.lugTipY - TIP.crease;
  for (let i = 0; i <= 24; i++) low.push([mix(from, to, i / 24), lugUnder(mix(from, to, i / 24))]);
  const end = q.end[0].map(p => [p[1], p[2]]).reverse(), yT = end[end.length - 1][0];
  for (let i = 1; i <= 28; i++) { const y = mix(yT, from, i / 28); high.push([y, lugTop(y) - EDGE]); }
  const outline = low.slice(0, -1).concat(end, high), [hy, hz] = BRACELET.hinge, hole = [], n = 40;
  for (let k = 0; k < n; k++) hole.push([hy + HOLE.r * Math.cos(TAU * k / n), hz + HOLE.r * Math.sin(TAU * k / n)]);
  const v2 = (l) => l.map(p => new THREE.Vector2(p[0], p[1])), pts = outline.concat(hole);
  const faces = THREE.ShapeUtils.triangulateShape(v2(outline), [v2(hole)]), P = [], N = [], U = [];
  const flip = put([1, 0, 0])[0] * put([0, 1, 0])[1] > 0;              // a mirrored copy winds the other way
  for (const f of faces) {
    const [a, b, c] = f.map(i => pts[i]), ccw = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) > 0;
    for (const p of (ccw === flip ? [a, c, b] : [a, b, c])) { P.push(...put([IN, p[0], p[1]])); N.push(...put([-1, 0, 0])); U.push(p[0] / T, p[1] / T); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(P.map((_, i) => i).slice(0, P.length / 3));
  const ring = (r, x) => { const row = []; for (let k = 0; k <= n; k++) row.push(put([x, hy + r * Math.cos(TAU * k / n), hz + r * Math.sin(TAU * k / n)])); return row; };
  const c = put([0, hy, hz]), inward = (p) => [0, c[1] - p[1], c[2] - p[2]], uv = (p) => [p[1] / T, p[2] / T], sx = put([1, 0, 0])[0];
  const lip = sheet([ring(HOLE.r, IN), ring(HOLE.bore, IN + 0.1)], uv, (p) => { const d = inward(p); return [-sx, d[1], d[2]]; });
  const bore = [sheet([ring(HOLE.bore, IN + 0.1), ring(HOLE.bore, IN + HOLE.deep)], uv, inward), sheet([ring(HOLE.bore, IN + HOLE.deep), ring(0.001, IN + HOLE.deep)], uv, () => [-sx, 0, 0])];
  return { face: g, lip, bore: merge(bore) };
}

function body(M, report, checks) {
  const q = quarter(), flanks = [], tops = [], polished = [], faces = [], bores = [];
  const along = [0]; for (let i = 1; i < q.facet.length; i++) { const a = q.facet[i - 1][0], b = q.facet[i][0]; along.push(along[i - 1] + Math.hypot(b[1] - a[1], b[2] - a[2])); }
  // A little contact shade on the flank beside the crown's collar: the studio's reflections cannot show the crown there.
  const shade = (p) => { const d = Math.max(0, Math.hypot(p[1], p[2] - D.crownZ) - D.crownNeckR); return p[0] > 0 ? 1 - 0.55 * Math.exp(-d * d / 0.7) : 1; };
  for (const sx of [1, -1]) for (const sy of [1, -1]) {
    const put = (p) => [sx * p[0], sy * p[1], p[2]], map = (rows) => rows.map(r => r.map(put)), uv = (p) => [p[1] / T, p[2] / T], flat = (p) => [p[1] / T, p[0] / T];
    const outward = (p) => [sx, sy * 0.3 * Math.abs(p[1]) / 20, 0], endward = () => [0.4 * sx, sy, 0];
    flanks.push(sheet(map(q.flank), uv, outward, { color: shade, normal: (p, i, j) => { const n = planN(Math.abs(p[1])); return [sx * n[0], sy * n[1], 0.03 * (2 * j / (q.flank[0].length - 1) - 1)]; } }));
    tops.push(sheet(map(q.brushedTop), (p, i) => [sy * along[i] / T, p[0] / T], () => [0, 0, 1], { normal: (p) => { const y = Math.abs(p[1]), h = 0.01; return [0, -sy * (lugTop(y + h) - lugTop(y - h)) / (2 * h), 1]; } }));

    // bright lines: along the flank's top, round the corner, along the end face, and back along the inner edge
    const lastFacet = q.facet[q.facet.length - 1], cornerTop = q.corner[0];
    const line = q.flankRim.map((r, i) => [[r.p[0], r.p[1], r.p[2] - EDGE], q.facet[i][q.facet[i].length - 1]]);
    const cap = cornerTop.map((p, k) => { const a = q.facet[q.facet.length - 2].at(-1), b = lastFacet.at(-1), t = k / 5, m = mix3(a, b, t), d = [p[0] - m[0], p[1] - m[1]], l = Math.hypot(...d) || 1, w = Math.max(0, l - EDGE) / l; return [[p[0], p[1], p[2]], [m[0] + d[0] * w, m[1] + d[1] * w, m[2]]]; });
    const endLine = [...q.wallTop].reverse().map((p, k) => [p, k < lastFacet.length ? lastFacet[lastFacet.length - 1 - k] : q.brushedTop.at(-1)[0]]);
    const innerLine = q.brushedTop.filter(r => r[0][0] < IN + EDGE + 1e-6).map(r => [[IN, r[0][1], r[0][2] - EDGE], r[0]]);
    const upOut = (dx, dy) => () => [sx * dx, sy * dy, 1];
    polished.push(sheet(map(q.facet), flat, () => [0.3 * sx, 0, 1], { even: 5 }), sheet(map(line), uv, upOut(1, 0)), sheet(map(cap), uv, upOut(1, 1)), sheet(map(endLine), uv, upOut(0.4, 1)), sheet(map(innerLine), uv, upOut(-1, 0)));
    // the sliver of facet inside the rounded corner, lying as the facet does there; and the corner by the inner face
    const fan = cap.map(r => r[1]), hub = mix3(fan[0], fan[fan.length - 1], 0.5), [fa, fb] = [q.facet.at(-2), lastFacet], e1 = [0, 1, 2].map(c => fb.at(-1)[c] - fa.at(-1)[c]), e2 = [0, 1, 2].map(c => fa.at(-1)[c] - fa.at(-2)[c]);
    let fn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; if (fn[2] < 0) fn = fn.map(c => -c);
    polished.push(sheet([fan.map(() => put(hub)), fan.map(put)], flat, () => [0, 0, 1], { normal: () => put(fn) }));
    const nook = q.brushedTop.at(-1)[0], tipIn = put(q.wallTop[0]);
    polished.push(sheet([[tipIn, tipIn], [put([IN, nook[1], nook[2] - EDGE]), put(nook)]], flat, () => [0, 0, 1], { normal: () => [-0.4 * sx, 0.4 * sy, 0.8] }));
    // the end face and the rounded corner in one skin, then the bevel below in another
    const skin = q.corner.map((row, i) => row.concat([...q.end].reverse().slice(1).map(col => col[i])));
    polished.push(sheet(map(skin.slice(0, q.main)), uv, endward), sheet(map(skin.slice(q.main - 1)), uv, () => [0.4 * sx, sy, -1]));
    // underside and the thin line between it and the flank
    const h = 0.12, tilt = (p) => { const x = Math.abs(p[0]), y = Math.abs(p[1]); return [sx * (underZ(x + h, y) - underZ(x - h, y)) / (2 * h), sy * (underZ(x, y + h) - underZ(x, y - h)) / (2 * h), -1]; };
    polished.push(sheet(map(q.under), flat, () => [0, 0, -1], { normal: tilt }));
    const foot = q.flank.map(r => r[0]).map(p => { const n = planN(p[1]), w = FOOT * (1 - smooth((p[1] - TIP_Y) / 0.8)); return [p, [p[0] - n[0] * w, p[1] - n[1] * w, p[2] - w]]; });
    polished.push(sheet(map(foot), uv, () => [sx, 0, -1]));
    const inner = innerFace(q, put);
    faces.push(inner.face); polished.push(inner.lip); bores.push(inner.bore);
  }

  // The slope round the back. Its outer edge meets the flank's lower edge where the outline dips inside the circle.
  const outer = (a) => {
    const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
    if (c * D.caseEndR < IN) return [D.caseEndR, slopeZ(D.caseEndR)];
    let r = D.caseR; for (let k = 0; k < 12; k++) r = Math.min(D.caseR, flankX(r * s) / c);
    return [r - FOOT, slopeZ(r) + 0.002];
  };
  const rows = []; for (let i = 0; i <= 5; i++) { const row = []; for (let j = 0; j <= 360; j++) { const a = TAU * j / 360, [R, z] = outer(a), r = i === 0 ? R : mix(R - 0.03, SLOPE[1][0][0], (i - 1) / 4); row.push([r * Math.cos(a), r * Math.sin(a), i === 0 ? z : slopeZ(r)]); } rows.push(row); }
  polished.push(sheet(rows, (p) => [p[0] / T, p[1] / T], () => [0, 0, -1]), lathe(SLOPE.slice(1).map(r => [...r].reverse()).reverse(), { segs: 360 }));

  // The case wall between the lugs, brushed round, with a bright edge. Over the lugs' roots, where their tops fall a little
  // away from the bezel, it stands further in. The plate on top is under the bezel.
  const half = Math.asin((IN + 0.1) / D.caseEndR), edgeZ = D.caseTop - 0.06, wall = [lathe([[[ROOT_R, 4.2], [ROOT_R, edgeZ]]], { segs: 180 })], rim = [lathe([[[ROOT_R, edgeZ], [ROOT_R - 0.06, D.caseTop]]], { segs: 180 })];
  const plate = [lathe([[[ROOT_R - 0.06, D.caseTop], [SEAT_R, D.caseTop]]], { segs: 180 })];
  for (const mid of [Math.PI / 2, -Math.PI / 2]) {
    const opt = { segs: 72, phi0: mid - half, phiLen: 2 * half };
    wall.push(lathe([[[D.caseEndR, slopeZ(D.caseEndR)], [D.caseEndR, edgeZ]]], opt));
    rim.push(lathe([[[D.caseEndR, edgeZ], [D.caseEndR - 0.06, D.caseTop]]], opt));
    plate.push(lathe([[[D.caseEndR - 0.06, D.caseTop], [ROOT_R - 0.1, D.caseTop]]], opt));
    for (const t of [-1, 1]) {
      const c = Math.cos(mid + t * half), n = Math.sin(mid + t * half), at = (R, z) => [R * c, R * n, z];
      wall.push(sheet([[at(ROOT_R - 0.05, 4.2), at(D.caseEndR, 4.2)], [at(ROOT_R - 0.05, D.caseTop), at(D.caseEndR - 0.03, D.caseTop - 0.03)]], (q) => [q[1] / T, q[2] / T], () => [c, 0, 0]));
    }
  }

  // Dark: behind the gap under the bezel, in the groove round the back, and all round the inside.
  const dark = M.gasket.clone(); dark.name = 'case inside'; dark.side = THREE.DoubleSide;
  const inside = lathe([
    [[18.7, D.caseTop - 0.05], [18.7, D.bezelZ0 - 0.01]], [[17.96, D.underZ], [17.96, -0.5]], [[17.96, -0.5], [0, -0.5]],
    [[SEAT_R - 0.02, D.caseTop - 0.05], [SEAT_R - 0.02, SEAT_Z]], [[SEAT_R - 0.02, D.dialZ - 0.35], [0, D.dialZ - 0.35]],
  ], { segs: 180 });

  const g = q.flank.at(-1).at(-1);
  checks.lugLength = +(2 * Math.max(...q.end.flat().map(p => p[1]))).toFixed(2);
  checks.lugTip = g.map(n => +n.toFixed(2));
  if (Math.abs(checks.lugLength - 2 * D.lugTipY) > 0.05) report.warnings.push(`case: the lugs are ${checks.lugLength} tip to tip, not ${2 * D.lugTipY}`);
  return [
    part(merge(flanks), M.brushedAO, 'case flanks'), part(merge(tops), M.brushed, 'lug tops'), part(merge([...polished, ...rim]), M.polished, 'case polish'),
    part(merge(faces), M.satin, 'lug inner faces'), part(merge(wall), M.satin, 'case wall between the lugs'), part(merge(plate), M.satin, 'case top', { cast: false }),
    part(merge(bores), M.gasket, 'spring-bar holes', { cast: false }), part(inside, dark, 'case inside', { cast: false }),
    part(lathe([[[SEAT_R, D.caseTop - 0.05], [SEAT_R, SEAT_Z]], [[SEAT_R, SEAT_Z], [D.rehautR - 0.04, SEAT_Z]]], { segs: 200 }), M.rehaut, 'crystal seat', { cast: false }),
  ];
}

// ---- crown ----

/** The crown, built along +Z with z the distance from the watch's middle, then laid along +X. Each flute is a V of 86
 *  degrees with a rounded floor; a cone cuts the teeth off at each end, so their ends show as points. */
function crown(M) {
  const R = D.crownR, n = D.crownTeeth, pitch = TAU / n, land = 0.035, soft = 0.17;
  const front = (r) => D.crownX1 - (r - D.crownDomeR) / (R - D.crownDomeR) * 0.3, back = (r) => D.crownX0 + (r - D.crownNeckR) / (R - D.crownNeckR) * 0.55;
  // half a flute from its floor to its crest: tangential t, radial r and the slope there
  const tc = R * Math.sin(pitch / 2) - land / 2, rc = R * Math.cos(pitch / 2), bow = (t) => Math.sqrt(t * t + soft * soft);
  const m = (rc - D.crownRootR) / (bow(tc) - soft), half = [0, 0.035, 0.07, 0.11, 0.16, 0.22, 0.31, 0.42, tc].map(t => ({ t, r: D.crownRootR + m * (bow(t) - soft), k: m * t / bow(t) }));
  const pts = [];
  for (let f = 0; f < n; f++) {
    const a = f * pitch, put = ({ t, r, k }, s) => { const l = Math.hypot(1, k), x = r, y = s * t, nx = 1 / l, ny = -s * k / l; pts.push({ x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a), nx: nx * Math.cos(a) - ny * Math.sin(a), ny: nx * Math.sin(a) + ny * Math.cos(a) }); };
    for (let k = half.length - 1; k > 0; k--) put(half[k], -1);
    for (let k = 0; k < half.length; k++) put(half[k], 1);
  }
  const P = [], N = [], U = [], C = [], I = [];
  const add = (p, nn, z, c) => { P.push(p[0], p[1], z); N.push(...nn); U.push(p[0] / T, z / T); C.push(c, c, c); return P.length / 3 - 1; };
  const quad = (a, b, c, d) => I.push(a, b, c, a, c, d);
  const cone = (x, y, k, s) => { const l = Math.hypot(x, y), q = Math.hypot(1, k); return [k * x / l / q, k * y / l / q, s / q]; };
  const kf = 0.3 / (R - D.crownDomeR), kb = 0.55 / (R - D.crownNeckR), ring = (p, r) => { const l = Math.hypot(p.x, p.y); return [p.x / l * r, p.y / l * r]; };
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], ra = Math.hypot(a.x, a.y), rb = Math.hypot(b.x, b.y), tone = (r) => 0.62 + 0.38 * smooth((r - D.crownRootR) / (R - D.crownRootR) * 1.6);
    // the crest between two flutes is its own narrow face
    const crest = (i + 1) % (2 * half.length - 1) === 0, mid = Math.atan2(a.y + b.y, a.x + b.x), na = crest ? [Math.cos(mid), Math.sin(mid), 0] : [a.nx, a.ny, 0], nb = crest ? na : [b.nx, b.ny, 0];
    quad(add([a.x, a.y], na, back(ra), tone(ra)), add([b.x, b.y], nb, back(rb), tone(rb)), add([b.x, b.y], nb, front(rb), tone(rb)), add([a.x, a.y], na, front(ra), tone(ra)));
    const fa = ring(a, D.crownDomeR), fb = ring(b, D.crownDomeR), ba = ring(a, D.crownNeckR), bb = ring(b, D.crownNeckR);
    quad(add([a.x, a.y], cone(a.x, a.y, kf, 1), front(ra), 1), add([b.x, b.y], cone(b.x, b.y, kf, 1), front(rb), 1), add(fb, cone(b.x, b.y, kf, 1), D.crownX1, 1), add(fa, cone(a.x, a.y, kf, 1), D.crownX1, 1));
    quad(add(ba, cone(a.x, a.y, kb, -1), D.crownX0, 0.8), add(bb, cone(b.x, b.y, kb, -1), D.crownX0, 0.8), add([b.x, b.y], cone(b.x, b.y, kb, -1), back(rb), 1), add([a.x, a.y], cone(a.x, a.y, kb, -1), back(ra), 1));
  }
  const teeth = new THREE.BufferGeometry();
  for (const [name, list, size] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) teeth.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  teeth.setIndex(I);

  // The dome: a short step, a rounded shoulder, then a cap that is flatter in the middle. It is plain: no picture shows a mark.
  const r0 = D.crownDomeR, z0 = D.crownX1 + 0.05, cap = [];
  for (let k = 0; k <= 36; k++) { const r = k === 36 ? 0 : (r0 - 0.04) * Math.cos(Math.PI / 2 * k / 36); cap.push([r, z0 + (D.crownX2 - z0) * (1 - (r / (r0 - 0.04)) ** 2.5)]); }
  const dome = lathe([[[r0, D.crownX1 - 0.01], [r0 - 0.01, z0 - 0.02], [r0 - 0.04, z0]], cap], { segs: 220 });
  // The collar between case and crown, then a dark line where the crown begins.
  const collar = lathe([[[D.crownNeckR, 18.6], [D.crownNeckR, D.crownX0 - 0.16]], [[D.crownNeckR, D.crownX0 - 0.16], [D.crownNeckR - 0.05, D.crownX0 - 0.11]], [[D.crownNeckR - 0.05, D.crownX0 - 0.11], [2.2, D.crownX0 - 0.11]]], { segs: 96 });
  const gap = lathe([[[D.crownNeckR - 0.2, D.crownX0 - 0.2], [D.crownNeckR - 0.2, D.crownX0 + 0.1]]], { segs: 64 });
  const g = new THREE.Group();
  g.name = 'crown';
  g.add(part(teeth, M.polishedAO, 'crown teeth'), part(dome, M.polished, 'crown dome', { cast: false }), part(collar, M.satin, 'crown collar'), part(gap, M.gasket, 'crown gap', { cast: false }));
  g.rotation.y = Math.PI / 2;
  g.position.z = D.crownZ;
  return g;
}

// ---- crystal ----

/** The kit's glass only adds reflections. This gives its tall edge a faint pale body where it turns away from the eye. */
function glassBody(name, floor, gain, tint) {
  return new THREE.ShaderMaterial({
    name, uniforms: { tint: { value: new THREE.Color(tint) }, floor: { value: floor }, gain: { value: gain } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying float vA;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; vA = uv.x; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 tint; uniform float floor; uniform float gain; varying vec3 vN; varying vec3 vV; varying float vA;
      void main() {
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        gl_FragColor = vec4(tint, (floor + gain * f * f) * vA);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, toneMapped: false,
  });
}

function crystal(M, checks) {
  const R = D.glassR, rs = GLASS.round, S = D.glassDome, domeZ = (r) => D.glassTop - S + Math.sqrt(S * S - r * r);
  let phi = 82 * DEG; for (let k = 0; k < 8; k++) phi = Math.PI / 2 - Math.asin((R - rs + rs * Math.cos(phi)) / S);   // where the round meets the dome
  const re = R - rs + rs * Math.cos(phi), zc = domeZ(re) - rs * Math.sin(phi), wall = [[R, SEAT_Z + 0.02], [R, zc]], round = [], dome = [];
  for (let k = 1; k <= 14; k++) { const t = phi * k / 14; round.push([R - rs + rs * Math.cos(t), zc + rs * Math.sin(t)]); }
  for (let k = 1; k <= 16; k++) { const r = re * (1 - (k / 16) ** 0.9); dome.push([r, domeZ(r)]); }
  const Su = S - (D.glassTop - D.glassUnder), uR = 14.55, under = [];
  for (let k = 0; k <= 12; k++) { const r = uR * (k / 12) ** 0.9; under.push([r, D.glassUnder - Su + Math.sqrt(Su * Su - r * r)]); }
  const outer = M.crystal.clone(), inner = M.crystalInner.clone();          // own copies: other parts share M
  outer.name = 'crystal outside'; inner.name = 'crystal inside';
  outer.roughness = inner.roughness = GLASS.soft;
  outer.specularIntensity = GLASS.outer; inner.specularIntensity = GLASS.inner;
  // uv.x carries how strongly each row of the two bodies shows
  const body = (rows, strength) => { const g = lathe([rows], { segs: 220 }), U = g.attributes.uv, w = 221; for (let i = 0; i < rows.length; i++) for (let j = 0; j < w; j++) U.setXY(i * w + j, strength(i / (rows.length - 1)), 0); return g; };
  const ring = []; for (let k = 0; k <= 12; k++) { const r = re + 0.12 - 0.85 * k / 12; ring.push([r, (r > re ? zc + Math.sqrt(rs * rs - (r - R + rs) ** 2) : domeZ(r)) + 0.004]); }
  const g = new THREE.Group(), opt = { cast: false, receive: false };
  g.name = 'crystal';
  [[lathe([[...wall, ...round, ...dome]], { segs: 220 }), outer, 'crystal', 20], [lathe([under], { segs: 160 }), inner, 'crystal underside', 19],
    [body([...wall, ...round].map(p => [p[0] - 0.01, p[1]]), (t) => 1 - smooth((t - 0.8) / 0.2)), glassBody('crystal edge', 0.05, 0.34, 0x9aa6ae), 'crystal edge', 18],
    [body(ring, (t) => Math.sin(Math.PI * t ** 0.5) ** 2), glassBody('crystal ring', 0.26, 0.1, 0xc4ced6), 'crystal ring', 18]]
    .forEach(([geo, mat, name, order]) => { const m = part(geo, mat, name, opt); m.renderOrder = order; g.add(m); });
  checks.crystalEdge = [+re.toFixed(2), +domeZ(re).toFixed(2)];
  checks.crystalOverInsert = +(domeZ(re) - D.insertZ0).toFixed(2);
  return g;
}

export function buildCase({ M, report }) {
  const group = new THREE.Group(), checks = {};
  group.name = 'head';
  group.add(...body(M, report, checks), crown(M), crystal(M, checks));
  report.case = checks;
  return { group };
}
