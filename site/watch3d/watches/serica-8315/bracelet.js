// The Expedition bracelet: at each lug a fluted end link, a brushed bar and a block; then the clips and the woven mesh, up
// to the last pin of each part. The clasp, the sleeve and its keeper are clasp.js's. Where everything lies comes from
// band.js (solveBand); its figures are not repeated here.
//
// Frames. A piece of the band is drawn flat: x across, u along it (away from its own lug), o outward from its middle line.
// Seen from outside, u up, x is to the right, for both parts, so both are turned into place and never mirrored.
//
//   end link   between the lugs from the round case to the bar: rounded ribs, sharp valleys, on the lugs' own top line
//   bar        brushed; under the end link it runs on as a tube. Both stand still with the head (never below z = -9)
//   block      two layers screwed together with the bracelet between them: rails and a brushed plate outside, a polished
//              plate with two slotted screws inside
//   clip       one folded piece: a lip over each edge of the mesh, a rounded side, a plate against the wrist. Its ends
//              slant, so that the plates stand apart where the lips all but touch
//   mesh       wire loops with slightly flattened crowns, dark where they touch and between them. From afar that dark
//              would flicker, so it fades as a wire gets down to a few pixels (byPixels)
import * as THREE from '../../vendor/three.module.js';
import { bothSides } from '../../kit/both-sides.js';
import { BRUSH_TILE, extrude, lathe, merge, roundPoly } from '../../kit/geo.js';
import { BRACELET, solveBand, reportBand } from './band.js';
import { LINK, lugTop } from './dims.js';
export { BRACELET };

const B = BRACELET, T = B.thick / 2, W = B.width / 2, LIP = W - B.tab;

/** The weave, read off two macros made square-on by their clips, mm. */
export const MESH = {
  across: 0.7135,       // [R] from loop to loop in a row
  row: 0.78,            // [R] from row to row; each row is half a loop over
  perRow: 20,           // [R]
  top: T - 0.11,        // [R] the flats lie this far out: the lips stand a little proud
  under: -(T - 0.17),   // [E] and the wrist side's this far in, below the plates
};

/** Makes a copy of a kit material and changes it. In node there is none, and none is needed. */
export const variant = (m, fn) => { if (!m) return undefined; const c = m.clone(); fn(c); return c; };
/** shade: whether shadows fall on it. A mirror shows none, so polished parts are made with shade false. */
export function mesh(geo, mat, name, cast = true, shade = true) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = cast; m.receiveShadow = shade;
  return m;
}
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** The frame of one straight piece: at(u, o) is [y, z], u from its near end. side: +1 for A, -1 for C. */
export function frameOf(c, side) {
  const cs = Math.cos(c.heading), sn = Math.sin(c.heading), e = [cs, sn], n = c.out;
  return {
    e, n, side, length: c.length, at: (u, o) => [c.p[0] + e[0] * u + n[0] * o, c.p[1] + e[1] * u + n[1] * o],
    matrix: (u = 0, o = 0) => { const p = [c.p[0] + e[0] * u + n[0] * o, c.p[1] + e[1] * u + n[1] * o]; return new THREE.Matrix4().set(side, 0, 0, 0, 0, e[0], n[0], p[0], 0, e[1], n[1], p[1], 0, 0, 0, 1); },
  };
}

/**
 * The way along a part, by the length run since its first pin: at(s, follow) gives { p, e, n }, a point of the middle line,
 * the direction and outwards. follow 0 is the chain of straight pieces, 1 a smooth line through the same pins.
 */
function wayOf(part, side, next) {
  const c = part.clips, n = c.length;
  const turn = (i) => wrap((i < 0 ? part.block.heading : i >= n ? next.heading : c[i].heading) - c[Math.max(0, Math.min(n - 1, i < 0 ? 0 : i))].heading);
  const ends = c.map((k, i) => [i ? wrap(c[i - 1].heading - k.heading) / 2 : turn(-1) / 2, i < n - 1 ? wrap(c[i + 1].heading - k.heading) / 2 : wrap(next.heading - k.heading) / 2]);
  return {
    side, ends, count: n, length: n * B.pitch,
    at(s, follow = 1, clip = Math.max(0, Math.min(n - 1, Math.floor(s / B.pitch)))) {
      const k = c[clip], t = s / B.pitch - clip, [a, b] = ends[clip].map(v => v * follow), q = Math.max(0, Math.min(1, t));
      const d = a * (1 - 4 * q + 3 * q * q) + b * (3 * q * q - 2 * q), off = B.pitch * (a * (q - 2 * q * q + q * q * q) + b * (q * q * q - q * q));
      const h = k.heading + d, u = [Math.cos(k.heading), Math.sin(k.heading)], e = [Math.cos(h), Math.sin(h)];
      const p = [k.p[0] + u[0] * t * B.pitch - u[1] * off, k.p[1] + u[1] * t * B.pitch + u[0] * off];
      return { p, e, n: side > 0 ? [-e[1], e[0]] : [e[1], -e[0]] };
    },
  };
}

/**
 * A solid whose cross-section (across and out) is carried along u. sec: closed list of { x, o, nx, no }, anticlockwise seen
 * from the near end. half(x, o) is half its length there, or [that, how far the end's own normal turns towards x]; r the
 * rounding of its ends, crown how far its faces lean at the ends (radians). A point with `hide` leaves
 * out the face that starts there.
 */
export function sweep(sec, half, { r = 0.07, crown = 0, steps = 2, tile = BRUSH_TILE } = {}) {
  const n = sec.length, st = [];
  for (let i = 0; i <= steps; i++) st.push([-1, Math.PI / 2 * (1 - i / steps)]);
  st.push([0, 0]);
  for (let i = 0; i <= steps; i++) st.push([1, Math.PI / 2 * i / steps]);
  const P = [], N = [], U = [], I = [];
  st.forEach(([dir, a]) => sec.forEach((q) => {
    const d = r * (1 - Math.cos(a)), far = d > (q.rad ?? 9), x = far ? q.cx + q.mx * d : q.x - q.nx * d, o = far ? q.co + q.mo * d : q.o - q.no * d;
    const got = half(x, o), [h, side] = Array.isArray(got) ? got : [got, 0], u = dir * (h - r + r * Math.sin(a)), lean = Math.min(Math.PI / 2, a + crown), c = Math.cos(lean), s = Math.sin(lean);
    P.push(x, u, o);
    N.push(q.nx * c + side * s, dir * s * Math.sqrt(1 - side * side), q.no * c); U.push(u / tile, x / tile);
  }));
  const tri = (a, b, c) => I.push(a, b, c);
  for (let i = 0; i < st.length - 1; i++) for (let j = 0; j < n; j++) {
    if (sec[j].hide) continue;
    const k = (j + 1) % n, a = i * n + j, b = i * n + k, c = a + n, d = b + n;
    tri(a, d, b); tri(a, c, d);
  }
  for (const i of [0, st.length - 1]) {
    const base = P.length / 3, from = i * n, dir = i ? 1 : -1;
    for (let j = 0; j < n; j++) { P.push(P[(from + j) * 3], P[(from + j) * 3 + 1], P[(from + j) * 3 + 2]); N.push(0, dir, 0); U.push(P[(from + j) * 3] / tile, P[(from + j) * 3 + 2] / tile); }
    const flat = sec.map((_, j) => new THREE.Vector2(P[(from + j) * 3], P[(from + j) * 3 + 2]));
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(flat, [])) {
      const left = (flat[b].x - flat[a].x) * (flat[c].y - flat[a].y) - (flat[c].x - flat[a].x) * (flat[b].y - flat[a].y) > 0;
      // x cross o is -u, so a triangle that is anticlockwise in (x, o) faces -u
      if (left === (dir < 0)) tri(base + a, base + b, base + c); else tri(base + a, base + c, base + b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}

/** A closed outline of straight faces and round corners, with its normals. pts: [x, o, radius, steps?], anticlockwise. */
export function outline(pts, { mids = 1 } = {}) {
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    const u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v);
    const n0 = [u[1] / lu, -u[0] / lu], n1 = [v[1] / lv, -v[0] / lv], turn = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]);
    const cut = Math.min((p[2] || 0) * Math.tan(Math.abs(turn) / 2), lu * 0.49, lv * 0.49), r = cut / Math.tan(Math.abs(turn) / 2 || 1), k = Math.sign(turn) || 1;
    const dot = 1 + n0[0] * n1[0] + n0[1] * n1[1], mx = -(n0[0] + n1[0]) / dot, mo = -(n0[1] + n1[1]) / dot;   // the corner's way in when the outline shrinks
    const c = [p[0] - u[0] / lu * cut - n0[0] * r * k, p[1] - u[1] / lu * cut - n0[1] * r * k], steps = p[2] ? p[3] || 4 : 1;
    for (let s = 0; s <= steps; s++) {
      const t = turn * s / steps, cs = Math.cos(t), sn = Math.sin(t), nx = n0[0] * cs - n0[1] * sn, no = n0[0] * sn + n0[1] * cs;
      out.push({ x: c[0] + nx * r * k, o: c[1] + no * r * k, nx, no, ...(k > 0 && dot > 0.1 ? { rad: r, cx: p[0], co: p[1], mx, mo } : {}) });
    }
    // points along the next face, so that a crown bends it and long faces are not two thin triangles
    const cb = Math.min((b[2] || 0) * 1, lv * 0.49);
    for (let m = 1; m <= mids; m++) { const t = m / (mids + 1), s = cut + (lv - cut - cb) * t; out.push({ x: p[0] + v[0] / lv * s, o: p[1] + v[1] / lv * s, nx: n1[0], no: n1[1] }); }
  }
  return out;
}

const WIRE = 0.41;          // [R] width of a wire, mm
/**
 * Makes a material of the mesh depend on how wide a wire is on the screen: `near` is 1 from 8 pixels up and 0 from 3 down.
 * The size of a pixel comes from the camera alone (x / z changes by the same step everywhere), so a slope does not alter it.
 */
function byPixels(m, name, colour, light) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vDeep;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDeep = position.z;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying float vDeep;
        float wireNear() {
          vec2 q = vViewPosition.xy / vViewPosition.z;
          return smoothstep( 3.0, 8.0, ${WIRE} / ( abs( vViewPosition.z ) * max( length( dFdx( q ) ), length( dFdy( q ) ) ) ) );
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${colour}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${light}`);
  };
  m.customProgramCacheKey = () => `serica 8315 ${name}`;
}

/** Lays a flat-drawn piece (x, u from its own middle, o) along a clip of the way. */
function lay(g, way, clip, follow) {
  const p = g.attributes.position, n = g.attributes.normal, s0 = (clip + 0.5) * B.pitch;
  for (let i = 0; i < p.count; i++) {
    const f = way.at(s0 + p.getY(i), follow, clip), o = p.getZ(i), ny = n.getY(i), nz = n.getZ(i);
    p.setXYZ(i, p.getX(i) * way.side, f.p[0] + f.n[0] * o, f.p[1] + f.n[1] * o);
    n.setXYZ(i, n.getX(i) * way.side, f.e[0] * ny + f.n[0] * nz, f.e[1] * ny + f.n[1] * nz);
  }
  return g;
}

// ---- the clips ---------------------------------------------------------------------------------------------------------

const PLATE_T = 0.32;       // [E] thickness of the folded sheet
const LIP_UNDER = 0.22;     // [E] height of the lip's lower edge above the middle line
const CORNER = 0.27;        // [R] the lip's two corners over the mesh, seen from outside
const CROWN = 0.03;         // [E] how far a plate falls away towards its sides: it keeps a mirror from going blank
const LEAN = 0.09;          // [R] a plate is a little round along the band too: its reflection runs from light to dark

const CLIP = (() => {
  const s = outline([
    [0.001, -T, 0], [W, -T, 0.45, 5], [W, T, 0.4, 5], [LIP, T, 0.11, 3], [LIP, LIP_UNDER, 0], [W - PLATE_T, LIP_UNDER, 0], [W - PLATE_T, -T + PLATE_T, 0], [0.001, -T + PLATE_T, 0],
  ], { mids: 0 }).filter(q => q.x > 0.01);
  // more points where the lip's corners are rounded in plan, and along the plate
  const at = s.findIndex(q => q.o > T - 1e-6 && q.x < LIP + 0.2), add = (x, o, no) => ({ x, o, nx: 0, no });
  s.splice(at, 0, ...[0.75, 0.27, 0.18].map(d => add(LIP + d, T, 1)));
  const right = [add(3.2, -T, -1), add(6.3, -T, -1), ...s];
  for (const q of right) if (q.no < -0.99 && q.o < -0.5) q.o += CROWN * (q.x / W) ** 2;
  const left = right.slice().reverse().map(q => ({ ...q, x: -q.x, nx: -q.nx, ...(q.rad === undefined ? {} : { cx: -q.cx, mx: -q.mx }) }));
  // the faces inside the fold lie against the ground of the mesh and are never seen
  const all = [add(0, -T, -1), ...right, ...left], inside = (q) => Math.abs(q.x) < W - PLATE_T + 0.01 && q.o < LIP_UNDER + 0.01 && q.o > -T + PLATE_T - 0.01;
  return all.map((q, i) => ({ ...q, hide: inside(q) && inside(all[(i + 1) % all.length]) }));
})();

/** One clip; open: how far the joint before and after it turns, so that the lips keep their gap round a bend. */
function clipGeo([open0, open1], crown) {
  const inner = B.plate / 2, outer = (B.pitch - B.clipGap) / 2, more = 0.7 * T * Math.max(0, (open0 + open1) / 2);
  return sweep(CLIP, (x, o) => {
    const k = (o + T) / (2 * T), over = Math.abs(x) - LIP;
    const h = inner + (outer + more - inner) * k;
    if (o < 0.1 || over >= CORNER) return h;
    const d = CORNER - Math.max(0.004, over);
    return [h - CORNER + Math.sqrt(CORNER * CORNER - d * d), -Math.sign(x) * d / CORNER];
  }, { r: 0.065, crown });
}

// ---- the mesh ----------------------------------------------------------------------------------------------------------

/** One loop of wire as it shows: its crown, the round of the wire beside that, and both its ends going down between its
 *  neighbours, the far one leaning to the right. z = 0 is the crown. */
function loopGeo(fine, strip) {
  const F = strip ? [[0.12, -0.38], [0.12, 0.38], [-0.12, 0.38], [-0.12, -0.38]] : fine
    ? [[0.13, -0.29], [0.135, 0.28], [0.12, 0.345], [0.07, 0.39], [-0.02, 0.395], [-0.095, 0.35], [-0.135, 0.27], [-0.135, -0.28], [-0.115, -0.345], [-0.05, -0.395], [0.04, -0.395], [0.105, -0.35]]
    : [[0.13, -0.32], [0.13, 0.33], [0.0, 0.39], [-0.13, 0.31], [-0.13, -0.33], [0.01, -0.39]];
  // its ends run down past the ground, so that no cut end shows
  const E = strip ? [[0.21, -0.52, -0.22], [0.21, 0.52, -0.22], [-0.21, 0.52, -0.22], [-0.21, -0.52, -0.22]] : fine
    ? [[0.205, -0.31, -0.17], [0.215, 0.33, -0.17], [0.27, 0.58, -0.26], [0.26, 0.85, -0.45], [0.1, 0.9, -0.48], [-0.04, 0.7, -0.35], [-0.2, 0.3, -0.17], [-0.205, -0.31, -0.17], [-0.19, -0.56, -0.26], [-0.11, -0.86, -0.46], [0.08, -0.88, -0.47], [0.19, -0.6, -0.28]]
    : [[0.205, -0.36, -0.2], [0.24, 0.5, -0.23], [0.16, 0.86, -0.46], [-0.195, 0.36, -0.2], [-0.205, -0.45, -0.22], [0.0, -0.86, -0.46]];
  const n = F.length, P = [], N = [], I = [], v = new THREE.Vector3();
  // the crown and the sides share their edge, whose normal leans out: across the wire the light rolls over as on a round one
  F.forEach(([x, y], j) => {
    const [a, b, c] = E[j], d = Math.hypot(a - x, b - y);
    for (const [px, py, pz, lean] of [[x, y, 0, 0.5], [a, b, c, 1.15]]) { P.push(px, py, pz); v.set((a - x) / d * Math.sin(lean), (b - y) / d * Math.sin(lean), Math.cos(lean)); N.push(v.x, v.y, v.z); }
    const p = 2 * j, q = 2 * ((j + 1) % n);
    I.push(p, p + 1, q + 1, p, q + 1, q);
  });
  // the crown in strips from its far end, so that its normals run evenly from one side to the other
  let l = strip ? 1 : fine ? 3 : 2, r = l + 1;
  for (let k = 0; k < n - 2; k++) { if (k % 2) { I.push(2 * l, 2 * r, 2 * (r + 1)); r++; } else { const m = (l + n - 1) % n; I.push(2 * m, 2 * l, 2 * r); l = m; } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2));
  g.setIndex(I);
  return g;
}

/** Loops at [s, x] along a way, one instance each. face: +1 outside, -1 against the wrist. */
function loops(way, places, geo, mat, name, o, face) {
  const m = new THREE.InstancedMesh(geo, mat, places.length), t = new THREE.Matrix4();
  places.forEach(([s, x], i) => {
    const { p, e, n } = way.at(s), a = way.side * face;
    t.set(a, 0, 0, x * way.side, 0, e[0], n[0] * face, p[0] + n[0] * o, 0, e[1], n[1] * face, p[1] + n[1] * o, 0, 0, 0, 1);
    m.setMatrixAt(i, t);
  });
  m.name = name; m.castShadow = false; m.receiveShadow = false;
  return m;
}
const rowX = (k, n) => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * MESH.across + (k % 2 ? 0.25 : -0.25) * MESH.across);

/** What lies inside the clips behind the mesh: dull steel, unbroken, so no daylight shows. It also throws the band's shadow. */
function core(way, s0, s1) {
  const n = Math.ceil((s1 - s0) / 1.5), x = W - 0.36, lo = -T + 0.24, hi = 0.2, P = [], N = [], U = [], I = [];
  const ring = [[x, lo, 0, -1], [-x, lo, 0, -1], [-x, lo, -1, 0], [-x, hi, -1, 0], [-x, hi, 0, 1], [x, hi, 0, 1], [x, hi, 1, 0], [x, lo, 1, 0]];
  for (let i = 0; i <= n; i++) {
    const s = s0 + (s1 - s0) * i / n, { p, n: m } = way.at(s);
    for (const [a, o, nx, no] of ring) { P.push(a * way.side, p[0] + m[0] * o, p[1] + m[1] * o); N.push(nx * way.side, m[0] * no, m[1] * no); U.push(s / BRUSH_TILE, a / BRUSH_TILE); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < 8; j += 2) { const a = i * 8 + j, b = a + 1, c = a + 8, d = b + 8; I.push(a, b, d, a, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}

// ---- the end link and the bar, in the watch's own axes at 12 o'clock ------------------------------------------------------

function endLink() {
  const w = 20 / LINK.flutes, R = (w * w / 4 + LINK.depth ** 2) / (2 * LINK.depth), H = LINK.half, SEG = 8, r = 0.1, sink = 0.03;
  const P = [], N = [], U = [], I = [], v = new THREE.Vector3();
  const slope = (y) => (lugTop(y + 0.05) - lugTop(y - 0.05)) / 0.1, FOOT = 0.6;     // [E] its underside: flat, and over the bar's tube
  const put = (x, y, z, n) => { P.push(x, y, z); N.push(n.x, n.y, n.z); U.push(y / BRUSH_TILE, x / BRUSH_TILE); return P.length / 3 - 1; };
  const quads = (rows, flip) => { for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < rows[i].length - 1; j++) { const a = rows[i][j], b = rows[i][j + 1], c = rows[i + 1][j], d = rows[i + 1][j + 1]; if (flip) I.push(a, c, d, a, d, b); else I.push(a, d, c, a, b, d); } };
  const steps = [];
  for (const a of [90, 45, 0]) steps.push([-1, a * Math.PI / 180]);
  for (let i = 1; i < 6; i++) steps.push([0, i / 6]);
  for (const a of [0, 45, 90]) steps.push([1, a * Math.PI / 180]);
  for (let m = Math.floor(-H / w); m * w < H; m++) {
    const x0 = Math.max(-H, m * w), x1 = Math.min(H, (m + 1) * w), mid = (m + 0.5) * w, rows = steps.map(() => []), wall = [[], []], end = [[], []];
    for (let j = 0; j <= SEG; j++) {
      const x = x0 + (x1 - x0) * j / SEG, dx = x - mid, rise = Math.sqrt(R * R - dx * dx) - (R - LINK.depth), sx = -dx / Math.sqrt(R * R - dx * dx);
      const y0 = Math.sqrt(LINK.innerR ** 2 - x * x), y1 = LINK.outerY, away = [-x / LINK.innerR, -y0 / LINK.innerR];
      steps.forEach(([dir, a], i) => {
        const t = dir ? 0 : a, ang = dir ? a : 0, y = dir < 0 ? y0 + r : dir > 0 ? y1 - r : y0 + r + (y1 - y0 - 2 * r) * t, z = lugTop(y) - sink - LINK.depth + rise;
        v.set(-sx, -slope(y), 1).normalize();
        const n = v.clone(), out = dir < 0 ? new THREE.Vector3(away[0], away[1], 0) : new THREE.Vector3(0, dir, 0), q = r * (1 - Math.cos(ang)), l = r * Math.sin(ang);
        if (dir) n.multiplyScalar(Math.cos(ang)).addScaledVector(out, Math.sin(ang)).normalize();
        rows[i].push(put(x - v.x * q + out.x * l, y - v.y * q + out.y * l, z - v.z * q, n));
      });
      const top0 = (rows[0][j]) * 3, top1 = rows[steps.length - 1][j] * 3, inn = v.clone().set(away[0], away[1], 0), outn = new THREE.Vector3(0, 1, 0);
      wall[0].push(put(P[top0], P[top0 + 1], P[top0 + 2], inn)); wall[1].push(put(P[top0], P[top0 + 1], FOOT, inn));
      end[0].push(put(P[top1], P[top1 + 1], P[top1 + 2], outn)); end[1].push(put(P[top1], P[top1 + 1], FOOT, outn));
    }
    quads(rows, false); quads(wall, true); quads(end, false);
  }
  // underneath: plain and polished, a hint hollow, its edge along the case eased off; seen between the case and the bar
  const under = [[], [], []], n0 = v.clone(), COLS = 96;
  for (let j = 0; j <= COLS; j++) {
    const x = -H + 2 * H * j / COLS, y0 = Math.sqrt(LINK.innerR ** 2 - x * x), lean = x / H * 0.05;
    under[0].push(put(x, y0, FOOT, n0.set(-x / LINK.innerR * 0.7, -y0 / LINK.innerR * 0.7, -0.7).normalize()));
    under[1].push(put(x, y0 + 0.08, FOOT - 0.08, n0.set(lean, -0.1, -1).normalize())); under[2].push(put(x, LINK.outerY, FOOT - 0.08, n0.set(lean, 0.1, -1).normalize()));
  }
  quads(under, true);
  // the two sides, a hair from the lugs, up to the edge of the rib cut off there
  const off = H / w - Math.floor(H / w) - 0.5, edgeRise = Math.sqrt(R * R - (off * w) ** 2) - (R - LINK.depth);
  for (const s of [-1, 1]) { const rows = [[], []], y0 = Math.sqrt(LINK.innerR ** 2 - H * H); for (let i = 0; i <= 6; i++) { const y = y0 + 0.05 + (LINK.outerY - y0 - 0.1) * i / 6; v.set(s, 0, 0); rows[0].push(put(s * H, y, lugTop(y) - sink - LINK.depth + edgeRise, v)); rows[1].push(put(s * H, y, FOOT, v)); } quads(rows, s < 0); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}

const solid = (poly, width, opts) => { const e = extrude(poly, width, opts); return merge([e.skin, e.capA, e.capB]); };

/** The flat on the bar's underside, [y, z] from the lug's end inwards: the block turns down against it. */
const FLAT = [[23.03, -0.13], [21.78, -0.89]];

function barGeo() {
  const [y0, y1] = LINK.barY, pts = [];
  pts.push([y0, 0.9, 0], [y0, lugTop(y0) - 0.04, 0.14]);
  for (let i = 1; i < 8; i++) { const y = y0 + (y1 - 0.06 - y0) * i / 8; pts.push([y, lugTop(y) - 0.02, 0]); }
  pts.push([y1, lugTop(y1) - 0.02, 0.12], [...FLAT[0], 0.1], [...FLAT[1], 0.1], [21.3, -0.72, 0.12]);
  const c = [20.55, 0.1], r = 1.03;
  for (let i = 0; i <= 18; i++) { const a = (-42 - 233 * i / 18) * Math.PI / 180; pts.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), 0]); }
  return solid(roundPoly(pts.reverse(), 0, 5), 19.9, { edge: 0.07 });
}
/** The notch at each end of the bar's underside with the spring bar in it, and what is dark round the end link. */
function barDetail() {
  const [p, q] = FLAT, l = Math.hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], m = [(p[0] + q[0]) / 2 + e[0] * 0.04, (p[1] + q[1]) / 2 + e[1] * 0.04];
  const dark = [], steel = [], tilt = Math.atan2(e[1], e[0]);
  for (const s of [-1, 1]) {
    // the slot's outline across and along the flat, laid on it facing the wrist
    const hole = extrude(roundPoly([[-1.45, -0.4, 0.05], [1.45, -0.4, 0.38], [1.45, 0.4, 0.38], [-1.45, 0.4, 0.05]], 0, 6), 0.05);
    dark.push(merge([hole.skin, hole.capA, hole.capB]).applyMatrix4(new THREE.Matrix4().set(0, -s, 0, 0, 0, 0, 1, 0, -s, 0, 0, 0, 0, 0, 0, 1)).rotateX(tilt).translate(s * 8.5, m[0], m[1]));
    steel.push(lathe([[[0.3, -1.35], [0.3, 1.35]], [[0.3, 1.35], [1e-4, 1.35]]], { segs: 20 }).rotateY(Math.PI / 2).translate(s * 8.55, m[0] + e[1] * 0.12, m[1] + e[0] * 0.12));
  }
  dark.push(new THREE.BoxGeometry(19.7, 0.5, 0.5).translate(0, 21.3, 1.0));
  const arc0 = Math.acos(9.85 / 19.5);
  dark.push(lathe([[[19.15, 0.8], [19.8, 0.8]], [[19.8, 0.8], [19.8, 1.2]], [[19.8, 1.2], [19.15, 1.2]]], { segs: 32, phi0: arc0, phiLen: Math.PI - 2 * arc0 }));
  return { dark: merge(dark), steel: merge(steel) };
}

// ---- the block ----------------------------------------------------------------------------------------------------------

function blockGeo(c, side) {
  const f = frameOf(c, side), at = f.matrix(c.length / 2), half = c.length / 2, O = B.blockThick / 2, X = B.blockWidth / 2, IN = 7.38, polished = [], brushed = [], dark = [];
  const box = (sec, h, u = 0, o = {}) => sweep(sec, () => h, { r: 0.12, crown: 0.06, steps: 3, ...o }).translate(0, u, 0);
  for (const s of [-1, 1]) {
    const rail = [[IN, 0.05, 0.02], [X, 0.05, 0.1], [X, O, 0.55, 6], [IN, O, 0.12, 3]].map(p => [p[0] * s, ...p.slice(1)]);
    polished.push(box(outline(s > 0 ? rail : rail.reverse(), { mids: 1 }), half));
  }
  polished.push(box(outline([[-X, -O, 0.45, 5], [X, -O, 0.45, 5], [X, -0.06, 0.1], [-X, -0.06, 0.1]], { mids: 3 }), half));
  const h = O - 0.07, g = 0.05;
  const plate = roundPoly([[-half + 0.05, 0.1, 0], [half - 0.05, 0.1, 0], [half - 0.05, h, 0.1], [g, h, 0.03], [g * 0.4, h - 0.16, 0.02], [-g * 0.4, h - 0.16, 0.02], [-g, h, 0.03], [-half + 0.05, h, 0.2]], 0, 4);
  const e = extrude(plate.map(p => [p[0], p[1]]), 2 * IN - 0.1, { edge: 0.02 });
  brushed.push(e.skin, e.capA, e.capB);
  dark.push(new THREE.BoxGeometry(2 * X - 0.36, c.length - 0.3, 1.5));
  for (const s of [-1, 1]) {
    const x = s * 4.6, u = 1.25, z = -O;
    const ring = lathe([[[0.7, 0.012], [0.62, -0.06]], [[0.62, -0.02], [1e-4, -0.02]]], { segs: 32 }), head = lathe([[[0.61, -0.1], [0.61, 0.0], [0.56, 0.045]], [[0.56, 0.045], [1e-4, 0.055]]], { segs: 32 });
    const slot = new THREE.BoxGeometry(1.1, 0.17, 0.04).translate(0, 0, 0.05);
    const turn = (q, a) => q.rotateZ(a).rotateX(Math.PI).translate(x, u, z);
    dark.push(turn(ring, 0), turn(slot, 0.7 + s)); polished.push(turn(head, 0));
  }
  const place = (l) => merge(l).applyMatrix4(at);
  return { polished: place(polished), brushed: place(brushed), dark: place(dark) };
}

// ---- the whole ----------------------------------------------------------------------------------------------------------

/** From this clip on, part C lies under the clasp and part A: its outside is seen only through the slit between the two. */
const HIDDEN_FROM = 19;

/** Close up, a wire darkens down its sides to nearly black where it meets its neighbours. */
const SHADE = `float wireShade = mix( 1.0, mix( 0.05, 1.0, smoothstep( -0.2, -0.02, vDeep ) ), wireNear() );
  reflectedLight.directSpecular *= wireShade; reflectedLight.indirectSpecular *= wireShade;`;

export function buildBracelet({ M, F = {}, report }) {
  const group = new THREE.Group(), L = solveBand();
  reportBand(report, L);
  const dark = variant(M.dark, m => { m.color.set(0x141518); m.metalness = 0.75; m.roughness = 0.45; m.envMapIntensity = 0.45; });
  const below = variant(M.dark, m => { m.color.set(0x55575b); m.metalness = 0.9; m.roughness = 0.5; m.envMapIntensity = 0.6; byPixels(m, 'gaps', 'diffuseColor.rgb *= mix( 1.0, 0.12, wireNear() );', ''); });   // for the wires under the ones that show
  // The wires take the soft room and are a little less sharp than the lips: from afar thousands of them average to an even
  // grey, where sharp ones flicker between the black and the white of the room.
  const wire = variant(M.polished, m => { m.roughness = 0.16; m.userData.sparkle = { room: 'soft' }; byPixels(m, 'wires', '', SHADE); });
  const fine = loopGeo(true), coarse = loopGeo(false), short = loopGeo(false, true);

  for (const [name, side, next, turn] of [['A', 1, L.plate, 0], ['C', -1, L.sleeve, Math.PI]]) {
    const part = L[name], way = wayOf(part, side, next), hour = name === 'A' ? 12 : 6;
    const link = mesh(endLink(), F.pale, `end link, ${hour}`, true, false), bar = mesh(barGeo(), M.brushed, `bar, ${hour}`);
    const small = barDetail(), pins = mesh(small.steel, M.polished, `spring bar, ${hour}`, false, false), gaps = mesh(small.dark, dark, `end link gaps, ${hour}`, false);
    for (const m of [link, bar, pins, gaps]) { m.rotation.z = turn; group.add(m); }
    const block = blockGeo(part.block, side);
    group.add(mesh(block.polished, F.clip, `block, ${hour}`, true, false), mesh(block.brushed, M.brushed, `block plate, ${hour}`, false), mesh(block.dark, dark, `block gaps, ${hour}`, false));

    const clips = part.clips.map((_, i) => lay(clipGeo(way.ends[i].map(a => -a * side), LEAN), way, i, 0.35));
    group.add(mesh(merge(clips), F.clip, `clips, ${hour}`, false, false));
    group.add(mesh(core(way, -0.4, way.length + 0.3), below, `mesh ground, ${hour}`));

    const out = [], far = [], inside = [];
    for (let k = 0; k * MESH.row < way.length - 0.3; k++) {
      const s = 0.35 + k * MESH.row;
      if (s > B.pitch * (1 - B.firstClip) - 0.7) (name === 'C' && s > HIDDEN_FROM * B.pitch ? far : out).push(...rowX(k, MESH.perRow).map(x => [s, x]));
      const joint = Math.round(s / B.pitch) * B.pitch;
      if (joint > 0.1 && joint < way.length - 0.1 && Math.abs(s - joint) < 0.72) inside.push(...rowX(k, 22).map(x => [s, x]));
    }
    group.add(loops(way, out, fine, wire, `mesh, ${hour}`, MESH.top, 1));
    if (far.length) group.add(loops(way, far, coarse, wire, `mesh under the clasp, ${hour}`, MESH.top, 1));
    group.add(loops(way, inside, short, wire, `mesh inside, ${hour}`, MESH.under, -1));
  }
  bothSides(group, 'clips, 12', 'clips, 6');
  return { group };
}
