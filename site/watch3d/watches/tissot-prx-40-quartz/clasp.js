// The butterfly clasp: the last link of each half, meeting at a fine straight seam, TISSOT cut into one and 1853 into the other; a
// push button at each flank; and the folded blades between the links and the wrist. The links are made as bracelet.js makes its own.
//
// WHICH HALF SAYS WHAT. On Beans & Bezels' picture of the inside of a left wrist the ball of the thumb is up, so the 6 o'clock half
// comes in from the top, and TISSOT is on it, its letters' tops away from the seam. So both words stand upright for the wearer.
//
// THE INSIDE IS AN ESTIMATE [E]. No picture shows it. The angle picture shows only that steel plates with pins through them lie under
// the two links and carry the buttons. The blades are plain, unlettered and no more than their job asks for.
import * as THREE from '../../vendor/three.module.js';
import { BAND, bandWidth, solveBand } from './band.js';
import { WORDMARK, YEAR } from './letters.js';
import { FLANK, INNER, ccw, circle, laid, lit, materials, mesher, mix, outline, pinHole, roundEnd, sides, soft } from './bracelet.js';

const R = BAND.thicknessUp, G = BAND.endGap, H = BAND.head;
const SEAM = 0.05;                // [R] each link stops this short of the seam, for a dark line of about 0.12 with its edges
const LEVEL = 2.4;                // from here to the seam the link's face is level, so the letters are cut into a plane
const CUT = 0.05;                 // [E] depth of the lettering
// NOT IN DIMS, flat picture, distances from the seam. TISSOT: capitals 1.86 high, their feet 1.01 away. 1853: 1.5 high and 4.4 wide,
// narrower than the dial's, a quarter of a millimetre left of the middle, its tops 1.12 away.
const TISSOT = { cap: 1.86, foot: 1.01 }, YEAR_AT = { cap: 1.5, foot: 2.62, narrow: 0.93, x: -0.26 };
// NOT IN DIMS: a small pin's hole in the flank of each of these links, 2.1 from the seam (angle picture, Time+Tide). The flank left of
// TISSOT is the one that shows; the other is made the same [E].
const PIN = 2.1;
// NOT IN DIMS: the buttons. Flat picture: 8.1 long (px 1394 to 1610, not 1450 to 1535), bowed, 20.4 over all in the middle and 19.6 at the
// ends. Angle picture: they lie under the links, not beside them, and are 1.95 thick against the links' 2.28.
const BUTTON = { y: 4.05, x0: 8.5, x: 10.2, bow: 0.0255, round: 0.5, top: 0.07, thick: 1.95 };
// [E] the blades, as heights inward from the links' wrist face: two arms, the centre plate under them, hinges at the ends.
const ARM = { z0: 0.1, z1: 1.0, block: 4.15, blockX: 8.42, x: 7.3, end: 13.3 }, PLATE = { z0: 1.12, z1: 1.9, x: 6.3, end: 13.75 }, HINGE = { s: 13.6, z: 1.02, r: 0.82, x: 7.0 };

/** A clasp link's two profiles: a tongue round about the last pin, faces easing to level by LEVEL, a crisp end at the seam. */
function headProfiles(turn) {
  const a = turn / 2, rise = (y0, z0, m, z1) => (y) => { if (y >= LEVEL) return z1; const h = LEVEL - y0, u = 1 - (y - y0) / h, d = z0 - z1; return z1 + u ** 3 * (d + (3 * d + m * h) * (1 - u)); };   // meets the level without a jump in its bend, which would show as a line
  const y0 = R * Math.sin(a), top = rise(-y0, R * Math.cos(a), Math.tan(a), R), under = rise(y0, -R * Math.cos(a), Math.tan(a), -R), S = sides({ y0: R + G });
  const run = (f, from, to, tag) => { const n = 6, ys = [...Array.from({ length: n + 1 }, (_, i) => mix(from, to, i / n)), ...S.ys.filter(y => y > Math.min(from, to) + 0.01 && y < Math.max(from, to) - 0.01)].sort((p, q) => (p - q) * Math.sign(to - from)); return ys.map(y => [y, f(y), tag]); };
  const end = H - SEAM, lip = (c, r, a0, tag, last) => Array.from({ length: 5 }, (_, i) => { const t = (a0 + 22.5 * i) * Math.PI / 180; return [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t), i < 4 ? tag : last]; });
  const seam = [...lip([end - 0.18, -R + 0.18], 0.18, -90, 'seam', 'face'), ...lip([end - 0.09, R - 0.09], 0.09, 0, 'seam', 'panel')], open = (r) => r.slice(0, -1);
  const tail = outline([{ p: [R + G, R], r: BAND.lipTop, next: 'face' }, { p: [R + G, -R], r: BAND.lipUnder, next: 'under' }, { p: [LEVEL, -R], next: 'under' }, { p: [LEVEL, R], next: 'top' }]).filter(p => p[0] < LEVEL - 0.01);
  const near = roundEnd(0, -1, a).map((p, i) => [...p, i < 17 ? 'round' : 'under']), y1 = R + G + BAND.lipUnder, y2 = R + G + BAND.lipTop;
  return {
    S, tongue: [...open(run(under, y0, LEVEL, 'under')), [LEVEL, -R, 'under'], ...seam, ...run(top, LEVEL, -y0, 'top'), ...near],
    ears: [...tail.slice(0, -1).map(([y, z, t]) => [y, z + (z > 0 ? top(y) - R : under(y) + R), t]), ...open(run(under, y1, LEVEL, 'under')), [LEVEL, -R, 'under'], ...seam, ...open(run(top, LEVEL, y2, 'top'))],
  };
}

/**
 * The digits of 1853 are drawn as strokes that lie over each other, and a hole can only be cut along one outer line: the line is
 * walked off a grid of distances to the strokes. Returns shapes like letters.js's. step in cap heights.
 */
function joined(shapes, step = 0.02) {
  const inside = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
  const far = (r, x, y) => { let d = 9; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[j], ex = r[i][0] - a[0], ey = r[i][1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey || 1))); d = Math.min(d, Math.hypot(x - a[0] - t * ex, y - a[1] - t * ey)); } return d; };
  const all = shapes.flatMap(s => s.outline), x0 = Math.min(...all.map(p => p[0])) - 2 * step, y0 = Math.min(...all.map(p => p[1])) - 2 * step, nx = Math.ceil((Math.max(...all.map(p => p[0])) + 2 * step - x0) / step), ny = Math.ceil((Math.max(...all.map(p => p[1])) + 2 * step - y0) / step);
  const V = Array.from({ length: (nx + 1) * (ny + 1) }, (_, k) => { const x = x0 + (k % (nx + 1)) * step, y = y0 + Math.floor(k / (nx + 1)) * step; return Math.max(...shapes.map(s => { const holes = s.holes || [], on = inside(s.outline, x, y) && !holes.some(h => inside(h, x, y)), d = Math.min(far(s.outline, x, y), ...holes.map(h => far(h, x, y))); return on ? d : -d; })) || 1e-6; });
  // each cell's crossing of the line, steel on the right, letter on the left; the crossings chain up into closed rings
  const at = (i, j) => V[j * (nx + 1) + i], from = new Map(), id = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`), pt = new Map();
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], v = c.map(p => at(...p)), n = c.map(p => p[1] * (nx + 1) + p[0]), ins = [], outs = [];
    for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; if (v[k] > 0 === v[m] > 0) continue; const e = id(n[k], n[m]), t = v[k] / (v[k] - v[m]); pt.set(e, [x0 + step * mix(c[k][0], c[m][0], t), y0 + step * mix(c[k][1], c[m][1], t)]); (v[k] > 0 ? ins : outs).push(e); }
    ins.forEach((e, k) => from.set(e, outs[outs.length > 1 && v.reduce((a, b) => a + b) > 0 ? 1 - k : k]));
  }
  const rings = [];
  while (from.size) { const ring = []; let e = from.keys().next().value; while (from.has(e)) { ring.push(pt.get(e)); const n = from.get(e); from.delete(e); e = n; } rings.push(ring); }
  const turn = (r) => r.reduce((s, a, i) => { const b = r[(i + 1) % r.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0), thin = (r) => r.filter((p, i) => { const a = r[(i + r.length - 1) % r.length], b = r[(i + 1) % r.length]; return i % 2 || Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) > 4e-5; });
  const outer = rings.filter(r => turn(r) > 0), inner = rings.filter(r => turn(r) < 0);
  if (!outer.length) return [...inner].map(r => ({ outline: thin(r), holes: [] }));
  return outer.map(o => ({ outline: thin(o), holes: inner.filter(h => inside(o, ...h[0])).map(thin) }));
}

/** Words cut into the level face: walls and floors in the letters' dark grey. Returns the outlines, for the holes in the face. */
function engrave(K, word, at) {
  for (const { outline: o, holes } of word) {
    const ring = o.map(at), inner = holes.map(h => h.map(at));
    K.plate('cut', ring, inner, R - CUT, 1); K.walls('cut', ring, R - CUT, R, true);
    for (const h of inner) { K.walls('cut', h, R - CUT, R, false); K.plate('brushed', h, [], R, 1); }
  }
  return word.map(s => s.outline.map(at));
}

/** The line through the pins near the seam, by distance from it, and its inward normal: { p: [y, z], n: [y, z] }. For y > 0. */
function wristLine(L) {
  const n = L.pins.length, P = [[0, L.seam[1]], ...L.pins.slice(n - 4).reverse()], dir = [[1, 0], ...[1, 2, 3, 4].map(i => { const a = (L.headHeading + (L.turns[n - 2] * -0.5) * (i === 1) + 0) , h = i === 1 ? a : (L.heading[n - i] + L.heading[n - i - 1]) / 2; return [-Math.cos(h), -Math.sin(h)]; })], len = [0];
  for (let i = 1; i < P.length; i++) len.push(len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  return (s) => {
    let i = 1; while (i < len.length - 1 && len[i] < s) i++;
    const h = len[i] - len[i - 1], t = (s - len[i - 1]) / h, f = [2 * t ** 3 - 3 * t * t + 1, (t ** 3 - 2 * t * t + t) * h, 3 * t * t - 2 * t ** 3, (t ** 3 - t * t) * h], d = [(6 * t * t - 6 * t) / h, 3 * t * t - 4 * t + 1, (6 * t - 6 * t * t) / h, 3 * t * t - 2 * t];
    const at = (w) => [0, 1].map(c => w[0] * P[i - 1][c] + w[1] * dir[i - 1][c] + w[2] * P[i][c] + w[3] * dir[i][c]), p = at(f), q = at(d), l = Math.hypot(...q);
    return { p, n: [-q[1] / l, q[0] / l] };
  };
}

export async function buildClasp({ M, F, renderer, report } = {}) {
  const L = solveBand(), K = mesher(), group = new THREE.Group(), last = L.pins.length - 1, pin = L.pins[last], zs = L.seam[1];
  const { S, tongue, ears } = headProfiles(Math.abs(L.turns[last - 1])), half = (y) => bandWidth(L.s[last] + y) / 2, side = (s) => ({ ...FLANK, holes: [circle(0.55, 24, H - PIN)] });
  for (const h of [0, 1]) {
    K.at(laid(pin, L.headHeading, h), L.s[last], [0.13 + 0.5 * h, 0.29 + 0.4 * h]);
    const holes = h ? engrave(K, WORDMARK, ([x, y]) => [-x * TISSOT.cap, H - TISSOT.foot - y * TISSOT.cap]) : engrave(K, joined(YEAR), ([x, y]) => [x * YEAR_AT.cap * YEAR_AT.narrow + YEAR_AT.x, H - YEAR_AT.foot + y * YEAR_AT.cap]);
    const edge = { ...INNER, d: S.dT, n: 4 };
    K.bar('clasp link tongue', tongue, (y, z) => -S.tongue(y, z), S.tongue, { a: edge, b: edge, grey: lit, panel: holes });
    K.bar('clasp link ear', ears, S.ear, half, { a: INNER, b: side(1), grey: lit });
    K.bar('clasp link ear', ears, (y) => -half(y), (y, z) => -S.ear(y, z), { a: side(-1), b: INNER, grey: lit });
    for (const s of [-1, 1]) pinHole(K, (y) => s * half(y), s, H - PIN);
  }
  const level = new THREE.Matrix4(), turned = new THREE.Matrix4().makeRotationZ(Math.PI), dark = { a: { cap: 'dark' }, b: { cap: 'dark' } };
  const box = (y0, y1, z0, z1, tag = 'dark') => [[y0, z0, tag], [y1, z0, tag], [y1, z1, tag], [y0, z1, tag]];
  K.at(level); K.bar('filler', box(-0.3, 0.3, zs - 0.8, zs + 0.8), -8.76, 8.76, dark);

  const shine = () => 0.72;   // the pad's middle is its brightest part, its rim darker (flat picture)
  // --- the buttons: outlines in plan, pushed through their thickness (a bar's x is laid along -Z, outward here) ---
  const B = BUTTON, tilt = (y) => Math.atan(2 * B.bow * y), ye = B.y - B.round * (1 - Math.sin(tilt(B.y))), xAt = (y) => B.x - B.bow * y * y, te = tilt(ye), at = [ye - B.round * Math.sin(te), xAt(ye) - B.round * Math.cos(te)];
  const bow = Array.from({ length: 23 }, (_, i) => mix(ye, -ye, i / 22)).map(y => [y, xAt(y)]), turn = Array.from({ length: 8 }, (_, i) => (Math.PI / 2 - te) * i / 8).map(a => [at[0] + B.round * Math.cos(a), at[1] + B.round * Math.sin(a)]);
  const plan = ccw([[-turn[0][0], B.x0], [turn[0][0], B.x0], ...turn, ...bow, ...turn.map(([y, x]) => [-y, x]).reverse()]).map(p => [...p, 'round']);
  const lie = new THREE.Matrix4().set(0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 0, 1), foot = -(zs + R + B.top + B.thick), soften = { d: 0.34, n: 7, cap: 'mirror', dome: 0.05, fan: (f) => mix(1.2, 0.6, soft(0.45, 1, f)) };
  for (const m of [level, turned]) { K.at(m.clone().multiply(lie)); K.bar('button', plan, foot, foot + B.thick, { a: soften, b: soften, grey: shine }); }

  // --- the folded blades [E] ---
  const line = wristLine(L), strip = (s0, s1, z0, z1, tags) => {
    const n = Math.max(2, Math.ceil(Math.abs(s1 - s0) / 0.7)), at = (s, z) => { const q = line(Math.abs(s)), d = R + z, y = q.p[0] + q.n[0] * d; return [s < 0 ? -y : y, q.p[1] + q.n[1] * d]; }, e = Math.min(0.2, (z1 - z0) / 3), o = [];
    for (let i = 0; i <= n; i++) o.push([...at(mix(s0 + e, s1 - e, i / n), z0), i < n ? tags[0] : 'round']);
    o.push([...at(s1, z0 + e), 'round'], [...at(s1, z1 - e), 'round']);
    for (let i = n; i >= 0; i--) o.push([...at(mix(s0 + e, s1 - e, i / n), z1), i ? tags[1] : 'round']);
    o.push([...at(s0, z1 - e), 'round'], [...at(s0, z0 + e), 'round']);
    return o;
  };
  const blade = { d: 0.13, cap: 'mirror' }, both = { a: blade, b: blade }, shut = (tag) => (tag === 'under' ? 0.25 : 1);
  for (const m of [level, turned]) {
    K.at(m, 0, [0.2, 0.6]);
    K.bar('arm end', strip(0.22, ARM.block, ARM.z0, ARM.z1, ['under', 'top']), -ARM.blockX, ARM.blockX, { ...both, grey: shut });
    K.bar('arm', strip(ARM.block - 0.3, ARM.end, ARM.z0 + 0.02, ARM.z1 - 0.02, ['under', 'top']), -ARM.x, ARM.x, { ...both, grey: shut });
    const q = line(HINGE.s), c = [0, 1].map(i => q.p[i] + q.n[i] * (R + HINGE.z)), ring = (r) => circle(r, 24, ...c).map(p => [...p, 'round']);
    K.bar('hinge', ring(HINGE.r), -HINGE.x, HINGE.x, { a: { d: 0.1, cap: 'mirror' }, b: { d: 0.1, cap: 'mirror' } });
    K.bar('hinge pin', ring(0.36), -HINGE.x - 0.12, HINGE.x + 0.12, { a: { d: 0.08, cap: 'brushed' }, b: { d: 0.08, cap: 'brushed' } });
    K.bar('filler', strip(-0.05, 13, -0.25, 0.25, ['dark', 'dark']).map(p => [p[0], p[1], 'dark']), -6.9, 6.9, dark);
  }
  K.at(level, 0, [0.7, 0.1]);
  K.bar('centre plate', strip(-PLATE.end, PLATE.end, PLATE.z0, PLATE.z1, ['under', 'top']), -PLATE.x, PLATE.x, { ...both, grey: shut });

  const bad = K.pieces.filter(([, v]) => !(v > 0)).map(([name, v]) => `clasp: ${name} is inside out (volume ${v.toFixed(3)})`), steel = materials(M, F, renderer), triangles = K.meshes(group, 'clasp', steel);
  if (report) { (report.warnings ||= []).push(...bad); report.clasp = { triangles, drawCalls: group.children.length, inside: +(PLATE.z1).toFixed(2) }; }
  return { group, dispose: steel.dispose };
}
