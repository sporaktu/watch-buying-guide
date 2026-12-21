// The two-tone Jubilee: steel rows 1 and 5 (tops brushed along the band, edges and side faces polished), gold rows 2, 3
// and 4 (polished half-rounds, satin on the wrist side), and both end links. The pins and the rows come from band.js,
// the links' surface from kit/link.js; the end link is modelled here.
//
// Frames. The 12 o'clock half is built in the watch's own axes as [y, z] profiles swept along X; the 6 o'clock half is
// the same geometry turned half a turn about Z. A link lies in its segment's frame: pin k at y = 0, pin k + 1 at
// y = P, z = 0 the pin line, +Z away from the wrist.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, merge } from '../../kit/geo.js';
import { JUBILEE, linkProfile, piece, normals2, insetPoly2, placed, polyGap, sideHair, sideBright, smooth, strip } from '../../kit/link.js';
import { D, lugSlope, lugTop, underLugTop, lugUnder } from './dims.js';
import { BAND, RHO, rowsAt, rowsOf, bandWidth, solveBand } from './band.js';

export const BRACELET = BAND;

const P = BAND.pitch, N = BAND.segments, UP = BAND.thicknessUp, DOWN = BAND.thicknessDown, THICK = UP + DOWN;
const DROP = JUBILEE.endDown * THICK;     // how far a link's arc comes down at its end
const SQ = JUBILEE.sq;

// NOT IN DIMS, read off _front.png (45.61 px/mm) and jubilee-twotone-2.jpg unless another picture is named
const LINK = {
  underR: 0.54,       // case-side-crown-profile-5: 0.15 to 0.2 of the thickness
  edge: 0.17,         // rounded shoulder of a steel link at the bracelet's side: 0.15 to 0.4 at its corners
  dome: 0,            // the side face is flat (case-side-crown-profile-5)
  crownSteel: 0.03, crownGold: 0.008,   // fall across a row: the gold bands run dead straight across
  goldGap: 0.5,       // open valley between two gold pieces of a row (0.5 to 0.8 seen, with the rods in it)
  rodR: 0.17, rodOff: 0.25, rodZ: -0.45, // the two gold rods in that valley, a dark slit between them [E]
  plateZ: -0.66, plateIn: 0.15,         // the dark sheet inside the links that shuts the hairlines
};
const RHO_G = P / 2 - LINK.goldGap / 2;
const END = {
  headB: BAND.heading0 + 4 * Math.PI / 180,  // the outer hump lies along the lug tip, 4 degrees flatter than the first link
  ridge: 3.6,         // the end link's own ridge joint, back from pin 0: lands at y 18.83 (seen at 18.7 to 18.95)
  dropB: 1.6,         // depth of that joint below the outer hump's crest
  crestA: 17.0,       // steel inner hump: its crest
  riseA: [0.82, 0.12], // how far that stands above the lug line (less topGap): beside the gold, beside the lug
  top: D.bezelZ0 - 0.06,   // nothing stands higher than this, close under the bezel
  goldA: { y: 17.5, z: D.bezelZ0 - 0.18, head: -8 * Math.PI / 180, gap: 0.15 },   // centre row's inner hump
  gold: { y: 17.8, z: D.bezelZ0 - 0.46, head: -33 * Math.PI / 180 },   // rows 2 and 4: crest, a little prouder than the steel
  inR: 17.4,          // inner ends, 0.2 and more inside the case wall
  lipR: 16.3,         // the plate's inner edge, round the case back (backR 16.2)
  down: 0.85, cornerR: 0.33,   // underside below pin 0, and its corner
  flush: 0.07,        // the plate lies this far above the lugs' undersides
  plateY: 19.0,       // the plate's outer edge under the gold rows
  slot: { x: 8.72, y0: 18.05, y1: 18.55, deep: 0.45 },   // spring-bar slot, 1.2 by 0.5, open to the lug
  side: 0.12,         // polished round at the end link's outer edges
};
const SCREW_LINKS = 4;         // links by the clasp held by screws, slotted heads on the 9 o'clock side
const CLEAR_MIN = 0.02;

const mesh = (geo, mat, name) => {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = m.receiveShadow = true;
  return m;
};

/** A list of triangles [[x,y,z] x 3] as a flat-shaded geometry with the attributes the merged meshes need. */
function triGeo(tris, grey) {
  const n = tris.length * 3, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), idx = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  tris.forEach((t, k) => {
    a.fromArray(t[0]); b.fromArray(t[1]).sub(a); c.fromArray(t[2]).sub(a); b.cross(c).normalize();
    for (let v = 0; v < 3; v++) { pos.set(t[v], (k * 3 + v) * 3); nor.set([b.x, b.y, b.z], (k * 3 + v) * 3); idx.push(k * 3 + v); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(grey), 3));
  g.setIndex(idx);
  return g;
}

/** A quad's two triangles, anticlockwise a b c d. */
const quad = (a, b, c, d) => [[a, b, c], [a, c, d]];

/** A round rod along X from x0 to x1. */
function rod(x0, x1, y, z, r, grey, segs = 16) {
  const w = segs + 1, pos = [], nor = [], idx = [];
  for (const x of [x0, x1]) for (let i = 0; i <= segs; i++) {
    const t = 2 * Math.PI * i / segs, c = Math.cos(t), s = Math.sin(t);
    pos.push(x, y + r * c, z + r * s); nor.push(0, c, s);
  }
  for (let i = 0; i < segs; i++) idx.push(i, i + 1, w + i, i + 1, w + i + 1, w + i);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(2 * w * 2), 2));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(2 * w * 3).fill(grey), 3));
  g.setIndex(idx);
  return g;
}

const INSIDE = 0.012;   // grey of the hidden sheets: polished steel at 0.05 still shows a lamp as mid-grey

/** A closed [y, z] polygon swept straight from x0 to x1, flat-shaded and closed at both ends: for the dark insides. */
function prism(poly, x0, x1, grey) {
  const tris = [];
  poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; tris.push(...quad([x0, ...p], [x0, ...q], [x1, ...q], [x1, ...p])); });
  for (const t of THREE.ShapeUtils.triangulateShape(poly.map(p => new THREE.Vector2(...p)), [])) {
    const v = t.map(i => poly[i]), area = (v[1][0] - v[0][0]) * (v[2][1] - v[0][1]) - (v[1][1] - v[0][1]) * (v[2][0] - v[0][0]);
    if (area < 0) v.reverse();
    tris.push(v.map(p => [x1, ...p]), [...v].reverse().map(p => [x0, ...p]));
  }
  return triGeo(tris, grey);
}

// ---------------------------------------------------------------------------------------------------------------
// The end link

/**
 * A piece whose [y, z] profile may change with x (always the same number of points, anticlockwise seen from +X), with a
 * small round of radius r at both long edges. Points 0 to nUnder are its wrist side. grey(x, y, z) shades the skin.
 * Returns { skin, under, face: [towards -X, towards +X] }.
 */
function block(prof, x0, x1, { r = 0.1, nf = 3, xs = [], nUnder = 0, grey = () => 1, faceGrey = [0.3, 0.3], uAt = 0 }) {
  const cols = [], q = Math.PI / 2;
  for (let k = 0; k <= nf; k++) { const t = q * (1 - k / nf); cols.push([x0 + r * (1 - Math.sin(t)), r * (1 - Math.cos(t))]); }
  cols.push([x0 + r + 0.05, 0], ...xs.filter(x => x > x0 + r + 0.1 && x < x1 - r - 0.1).map(x => [x, 0]), [x1 - r - 0.05, 0]);
  for (let k = 0; k <= nf; k++) { const t = q * (k / nf); cols.push([x1 - r * (1 - Math.sin(t)), r * (1 - Math.cos(t))]); }
  const polys = cols.map(([x, d]) => { const p = prof(x); return d > 1e-9 ? insetPoly2(p, d) : p; });
  const flat = cols.map(([x]) => normals2(prof(x)));
  const n = polys[0].length, m = cols.length, rows = n + 1;
  const G = { P: new Float32Array(rows * m * 3), N: new Float32Array(rows * m * 3), rows, m, n };
  for (let i = 0; i < rows; i++) for (let j = 0; j < m; j++) {
    const o = (i * m + j) * 3, p = polys[j][i % n];
    G.P[o] = cols[j][0]; G.P[o + 1] = p[0]; G.P[o + 2] = p[1];
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < m; j++) {
    const o = (i * m + j) * 3, f = flat[j][i % n];
    let nx = 0, w = 1;
    if (j <= nf) { const t = q * (1 - j / nf); nx = -Math.sin(t); w = Math.cos(t); }
    else if (j >= m - 1 - nf) { const t = q * ((j - (m - 1 - nf)) / nf); nx = Math.sin(t); w = Math.cos(t); }
    G.N[o] = nx; G.N[o + 1] = f[0] * w; G.N[o + 2] = f[1] * w;
  }
  const mid = Math.floor(m / 2), len = [0];
  for (let i = 1; i < rows; i++) { const a = (( i - 1) * m + mid) * 3, b = (i * m + mid) * 3; len.push(len[i - 1] + Math.hypot(G.P[b + 1] - G.P[a + 1], G.P[b + 2] - G.P[a + 2])); }
  const uv = (i, j, x, out) => { out[0] = (uAt - len[i]) / BRUSH_TILE; out[1] = x / BRUSH_TILE; };
  const shade = (i, j) => {
    const o = (i * m + j) * 3, s = grey(G.P[o], G.P[o + 1], G.P[o + 2]);
    const e = j < nf ? 1 - j / nf : j > m - 1 - nf ? (j - (m - 1 - nf)) / nf : 0, f = faceGrey[j < mid ? 0 : 1];
    return s + (Math.min(s, f) - s) * e * e;
  };
  const face = [[], []];
  for (const e of [0, 1]) {
    const poly = polys[e ? m - 1 : 0], x = cols[e ? m - 1 : 0][0];
    for (const t of THREE.ShapeUtils.triangulateShape(poly.map(p => new THREE.Vector2(p[0], p[1])), [])) {
      const v = t.map(i => poly[i]), area = (v[1][0] - v[0][0]) * (v[2][1] - v[0][1]) - (v[1][1] - v[0][1]) * (v[2][0] - v[0][0]);
      if ((area > 0) !== !!e) v.reverse();
      face[e].push(v.map(p => [x, p[0], p[1]]));
    }
  }
  return {
    skin: strip(G, 0, m - 1, uv, shade, nUnder, n),
    under: nUnder ? strip(G, 0, m - 1, uv, shade, 0, nUnder) : null,
    face: face.map((t, e) => triGeo(t, faceGrey[e])),
  };
}

/** A quarter superellipse from its foot (a along, b below) up to the crest at 0,0, turned to `head` and set on `crest`; side -1 mirrors it. */
function quarter(crest, head, a, b, side, n = 18) {
  const e = 2 / SQ, pts = [];
  for (let i = 0; i <= n; i++) { const t = (Math.PI / 2) * (i / n); pts.push([side * a * Math.cos(t) ** e, b * Math.sin(t) ** e - b]); }
  return placed(side < 0 ? pts.reverse() : pts, crest, head);
}

const line = (a, b, n) => Array.from({ length: n }, (_, i) => [a[0] + (b[0] - a[0]) * (i / n), a[1] + (b[1] - a[1]) * (i / n)]);

/** All the end link's profiles, in the 12 o'clock half's [y, z]. */
function endProfiles(pin0, heading0) {
  const at = (u, w, h = END.headB) => placed([[u, w]], pin0, h)[0];
  const env = (y) => {   // the steel's line at y: topGap under the lug tops
    let b = y;
    for (let k = 0; k < 6; k++) b += y - underLugTop(b, BAND.topGap)[0];
    return underLugTop(b, BAND.topGap)[1];
  };
  const tan = Math.tan(END.headB), base = at(0, -END.down);
  // the underside: flush with the lugs' as far as they reach, then on along the outer hump's own line; the lower of the two, blended
  const under = (y) => {
    const a = Math.min(-0.05, lugUnder(y) + END.flush), b = base[1] + tan * (y - base[0]), d = (a - b) / 2;
    return (a + b) / 2 - Math.sqrt(d * d + 0.01);
  };
  const run = (y0, y1, n, lift = 0) => Array.from({ length: n + 1 }, (_, i) => { const y = y0 + (y1 - y0) * i / n; return [y, under(y) + lift]; });
  const foot = (crest, head, p) => {   // where p lies from a crest: [along, below]
    const c = Math.cos(head), s = Math.sin(head), y = p[0] - crest[0], z = p[1] - crest[1];
    return [y * c + z * s, y * s - z * c];
  };
  const inner = (x) => Math.sqrt(END.inR ** 2 - x * x);

  /** Outer hump: from the ridge joint, past pin 0 by rho. shift moves its inner end outwards. */
  const hump = (rho, shift, lift) => {
    const u0 = -END.ridge + shift, uc = (u0 + rho) / 2, half = (rho - u0) / 2, crest = at(uc, UP);
    const r = END.cornerR, corner = [];
    for (let k = 0; k <= 5; k++) { const t = -Math.PI / 2 * (1 - k / 5); corner.push(at(rho - r + r * Math.cos(t), -END.down + r + r * Math.sin(t))); }
    const y1 = at(rho - r, -END.down)[0];
    const bottom = run(END.plateY, y1 - 0.2, 12, lift);
    const s = at(u0, UP - END.dropB), sLow = at(u0, UP - END.dropB - 0.9);
    const top = [...quarter(crest, END.headB, half, DROP, 1), ...quarter(crest, END.headB, half, END.dropB, -1).slice(1)];
    const start = [END.plateY - 0.08, under(END.plateY) + 0.5];
    const poly = [...bottom, ...corner, ...top, ...line(s, sLow, 3).slice(1), sLow, start];
    return { poly, nUnder: bottom.length - 1 + corner.length - 1, s, crest };
  };
  const steelB = hump(RHO, 0, -0.03), goldB = hump(RHO_G, END.goldA.gap, 0.02);

  // from a crest inwards: on at the crest's own slope, bending over softly to stay under END.top
  const inwards = (crest, head, y0, n) => Array.from({ length: n }, (_, i) => {
    const y = crest[0] + (y0 - crest[0]) * (i + 1) / n;
    const z = crest[1] + Math.tan(head) * (y - crest[0]);
    return [y, z - 0.05 * Math.log(1 + Math.exp((z - END.top) / 0.05))];
  });
  /** Inner hump at x: up from the ridge joint s to the crest, in to the case wall; its underside is out of sight. */
  const innerHump = (crest, head, s, x) => {
    const [a, b] = foot(crest, head, s), c = Math.cos(head), sn = Math.sin(head), y0 = inner(x);
    const low = [s[0] + 0.9 * sn, s[1] - 0.9 * c];
    return [low, ...line(s, low, 3).reverse().slice(0, -1), ...quarter(crest, head, a, b, 1), ...inwards(crest, head, y0, 9), [y0, 0.3]];
  };
  const slopeAt = (y) => Math.atan(lugSlope(y));
  const [rowA, rowB] = [BAND.rowCentre * 1.5, BAND.widthLug / 2];
  const steelA = (x) => {
    const f = (Math.abs(x) - rowA) / (rowB - rowA), y = END.crestA;
    return innerHump([y, env(y) + END.riseA[0] + (END.riseA[1] - END.riseA[0]) * f], slopeAt(y), steelB.s, x);
  };
  const ga = END.goldA, sGold = at(-END.ridge - ga.gap, UP - END.dropB);
  const goldA = (x) => innerHump([ga.y, ga.z], ga.head, sGold, x);

  // rows 2 and 4: one piece from the bezel to the valley before segment 0
  const tu = -(P - RHO_G), T = at(tu, UP - DROP, heading0), gh = END.gold.head, gc = [END.gold.y, END.gold.z];
  const [ta, tb] = foot(gc, gh, T), tArc = quarter(gc, gh, ta, tb, 1);
  // its end face runs on square to the arc's foot down to the underside, with a small round there
  const dir = [Math.sin(gh), -Math.cos(gh)];
  let t = 0; while (T[1] + dir[1] * t > under(T[0] + dir[0] * t) + 0.02 && t < 3) t += 0.005;
  const q = [T[0] + dir[0] * t, T[1] + dir[1] * t], r = 0.2;
  const tCorner = [];
  for (let k = 0; k <= 4; k++) { // a bezier round between the underside and the end face
    const f = k / 4, a = [q[0] - r, under(q[0] - r) + 0.02], b = [q[0] - dir[0] * r, q[1] - dir[1] * r];
    tCorner.push([0, 1].map(c => (1 - f) ** 2 * a[c] + 2 * f * (1 - f) * q[c] + f * f * b[c]));
  }
  const tBottom = run(END.plateY, q[0] - r - 0.02, 4, 0.02);
  const goldT = (x) => {
    const y0 = inner(x), top = inwards(gc, gh, y0, 9);
    return [...tBottom, ...tCorner, ...tArc, ...top, [y0, 0.3], [END.plateY - 0.08, under(END.plateY) + 0.5]];
  };
  return { under, steelA, goldA, goldT, steelB, goldB, T, sGold, tUnder: tBottom.length - 1 + tCorner.length - 1, inner };
}

/** The plate under the end link: satin steel, its inner edge an arc round the case back, a spring-bar slot at each lug. */
function endPlate(under, xw) {
  const s = END.slot, r2 = END.lipR ** 2, xs = [];
  for (let i = 0; i <= 40; i++) xs.push(-xw + 2 * xw * i / 40);
  xs.push(-s.x, s.x); xs.sort((a, b) => a - b);
  const ys = (x) => {
    const y0 = Math.sqrt(r2 - x * x);
    return [...line([y0, 0], [s.y0, 0], 12).map(p => p[0]), s.y0, s.y1, (s.y1 + END.plateY) / 2, END.plateY];
  };
  const z = (y) => under(y) - 0.03, cut = 12;     // row `cut` to cut + 1 is the slot's
  const pos = [], nor = [], idx = [], n = ys(0).length, lip = 0.05;
  for (const x of xs) {
    const y = ys(x), rx = x / END.lipR, ry = Math.sqrt(1 - rx * rx);
    // the lip: up into the case, over a small round, then the flat
    const e = [[y[0], 0.2, -rx, -ry, 0], [y[0], z(y[0]) + lip, -rx, -ry, 0], [y[0] + lip * 0.3 * ry, z(y[0]) + lip * 0.3, -rx * 0.7, -ry * 0.7, -0.7], [y[0] + lip * ry, z(y[0] + lip), 0, 0, -1]];
    for (const v of e) { pos.push(x, v[0], v[1]); nor.push(v[2], v[3], v[4]); }
    for (let k = 1; k < n; k++) { const sl = (z(y[k] + 0.01) - z(y[k] - 0.01)) / 0.02, l = Math.hypot(1, sl); pos.push(x, y[k], z(y[k])); nor.push(0, sl / l, -1 / l); }
  }
  const w = 4 + n - 1;
  for (let i = 0; i < xs.length - 1; i++) for (let k = 0; k < w - 1; k++) {
    if (k === cut + 3 && Math.min(Math.abs(xs[i]), Math.abs(xs[i + 1])) >= s.x - 1e-9) continue;
    const a = i * w + k, b = a + 1, c = a + w + 1, d = a + w;
    idx.push(a, b, d, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(pos.flatMap((v, i) => i % 3 === 2 ? [] : [v / BRUSH_TILE]), 2));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pos.length).fill(1), 3));
  g.setIndex(idx);
  // the slots' floors and walls, and the plate's outer edge over the gold
  const dark = [], edge = quad([-xw, END.plateY, z(END.plateY)], [-xw, END.plateY, z(END.plateY) + 0.3], [xw, END.plateY, z(END.plateY) + 0.3], [xw, END.plateY, z(END.plateY)]);
  for (const e of [-1, 1]) {
    const a = Math.min(e * s.x, e * xw), b = Math.max(e * s.x, e * xw), z0 = z(s.y0), z1 = z(s.y1), f = Math.max(z0, z1) + s.deep;
    dark.push(...quad([a, s.y0, f], [a, s.y1, f], [b, s.y1, f], [b, s.y0, f]));             // floor, facing the wrist
    dark.push(...quad([a, s.y0, z0], [a, s.y0, f], [b, s.y0, f], [b, s.y0, z0]));           // facing +y
    dark.push(...quad([b, s.y1, z1], [b, s.y1, f], [a, s.y1, f], [a, s.y1, z1]));           // facing -y
    const x = e * s.x, wall = [[x, s.y0, z0], [x, s.y1, z1], [x, s.y1, f], [x, s.y0, f]];   // facing the lug
    dark.push(...(e > 0 ? quad(...wall) : quad(...wall.reverse())));
  }
  return { satin: g, dark: triGeo(dark, 0.16), edge: triGeo(edge, 0.5) };
}

// ---------------------------------------------------------------------------------------------------------------
// The screws of the removable links

const HEAD_R = 0.55, SLOT_HALF = 0.09, PROUD = 0.02;

/** A slotted head, as triangles of [out, along, up] about its own centre: { steel, dark }. */
function screwHead(turn, segs = 28) {
  const steel = [], dark = [], r1 = HEAD_R - 0.05, c = Math.cos(turn), s = Math.sin(turn);
  const put = (o, u, v) => [o, u * c - v * s, u * s + v * c];
  // the two halves of the face either side of the slot, with a bevelled rim
  for (const side of [1, -1]) {
    const a0 = Math.asin(SLOT_HALF / r1), arc = [];
    for (let i = 0; i <= segs / 2; i++) { const t = a0 + (Math.PI - 2 * a0) * i / (segs / 2); arc.push([Math.cos(t) * side, Math.sin(t) * side]); }
    for (let i = 0; i < arc.length - 1; i++) {
      const [p, q] = [arc[i], arc[i + 1]], f = (v, r, o) => put(o, v[0] * r, v[1] * r);
      steel.push([put(PROUD, 0, side * SLOT_HALF), f(p, r1, PROUD), f(q, r1, PROUD)]);
      steel.push(...quad(f(p, r1, PROUD), f(p, HEAD_R, -0.02), f(q, HEAD_R, -0.02), f(q, r1, PROUD)));
    }
  }
  dark.push(...quad(put(0.006, -HEAD_R, -SLOT_HALF), put(0.006, HEAD_R, -SLOT_HALF), put(0.006, HEAD_R, SLOT_HALF), put(0.006, -HEAD_R, SLOT_HALF)));
  return { steel, dark };
}
const onSide = (tris, side, x, y, z) => tris.map(t => {
  const v = t.map(([o, u, w]) => [x + side * o, y + u, z + w]);
  return side < 0 ? v.reverse() : v;
});

// ---------------------------------------------------------------------------------------------------------------

export function buildBracelet({ M = {}, F = {}, report = {} }) {
  const { L, failures, summary } = solveBand();
  report.bracelet = summary;
  const warn = (t) => (report.warnings ||= []).push(`bracelet: ${t}`);
  failures.forEach(warn);

  // one list of geometries per finish, for the half at 12 o'clock
  const parts = { steelTop: [], steelEdge: [], gold: [], goldUnder: [], satin: [] };

  // ---- links
  const shape = { up: UP, down: DOWN, endDown: DROP, sq: SQ, underR: LINK.underR, nEnd: 18, nUnder: 5, step: 0.5 };
  const steelProf = linkProfile({ y0: -RHO, y1: P + RHO, endAlong: P / 2 + RHO, ...shape });
  const goldProf = linkProfile({ y0: -RHO_G, y1: P + RHO_G, endAlong: P / 2 + RHO_G, ...shape });
  // light lost next to a joint: over the last 1.5 mm of a steel link (as on _front.png, where the ends go dark grey), 0.45 of a gold one, more in the slit itself
  const shadeOf = (prof, rho, reach, low) => {
    const nor = normals2(prof);
    return prof.map(([y, z], i) => {
      const e = Math.min(y + rho, P + rho - y), g = low + (1 - low) * smooth(e / reach);
      return Math.abs(nor[i][1]) < 0.3 && z < UP - DROP + 0.05 ? 0.3 : g;
    });
  };
  const steelShade = shadeOf(steelProf, RHO, 1.5, 0.22), goldShade = shadeOf(goldProf, RHO_G, 0.45, 0.55);
  const hair = sideHair(0.07), bright = sideBright(LINK.edge, LINK.dome);
  const screws = { steel: [[], []], dark: [[], []] };   // per half

  for (let k = 0; k < N; k++) {
    const put = (g) => g.rotateX(L.heading[k]).translate(0, L.pins[k][0], L.pins[k][1]);
    const at = (y) => rowsAt(bandWidth(L.s[k] + y));
    const uRef = [P / 2, UP, L.s[k] + P / 2];
    for (const i of rowsOf(k)) {
      const outer = i === 0 || i === 4, xa = (y) => at(y)[i].x0, xb = (y) => at(y)[i].x1;
      if (outer) {
        const q = piece(steelProf, steelShade, xa, xb, { a: i === 0 ? bright : hair, b: i === 4 ? bright : hair, crown: LINK.crownSteel, nTop: 4, uRef });
        // the kit's normals bend towards the edge round; this side face is one flat plane, leaning with the taper
        const side = i === 0 ? -1 : 1, of = i === 0 ? xa : xb, lean = Math.atan((of(P) - of(0)) / P);
        const face = q.polished[i === 0 ? 0 : 1].attributes.normal, w = face.count / q.G.rows, flat = bright.rings + 2;
        for (let v = 0; v < face.count; v++) {
          if (side < 0 ? v % w < flat : v % w >= w - flat) face.setXYZ(v, side * Math.cos(lean), -side * Math.sin(lean), 0);
        }
        parts.steelTop.push(...q.skin.map(put));
        parts.steelEdge.push(...q.polished.map(put));
        // screws: on the 9 o'clock side, which is -X in this half and, once turned, +X of the other
        if (k >= N - 2 * SCREW_LINKS) {
          const h = i === 0 ? 0 : 1, x = (i === 0 ? xa(P) : xb(P)) + side * q.faceAt(side, P, 0);
          const s = screwHead(0.5 + 1.9 * k);
          screws.steel[h].push(put(triGeo(onSide(s.steel, side, x, P, 0), 0.95)));
          screws.dark[h].push(put(triGeo(onSide(s.dark, side, x, P, 0), 0.08)));
        }
      } else {
        const q = piece(goldProf, goldShade, xa, xb, { a: hair, b: hair, crown: LINK.crownGold, nTop: 2, uRef, satinUnder: [0, -1], hairGrey: 0.45 });
        parts.gold.push(...q.skin.map(put), ...q.polished.map(put));
        parts.goldUnder.push(...q.under.map(put));
      }
    }
    const g0 = at(P / 2);
    for (const e of [-1, 1]) parts.gold.push(put(rod(g0[1].x0 + 0.1, g0[3].x1 - 0.1, P / 2 + e * LINK.rodOff, LINK.rodZ, LINK.rodR, 0.6)));
    parts.gold.push(put(rod(g0[1].x0 + 0.1, g0[3].x1 - 0.1, P / 2, LINK.rodZ - 0.31, 0.14, 0.6)));   // seen from the wrist side
    const z = LINK.plateZ, w = LINK.plateIn;
    const y0 = k ? -0.1 : -P / 2 - 0.5;    // the first one runs back under the valley before it
    parts.steelEdge.push(put(prism([[y0, z - 0.05], [P + 0.1, z - 0.05], [P + 0.1, z + 0.05], [y0, z + 0.05]], g0[0].x0 + w, g0[4].x1 - w, INSIDE)));
  }

  // ---- end link
  const E = endProfiles(L.pins[0], L.heading[0]), rows = rowsAt(BAND.widthLug), xw = -rows[0].x0;
  // the bezel overhangs the inner end, and the two humps shade each other at the ridge
  const shadeEnd = (feet, low, reach) => (x, y, z) => {
    let g = 0.5 + 0.5 * smooth((Math.hypot(x, y) - 17.6) / 0.6);
    for (const f of feet) g = Math.min(g, low + (1 - low) * smooth(Math.hypot(y - f[0], z - f[1]) / reach));
    return g;
  };
  const endFoot = placed([[RHO, UP - DROP]], L.pins[0], END.headB)[0], goldFoot = placed([[RHO_G, UP - DROP]], L.pins[0], END.headB)[0];
  const gSteel = shadeEnd([E.steelB.s, endFoot], 0.22, 1.5), gGold = shadeEnd([E.sGold, E.goldB.s, goldFoot, E.T], 0.55, 0.45);
  const across = (a, b, step) => Array.from({ length: Math.round((b - a) / step) - 1 }, (_, i) => a + (i + 1) * (b - a) / Math.round((b - a) / step));
  for (const i of [0, 4]) {
    const { x0, x1 } = rows[i], fg = i === 0 ? [0.92, 0.3] : [0.3, 0.92], opt = { r: END.side, nf: 4, grey: gSteel, faceGrey: fg, xs: across(x0, x1, 0.6) };
    const a = block(E.steelA, x0, x1, opt), b = block(() => E.steelB.poly, x0, x1, { ...opt, nUnder: E.steelB.nUnder });
    parts.steelTop.push(a.skin, b.skin);
    parts.satin.push(b.under);
    parts.steelEdge.push(...a.face, ...b.face);
  }
  const goldOpt = { r: 0.07, grey: gGold, faceGrey: [0.45, 0.45] };
  const goldBlocks = [block(E.goldA, rows[2].x0, rows[2].x1, { ...goldOpt, xs: across(rows[2].x0, rows[2].x1, 0.6) }),
    block(() => E.goldB.poly, rows[2].x0, rows[2].x1, { ...goldOpt, nUnder: E.goldB.nUnder }),
    ...[1, 3].map(i => block(E.goldT, rows[i].x0, rows[i].x1, { ...goldOpt, nUnder: E.tUnder, xs: across(rows[i].x0, rows[i].x1, 0.6) }))];
  for (const b of goldBlocks) { parts.gold.push(b.skin, ...b.face); if (b.under) parts.goldUnder.push(b.under); }

  const plate = endPlate(E.under, xw);
  parts.satin.push(plate.satin);
  parts.steelEdge.push(plate.dark, plate.edge);
  // the dark core that shuts the hairlines between the rows and beside the lugs
  const S = E.steelB.s, U = E.under, T = E.T;
  parts.steelEdge.push(prism([[17.2, 0.1], [18.0, 0.25], [END.plateY, U(END.plateY) + 0.35], [T[0] - 0.35, U(T[0] - 0.35) + 0.2], [T[0] - 0.2, T[1] - 0.3], [S[0], S[1] - 0.55], [17.2, S[1]]], -9.985, 9.985, INSIDE));
  // and a filler sunk 0.1 into each lug, so that no light comes through the hairline beside it
  const low = [14.3, 16.5, 18, 19, 20.2, 21.57].map(y => [y, Math.max(U(y) + 0.55, lugUnder(y) + 0.2)]);
  const high = [[21.57, 0.3], [21.4, 0.8], [21.2, 1.25], [20.5, 1.5], [S[0] + 0.3, S[1] - 0.45], [S[0] - 0.3, S[1] - 0.45], ...[17.6, 16.5, 15.5, 14.3].map(y => [y, lugTop(y) - 0.6])];
  for (const e of [-1, 1]) parts.steelEdge.push(prism([...low, ...high], Math.min(e * 9.88, e * (D.lugGap / 2 + 0.1)), Math.max(e * 9.88, e * (D.lugGap / 2 + 0.1)), INSIDE));
  // rods in the end link's two valleys
  const valley = placed([[-P / 2 - LINK.rodOff, LINK.rodZ], [-P / 2 + LINK.rodOff, LINK.rodZ]], L.pins[0], L.heading[0]);
  for (const i of [1, 3]) for (const v of valley) parts.gold.push(rod(rows[i].x0 - 0.1, rows[i].x1 + 0.1, v[0], v[1], LINK.rodR, 0.6));
  const sMid = [(E.sGold[0] + E.goldB.s[0]) / 2, (E.sGold[1] + E.goldB.s[1]) / 2];
  parts.gold.push(rod(rows[2].x0 - 0.1, rows[2].x1 + 0.1, sMid[0] - 0.12, sMid[1] - 0.3, 0.17, 0.6));

  // ---- meshes: one per finish and half
  const mats = { steelTop: M.brushedAO, steelEdge: M.polishedAO, gold: F.goldBand, goldUnder: F.goldSatin, satin: M.satin };
  const group = new THREE.Group();
  let triangles = 0, draws = 0;
  const merged = Object.fromEntries(Object.entries(parts).map(([n, list]) => [n, merge(list)]));
  for (const h of [0, 1]) {
    const half = new THREE.Group();
    half.name = h ? 'bracelet at 6' : 'bracelet at 12';
    half.rotation.z = h * Math.PI;
    for (const n in merged) half.add(mesh(merged[n], mats[n], n));
    half.add(mesh(merge([...screws.steel[h], ...screws.dark[h]]), M.polishedAO, 'link screws'));
    half.traverse(o => { if (o.isMesh) { triangles += o.geometry.index.count / 3; draws++; } });
    group.add(half);
  }

  // ---- checks
  const world = (prof, k) => placed(prof, L.pins[k], L.heading[k]);
  let least = Infinity, where = -1;
  for (let k = 0; k + 2 < N; k++) for (const prof of k % 2 ? [steelProf, goldProf] : [goldProf]) {
    const g = polyGap(world(prof, k), world(prof, k + 2));
    if (g < least) { least = g; where = k; }
  }
  const clear = {
    steel: polyGap(E.steelB.poly, world(steelProf, 1)),
    centre: polyGap(E.goldB.poly, world(goldProf, 1)),
    rows24: polyGap(E.goldT(2.9), world(goldProf, 0)),
  };
  if (least < CLEAR_MIN) warn(`links ${where} and ${where + 2} are ${least.toFixed(3)} mm apart`);
  for (const n in clear) if (clear[n] < CLEAR_MIN) warn(`the end link's ${n} is ${clear[n].toFixed(3)} mm from the first link`);
  for (const [n, g] of Object.entries(merged)) {
    if (!g.attributes.color || !g.attributes.normal || !g.attributes.uv) warn(`${n} lost an attribute in the merge`);
  }
  if (Math.max(...rows.map(r => Math.abs(r.x1))) > D.lugGap / 2) warn('the end link is wider than the lugs');
  const r3 = (v) => +v.toFixed(3);
  Object.assign(summary, { linkClearance: r3(least), endLinkClearance: Object.fromEntries(Object.entries(clear).map(([n, v]) => [n, r3(v)])), triangles, draws });
  return { group };
}
