// The folding clasp, closed as worn: one part across the seam at the bottom of the loop, from the last screw of the 12
// o'clock half to the last screw of the 6 o'clock half.
//
// On Omega's pictures: a flat brushed cover with OMEGA sunk in it, a polished push button in each side, and at each end of
// it a piece shaped like a link, brushed outside with a polished insert between. The cover is fixed to the 12 o'clock half's
// end piece, and its lettering has its top toward the 6 o'clock half. Underneath, a short blade is hinged at the cover's 6
// o'clock end and runs to the other end; there a long blade, a ladder of two rails with a post in the middle, is hinged to it
// and folds back to a tongue on the 6 o'clock end piece. That order comes from Fratello's open clasp: the side of the short
// blade with STAINLESS STEEL on it and the side of the long one with L, S and the post face each other when it is shut, so
// the first shows through the ladder from the wrist and the second cannot be seen. ESTIMATED: every height below the cover
// and both blades' lengths when folded; no picture shows a closed clasp from the wrist side.
//
// The clasp's own frame: +Y toward the 6 o'clock half, +Z out from the wrist, X as in the watch; the line between the two
// screws is z = 0. It is turned half round about X into the watch, then leaned with the loop.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, extrude, gridGeo, merge, roundPoly } from '../../kit/geo.js';
import { mmCanvas, letters } from '../../kit/type.js';
import { plate } from '../../kit/finishes.js';
import { BAND, CAPSULE, rowsAt, solveBand } from './band.js';
import { bar, flat, prism, shades, shadowSteel, well } from './bracelet.js';
import { OMEGA, OMEGA_SIZE, fillShapes, scaled, wordmarkSpaced } from './emblem.js';

/** mm. */
export const CLASP = {
  half: 8.98,          // [R] half the cover's width: the band's own
  end: 8.65,           // [R] half its length: 17.3 on the straight-on picture
  top: 2.62,           // [E] its outer face above the screws' line, a hair over the end pieces
  low: -0.62,          // [E] lower edge of its sides: 3.2 deep, off the slanted picture
  wall: 0.85, ceiling: 1.62,
  bevel: 0.07,         // [R] crisp, finely broken edges
  sunk: 0.2,           // [E] depth of the lettering
  omega: [4.35, 1.75], // [R] the emblem's width and the y of its foot, up being toward 6 o'clock
  word: [12.1, -2.55], // [R] the wordmark's length and its foot
  button: { half: 3.2, r: 0.98, z: 0.9, proud: 1.45 },   // [R] length, half height, height of its middle; how far it stands out [E]
  gap: 0.1,            // between the cover and an end piece
  long: { y: 11.15, t: 1.1, x: 7.2, rail: 3.25 },         // [E] half length, thickness; half width and rail width [R]
  short: { y0: -11.0, y1: 7.7, t: 0.45, x: 3.8 },        // [E] but for the width: it lies between the rails [R]
};
const C = CLASP, PIN = BAND.head, R = BAND.thicknessUp, W = BAND.widthClasp / 2, GAP = BAND.endGap;
const rise = (y) => 1.35 * (1 - (y / 11.6) ** 2);        // [E] the blades follow the wrist
const longAt = (y) => -1.05 + rise(y);                   // middle of the long blade's thickness
const shortAt = (y) => longAt(y) + C.long.t / 2 + 0.2 + C.short.t / 2;
const overShort = (y) => shortAt(y) + C.short.t / 2 + 0.1;   // what passes over the short blade clears it
const mix = (a, b, t) => a + (b - a) * t, circle = (r, n = 32) => Array.from({ length: n }, (_, i) => [r * Math.cos(2 * Math.PI * i / n), r * Math.sin(2 * Math.PI * i / n)]);
const bag = () => ({ brushed: [], centre: [], side: [], hidden: [], dark: [], steel: [], bright: [] });

/** Everything merged must carry the same attributes: index, position, normal, uv and a grey vertex colour. */
function dress(g, grey = 1) {
  const n = g.attributes.position.count;
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(grey), 3));
  if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i));
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
  return g;
}

/** A strip of steel along the clasp: z(y) is the middle of its thickness t, from y0 to y1, w wide about x. */
function blade(y0, y1, z, t, w, x, grey, out) {
  const n = 28, top = [], low = [];
  for (let i = 0; i <= n; i++) { const y = mix(y0, y1, i / n); low.push([y, z(y) - t / 2]); top.unshift([y, z(y) + t / 2]); }
  const ends = [low[0], low[n], top[0], top[n]], pts = [...low, ...top].map(p => [...p, ends.includes(p) ? t * 0.35 : 0]);
  const e = extrude(roundPoly(pts, 0, 5), w, { edge: Math.min(0.14, t / 4), center: x });
  out.push(dress(e.skin, grey), dress(eased(e.capA), grey), dress(eased(e.capB), grey));
}
/** A blade's flat side with its normals leaned a little along its length, or it mirrors one single tone. */
function eased(g) {
  const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.set(n.getX(i), 0.03 * p.getY(i), 0.25 * (p.getZ(i) - longAt(p.getY(i)))).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  return g;
}
/** A round bar across the clasp from xa to xb, its rims eased. */
function barrel(xa, xb, y, z, r, grey, out) {
  const e = Math.min(0.12, r / 3), h = (xb - xa) / 2, v = (a, b) => new THREE.Vector2(a, b), q = Math.PI / 2;
  const rim = Array.from({ length: 6 }, (_, k) => v(r - e + e * Math.cos(q * k / 5), h - e + e * Math.sin(q * k / 5)));
  const runs = [[v(r, -h + e), v(r, h - e)], rim, [v(r - e, h), v(0, h)], rim.map(p => v(p.x, -p.y)).reverse(), [v(0, -h), v(r - e, -h)]];
  for (const run of runs) out.push(dress(new THREE.LatheGeometry(run, 28).rotateZ(-q).translate((xa + xb) / 2, y, z), grey));
}

/** A piece shaped like a link, in its own frame: its screw at the origin, +Y toward the cover. turn: the last joint's. */
function endPiece(turn, out, roofMid) {
  const a = turn / 2, E = PIN - C.end - C.gap, y0 = R * Math.sin(a), lipT = CAPSULE.lipTop * R;
  // the top and the underside leave the round along the joint's own line and level out toward the cover
  const curve = (z0, s0, s1, yA) => (y) => { const t = (y - yA) / (E - yA); return z0 + (E - yA) * (s0 * t + (s1 - s0) * t * t / 2); };
  const top = curve(R * Math.cos(a), Math.tan(a), 0.02, -y0), under = curve(-R * Math.cos(a), Math.tan(a), 0.06, y0);
  const run = (f, ya, yb, n) => Array.from({ length: n + 1 }, (_, i) => { const y = mix(ya, yb, i / n); return [y, f(y), 0]; });
  const round = Array.from({ length: 19 }, (_, i) => { const t = Math.PI / 2 + a + Math.PI * (i + 1) / 20; return [R * Math.cos(t), R * Math.sin(t), 0]; });
  const square = (ya, f) => [...run(f, ya, E, 8).slice(0, -1), [E, f(E), 0.12], [E, top(E), 0.12]];
  const cheek = roundPoly([...square(y0, under), ...run(top, E, -y0, 12).slice(1), ...round], 0, 5);
  // Under the brushed bars, inside the flanks, there is room for the long blade
  const cut = 3.2, roof = Math.max(longAt(PIN - cut), longAt(C.end)) + C.long.t / 2 + 0.12;
  const notched = roundPoly([...run(under, y0, cut, 4), [cut, roof, 0.05], [E, roof, 0.05], [E, top(E), 0.12], ...run(top, E, -y0, 12).slice(1), ...round], 0, 5);
  const yI = R + GAP, zI = 1.05, insert = roundPoly([[yI, -0.6, 0.2], [cut, -0.6, 0.05], [cut, zI, 0], [E, zI, 0.05], [E, top(E), 0.12], ...run(top, E, yI + lipT, 8).slice(1), [yI, top(yI), lipT * 0.92]], 0, 8);
  const rows = rowsAt(2 * W), xc = 7.4, ends = [{ e: [-R, 0], d: [-1, 0] }], uRef = [E, top(E), 0], tight = 1e-5, crown = 0;   // the two bars meet as one face: no rounded edge and no fall between them
  for (const s of [-1, 1]) {
    // the face is one sheet from the flank to the insert; under it a full cheek outside and, inside, the room for the blade
    const span = (a, b) => [() => Math.min(s * a, s * b), () => Math.max(s * a, s * b)], i0 = rows[2].x0;
    bar(cheek, shades(cheek, ends), ...span(W, i0), uRef, 'outer', s, out, 0.9 + s, { crown, wells: [{ y: E - 1.05, z: 0.75, r: 0.46 }], keep: (z) => z > 0.35 });
    bar(cheek, shades(cheek, ends), ...span(W - 0.4, xc), uRef, 'outer', 0, out, null, { crown, hair: [tight, tight], keep: (z) => z <= 0.35 });
    bar(notched, shades(notched, ends), ...span(xc, i0), uRef, 'outer', 0, out, null, { crown, hair: s < 0 ? [tight, 0.09] : [0.09, tight], keep: (z) => z <= 0.35 });
  }
  bar(insert, shades(insert, [{ e: [yI, 0.9], d: [-1, 0] }]), () => rows[1].x0, () => rows[1].x1, uRef, 'centre', 0, out);
  // steel under the insert, a dark web behind the two fine lines beside it, and a tongue into the last link's round
  const in0 = rows[1].x1 + 0.3, body = [[yI + 0.35, -1.0], [cut + 0.1, -1.0], [cut + 0.1, roofMid], [E, roofMid], [E, zI + 0.05], [yI + 0.35, zI + 0.05]];
  out.steel.push(prism(body, -in0, in0, false, 0.55));
  const disc = circle(R - 0.2, 24);
  for (const s of [-1, 1]) out.dark.push(prism(disc, s * (rows[1].x1 - 0.3), s * (rows[2].x0 + 0.3)), prism([[R - 0.4, roof + 0.25], [E - 0.2, roof + 0.25], [E - 0.2, top(E) - 0.5], [yI + 0.6, top(yI) - 0.75], [R - 0.4, 0.6]], s * (rows[1].x1 - 0.3), s * (rows[2].x0 + 0.3)));
  out.dark.push(prism([[R - 0.5, -0.2], [yI + 0.6, -0.2], [yI + 0.6, 0.2], [R - 0.5, 0.2]], -in0, in0));
}

function cover(out) {
  const word = wordmarkSpaced(C.word[0]), lift = (s, y) => scaled(s, 1, 0, y);
  const marks = [scaled(OMEGA, C.omega[0] / OMEGA_SIZE.width, 0, C.omega[1]), ...word.map(s => lift(s, C.word[1]))];
  const yLow = (l) => Math.min(...l.map(q => q[1]));
  // the shapes' feet are set where the picture has them, wherever each shape has its own zero
  const foot0 = yLow(marks[0].outline) - C.omega[1], footW = Math.min(...marks.slice(1).map(m => yLow(m.outline))) - C.word[1];
  const seat = marks.map((m, i) => scaled(m, 1, 0, -(i ? footW : foot0)));
  const face = plate([[-C.half, -C.end], [C.half, -C.end], [C.half, C.end], [-C.half, C.end]], { holes: seat.map(m => m.outline), z0: C.top - C.sunk, z1: C.top, bevel: C.bevel, holeBevel: 0.02, steps: 2 });
  const tops = [face.top];
  out.bright.push(dress(face.edge));
  for (const m of seat) for (const h of m.holes) { const p = plate(h, { z0: C.top - C.sunk, z1: C.top, bevel: 0.02, steps: 1 }); tops.push(p.top); out.bright.push(dress(p.edge)); }
  for (const g of tops) {
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getY(i) / BRUSH_TILE, p.getX(i) / BRUSH_TILE);   // the grain runs along the band
    out.brushed.push(dress(g));
  }
  const z = C.top - C.sunk + 0.004, X = C.half - 0.3, floor = [];
  floor.push([[-X, -4, z], [X, -4, z], [X, 7, z], [0, 0, 1], 0.62], [[-X, -4, z], [X, 7, z], [-X, 7, z], [0, 0, 1], 0.62]);
  out.floor.push(flat(floor));

  // the two flanks: polished, a recess with the push button in it, a hinge pin's hole near the 12 o'clock end
  const B = C.button, zt = C.top - C.bevel, side = [], pit = [], inner = [];
  const pill = (r, half) => { const o = [], n = 14; for (const s of [1, -1]) for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + Math.PI * i / n; o.push([s * (half - r + r * Math.cos(a)), B.z + s * r * Math.sin(a)]); } return o; };
  const recess = pill(B.r + 0.13, B.half + 0.13), hole = circle(0.46, 28).map(q => [q[0] - C.end + 1.15, q[1] + 0.55]);
  const outline = [[-C.end, C.low], [C.end, C.low], [C.end, zt], [-C.end, zt]], V = (q) => new THREE.Vector2(...q), all = [...outline, ...recess, ...hole];
  for (const s of [-1, 1]) {
    const at = (q, d = 0) => [s * (C.half - d), q[0], q[1]], n = [s, 0, 0], faces = [];
    for (const t of THREE.ShapeUtils.triangulateShape(outline.map(V), [recess.map(V), hole.map(V)])) faces.push([...t.map(i => at(all[i])), n]);
    const g = flat(faces), p = g.attributes.position, nor = g.attributes.normal, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.set(s, 0.018 * p.getY(i), 0.09 * (p.getZ(i) - 1)).normalize(); nor.setXYZ(i, v.x, v.y, v.z); }
    out.side.push(g);
    well(recess, at, s, 0.7, side, pit); well(hole, at, s, 0.6, side, pit);
    const k = plate(pill(B.r, B.half), { z0: -0.5, z1: B.proud, bevel: 0.62, steps: 7 });
    for (const q of [k.top, k.edge]) out.bright.push(dress(q.applyMatrix4(new THREE.Matrix4().set(0, 0, s, s * C.half, s, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1))));
  }
  // the ends, the lower edge and the hollow inside
  const xi = C.half - C.wall, quad = (list, a, b, c, d, n, grey) => list.push([a, b, c, n, grey], [a, c, d, n, grey]);
  for (const s of [-1, 1]) {
    const y = s * C.end, yi = s * (C.end - C.wall), endLow = s > 0 ? longAt(yi) + C.long.t / 2 + 0.1 : overShort(yi), P = (x, zz, yy = y) => [x, yy, zz];
    quad(side, P(-C.half, endLow), P(C.half, endLow), P(C.half, zt), P(-C.half, zt), [0, s, 0], 0.5);
    for (const q of [-1, 1]) {
      quad(side, P(q * xi, C.low), P(q * C.half, C.low), P(q * C.half, endLow), P(q * xi, endLow), [0, s, 0], 0.7);
      quad(inner, P(q * xi, C.low, -C.end), P(q * xi, C.low, C.end), P(q * xi, C.ceiling, C.end), P(q * xi, C.ceiling, -C.end), [-q, 0, 0], 0.45);
      if (s > 0) quad(side, P(q * xi, C.low, -C.end), P(q * C.half, C.low, -C.end), P(q * C.half, C.low, C.end), P(q * xi, C.low, C.end), [0, 0, -1], 0.85);
    }
    quad(side, P(-xi, endLow), P(xi, endLow), P(xi, endLow, yi), P(-xi, endLow, yi), [0, 0, -1], 0.7);
    quad(inner, P(-xi, endLow, yi), P(xi, endLow, yi), P(xi, C.ceiling, yi), P(-xi, C.ceiling, yi), [0, -s, 0], 0.4);
  }
  quad(inner, [-xi, -C.end, C.ceiling], [xi, -C.end, C.ceiling], [xi, C.end, C.ceiling], [-xi, C.end, C.ceiling], [0, 0, -1], 0.4);
  out.steel.push(flat(side), flat(inner)); out.dark.push(flat(pit));
}

/** What is engraved on the two blades, on one canvas 20 mm wide; upright as Fratello's open clasp has it, reading along +Y. */
function engraving() {
  const { c, x } = mmCanvas(1024, 10);
  x.fillStyle = '#ffffff'; x.fillRect(-10, -10, 20, 20);
  x.fillStyle = x.strokeStyle = '#4e5054'; x.lineCap = x.lineJoin = 'round';
  x.save(); x.translate(-5.0, 0.35); letters(x, 'STAINLESS STEEL', 0.62); x.restore();
  x.save(); x.translate(4.6, -1.35);
  x.lineWidth = 0.09; x.beginPath(); x.moveTo(-0.95, 0); x.lineTo(0.95, 0); x.lineTo(0, 1.62); x.closePath(); x.stroke();
  const o = scaled(OMEGA, 0.78 / OMEGA_SIZE.width), foot = Math.min(...o.outline.map(p => p[1]));
  fillShapes(x, [scaled(o, 1, 0, 0.14 - foot)]);
  const w = wordmarkSpaced(2.3), base = Math.min(...w[0].outline.map(p => p[1]));
  fillShapes(x, w.map(s => scaled(s, 1, 0, -0.62 - base)));
  x.restore();
  x.lineWidth = 0.13; x.beginPath(); x.moveTo(-4.35, 8.7); x.lineTo(-4.35, 7.3); x.lineTo(-3.55, 7.3); x.stroke();          // L
  x.beginPath(); x.arc(4, 8.35, 0.36, 0.35, Math.PI * 1.5); x.arc(4, 7.63, 0.36, Math.PI / 2, -Math.PI + 0.35, true); x.stroke();   // S
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

function blades(out) {
  const L = C.long, S = C.short, xr = L.x - L.rail / 2, gap = L.x - L.rail;
  for (const s of [-1, 1]) blade(-L.y, L.y, longAt, L.t, L.rail, s * xr, 1, out.blade);
  blade(-1.65, 1.65, longAt, L.t, 2 * gap + 0.4, 0, 1, out.blade);                    // the cross piece with the post
  blade(8.3, 9.1, (y) => longAt(y) + 0.1, 0.7, 2 * gap + 0.4, 0, 0.9, out.blade);     // the bar the tongue is held by
  const post = [[0.55, 0], [0.55, 0.12], [0.3, 0.16], [0.3, 0.3]].map(p => new THREE.Vector2(...p));
  out.bright.push(dress(new THREE.LatheGeometry(post, 24).rotateX(Math.PI / 2).translate(0, 0, longAt(0) + L.t / 2)));
  blade(S.y0, S.y1, shortAt, S.t, 2 * S.x, 0, 0.9, out.blade);
  // the short blade's engraved face, just clear of the steel under it, and the two letters on the long one
  const n = 40;
  out.engraved.push(dress(gridGeo(n + 1, 2, (i, j, o) => { const y = mix(S.y0 + 0.5, S.y1 - 0.5, i / n); o[0] = (j ? 1 : -1) * (S.x - 0.3); o[1] = y; o[2] = shortAt(y) - S.t / 2 - 0.025; },
    (i, j, o) => { o[0] = 0.5 + mix(S.y0 + 0.5, S.y1 - 0.5, i / n) / 20; o[1] = 0.5 + (j ? 1 : -1) * (S.x - 0.3) / 20; }, { flip: true })));
  for (const [s, u] of [[-1, 4], [1, -4]]) out.engraved.push(dress(gridGeo(5, 2, (i, j, o) => { const y = 9.2 + 1.8 * i / 4; o[0] = s * (xr + (j ? -1 : 1) * 0.9); o[1] = y; o[2] = longAt(y) + L.t / 2 + 0.025; },
    (i, j, o) => { o[0] = 0.5 + (u + (j ? -1 : 1) * 0.9 * s) / 20; o[1] = 0.5 + (7.1 + 1.8 * i / 4) / 20; }, { flip: s > 0 })));
  // hinges: the two blades at the 12 o'clock end, the short one and the cover at the other, the long one and the tongue
  const y1 = -L.y + 0.45, z1 = longAt(y1) + 0.35;
  barrel(-S.x - 0.35, S.x + 0.35, y1, z1, 0.62, 0.95, out.bright); barrel(-L.x + 0.1, L.x - 0.1, y1, z1, 0.4, 0.8, out.bright);
  barrel(-S.x - 0.2, S.x + 0.2, S.y1, shortAt(S.y1), 0.42, 0.8, out.bright);
  const y2 = L.y - 0.5, z2 = longAt(y2);
  barrel(-gap + 0.15, gap - 0.15, y2, z2, 0.62, 0.95, out.bright);
  blade(y2 + 0.1, PIN - 1.9, () => z2 + 0.12, 0.8, 2 * gap - 0.5, 0, 0.9, out.blade);
}

export function buildClasp({ M, F, report }) {
  const { halves, tilt } = solveBand(), seam = halves[0].seam, group = new THREE.Group();
  const out = { ...bag(), floor: [], blade: [], engraved: [] }, faults = [];
  halves.forEach((L, h) => {            // h = 0 is the 12 o'clock half, at y = -PIN here
    const own = bag(), m = new THREE.Matrix4();
    endPiece(Math.abs(L.turns[L.turns.length - 1]), own, h ? longAt(C.end) + C.long.t / 2 + 0.12 : overShort(C.end));
    if (h) m.makeRotationZ(Math.PI);
    m.setPosition(0, h ? PIN : -PIN, 0);
    for (const k in own) out[k].push(...own[k].map(g => g.applyMatrix4(m)));
    const end = L.pins[L.pins.length - 1], sg = h ? -1 : 1;
    const off = Math.hypot(seam[0] + sg * PIN * Math.cos(tilt) - sg * end[0], seam[1] + sg * PIN * Math.sin(tilt) - end[1]);
    if (off > 1e-6) faults.push(`the ${h ? 6 : 12} o'clock half misses the clasp by ${off.toFixed(4)} mm`);
  });
  cover(out); blades(out);

  const map = engraving(), engraved = F.claspBlade.clone(), floor = M.satin.clone(), shadow = shadowSteel(), dim = M.satin.clone();
  engraved.map = map;
  Object.assign(floor, { metalness: 0.35, roughness: 0.75, vertexColors: true }); floor.color.set(0x5a5c60);
  dim.vertexColors = true;
  const bladeSteel = F.claspBlade.clone(); bladeSteel.vertexColors = true;
  const parts = [
    ['clasp cover and end pieces', M.brushedAO, out.brushed], ['clasp inserts', F.centreAO, out.centre], ['clasp flanks', F.sideAO, out.side],
    ['clasp buttons and edges', F.claspEdge, out.bright], ['clasp lettering floor', floor, out.floor], ['clasp blades', bladeSteel, out.blade],
    ['clasp engraving', engraved, out.engraved], ['clasp inside', dim, out.steel], ['clasp joint shadow', shadow, [...out.hidden, ...out.dark]],
  ];
  let triangles = 0;
  for (const [name, mat, list] of parts) {
    const g = merge(list.map(q => dress(q))), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (!Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i))) { faults.push(`${name} has points that are not numbers`); break; }
    triangles += g.index.count / 3;
    const o = new THREE.Mesh(g.rotateX(Math.PI).rotateX(tilt).translate(0, seam[0], seam[1]), mat);
    o.name = name; o.castShadow = !/shadow|engraving|floor/.test(name); o.receiveShadow = true;
    group.add(o);
  }
  if (report) {
    report.clasp = { triangles, meshes: parts.length, cover: [2 * C.half, 2 * C.end], pinToPin: 2 * PIN };
    report.warnings.push(...faults.map(f => `clasp: ${f}`));
  }
  return { group };
}
