// Hands: a blackened tapering hour hand with a lume wedge, a blackened minute hand ending in an open arrow full of lume,
// and an orange seconds hand with a lume dart, a paddle for a counterweight and a small steel pin, on a stepped post.
// Every hand is drawn pointing at 12 (+Y), its top at the height dims.js gives, and turned about Z.
//
// The black hands are cut the way the photographs show: a flat top brushed along the hand, set between two polished
// slopes that fall to the edge and read near-black. Every outline below was read off Omega's front picture with each
// hand turned upright (work/view/rect.png: hour 124.6 px/mm, minute 88.9, seconds 72.7), so all of it is [R] unless marked.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';

const BEAT = 7;             // [M] 25,200 vibrations an hour: calibre 8900
const V2 = (p) => new THREE.Vector2(p[0], p[1]);
/** The right-hand side of an outline, tail to tip, made whole: mirrored about the hand's axis, anticlockwise. */
const both = (side) => [...side, ...side.slice().reverse().filter(p => p[0] > 1e-9).map(p => [-p[0], p[1]])];

/** Triangles with flat normals and the brushing's grain along the hand. */
function facets(P) {
  const g = new THREE.BufferGeometry(), uv = [];
  for (let i = 0; i < P.length; i += 3) uv.push(P[i + 1] / BRUSH_TILE, P[i] / BRUSH_TILE);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
const quad = (P, a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d);

/** A flat face with holes at height z (down: facing the dial). */
function face(outline, holes, z, down = false) {
  const all = [...outline, ...holes.flat()], P = [];
  for (const t of THREE.ShapeUtils.triangulateShape(outline.map(V2), holes.map(h => h.map(V2)))) {
    const [a, b, c] = t.map(i => all[i]);
    const up = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0;
    for (const p of up !== down ? [a, b, c] : [a, c, b]) P.push(p[0], p[1], z);
  }
  return P;
}

/**
 * One hand's metal. outer and inner are two outlines with the same number of corners, anticlockwise: the top face lies
 * inside inner at height z, the slopes fall from it to outer, `drop` lower, then a wall and a flat underside.
 * Returns { top, slopes } as geometry: the top is brushed and the slopes polished on the black hands.
 */
function metal({ outer, inner, z, thick, drop, holes = [], floor = 0.05 }) {
  const n = outer.length, S = [], z1 = z - drop, z0 = z - thick;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = outer[i], b = outer[j], c = inner[j], d = inner[i];
    quad(S, [...a, z1], [...b, z1], [...c, z], [...d, z]);
    quad(S, [...a, z0], [...b, z0], [...b, z1], [...a, z1]);
  }
  for (const h of holes) for (let i = 0; i < h.length; i++) {   // the lume's bed: its walls
    const a = h[i], b = h[(i + 1) % h.length];
    quad(S, [...b, z - floor], [...a, z - floor], [...a, z], [...b, z]);
  }
  S.push(...face(outer, [], z0, true));
  return { top: facets(face(inner, holes, z)), slopes: facets(S) };
}

/** Lume filling a hole, a hair below the metal round it. */
const fill = (hole, z) => facets(face(hole, [], z - 0.022));
const disc = (r, z0, z1, bevel, segs = 128) => lathe([[[r, z0], [r, z1 - bevel]], [[r, z1 - bevel], [r - bevel, z1]], [[r - bevel, z1], [0, z1]]], { segs });

/** Half a circle's points on the right-hand side from angle a0 to a1 (degrees from 12, clockwise), anticlockwise order. */
const bow = (r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [r * Math.sin(a), r * Math.cos(a)]; });

function hourHand() {
  const L = D.hourLen, T = D.hourTail;
  // tail tip, tail's shoulders, the widest part, then the straight taper to a blunt tip
  const outer = both([[0.19, -T], [0.74, -0.96], [1.12, -0.2], [1.09, 0.7], [0.255, L]]);
  const inner = both([[0.17, -T + 0.03], [0.7, -0.95], [0.86, -0.2], [0.635, 0.86], [0.2, L - 0.33]]);
  const wedge = [[0.28, 1.5], [0.075, 5.86], [0.05, 5.95], [0, 5.98], [-0.05, 5.95], [-0.075, 5.86], [-0.28, 1.5]];
  return { ...metal({ outer, inner, z: D.hourZ, thick: 0.2, drop: 0.13, holes: [wedge] }), lume: fill(wedge, D.hourZ) };
}

function minuteHand() {
  const L = D.minuteLen, T = D.minuteTail;
  // the shaft widens toward the middle; the arrow's barbs hang back past the shaft's end
  const outer = both([[0.19, -T], [0.7, -0.96], [0.93, 0], [0.88, 1.0], [0.67, 4.58], [0.33, 11.18], [0.96, 10.98], [1.13, 11.1], [0.05, L]]);
  const inner = both([[0.17, -T + 0.03], [0.62, -0.95], [0.6, 0], [0.56, 1.0], [0.34, 4.58], [0.13, 11.3], [0.93, 11.1], [1.0, 11.16], [0.03, L - 0.2]]);
  const arrow = [[0, 11.52], [0.76, 11.33], [0.04, 13.4], [-0.04, 13.4], [-0.76, 11.33]];
  return { ...metal({ outer, inner, z: D.minuteZ, thick: 0.2, drop: 0.1, holes: [arrow] }), lume: fill(arrow, D.minuteZ) };
}

function secondsHand() {
  const L = D.secondsLen, T = D.secondsTail, R = 0.67;
  const side = [[0.5, -T], [0.62, -T + 0.3], [0.27, -0.86], ...bow(R, 152, 18, 14), [0.17, 9.9], [0.12, 10.07], [0.66, 10.32], [0.1, 12.95], [0.07, L - 0.05], [0.03, L]];
  const mid = [[0.44, -T + 0.06], [0.54, -T + 0.32], [0.2, -0.82], ...bow(R - 0.09, 152, 18, 14), [0.1, 9.95], [0.09, 10.15], [0.55, 10.4], [0.06, 12.75], [0.035, L - 0.1], [0.015, L - 0.05]];
  const dart = [[0, 10.27], [0.43, 10.47], [0.03, 12.15], [-0.03, 12.15], [-0.43, 10.47]];
  return { ...metal({ outer: both(side), inner: both(mid), z: D.secondsZ, thick: 0.15, drop: 0.055, holes: [dart] }), lume: fill(dart, D.secondsZ) };
}

export function buildHands({ M, F, report }) {
  const group = new THREE.Group();
  const add = (to, geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = true; to.add(m); return m; };
  const hand = (name, parts, top, slopes) => {
    const g = new THREE.Group();
    g.name = name;
    if (top === slopes) add(g, merge([parts.top, parts.slopes]), top, `${name} metal`);
    else { add(g, parts.top, top, `${name} top`); add(g, parts.slopes, slopes, `${name} slopes`); }
    add(g, parts.lume, F.lume, `${name} lume`).castShadow = false;
    group.add(g);
    return g;
  };
  // Their steel shows from the edge: each face seen from both sides would be a waste, so the outlines are closed solids.
  const hour = hand('hour', hourHand(), F.blackBrushed, F.black);
  const minute = hand('minute', minuteHand(), F.blackBrushed, F.black);
  const seconds = hand('seconds', secondsHand(), F.orange, F.orange);
  // The boss of the seconds hand, with the steel pin of the movement's arbor in its middle.
  add(seconds, disc(0.42, D.secondsZ - 0.02, D.capZ - 0.08, 0.06), F.orange, 'seconds boss');
  add(seconds, disc(0.15, D.capZ - 0.1, D.capZ, 0.03, 96), M.polished, 'seconds pin');
  // The post the hands ride on: standing still, black between the dial and the seconds hand.
  add(group, merge([disc(0.72, D.dialZ - 0.2, D.hourZ - 0.05, 0.03), disc(0.6, D.hourZ - 0.1, D.minuteZ - 0.05, 0.03), disc(0.3, D.minuteZ - 0.1, D.secondsZ - 0.05, 0.02)]), F.black, 'post');

  if (report) for (const [a, b, what] of [[D.minuteZ - 0.2, D.hourZ, 'minute and hour hands'], [D.secondsZ - 0.15, D.minuteZ, 'seconds and minute hands'], [D.hourZ - 0.2, D.markerTop, 'hour hand and markers']]) {
    if (!(a - b >= 0.1)) report.warnings.push(`hands: ${(a - b).toFixed(2)} mm of air between the ${what}`);
  }
  const turn = Math.PI * 2;
  return {
    group,
    tick(date) {
      const s = Math.floor((date.getSeconds() + date.getMilliseconds() / 1000) * BEAT + 1e-6) / BEAT;
      const m = date.getMinutes() + s / 60, h = (date.getHours() % 12) + m / 60;
      seconds.rotation.z = -turn * s / 60; minute.rotation.z = -turn * m / 60; hour.rotation.z = -turn * h / 12;
    },
  };
}
