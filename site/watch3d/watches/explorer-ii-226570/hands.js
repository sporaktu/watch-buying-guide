// Hands: the Mercedes hour hand, the orange 24-hour hand, the minute hand, the seconds hand and the cap over the pivot.
// Every hand is drawn pointing at 12 (+Y) and turned only by rotation.z = -degrees; heights come from dims.js. The time is
// the Date passed to tick(); nothing here moves by dt, so a frozen clock needs no special case.
// - Each hand is a real frame: one outline with its windows cut through, and the lume lying a little below the frame's top.
// - The maker's picture is taken from a little below the watch's middle, so what stands higher is shifted towards 12: the
//   hands' own pivots lie 2 to 9 px above the dial's centre. Every length here is measured from the hand's OWN pivot.
// - STATED TRICKS. The black frames are flat, but shaded as if very slightly crowned (LEAN), and what leans towards 12 is
//   painted lighter: on the maker's picture the side of a hand that faces 12 is lighter than the other. The orange lacquer
//   mirrors a window of its own, to the left of the watch, and only on its rounded edges: see lacquer().
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, arc, roundPoly } from '../../kit/geo.js';
import { D } from './dims.js';
import { grain } from './finish.js';
import { FACES } from './faces.js';

const BEAT = 8;           // calibre 3285, 28,800 beats an hour: eight steps of the seconds hand a second
const THICK = D.handThick;   // (estimate) 0.12 would leave only 0.08 of air between two hands
const SUNK = 0.035;       // the lume's top below the frame's
const AIR = 0.1, GLASS_AIR = 0.2;
const LEAN = 0.16;
const BLACK = '#333335', LACQUER = '#c65200';   // painted so that they come out as on the maker's picture under the stage's light

// NOT IN DIMS: all read on front-flat.png (45.38 px/mm) along each hand's own axis, from its own pivot, at half tone. Pivots, px:
// hour 1919.8, 2854.9; 24-hour 1919.6, 2853.5; minute 1919.6, 2851.2; seconds and cap 1919.6, 2848.5. Good to 0.02.
const HOUR = {
  hub: 1.36, stem: 0.881,                            // hub radius, half width of the stem
  ringY: 5.195, ringR: 1.912, ringIn: 1.57,          // the ring: middle, outer and inner radius
  spoke: 0.193,                                      // half width of each of the three spokes
  tip: 8.975, tipSlope: 0.4438, tipRound: 0.055,     // the point (sharp; the rounding brings it to 8.89), half width per mm
  bar: [1.333, 0.4625, 1.908],                       // window on the stem: foot, half width, its top edge an arc round the ring's middle
  tri: [1.891, 0.405, 7.976, 0.048],                 // window in the tip: foot an arc of this radius, half width there, point, its rounding
};
const MINUTE = {
  hub: 1.064, half: 1.033,
  neckY: 2.06, neckSlope: 0.51,                      // full width from here outward; inward the edges close by this much a mm
  shoulder: 11.007, tip: 13.812, tipRound: 0.032,     // rounded, the point ends at 13.76
  lume: [2.189, 10.802, 0.5465],
};
const SECONDS = {
  weightY: -5.09, weightR: 0.64,
  discY: 8.034, discR: 1.136, lumeR: 0.844,
  tail: 0.138, needle: [[0.138, 0], [0.142, 4], [0.14, 6.6]], end: [[0.127, 9.5], [0.122, 11], [0.107, 13], [0.095, 14.28, 0.031]],
  boss: 0.757, cap: 0.21,
};
const GMT = {
  hub: 1.11,                                          // 1.075 measured; opened so that a thin orange ring shows round the minute hub
  stem: (y) => (1.005 - 0.0545 * y) / 2,  // half width: 0.92 across where it leaves the hub, 0.58 at the arrow
  base: 7.83, half: 1.643, neck: 11.83,               // the arrow: its straight base, half of it, where its edges have closed to the thin end
  neckHalf: 0.182, endHalf: 0.1175, tip: 14.16,
  lume: [8.225, 1.063, 11.507, 0.053],                // window: foot, half width there, point, its rounding
};

// ------------------------------------------------------------------------------------------------------------- geometry
/** Collects triangles with given normals and turns each to face the way its normals point. */
function mesher() {
  const P = [], N = [], C = [], I = [];
  const v = (x, y, z, a, b, c, tone = 1) => { const l = Math.hypot(a, b, c) || 1; P.push(x, y, z); N.push(a / l, b / l, c / l); C.push(tone, tone, tone); return P.length / 3 - 1; };
  const tri = (a, b, c) => {
    const at = (L, i) => [L[i * 3], L[i * 3 + 1], L[i * 3 + 2]], p = at(P, a), q = at(P, b), r = at(P, c);
    const u = q.map((e, k) => e - p[k]), w = r.map((e, k) => e - p[k]);
    const f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (Math.hypot(...f) < 1e-9) return;
    const s = f.reduce((t, e, k) => t + e * (N[a * 3 + k] + N[b * 3 + k] + N[c * 3 + k]), 0);
    if (s < 0) I.push(a, c, b); else I.push(a, b, c);
  };
  return { v, tri, quad: (a, b, c, d) => { tri(a, b, c); tri(a, c, d); }, geometry(tones = false) {
    const g = new THREE.BufferGeometry(), set = (name, list) => g.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
    set('position', P); set('normal', N); if (tones) set('color', C);
    g.setIndex(I);
    return g;
  } };
}

/** The edges of a closed outline with the metal on its LEFT (so a window runs clockwise): at every corner the way out of
 *  the metal, stretched so that an offset stays parallel, and the shading normal of the edge before and after it. */
function edged(pts) {
  const n = pts.length, e = pts.map((p, i) => { const q = pts[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l, (p[0] - q[0]) / l]; });
  return pts.map((p, i) => {
    const a = e[(i + n - 1) % n], b = e[i], dot = a[0] * b[0] + a[1] * b[1], k = 1 / Math.max(0.1, 1 + dot), s = [(a[0] + b[0]) * k, (a[1] + b[1]) * k];
    const soft = dot > 0.85;
    return { p, out: s, before: soft ? s : a, after: soft ? s : b };
  });
}
const offset = (ring, d) => ring.map(({ p, out }, i) => { const w = typeof d === 'function' ? d(p, i) : d; return [p[0] - out[0] * w, p[1] - out[1] * w]; });

/** Sweeps rows along an outline. rows(p) lists [how far into the metal, height, tilt, tone]; tilt 0 faces out, 90 up. */
function sweep(m, ring, rows) {
  const n = ring.length, at = ring.map(({ p }) => rows(p));
  const put = ({ p, out }, nor, [d, z, tilt, tone]) => { const c = Math.cos(tilt * DEG), l = Math.hypot(...nor); return m.v(p[0] - out[0] * d, p[1] - out[1] * d, z, nor[0] / l * c, nor[1] / l * c, Math.sin(tilt * DEG), tone); };
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = at[i].map(r => put(ring[i], ring[i].after, r)), b = at[j].map(r => put(ring[j], ring[j].before, r));
    for (let k = 1; k < a.length; k++) m.quad(a[k - 1], b[k - 1], b[k], a[k]);
  }
}
/** A wall from z0 up, its top edge rounded over, `w` wide and `drop` high. */
const rounded = (z0, z1, w, drop, steps) => () => {
  const rows = [[0, z0, 0], [0, z1 - drop, 0]];
  for (let i = 1; i <= steps; i++) { const t = i / steps * 90 * DEG; rows.push([w * (1 - Math.cos(t)), z1 - drop + drop * Math.sin(t), Math.atan2(Math.sin(t) / drop, Math.cos(t) / w) / DEG]); }
  return rows;
};
/** A flat face inside an outline, less its windows. */
function face(m, outline, holes, z, normal, tone) {
  const all = [...outline, ...holes.flat()], V = (l) => l.map(p => new THREE.Vector2(p[0], p[1]));
  const ids = all.map(p => m.v(p[0], p[1], z, ...normal(p), tone));
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(V(outline), holes.map(V))) m.tri(ids[a], ids[b], ids[c]);
}
const UP = () => [0, 0, 1], DOWN = () => [0, 0, -1];
const crowned = ([x]) => [LEAN * x / (Math.abs(x) + 0.25), 0, 1];

/** The lacquer's edge: a slow roll `w(p)` wide that ends ROLL degrees over, then a small round down to the wall. */
const ROLL = 32, LIP = 0.015;
const lacquered = (z0, z1, w) => (p) => {
  const s = Math.sin(ROLL * DEG), c = Math.cos(ROLL * DEG), R = (w(p) - LIP * (1 - s)) / s, foot = z1 - R * (1 - c) - LIP * c, rows = [[0, z0, 0], [0, foot, 0]];
  for (let i = 1; i <= 3; i++) { const a = (90 - (90 - ROLL) * i / 3) * DEG; rows.push([LIP * (1 - Math.sin(a)), foot + LIP * Math.cos(a), 90 - a / DEG]); }
  for (let i = 1; i <= 7; i++) { const a = ROLL * (1 - i / 7) * DEG; rows.push([w(p) - R * Math.sin(a), z1 - R * (1 - Math.cos(a)), 90 - a / DEG]); }
  return rows;
};

/** A hand: its outline, its windows, from z0 to z1, the edges rounded over. The underside is whole: it throws the shadow. */
function plate(m, outline, windows, z0, z1, lacquer) {
  const rim = edged(outline), holes = windows.map(w => edged([...w].reverse())), [out, inner] = lacquer || [0.03, 0.03];
  const rows = (w) => (lacquer ? lacquered(z0, z1, w) : rounded(z0, z1, w, 0.03, 3));
  sweep(m, rim, rows(out));
  for (const h of holes) sweep(m, h, rows(inner));
  face(m, offset(rim, out), holes.map(h => offset(h, inner)), z1, lacquer ? UP : crowned);
  face(m, outline, [], z0, DOWN);
}
const circle = (r, y = 0, n = 96) => Array.from({ length: n }, (_, i) => [r * Math.cos(i * TAU / n), y + r * Math.sin(i * TAU / n)]);
const wall = (m, r, z0, z1) => sweep(m, edged(circle(r)), () => [[0, z0, 0], [0, z1, 0]]);
function disc(m, r, z0, z1, y = 0) {
  const rim = edged(circle(r, y));
  sweep(m, rim, rounded(z0, z1, 0.03, 0.025, 4));
  face(m, offset(rim, 0.03), [], z1, UP);
}
/** The lume in a window. It runs on a little under the frame, and is greyer the nearer it lies to it, as on the maker's
 *  picture (about 205 at the edge, 243 from 0.3 mm in). Spokes of vertices run from the edge to the window's spine: the
 *  upright line x = middle from y = a to b. */
const SHADE = [[0, 0.46], [0.05, 0.52], [0.1, 0.58], [0.2, 0.69], [0.32, 0.85]];   // distance from the edge, tone; 0.85 as on the dial
function shade(d) {
  for (let i = 1; i < SHADE.length; i++) { const [d0, t0] = SHADE[i - 1], [d1, t1] = SHADE[i]; if (d < d1) return t0 + (t1 - t0) * (d - d0) / (d1 - d0); }
  return SHADE[SHADE.length - 1][1];
}
function toEdge(x, y, pts) {
  let best = 1e9;
  pts.forEach(([ax, ay], i) => {
    const [bx, by] = pts[(i + 1) % pts.length], ux = bx - ax, uy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy)));
    best = Math.min(best, Math.hypot(x - ax - ux * t, y - ay - uy * t));
  });
  return best;
}
function fillLume(m, window, z, [middle, a, b]) {
  const ring = edged(divided([...window].reverse(), 0.1)), under = offset(ring, 0.03), REACH = [0, 0.05, 0.1, 0.16, 0.23, 0.32];
  const spokes = ring.map(({ p: [x, y] }, i) => {
    const dx = middle - x, dy = Math.min(b, Math.max(a, y)) - y, l = Math.hypot(dx, dy);
    const at = (s) => { const px = x + dx * s, py = y + dy * s; return m.v(px, py, z, 0, 0, 1, shade(toEdge(px, py, window))); };
    return [m.v(under[i][0], under[i][1], z, 0, 0, 1, SHADE[0][1]), ...REACH.map(d => at(Math.min(1, d / l))), at(1)];
  });
  spokes.forEach((s, i) => { const t = spokes[(i + 1) % spokes.length]; for (let k = 1; k < s.length; k++) m.quad(s[k - 1], t[k - 1], t[k], s[k]); });
}

/** A closed outline from its right-hand edge, listed from the tail to the tip: the left edge is the mirror image. */
function mirrored(right) {
  const out = right.map(p => [...p]);
  for (let i = right.length - 1; i >= 0; i--) if (right[i][0] > 1e-6) out.push([-right[i][0], ...right[i].slice(1)]);
  return out;
}
/** The same outline with no edge longer than `most`. */
const divided = (pts, most) => pts.flatMap((p, i) => {
  const q = pts[(i + 1) % pts.length], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / most);
  return Array.from({ length: n }, (_, k) => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]);
});
/** Where a straight edge x = a + b y leaves a circle of radius r round (0, y0): the crossing further out. */
function leaves(r, y0, a, b, side = 1) {
  const A = 1 + b * b, B = 2 * (a * b - y0), C = a * a + y0 * y0 - r * r, y = (-B + side * Math.sqrt(B * B - 4 * A * C)) / (2 * A);
  return Math.atan2(y - y0, a + b * y);
}
const FOOT = -90 * DEG;

// --------------------------------------------------------------------------------------------------------------- shapes
function hourShape() {
  const { hub, stem, ringY, ringR, ringIn, spoke, tip, tipSlope, tipRound, bar, tri } = HOUR;
  const outline = roundPoly(mirrored([
    ...arc(0, 0, hub, FOOT, leaves(hub, 0, stem, 0), 40),
    ...arc(0, ringY, ringR, leaves(ringR, ringY, stem, 0, -1), leaves(ringR, ringY, tip * tipSlope, -tipSlope), 56),
    [0, tip, tipRound]]), 0, 5);
  const swing = Math.asin(spoke / ringIn), windows = [90, 210, 330].map(mid => {   // one spoke points back at the pivot
    const a = mid * DEG, d = spoke / Math.sin(60 * DEG), edge = arc(0, ringY, ringIn, a - 60 * DEG + swing, a + 60 * DEG - swing, 40);
    return [[d * Math.cos(a), ringY + d * Math.sin(a)], ...edge];
  });
  const [y0, w, r0] = bar, s = Math.asin(w / r0);
  windows.push([[-w, y0], [w, y0], ...arc(0, ringY, r0, FOOT + s, FOOT - s, 12)]);
  const [r1, half, point, soft] = tri, t = Math.asin(half / r1);
  windows.push([...arc(0, ringY, r1, 90 * DEG + t, 90 * DEG - t, 12), [0, point, soft]]);
  const sectors = [90, 210, 330].map(mid => { const a = mid * DEG; return [0.85 * Math.cos(a), ringY + 0.85 * Math.sin(a), ringY + 0.85 * Math.sin(a)]; });
  return { outline, windows, spines: [...sectors, [0, y0 + w, ringY - r0 - w], [0, ringY + r1 + 0.26, point - 0.4]] };
}
function minuteShape() {
  const { hub, half, neckY, neckSlope: k, shoulder, tip, tipRound, lume: [y0, y1, w] } = MINUTE;
  const outline = roundPoly(mirrored([...arc(0, 0, hub - 0.012, FOOT, leaves(hub - 0.012, 0, half - neckY * k, k), 48), [half, neckY], [half, shoulder], [0, tip, tipRound]]), 0, 5);
  return { outline, windows: [[[-w, y0], [w, y0], [w, y1], [-w, y1]]], spines: [[0, y0 + w, y1 - w]] };
}
function secondsShape() {
  const { weightY, weightR, discY, discR, lumeR, tail, needle, end } = SECONDS;
  const [, b] = end, slope = (b[0] - end[0][0]) / (b[1] - end[0][1]);
  const outline = roundPoly(mirrored([
    ...arc(0, weightY, weightR, FOOT, leaves(weightR, weightY, tail, 0), 32), ...needle,
    ...arc(0, discY, discR, leaves(discR, discY, needle[2][0], 0, -1), leaves(discR, discY, end[0][0] - slope * end[0][1], slope), 48), ...end]), 0, 3);
  return { outline, windows: [circle(lumeR, discY)], spines: [[0, discY, discY]] };
}
function gmtShape() {
  const { hub, stem, base, half, neck, neckHalf, endHalf, tip, lume: [y0, w, y1, soft] } = GMT;
  const outline = divided(roundPoly(mirrored([
    ...arc(0, 0, hub, FOOT, leaves(hub, 0, stem(0), stem(1) - stem(0)), 48),
    [stem(base), base, 0.05], [half, base], [neckHalf, neck, 0.3], [endHalf, tip]]), 0, 6), 0.25);
  return { outline, windows: [[[-w, y0], [w, y0], [0, y1, soft]]], spines: [[0, y0 + 0.77, y1 - 0.6]] };
}
/** How wide the orange lacquer rolls over: broad along the stem, narrower on the arrow's bars and the thin end; and round the window. */
const ease = THREE.MathUtils.smoothstep;
const roll = ([, y]) => 0.12 + 0.15 * ease(y, 0.9, 1.8) - 0.13 * ease(y, 7.2, 7.8) - 0.05 * ease(y, 10.6, 11.6);
const rollIn = ([, y]) => 0.13 - 0.07 * ease(y, 10.2, 11.3);

// --------------------------------------------------------------------------------------------------------------- build
/** Matte black PVD with the fine leathery grain the maker's picture shows close up; it fades out with distance. Neutral: the
 *  stage's warm lamp turned it brown. */
function blackPvd(F, roughness = F.pvd.roughness) {
  const m = grain(F.pvd.clone(), 0.35), speckle = m.onBeforeCompile;
  m.roughness = roughness;
  m.color.set(BLACK);
  m.onBeforeCompile = (sh) => {
    speckle(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform mat3 normalMatrix;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      diffuseColor.rgb *= clamp(1.0 + 6.0 * dot(inverseTransformDirection(normal, viewMatrix), vec3(-0.15, 1.0, 0.0)), 0.5, 1.9);
      { vec2 q = (vGrain + 40.0) * 21.0; float seen = 1.0 - smoothstep(0.35, 0.9, max(length(dFdx(q)), length(dFdy(q)))), h = specks(q);
        normal = normalize(normal + seen * 0.3 * (normalMatrix * vec3(h - specks(q + vec2(0.4, 0.0)), h - specks(q + vec2(0.0, 0.4)), 0.0))); }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { const vec3 EYE = vec3(0.2126, 0.7152, 0.0722);
        reflectedLight.directDiffuse = vec3(dot(reflectedLight.directDiffuse, EYE)); reflectedLight.indirectDiffuse = vec3(dot(reflectedLight.indirectDiffuse, EYE));
        reflectedLight.directSpecular = vec3(0.5 * dot(reflectedLight.directSpecular, EYE)); reflectedLight.indirectSpecular = vec3(0.5 * dot(reflectedLight.indirectSpecular, EYE)); }`);
  };
  m.customProgramCacheKey = () => 'explorer-ii-226570-hand-pvd';
  return m;
}
/**
 * White gold, for the black dial. On the maker's picture an hour or minute hand is split along its middle line: the side that faces
 * 12 is white and the other black, crisp, though the plate is all but flat; the hubs are pale, and the thin seconds hand is one even
 * grey (224 of 255). Two mirrors that near to flat would show one lamp for hours on end and the hand would be lost, so the split
 * is drawn here, a STATED TRICK, as on the Datejust (families/datejust/finish.js): which side is pale goes by the hand's own direction,
 * and the two change places when the watch is tipped some 35 degrees to 12 or to 6. It is as strong as the room: night dims it. In the
 * display case, whose room is given an eighth of the studio's strength (kit/display.js, GAIN), the lamps flash over it unhindered and
 * the drawn light is only a floor, so that the metal never goes black there.
 * hub: inside this radius the metal is pale all round; split false: pale all over. The rounded edges keep the studio's own mirror.
 */
function whiteGold(M, { hub = 0, split = true } = {}) {
  const m = M.polished.clone();
  m.color.set(0xf2f2f2); m.roughness = 0.08;
  m.onBeforeCompile = (sh) => {
    const vary = 'varying vec2 vAt;\nvarying float vUp;\nvarying vec2 vAcross;\n';
    sh.vertexShader = vary + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vAt = position.xy; vUp = normal.z; vAcross = (modelMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xy;`);
    sh.fragmentShader = vary + sh.fragmentShader.replace('#include <opaque_fragment>', `
#ifdef USE_ENVMAP
      {
        vec2 up12 = vec2(-0.34, 0.94);
        vec3 eye = inverseTransformDirection(normalize(vViewPosition), viewMatrix), light = diffuseColor.rgb * envMapIntensity;
        float edge = max(fwidth(vAt.x), 0.012), side = smoothstep(-edge, edge, vAt.x) * 2.0 - 1.0;
        float lit = side * (dot(vAcross, up12) < 0.0 ? -1.0 : 1.0) * cos(2.7 * dot(eye.xy, up12));
        float pale = ${split ? `max(smoothstep(-0.05, 0.05, lit), 1.0 - smoothstep(${hub.toFixed(3)} - 0.02, ${hub.toFixed(3)}, length(vAt)))` : '1.0'};
        float shop = 1.0 - smoothstep(0.2, 0.6, envMapIntensity);
        vec3 dark = min(outgoingLight, light * mix(0.012, 8.0, shop)), lift = light * ${split ? '0.86' : '0.66'} * mix(1.0, 3.2, shop);
        vec3 tone = mix(max(dark, light * 0.5 * shop), clamp(outgoingLight, lift, max(lift, light * mix(1.02, 8.0, shop))), pale);
        outgoingLight = mix(outgoingLight, tone, smoothstep(0.9, 0.97, vUp));
      }
#endif
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `explorer-ii-226570-hand-gold-${hub}-${split}`;
  return m;
}
/** The orange lacquer. The stage's mirror washes it out to salmon, so that is held down; what makes it glossy is one long pale
 *  window to the left of the watch, mirrored where the edge has rolled about 6 to 17 degrees over. It follows the eye less than
 *  a true mirror would, and goes out with the light. Beyond it the lip is darker, as is the root, in the minute hub's shade:
 *  all as on the maker's picture (252,218,190 for the line; 198,61,0 for the lip; 127,48,4 at the root). */
function lacquer(F) {
  const m = F.orange.clone();
  m.color.set(LACQUER);
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position.xy;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt;').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 coat = clearcoatSpecularDirect + clearcoatSpecularIndirect;
        float hold = 0.004 / (0.004 + max(coat.r, max(coat.g, coat.b)));
        clearcoatSpecularDirect *= hold; clearcoatSpecularIndirect *= hold;
        vec3 LEFT = normalize(vec3(-1.0, 0.12, 0.0)), n = inverseTransformDirection(normal, viewMatrix), eye = inverseTransformDirection(geometryViewDir, viewMatrix);
        vec3 r = reflect(-normalize(mix(eye, vec3(0.0, 0.0, 1.0), 0.6)), n);
        float lean = dot(n, LEFT), side = dot(r, LEFT), up = abs(dot(r, vec3(0.12, 1.0, 0.0)));
        float pane = smoothstep(0.075, 0.13, lean) * (1.0 - smoothstep(0.52, 0.62, side)) * (1.0 - smoothstep(0.45, 0.8, up)) * step(0.0, r.z);
        float day = clamp((reflectedLight.directDiffuse.r + reflectedLight.indirectDiffuse.r) / 0.85, 0.0, 1.0);
        float root = (1.0 - smoothstep(1.12, 1.55, length(vAt))) * smoothstep(0.85, 1.0, vAt.y);
        vec3 dark = mix(vec3(1.0), vec3(0.55, 0.40, 0.4), smoothstep(0.34, 0.5, lean)) * mix(vec3(1.0), vec3(0.74, 0.60, 0.6), smoothstep(0.12, 0.5, -lean)) * (1.0 - 0.72 * root);
        reflectedLight.directDiffuse *= dark; reflectedLight.indirectDiffuse *= dark;
        reflectedLight.directSpecular = vec3(0.30, 0.70, 0.66) * pane * day * (1.0 - root); reflectedLight.indirectSpecular = vec3(0.0); }`);
  };
  m.customProgramCacheKey = () => 'explorer-ii-226570-hand-lacquer';
  return m;
}
/** The dial's own marker lume, made the same way (dial.js): neutral, speckled about its mean, toned by the vertex colours. */
function lumePad(F) {
  const m = grain(F.lume.clone(), 0.65), speckle = m.onBeforeCompile;
  m.color.r *= 0.966 * 0.996; m.color.b *= 1.03 * 1.013;
  m.vertexColors = true;
  m.onBeforeCompile = (sh) => { speckle(sh); sh.fragmentShader = sh.fragmentShader.replace('0.35 * specks(q * 2.1)', '0.35 * specks(q * 2.1) - 0.5'); };
  m.customProgramCacheKey = () => 'explorer-ii-226570-hand-lume';
  return m;
}

/** The angle of every hand at a local time, degrees clockwise from 12. The 24-hour hand reads LOCAL time, 24 at the top. */
function angles(now) {
  const s = now.getSeconds() + now.getMilliseconds() / 1000, m = now.getMinutes() + s / 60, h = now.getHours() + m / 60;
  return { hour: (h % 12) * 30, gmt: h * 15, minute: m * 6, seconds: Math.floor(s * BEAT + 1e-6) / BEAT * 6 };
}

export async function buildHands({ M, F, report, model }) {
  const group = new THREE.Group(), hands = {}, gold = FACES[model.dial].metal === 'gold';
  const metal = (hub, roughness) => (gold ? whiteGold(M, hub ? { hub } : { split: false }) : blackPvd(F, roughness));
  group.name = 'hands';
  /** One hand: its metal and its lume, each a mesh with a material of its own. */
  const hand = (name, body, material, lume) => {
    const g = hands[name] = new THREE.Group();
    g.name = name;
    const add = (geometry, mat, what, cast) => { const o = new THREE.Mesh(geometry, mat); o.name = `${name} ${what}`; o.castShadow = cast; o.receiveShadow = true; g.add(o); };
    add(body.geometry(), material, 'metal', true);
    if (lume) add(lume.geometry(true), lumePad(F), 'lume', false);
    group.add(g);
    return g;
  };
  const cut = (windows) => windows.map(w => roundPoly(w, 0.03, 4));
  const pads = (windows, z, spines) => { const m = mesher(); windows.forEach((w, i) => fillLume(m, w.map(p => [p[0], p[1]]), z - SUNK, spines[i])); return m; };

  // Each hub starts inside the one below, so that no slit shows between them from the side.
  {
    const { outline, windows, spines } = hourShape(), m = mesher(), z = D.hourZ + THICK;
    plate(m, outline, cut(windows), D.hourZ, z);
    wall(m, 0.9, D.dialZ - 0.02, D.hourZ + 0.01);     // the pipe: it closes the dial's centre hole from every side
    hand('hour', m, metal(HOUR.hub), pads(windows, z, spines));
  }
  {
    const { outline, windows, spines } = gmtShape(), m = mesher(), z = D.gmtZ + THICK;
    plate(m, outline, windows.map(w => divided(roundPoly(w, 0.03, 5), 0.25)), D.gmtZ, z, [roll, rollIn]);
    wall(m, GMT.hub, D.hourZ + THICK - 0.02, D.gmtZ + 0.01);
    hand('gmt', m, lacquer(F), pads(windows, z - 0.015, spines));
  }
  {
    const { outline, windows, spines } = minuteShape(), m = mesher(), z = D.minuteZ + THICK;
    plate(m, outline, cut(windows), D.minuteZ, z - 0.02);   // the hub's disc stands a hair proud of the blade: a fine line on the picture
    disc(m, MINUTE.hub, D.gmtZ + THICK - 0.02, z);
    hand('minute', m, metal(MINUTE.hub), pads(windows, z - 0.02, spines));
  }
  {
    const { outline, windows, spines } = secondsShape(), m = mesher(), z = D.secondsZ + THICK;
    plate(m, outline, windows, D.secondsZ, z);
    disc(m, SECONDS.boss, D.minuteZ + THICK - 0.02, z + 0.02);
    hand('seconds', m, metal(0), pads(windows, z, spines));
  }
  {
    // the cap: a small black tube with the bright end of the pivot in it
    const m = mesher(), r = SECONDS.cap, z = D.capZ, foot = D.secondsZ + THICK;
    sweep(m, edged(circle(r, 0, 48)), () => [[0, foot, 0], [0, z - 0.03, 0], [0.01, z - 0.009, 45], [0.03, z, 80], [0.06, z, 100], [0.1, z - 0.03, 135], [0.13, z - 0.08, 150], [r - 1e-3, z - 0.09, 90]]);
    const cap = hand('cap', m, metal(0, 0.34)), pin = mesher();
    sweep(pin, edged(circle(0.055, 0, 24)), () => [[0, z - 0.1, 0], [0, z - 0.05, 10], [0.016, z - 0.034, 45], [0.054, z - 0.028, 88]]);
    const end = new THREE.Mesh(pin.geometry(), M.polished);
    end.name = 'pivot'; cap.add(end);
  }

  // Air between the parts that pass each other, from the geometry as built: undersides outside the hubs, tops anywhere.
  const low = {}, high = {};
  let triangles = 0, calls = 0;
  for (const [name, g] of Object.entries(hands)) {
    low[name] = 99; high[name] = -99;
    g.traverse(o => {
      if (!o.isMesh) return;
      const p = o.geometry.attributes.position;
      triangles += o.geometry.index.count / 3; calls++;
      for (let i = 0; i < p.count; i++) { high[name] = Math.max(high[name], p.getZ(i)); if (Math.hypot(p.getX(i), p.getY(i)) > HOUR.hub + 0.05 && /metal/.test(o.name)) low[name] = Math.min(low[name], p.getZ(i)); }
    });
  }
  const gaps = {
    'the hour hand over the markers': [low.hour - D.markerTop, AIR], 'the 24-hour hand over the hour hand': [low.gmt - high.hour, AIR],
    'the minute hand over the 24-hour hand': [low.minute - high.gmt, AIR], 'the seconds hand over the minute hand': [low.seconds - high.minute, AIR],
    'the cap under the sapphire': [D.glassUnder - Math.max(high.cap, high.seconds), GLASS_AIR],
  };
  const tidy = (v) => Math.round(v * 1e4) / 1e4, shown = report.hands = { hour: 0, gmt: 0, minute: 0, seconds: 0, triangles, calls, gaps: {} };
  for (const [what, [gap, least]] of Object.entries(gaps)) {
    shown.gaps[what] = tidy(gap);
    if (!(gap > least - 1e-5)) report.warnings.push(`hands: ${what}: ${tidy(gap)} mm of air, under ${least}`);
  }
  const test = angles(new Date(2026, 10, 26, 10, 8, 30)), want = { hour: 304.25, gmt: 152.125, minute: 51, seconds: 180 };
  for (const k of Object.keys(want)) if (!(Math.abs(test[k] - want[k]) <= 0.05)) report.warnings.push(`hands: at 10:08:30 the ${k} hand stands at ${tidy(test[k])}, not ${want[k]}`);

  const tick = (now) => { for (const [k, a] of Object.entries(angles(now))) { shown[k] = tidy(a); hands[k].rotation.z = -a * DEG; } };
  return { group, tick, hands };
}
