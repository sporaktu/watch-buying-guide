// The screw-down crown: 24 sharp V flutes cut off by a shallow cone at each end, a polished end that sweeps up in a hollow
// fillet to a raised, slightly domed disc, and on the disc the coronet over one short bar in relief (Twinlock).
// Built along +Z from the case's centre (z in here is the watch's x), then laid along +X. Nothing here moves.
//
// The coronet stands with its points toward 12, as on the maker's front picture. On a real watch it can stand any way
// up, because the crown screws down: two photographs show it toward the dial and one toward 6.
import * as THREE from '../../vendor/three.module.js';
import { TAU, lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';
import { coronetShapes } from './coronet.js';
import { makeRoom } from './finish.js';

// NOT IN DIMS: read off the edge of the maker's front picture, above and below the crown's axis, and averaged. A flute's
// floor is longer than its ridge at both ends: [x at the floor, x at the ridge].
const TEETH = { r: D.crownR, floor: D.crownR - D.crownFluteDepth, back: [21.26, 21.37], front: [23.165, 23.02] };
const LAND = 0.035, FLOOR = 0.035;   // shares of a pitch: only the fine worn line on a ridge and in a floor
// NOT IN DIMS: the end's profile [r, x], from the same edge: it leaves the flutes nearly flat and sweeps up to the disc.
const SWEEP = [[3.195, 23.165], [3.1, 23.22], [3.0, 23.295], [2.9, 23.385], [2.8, 23.505], [2.7, 23.665], [2.62, 23.79], [2.545, 23.85]];
// NOT IN DIMS: the disc is 2.5 in radius, measured the same way.
const DISC = { r: 2.49, edge: 23.935, dome: D.crownCapX - 23.935 };
// NOT IN DIMS: size and place of the relief, from the front picture (its edge view) and the three-quarter photograph.
const CORONET = { h: 3.0, w: 2.7, cy: 0.45 }, BAR = { y: -1.62, a: 0.7, b: 0.1 }, RELIEF = 0.2, PILLOW = 0.13;
const TUBE_R = 2.0;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => { const u = clamp01((v - a) / (b - a)); return u * u * (3 - 2 * u); };
const norm = (n) => { const l = Math.hypot(n[0], n[1], n[2]) || 1; return [n[0] / l, n[1] / l, n[2] / l]; };
const discAt = (r) => DISC.edge + DISC.dome * (1 - (r / DISC.r) ** 2);

/** A grid of points { p, n, uv, c }, wound to face its own normals. Triangles without area are left out. */
export function surface(rows) {
  const ni = rows.length, nj = rows[0].length, P = [], N = [], U = [], C = [], idx = [], grey = rows[0][0].c !== undefined;
  for (const row of rows) for (const v of row) { P.push(...v.p); N.push(...v.n); U.push(...(v.uv || [0, 0])); if (grey) C.push(v.c, v.c, v.c); }
  const tri = (a, b, c) => {
    const A = a * 3, B = b * 3, E = c * 3;
    const u = [P[B] - P[A], P[B + 1] - P[A + 1], P[B + 2] - P[A + 2]], v = [P[E] - P[A], P[E + 1] - P[A + 1], P[E + 2] - P[A + 2]];
    const x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0];
    if (Math.hypot(x, y, z) < 1e-9) return;
    const d = x * (N[A] + N[B] + N[E]) + y * (N[A + 1] + N[B + 1] + N[E + 1]) + z * (N[A + 2] + N[B + 2] + N[E + 2]);
    if (d >= 0) idx.push(a, b, c); else idx.push(a, c, b);
  };
  for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) { const a = i * nj + j, b = a + nj; tri(a, b, a + 1); tri(b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  if (grey) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(idx);
  return g;
}

export function part(geo, mat, name) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

/** Give every point a grey by shade(x, y, z), 0 to 1. */
function shaded(g, shade) {
  const P = g.attributes.position, C = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) C.fill(clamp01(shade(P.getX(i), P.getY(i), P.getZ(i))), i * 3, i * 3 + 3);
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  return g;
}

function flutes() {
  const sides = [], cones = [], { r: R, floor: V, back, front } = TEETH, pitch = TAU / D.crownFlutes;
  const at = (r, phi, z) => [r * Math.cos(phi), r * Math.sin(phi), z];
  const xOf = (r, [xf, xr]) => xf + (xr - xf) * (r - V) / (R - V);
  // [share of the pitch, radius]: half floor, side, ridge, side, half floor
  const shape = [[0, V], [FLOOR / 2, V], [0.5 - LAND / 2, R], [0.5 + LAND / 2, R], [1 - FLOOR / 2, V], [1, V]];
  for (let k = 0; k < D.crownFlutes; k++) {
    const phi0 = Math.PI / 2 + k * pitch;   // a floor toward 12 and one toward the glass, as on the front picture
    for (let f = 0; f < 5; f++) {
      const [ua, ra] = shape[f], [ub, rb] = shape[f + 1], pa = phi0 + ua * pitch, pb = phi0 + ub * pitch;
      const A = at(ra, pa, 0), B = at(rb, pb, 0), n = norm([B[1] - A[1], A[0] - B[0], 0]);
      sides.push(surface([back, front].map(e => [[ra, pa], [rb, pb]].map(([r, p]) => ({ p: at(r, p, xOf(r, e)), n, c: r > V ? 1 : 0.62 })))));
    }
    for (const [end, dir] of [[back, -1], [front, 1]]) {
      const n = norm([Math.abs(end[1] - end[0]), 0, dir * (R - V)]), inner = V - 0.03;
      cones.push(surface([1, 2, 3, 4].map((i) => {
        const [u, r] = shape[i], p = phi0 + u * pitch, nn = [n[0] * Math.cos(p), n[0] * Math.sin(p), n[2]];
        return [{ p: at(inner, p, xOf(inner, end)), n: nn, c: dir > 0 ? 1 : 0.4 }, { p: at(r, p, xOf(r, end)), n: nn, c: dir > 0 ? 1 : 0.4 }];
      })));
    }
  }
  return { sides: merge(sides), cones };
}

function body() {
  const sweep = new THREE.CatmullRomCurve3(SWEEP.map(([r, z]) => new THREE.Vector3(r, z, 0))).getPoints(36).map(p => [p.x, p.y]);
  const V = TEETH.floor - 0.02;
  return shaded(lathe([
    [[TUBE_R - 0.1, 21.05], [2.9, 21.1], [V, TEETH.back[0]]],
    [[V, TEETH.back[0]], [V, TEETH.front[0]]],
    sweep,
  ], { segs: 144 }), (x, y, z) => (z < 21.3 ? 0.3 : 1));
}

/** The disc with the fine groove round it. */
function disc() {
  const R = DISC.r, foot = SWEEP[SWEEP.length - 1], turn = [];
  for (let k = 0; k <= 6; k++) { const a = (Math.PI / 2) * k / 6; turn.push([R - 0.05 + 0.05 * Math.cos(a), discAt(R - 0.05) - 0.05 + 0.05 * Math.sin(a)]); }
  const dome = Array.from({ length: 9 }, (_, k) => { const r = (R - 0.05) * (1 - k / 8); return [r, discAt(r)]; });
  return shaded(lathe([
    [foot, [foot[0] - 0.012, foot[1] - 0.06]], [[foot[0] - 0.012, foot[1] - 0.06], [R, foot[1] - 0.06]],
    [[R, foot[1] - 0.06], [R, discAt(R - 0.05) - 0.05]], turn, dome,
  ], { segs: 192 }), (x, y, z) => 0.25 + 0.75 * smooth(foot[1] - 0.06, foot[1] + 0.01, z));
}

/**
 * The coronet and the bar. The height is read off a fine grid from the distance to the outline: it rises within PILLOW
 * of the edge, and dips just under the disc outside it, so that the disc itself trims the outline clean.
 */
function relief() {
  const nBall = 22, { body: outer, hole } = coronetShapes(CORONET.h, 0, CORONET.cy, { w: CORONET.w, nBall });
  const step = 0.017, nx = 172, ny = 230, X = (i) => (i - nx / 2) * step, Y = (j) => -1.85 + j * step, W = nx + 1;
  const segs = [outer, hole].flatMap(poly => poly.map((p, i) => [p, poly[(i + 1) % poly.length]]));
  // The balls' middles: coronetShapes gives 25 points of base, then a ball (nBall + 1) and a valley (6) in turn. The middle
  // is as far from the ball's far point as from the two points of its neck.
  const balls = [0, 1, 2, 3, 4].map((k) => {
    const i = 25 + k * (nBall + 7), a = outer[i], b = outer[i + nBall / 2], c = outer[i + nBall];
    const m = [(a[0] + c[0]) / 2 - b[0], (a[1] + c[1]) / 2 - b[1]], t = ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) / (2 * (m[0] ** 2 + m[1] ** 2));
    return { x: b[0] + m[0] * t, y: b[1] + m[1] * t, r: Math.hypot(m[0], m[1]) * t };
  });
  let d = new Float64Array(W * (ny + 1));
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const x = X(i), y = Y(j);
    let best = Infinity, inside = false;
    for (const [[ax, ay], [bx, by]] of segs) {
      const ux = bx - ax, uy = by - ay, t = clamp01(((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy || 1));
      best = Math.min(best, (x - ax - ux * t) ** 2 + (y - ay - uy * t) ** 2);
      if ((ay > y) !== (by > y) && x < ax + ux * (y - ay) / uy) inside = !inside;
    }
    d[j * W + i] = Math.max((inside ? 1 : -1) * Math.sqrt(best), Math.min(BAR.a - Math.abs(x), BAR.b - Math.abs(y - BAR.y)));
  }
  for (let pass = 0; pass < 2; pass++) for (const o of [1, W]) {   // soften the ridge down the middle of each prong
    d = d.map((v, k) => (k < W || k >= d.length - W || k % W === 0 || k % W === nx ? v : (d[k - o] + 2 * v + d[k + o]) / 4));
  }
  const rise = 0.85 * RELIEF, slope = rise * Math.PI / 2 / PILLOW;
  const h = d.map(v => (v < 0 ? slope * v : rise * Math.sin(Math.PI / 2 * Math.min(1, v / PILLOW))));
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {   // the balls stand a little higher than the prongs
    const k = j * W + i;
    for (const b of balls) { const e = 1 - Math.hypot(X(i) - b.x, Y(j) - b.y) / (b.r * 1.08); if (e > -0.15) { h[k] = Math.max(h[k], RELIEF * (e > 0 ? Math.sin(Math.PI / 2 * Math.min(1, 1.25 * e)) : 2 * e)); d[k] = Math.max(d[k], e * b.r); } }
  }
  const z = h.map((v, k) => discAt(Math.hypot(X(k % W), Y(Math.floor(k / W)))) + v);
  const P = [], N = [], C = [], index = [], ids = new Map();
  const id = (i, j) => {
    const k = j * W + i;
    if (!ids.has(k)) {
      ids.set(k, P.length / 3);
      P.push(X(i), Y(j), z[k]);
      N.push(...norm([(z[k - 1] - z[k + 1]) / (2 * step), (z[k - W] - z[k + W]) / (2 * step), 1]));
      const c = 0.5 + 0.5 * smooth(0, 0.07, d[k]);   // the shadow where it meets the disc
      C.push(c, c, c);
    }
    return ids.get(k);
  };
  for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const k = j * W + i;
    if (Math.max(d[k], d[k + 1], d[k + W], d[k + W + 1]) <= 0) continue;
    const a = id(i, j), b = id(i + 1, j), c = id(i + 1, j + 1), e = id(i, j + 1);
    index.push(a, b, c, a, c, e);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(index);
  return g;
}

/**
 * A STATED TRICK, like the white tent of the sides: the crown's end mirrors a small room of its own. Straight out it is
 * pale, for the disc; round the sides it is bright toward 12 and the glass and dark away from them, so that the sweep
 * round the disc and the coronet's sloped edges draw as crisp lines on polished steel.
 */
function endLight(x, y, z) {
  const side = 0.1 + 0.95 * smooth(-0.22, 0.3, 0.8 * y + 0.6 * z);
  return side + (0.84 - side) * smooth(0.3, 0.62, x);
}

/** The flutes mirror a neutral room, bright toward 12 and nearly black toward 6, so the two sides of a V part cleanly. */
function fluteLight(x, y, z) {
  return 0.2 + 0.68 * smooth(-0.18, 0.3, 0.8 * y + 0.35 * z) + 0.16 * Math.cos(5 * Math.atan2(z, y));
}

/** All geometry of the crown, along +Z; no materials, so it also loads in node. */
export function crownGeometry() {
  const { sides, cones } = flutes();
  return { flutes: sides, sweep: merge([body(), ...cones]), disc: disc(), relief: relief() };   // the teeth end in one face with the sweep
}

/** For the case's own check: where the crown starts and ends along x, and its geometry. */
export function crownFacts(G) {
  G.relief.computeBoundingBox();
  return { backX: TEETH.back[0], frontX: G.relief.boundingBox.max.z, geometry: Object.values(G) };
}

/** steel is the room that the case's polished steel mirrors: the sweep round the disc takes its tone from it. */
export function buildCrown({ M, renderer, steel }) {
  const room = makeRoom(renderer, endLight), vees = makeRoom(renderer, fluteLight), G = crownGeometry();
  const end = M.polishedAO.clone(), sweep = M.polishedAO.clone(), flute = M.polishedAO.clone(), tube = M.dark.clone();
  Object.assign(end, { name: 'crown end', envMap: room.texture, envMapIntensity: 1, roughness: 0.08 });
  Object.assign(sweep, { name: 'crown sweep', envMap: steel, envMapIntensity: 1, roughness: 0.05 });
  Object.assign(flute, { name: 'crown flutes', envMap: vees.texture, envMapIntensity: 1, roughness: 0.05 });
  for (const m of [end, sweep, flute]) m.color.copy(M.polished.color);   // the case's steel, paler than the kit's
  tube.name = 'crown tube';
  const group = new THREE.Group();
  group.name = 'crown';
  group.add(part(G.flutes, flute, 'crown flutes'), part(G.sweep, sweep, 'crown end'), part(G.disc, end, 'crown disc'), part(G.relief, end, 'crown coronet and bar'),
    part(lathe([[[TUBE_R, 20.2], [TUBE_R, 21.15]]], { segs: 64 }), tube, 'crown tube'));
  group.rotation.y = Math.PI / 2;
  group.position.set(0, 0, D.crownZ);
  return { group, ...crownFacts(G), dispose: () => { room.dispose(); vees.dispose(); for (const m of [end, sweep, flute, tube]) m.dispose(); } };
}
