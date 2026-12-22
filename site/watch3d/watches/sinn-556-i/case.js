// The mid-case: flanks, lugs, crown guards, the ring under them, and the crown. All satin steel, as on the watch.
// Builds the steel from the bezel's foot down to the case back's seat; the bezel is bezel.js, the back back.js.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, gridGeo, lathe, merge, arc } from '../../kit/geo.js';
import { D, outline, guardSide, lugTop, lugInner, lugLow } from './dims.js';

const EDGE = 0.09;      // [E] the softened edges between the satin faces
const TEETH = 24;       // [R] crown: 0.78 mm from tooth to tooth in the middle of the front picture
const TOP_GRAIN = -28;  // [R] degrees: the way the grain runs on the lugs' tops at 1 o'clock, front picture

const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; return o; };

/** Where the sections across the case are taken: close together where the lug turns down. */
function stations(from, to) {
  const out = [];
  for (let y = from; y < 21; y += 0.45) out.push(y);
  for (let y = 21; y < 22.3; y += 0.16) out.push(y);
  for (let y = 22.3; y < to; y += 0.055) out.push(y);
  out.push(to);
  return out;
}

/**
 * A run of the case along y on the side `sx` (1 is 3 o'clock): the flank, the top sloping in from it, the wall between
 * the lugs and the underside, each its own smooth surface with a narrow soft edge between. ys in order, either way up.
 */
function side(sx, ys) {
  const parts = [], n = ys.length;
  const at = ys.map(y => {
    const a = Math.abs(y), x = outline(y), xi = Math.max(D.lugIn, Math.sqrt(Math.max(0, 18.4 * 18.4 - a * a)));
    return { y, x, xi, zt: lugTop(y), zi: lugInner(y), zb: Math.min(lugLow(y), lugTop(y) - 0.3) };
  });
  // the distance along the outline, for the grain
  const s = [0]; for (let i = 1; i < n; i++) s.push(s[i - 1] + Math.hypot(at[i].x - at[i - 1].x, at[i].y - at[i - 1].y));
  const up = ys[n - 1] > ys[0];
  const flip = (sx > 0) !== up;           // keeps every surface facing out whichever way the run goes
  const surf = (m, p, uv, f = false) => parts.push(gridGeo(n, m + 1, (i, j, o) => { const q = p(at[i], j / m); o[0] = sx * q[0]; o[1] = at[i].y; o[2] = q[1]; }, (i, j, o) => { const q = uv(at[i], j / m, i); o[0] = q[0] / BRUSH_TILE; o[1] = q[1] / BRUSH_TILE; }, { flip: f ? !flip : flip }));
  const lerp = (a, b, t) => a + (b - a) * t, q = Math.PI / 2;
  // flank, with the soft edges above and below it
  surf(12, (c, t) => {
    const lo = c.zb, hi = c.zt, e = Math.min(EDGE, (hi - lo) / 4);
    if (t < 3 / 12) { const a = t * 4 * q; return [c.x - e + e * Math.sin(a), lo + e - e * Math.cos(a)]; }
    if (t > 9 / 12) { const a = (t - 0.75) * 4 * q; return [c.x - e + e * Math.cos(a), hi - e + e * Math.sin(a)]; }
    return [c.x, lerp(lo + e, hi - e, (t - 0.25) * 2)];
  }, (c, t, i) => [s[i], lerp(c.zb, c.zt, t)]);
  // the top: a flat slope from the flank's upper edge to the higher inner edge, its grain running across
  const g = TOP_GRAIN * DEG * sx, way = (c) => Math.sign(c.y) || 1;
  surf(5, (c, t) => [lerp(c.x - EDGE, c.xi + (c.xi === D.lugIn ? EDGE : 0), t), lerp(c.zt, c.zi, t)], (c, t) => {
    const x = sx * lerp(c.x, c.xi, t), y = c.y, a = g * way(c);
    return [x * Math.cos(a) + y * Math.sin(a), -x * Math.sin(a) + y * Math.cos(a)];
  });
  return { parts, at, surf, lerp };
}

/** One lug's own surfaces: the wall it turns to the bracelet, its underside and its end. */
function lug(sx, sy) {
  const ys = stations(9, D.lugTip).map(y => sy * y);
  const L = side(sx, ys), { surf, lerp, parts, at } = L;
  // the wall inside, from the top's inner edge down
  surf(6, (c, t) => {
    const e = EDGE, hi = c.zi, lo = c.zb;
    if (t < 1 / 6) return [c.xi + e, hi];
    if (t < 2 / 6) return [c.xi, hi - e];
    return [c.xi, lerp(hi - e, lo, (t - 2 / 6) * 1.5)];
  }, (c, t) => [c.y, lerp(c.zi, c.zb, t)]);
  surf(4, (c, t) => [lerp(c.xi, c.x - EDGE, t), c.zb], (c, t) => [c.y, lerp(c.xi, c.x, t)]);
  // the end: a small flat across the tip
  const e = at[at.length - 1], P = [[e.xi, e.zb], [e.x, e.zb], [e.x, e.zt], [e.xi, e.zi]].map(p => [sx * p[0], e.y, p[1]]);
  const g = new THREE.BufferGeometry(), idx = (sx * sy > 0) ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
  g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, sy, 0, 0, sy, 0, 0, sy, 0, 0, sy, 0], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(P.flatMap(p => [p[0] / BRUSH_TILE, p[2] / BRUSH_TILE]), 2));
  g.setIndex(idx);
  parts.push(g);
  return parts;
}

/** The two crown guards: the flank swelling out to a flat face, cut by the round pocket the crown sits in. */
function guards() {
  const parts = [], R = D.pocketR, zc = D.crownZ, e = 0.16;
  const cut = (z) => Math.sqrt(Math.max(0, R * R - (z - zc) * (z - zc)));
  for (const sy of [1, -1]) {
    const nz = 14, ny = 96;
    // distance along the face, for the grain
    const along = (y) => { let s = 0, p = 0; for (let k = 1; k <= 60; k++) { const u = y * k / 60, d = guardSide(u) - guardSide(p); s += Math.hypot(u - p, d); p = u; } return s; };
    // outer face, its upper edge turned over
    const z = (j) => { const t = j / nz; return t < 0.7 ? D.guardTop * 0.965 * t / 0.7 : D.guardTop - e + e * Math.sin((t - 0.7) / 0.3 * Math.PI / 2); };
    const inset = (j) => { const t = j / nz; return t < 0.7 ? 0 : e * (1 - Math.cos((t - 0.7) / 0.3 * Math.PI / 2)); };
    // level lines on both sides of the shoulder, whose corner would otherwise come out toothed
    const C = 4.84, n1 = 12, n2 = 30, yFrom = (a, i) => (i <= n1 ? a + (C - a) * i / n1 : i <= n2 ? C + 0.24 * (i - n1) / (n2 - n1) : C + 0.24 + (7.5 - C - 0.24) * (i - n2) / (ny - n2));
    const yAt = (i, j) => yFrom(cut(z(j)), i);
    parts.push(gridGeo(ny + 1, nz + 1, (i, j, o) => { const y = yAt(i, j); o[0] = guardSide(y) - inset(j); o[1] = sy * y; o[2] = z(j); },
      (i, j, o) => { o[0] = sy * along(yAt(i, j)) / BRUSH_TILE; o[1] = z(j) / BRUSH_TILE; }, { flip: sy < 0 }));
    // flat top, in to the case's round
    const yt = (i) => yFrom(cut(D.guardTop), i);
    parts.push(gridGeo(ny + 1, 4, (i, j, o) => { const y = yt(i), x0 = guardSide(y) - e, x1 = Math.sqrt(19.1 * 19.1 - y * y); o[0] = x0 + (Math.min(x1, x0) - x0) * j / 3; o[1] = sy * y; o[2] = D.guardTop; },
      (i, j, o) => { o[0] = sy * yt(i) / BRUSH_TILE; o[1] = (guardSide(yt(i)) - j * 0.6) / BRUSH_TILE; }, { flip: sy < 0 }));
    // underside
    parts.push(gridGeo(ny + 1, 4, (i, j, o) => { const y = yFrom(cut(0), i), x0 = guardSide(y); o[0] = x0 + (17 - x0) * j / 3; o[1] = sy * y; o[2] = 0; },
      (i, j, o) => { o[0] = sy * i / ny; o[1] = j / 3; }, { flip: sy > 0 }));
    // the pocket's wall
    const a0 = Math.asin((0 - zc) / R), a1 = Math.asin((D.guardTop - zc) / R);
    parts.push(gridGeo(19, 5, (i, j, o) => { const a = a0 + (a1 - a0) * i / 18, y = R * Math.cos(a); o[0] = 18.4 + (guardSide(y) - (i === 18 ? e : 0) - 18.4) * j / 4; o[1] = sy * y; o[2] = zc + R * Math.sin(a); },
      (i, j, o) => { o[0] = i / 18 * 6 / BRUSH_TILE; o[1] = j * 0.5 / BRUSH_TILE; }, { flip: sy > 0 }));
  }
  return parts;
}

/** Height of the crown's domed end, along its axis, at r from the middle: a ball of 3.35 radius [R]. */
const DOME = (r) => D.crownOut - 0.1 - (3.35 - Math.sqrt(3.35 * 3.35 - r * r));

// The S on the crown's end [R]: traced from the maker's side picture turned upright, mm from its middle. Half of the
// outline, from the outer corner of the upper arm's square end round to the foot of the right bowl; the other half is the
// same turned half round. The letter is turned by TILT on that picture.
const S_HALF = [[1.28, 0.97], [1.30, 0.52], [0.66, 0.54], [0.46, 0.67], [0.27, 0.75], [-0.04, 0.79], [-0.25, 0.76], [-0.38, 0.69], [-0.37, 0.51], [-0.22, 0.28], [0.02, 0.21], [0.52, 0.17], [1.05, 0.13], [1.22, 0.03], [1.33, -0.19], [1.34, -0.50], [1.29, -0.70], [1.08, -0.92], [0.84, -0.99]];
const S_TILT = 9 * DEG;

/** The letter, raised on the dome with a narrow slope all round. Its top at +Y, facing +Z. */
function letterS() {
  const half = [...S_HALF, [-S_HALF[0][0], -S_HALF[0][1]]], line = [];
  // straight between the corners of the square end, a smooth curve through the rest
  line.push(half[0], [(half[0][0] + half[1][0]) / 2, (half[0][1] + half[1][1]) / 2]);
  new THREE.CatmullRomCurve3(half.slice(1).map(q => new THREE.Vector3(q[0], q[1], 0)), false, 'centripetal').getSpacedPoints(110).slice(0, -1).forEach(q => line.push([q.x, q.y]));
  const c = Math.cos(S_TILT), s = Math.sin(S_TILT), ring = [...line, ...line.map(q => [-q[0], -q[1]])].map(([x, y]) => [x * c - y * s, x * s + y * c]), n = ring.length;
  // the outline runs clockwise: its outside is on the left hand
  const moved = (i, d) => { const a = ring[(i + n - 1) % n], b = ring[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [ring[i][0] - (b[1] - a[1]) / l * d, ring[i][1] + (b[0] - a[0]) / l * d]; };
  const top = ring.map((_, i) => moved(i, -0.04)), foot = ring.map((_, i) => moved(i, 0.04)), put = ([x, y], h, o) => { o[0] = x; o[1] = y; o[2] = DOME(Math.hypot(x, y)) + h; };
  const slope = gridGeo(n, 2, (i, j, o) => put(j ? top[i] : foot[i], j ? 0.12 : -0.02, o), (i, j, o) => { o[0] = i * 0.04 / BRUSH_TILE; o[1] = j * 0.15 / BRUSH_TILE; }, { closedI: true, flip: true });
  const face = new THREE.ShapeGeometry(new THREE.Shape(top.map(q => new THREE.Vector2(...q)))), P = face.attributes.position, N = face.attributes.normal, T = face.attributes.uv, o = [];
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = Math.sqrt(3.35 * 3.35 - x * x - y * y);
    put([x, y], 0.12, o); P.setXYZ(i, ...o); N.setXYZ(i, x / 3.35, y / 3.35, z / 3.35); T.setXY(i, y / BRUSH_TILE, x / BRUSH_TILE);
  }
  return merge([slope, face]);
}

function crown(F) {
  const g = new THREE.Group();
  g.name = 'crown';
  const r = D.crownR, x0 = D.crownIn, x1 = D.crownFlute, deep = 0.3;
  // V teeth: sharp at the tips, rounded off toward both ends of the body
  const tooth = (rr, z, phi) => {
    if (rr < r - 0.01) return [rr, z];
    const f = Math.abs(((phi / TAU * TEETH) % 1) - 0.5) * 2;             // 0 at a tip, 1 in a valley
    const end = Math.min(1, Math.max(0, Math.min(z - x0 + 0.02, x1 - z + 0.02) / 0.22));
    return [r - deep * Math.pow(f, 1.15) - 0.12 * (1 - end) * (1 - f), z];
  };
  const body = [[r, x0]]; for (let i = 1; i <= 10; i++) body.push([r, x0 + (x1 - x0) * i / 10]);
  const flutes = lathe([body, [[r, x1], [r - deep - 0.06, x1 + 0.012]]], { segs: TEETH * 12, mod: tooth }).toNonIndexed();
  flutes.computeVertexNormals();
  // the grain on the flanks of the teeth runs with the crown's axis
  const uv = flutes.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i) * 0.6);
  const cap = [[r - deep - 0.02, x1 - 0.02], [r - deep - 0.05, x1 + 0.1]];
  const dome = []; for (let i = 0; i <= 14; i++) { const q = 2.6 * (1 - i / 14); dome.push([q, DOME(q)]); }
  const rim = [[2.68, x1 + 0.1], [2.74, x1 + 0.2], [2.72, x1 + 0.3], [2.6, DOME(2.6)]];
  const ends = lathe([[[r - deep - 0.05, x1 + 0.01], [2.62, x1 + 0.02]], cap, rim, dome, [[1.4, x0], [r - deep, x0]]], { segs: 144 });
  // the end is satin straight across, not turned: the grain runs from the dial side to the back
  { const p = ends.attributes.position, t = ends.attributes.uv; for (let i = 0; i < p.count; i++) t.setXY(i, p.getY(i) / BRUSH_TILE, p.getX(i) / BRUSH_TILE); }
  // the letter follows the dome, 0.12 proud
  const s = letterS();
  const turn = (geo) => { geo.rotateZ(Math.PI / 2); geo.rotateY(Math.PI / 2); geo.translate(0, 0, D.crownZ); return geo; };
  // lathe's axis +Z becomes +X; the letter's top (+Y of its outline) comes to face the dial (+Z)
  g.add(mesh(turn(flutes), F.steel, 'crown teeth'), mesh(turn(ends), F.crown, 'crown end'), mesh(turn(s), F.crown, 'crown S'));
  return g;
}

export async function buildCase({ M, F, report }) {
  const group = new THREE.Group();
  group.name = 'case';
  const satin = [];
  // 9 o'clock: one flank from lug to lug; 3 o'clock: the same with the guards in the middle
  for (const sy of [1, -1]) for (const sx of [1, -1]) satin.push(...lug(sx, sy));
  const middle = []; for (let y = -9; y <= 9.001; y += 0.45) middle.push(y);
  satin.push(...side(-1, middle).parts);
  satin.push(...side(1, [7.5, 7.9, 8.3, 8.7, 9]).parts, ...side(1, [-9, -8.7, -8.3, -7.9, -7.5]).parts);
  satin.push(...guards());
  // the round body behind them: seen between the lugs, over the guards and as the ring under the flank
  const r = D.flankR - 0.06;
  satin.push(lathe([
    [[D.backR - 0.4, D.ringZ], [D.ringR - 0.1, D.ringZ]], arc(D.ringR - 0.1, D.ringZ + 0.1, 0.1, -Math.PI / 2, 0, 4),
    [[D.ringR, D.ringZ + 0.1], [D.ringR, 0.02]], [[D.ringR, 0.02], [r, 0.02]],
    [[r, 0.02], [r, D.flankTop - 0.1]], [[r, D.flankTop - 0.1], [r - 0.06, D.flankTop - 0.04]], [[r - 0.06, D.flankTop - 0.04], [17.5, D.flankTop - 0.04]],
  ], { segs: 540 }));
  group.add(mesh(merge(satin.map(g => (g.index ? g.toNonIndexed() : g))), F.steel, 'mid-case'));
  // the shadow gap under the bezel's foot, and the tube in the crown's pocket
  const dark = [lathe([[[18.7, D.flankTop - 0.05], [18.7, D.bezelZ0 + 0.1]]], { segs: 120 })];
  const tube = new THREE.CylinderGeometry(2.55, 2.55, 1.6, 40).toNonIndexed(); tube.rotateZ(Math.PI / 2); tube.translate(19.0, 0, D.crownZ);
  dark.push(tube);
  // the pocket's floor lies in the crown's shadow all round
  dark.push(gridGeo(2, 73, (i, j, o) => {
    const a = TAU * j / 72, s = Math.sin(a), far = Math.min(D.pocketR - 0.01, s > 0 ? (D.guardTop - 0.02 - D.crownZ) / s : s < 0 ? (D.crownZ - 0.02) / -s : 99), q = i ? far : Math.min(1.7, far - 0.05);
    o[0] = 19.25; o[1] = q * Math.cos(a); o[2] = D.crownZ + q * s;
  }, (i, j, o) => { o[0] = i; o[1] = j / 72; }));
  // the drilled lug holes: a dark bore with the spring bar's end in it
  const bars = [], lean = Math.atan((outline(D.barY - 0.4) - outline(D.barY + 0.4)) / 0.8);   // the lug's side leans in toward the tip
  for (const sx of [1, -1]) for (const sy of [1, -1]) {
    const x = outline(D.barY), hole = new THREE.CylinderGeometry(D.barR, D.barR, 0.02, 24).toNonIndexed(); hole.rotateZ(Math.PI / 2 + lean * sx * sy); hole.translate(sx * (x + 0.004), sy * D.barY, D.barZ);
    dark.push(hole);
    const pin = new THREE.CylinderGeometry(0.24, 0.24, 0.02, 20).toNonIndexed(); pin.rotateZ(Math.PI / 2 + lean * sx * sy); pin.translate(sx * (x + 0.012), sy * D.barY, D.barZ);
    bars.push(pin);
  }
  group.add(mesh(merge(dark.map(g => (g.index ? g.toNonIndexed() : g))), M.gasket, 'case gaps'), mesh(merge(bars), F.shade, 'spring bar ends'));
  group.add(crown(F));
  let triangles = 0; group.traverse(o => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  report.case = { triangles, teeth: TEETH };
  return { group };
}
