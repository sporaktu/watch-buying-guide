// The three hands and the pin they turn round. Hour and minute are dauphines: two long flat bevels falling from a ridge, widest just
// behind the pivot, a pointed tail, a blunt tip, and a pocket cut through the ridge for the lume. The seconds hand is a round-backed
// needle with a broad counterweight, on a flat round hub. Shapes are read off the maker's front picture and dial close-up, each hand
// turned upright; lengths were checked on the press three-quarter picture through a camera fitted to its hour dots.
// Every hand is drawn pointing at 12 and turned only about Z. The U the brief puts on the hub is on the crystal: see bezel.js.
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';

// Lengths from the pivot, half widths, mm [R]. `drop` is the ridge's height over the edge, `wall` the edge's own height [E].
// NOT IN DIMS: the hour hand reaches 8.1 (dims 8.0), the seconds hand 12.1 (dims 11.7).
const HOUR = { z: D.hourZ, drop: 0.18, wall: 0.07, tail: 2.25, wideY: -0.7, wide: 1.1, shoulder: 7.84, narrow: 0.315, tip: 8.1, lume: [1.8, 2.32, 0.5, 6.15, 0.13] };
const MINUTE = { z: D.minuteZ, drop: 0.17, wall: 0.07, tail: 2.2, wideY: -0.7, wide: 1.0, shoulder: 11.92, narrow: 0.28, tip: D.minuteLen, lume: [1.85, 2.3, 0.53, 8.47, 0.12] };
const SECONDS_LEN = 12.1;
const NEEDLE = [[0.5, 0.2], [2, 0.17], [5, 0.14], [8, 0.105], [11.4, 0.07], [SECONDS_LEN - 0.08, 0.055], [SECONDS_LEN, 0.02]];   // [y, half width]
const WEIGHT = [[-0.45, 0.25], [-1, 0.27], [-3, 0.345], [-5, 0.42]], WEIGHT_POINT = 0.28;     // the end is a blunt point this long
const HUB_R = 0.68, HUB_Z0 = 5.58, HUB_Z1 = 5.95, ROUND_Z0 = 5.6;                               // [E] heights

/** Degrees clockwise from 12. The seconds hand steps eight times a second: 28,800 beats an hour. */
export function handAngles(date) {
  const s = Math.floor((date.getSeconds() + date.getMilliseconds() / 1000) * 8) / 8, m = date.getMinutes() + s / 60;
  return { hour: ((date.getHours() % 12) + m / 60) * 30, minute: m * 6, seconds: s * 6 };
}

/** Flat faces, no shared corners. Corners anticlockwise as seen from outside. */
function facets() {
  const P = [];
  const poly = (pts, flip = false) => {      // a flat polygon lying more or less level, triangulated from above
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(p[0], p[1])), [])) {
      const [A, B, C] = [pts[a], pts[b], pts[c]], up = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0;
      P.push(...A, ...(up !== flip ? B : C), ...(up !== flip ? C : B));
    }
  };
  const quad = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d);
  return { poly, quad, geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(P.filter((_, i) => i % 3 !== 2), 2));
    g.computeVertexNormals();
    return g;
  } };
}

/** Hour or minute: { metal, lume }. */
function dauphine(h) {
  const low = h.z - h.drop, under = low - h.wall, k = h.drop / h.wide, [l0, l1, lw, l2, le] = h.lume;
  const half = (y) => h.wide + (h.narrow - h.wide) * (y - h.wideY) / (h.shoulder - h.wideY);
  const top = (x, y) => low + k * (half(y) - Math.abs(x));                       // the long bevels: one plane a side
  // right half of the pocket's outline, from its point near the hub to its small round end
  const pocket = [[0, l0], [lw, l1], [le, l2 - 0.07], [le * 0.6, l2 - 0.01], [0, l2]];
  const deep = top(lw, l1) - 0.02, m = facets(), lume = facets(), on = ([x, y]) => [x, y, top(x, y)];
  for (const s of [1, -1]) {
    const side = (pts) => { const q = pts.map(([x, y, z]) => [s * x, y, z]); return s > 0 ? q : q.reverse(); };
    m.poly(side([[0, h.wideY], [h.wide, h.wideY], [h.narrow, h.shoulder], [0, h.tip], ...[...pocket].reverse()].map(on)));
    m.poly(side([[0, -h.tail, low], [h.wide, h.wideY, low], [0, h.wideY, top(0, h.wideY)]]));
    // the pocket's walls look inward
    for (let i = 1; i < pocket.length; i++) { const a = on(pocket[i - 1]), b = on(pocket[i]); m.quad(...side([[a[0], a[1], deep - 0.03], a, b, [b[0], b[1], deep - 0.03]])); }
    // the edge all round
    const rim = [[0, -h.tail, low], [h.wide, h.wideY, low], on([h.narrow, h.shoulder]), on([0, h.tip])];
    for (let i = 1; i < rim.length; i++) { const a = rim[i - 1], b = rim[i]; m.quad(...side([[a[0], a[1], under], [b[0], b[1], under], b, a])); }
  }
  const loop = (pts) => [...pts, ...pts.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
  m.poly(loop([[0, -h.tail], [h.wide, h.wideY], [h.narrow, h.shoulder], [0, h.tip]]).map(([x, y]) => [x, y, under]), true);
  lume.poly(loop(pocket).map(([x, y]) => [x, y, deep]));
  return { metal: m.geometry(), lume: lume.geometry(), under };
}

/** A bar with a rounded back along Y. `rows` is [y, half width, height]; `point` draws the last row out to a blunt point. */
function rounded(rows, point = 0) {
  const n = 12, P = [], N = [], U = [], I = [], dir = Math.sign(rows[rows.length - 1][0] - rows[0][0]);
  rows.forEach(([y, w, h], i) => {
    for (let j = 0; j <= n; j++) {
      const a = Math.PI * j / n, c = Math.cos(a), s = Math.sin(a), nl = Math.hypot(c * h, s * w), end = i === rows.length - 1 ? dir * point * (1 - Math.abs(c)) : 0;
      P.push(w * c, y + end, ROUND_Z0 + 0.02 + (h - 0.02) * s); N.push(c * h / nl, 0, s * w / nl); U.push(w * c, y);
      if (i && j) { const q = i * (n + 1) + j, a0 = q - n - 2, b0 = q - n - 1; if (dir > 0) I.push(a0, q - 1, q, a0, q, b0); else I.push(a0, q, q - 1, a0, b0, q); }
    }
  });
  // the flat end and the underside, with their own normals
  const last = P.slice(-(n + 1) * 3), flat = (list, nx, ny, nz) => { const b = P.length / 3; for (const p of list) { P.push(...p); N.push(nx, ny, nz); U.push(p[0], p[1]); } return b; };
  const pt = (j) => last.slice(3 * j, 3 * j + 3);
  for (let j = 0; j < n; j++) {
    const a = pt(j), b = pt(j + 1), sx = point ? Math.sign(a[0] + b[0]) * 0.55 : 0, l = Math.hypot(sx, 1);
    const q = flat([a, b, [b[0], b[1], ROUND_Z0], [a[0], a[1], ROUND_Z0]], sx / l, dir / l, 0);
    if (dir > 0) I.push(q, q + 2, q + 1, q, q + 3, q + 2); else I.push(q, q + 1, q + 2, q, q + 2, q + 3);
  }
  for (let i = 1; i < rows.length; i++) for (const s of [1, -1]) {
    const [y0, w0] = rows[i - 1], [y1, w1] = rows[i], q = flat([[s * w0, y0, ROUND_Z0], [s * w1, y1, ROUND_Z0], [0, y1, ROUND_Z0], [0, y0, ROUND_Z0]], 0, 0, -1);
    if (s * dir > 0) I.push(q, q + 2, q + 1, q, q + 3, q + 2); else I.push(q, q + 1, q + 2, q, q + 2, q + 3);
    const e = flat([[s * w0, y0, ROUND_Z0], [s * w1, y1, ROUND_Z0], [s * w1, y1, ROUND_Z0 + 0.02], [s * w0, y0, ROUND_Z0 + 0.02]], s, 0, 0);
    if (s * dir > 0) I.push(e, e + 1, e + 2, e, e + 2, e + 3); else I.push(e, e + 2, e + 1, e, e + 3, e + 2);
  }
  const g = new THREE.BufferGeometry();
  for (const [name, list, k] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, k));
  g.setIndex(I);
  return g;
}

const disc = (r, z0, z1, c = 0.03) => { const p = [[0, z0], [r - c, z0], [r, z0 + c], [r, z1 - c], [r - c, z1], [0, z1]]; return lathe(p.slice(1).map((q, i) => [p[i], q]), { segs: 64 }); };

/**
 * F.hand with a light of its own. In the case's room, which is alike above and below, both bevels of a hand come out the same white.
 * A STATED TRICK: a bevel leaning toward the light, a little left of 12, is bright and one leaning away is grey, with a sharp change
 * between, as on the maker's pictures. A hand's two bevels always lean opposite ways, so they differ at every hour but the moment it
 * points straight along that line. The eye's own place counts for a third, so the light still slides as the watch turns.
 */
function handMetal(base) {
  const m = Object.assign(base.clone(), { customProgramCacheKey: () => `${base.customProgramCacheKey()}|ug-polerouter hands` });
  m.onBeforeCompile = (s, r) => {
    base.onBeforeCompile.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
      {
        vec3 hn = ( vec4( geometryNormal, 0.0 ) * viewMatrix ).xyz, he = ( vec4( geometryViewDir, 0.0 ) * viewMatrix ).xyz;
        vec3 hd = reflect( - normalize( mix( vec3( 0.0, 0.0, 1.0 ), he, 0.35 ) ), hn );
        float hu = dot( hd.xy, vec2( - 0.259, 0.966 ) );
        float hv = mix( mix( 0.3, 0.05, smoothstep( 0.4, 0.95, - hu ) ), mix( 1.05, 0.8, smoothstep( 0.5, 1.0, hu ) ), smoothstep( - 0.02, 0.02, hu ) );
        radiance = vec3( hv * mix( 0.4, 1.0, smoothstep( - 0.7, 0.1, hd.z ) ) * envMapIntensity );
      }`);
  };
  return m;
}

export function buildHands({ M, F, report = {} }) {
  const group = new THREE.Group(), hands = {}, metal = handMetal(F.hand), warn = (text) => (report.warnings ||= []).push(`hands: ${text}`);
  group.name = 'hands';
  const child = (name) => { const g = new THREE.Group(); g.name = name; group.add(g); return g; };
  const add = (to, geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = true; to.add(m); };
  const under = {};
  for (const [name, size] of [['hour', HOUR], ['minute', MINUTE]]) {
    const part = dauphine(size);
    hands[name] = child(name); under[name] = part.under;
    add(hands[name], part.metal, metal, `${name} hand`);
    add(hands[name], part.lume, F.lume, `${name} lume`);
  }
  hands.seconds = child('seconds');
  const high = (w) => Math.min(D.secondsZ - ROUND_Z0, 0.045 + w * 0.62);         // the thin end of the needle is flatter
  add(hands.seconds, merge([rounded(NEEDLE.map(([y, w]) => [y, w, high(w)])), rounded(WEIGHT.map(([y, w]) => [y, w, D.secondsZ - ROUND_Z0]), WEIGHT_POINT)]), metal, 'seconds hand');
  add(hands.seconds, disc(HUB_R, HUB_Z0, HUB_Z1), F.hand, 'seconds hub');
  // The pin stands still: a small bright collar with a dark hole, and below it the post the hands sit on.
  const cap = child('cap');
  add(cap, merge([lathe([[[0.19, HUB_Z1 - 0.05], [0.19, D.capZ - 0.02]], [[0.19, D.capZ - 0.02], [0.17, D.capZ]], [[0.17, D.capZ], [0.1, D.capZ]], [[0.1, D.capZ], [0.09, D.capZ - 0.05]]], { segs: 40 }),
    lathe([[[0.5, D.dialZ - 0.05], [0.5, HUB_Z0 - 0.01]]], { segs: 40 })]), F.hand, 'pin and post');
  add(cap, lathe([[[0.095, D.capZ - 0.045], [0, D.capZ - 0.045]]], { segs: 24 }), M.gasket, 'pin hole');

  if (under.minute - D.hourZ < 0.1) warn('under 0.1 mm between hour and minute');
  if (HUB_Z0 - D.minuteZ < 0.1) warn('under 0.1 mm between minute and seconds');
  if (under.minute - D.dateTop < 0.2) warn('the minute hand is too near the date frame');
  return { group, tick(date) { const a = handAngles(date); for (const k of Object.keys(hands)) hands[k].rotation.z = -a[k] * DEG; }, dispose: () => metal.dispose() };
}
