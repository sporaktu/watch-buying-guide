// The GM-2110D's hour and minute hands. Each is a low roof: two steel facets meeting on a ridge, a broad cut-off tail, and in the
// blade a flat pale inlay let into the ridge. All sizes are read off Casio's front picture, each hand turned upright on a grid [R];
// heights are dims.js's [E]. The day hand is in subdial.js; the watch has no seconds hand.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D } from './dims.js';

// Half widths by distance from the middle. tail: [y, half] at the boss, at the shoulder, at the cut-off end.
const HOUR = { z: D.hourZ, tip: D.hourLen, shoulder: [6.4, 1.08], foot: [0, 1.22], tail: [[0, 1.42], [-3.95, 1.58], [-4.5, 0.86]], inlay: { from: 2.05, half0: 0.84, to: 6.12, half1: 0.8, point: 7.42 } };
const MINUTE = { z: D.minuteZ, tip: D.minuteLen + 0.1, shoulder: [10.95, 0.735], foot: [0, 0.9], tail: [[0, 1.3], [-4.4, 1.41], [-4.85, 0.93]], inlay: { from: 2.15, half0: 0.55, to: 10.9, half1: 0.43, point: 11.55 } };
const LOW = 0.3, SINK = 0.03;       // [E] how much of the hand's height its edges keep; how far the inlay lies under its frame
// A STATED TRICK: the facets are lit as if they were this many times steeper. The room between dial and glass leaves a hand 0.3 of
// height, and lit truly the two facets came out as one tone, where every picture has one pale and one dark.
const LEAN = 2.4, GLINT = 0.6;

/** Flat faces, each with one normal, so that facets meet in sharp edges. */
function faces() {
  const pos = [], nor = [], uv = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
  return {
    /** A convex face, corners anticlockwise seen from outside. */
    face(...p) {
      n.set(0, 0, 0);
      for (let i = 1; i < p.length - 1; i++) { a.fromArray(p[i]).sub(b.fromArray(p[0])); const c = new THREE.Vector3().fromArray(p[i + 1]).sub(b); n.add(a.cross(c)); }
      n.normalize();
      if (n.z > 0.5) n.set(n.x * LEAN, n.y * LEAN, n.z).normalize();
      for (let i = 1; i < p.length - 1; i++) for (const q of [p[0], p[i], p[i + 1]]) { pos.push(...q); nor.push(n.x, n.y, n.z); uv.push(q[1] / 9, q[0] / 9); }
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      return g;
    },
  };
}

function makeHand(h, steel, lume) {
  const [z0, z1] = h.z, e = z0 + (z1 - z0) * LOW, out = new THREE.Group(), S = faces(), I = faces(), { inlay: n } = h;
  const half = (y) => h.foot[1] + (h.shoulder[1] - h.foot[1]) * (y - h.foot[0]) / (h.shoulder[0] - h.foot[0]);
  const roof = (x, w) => z1 - (z1 - e) * Math.abs(x) / w;            // height at x where the hand is w wide to each side
  const wf = half(n.from), wt = half(n.to), zf = roof(n.half0, wf), zt = roof(n.half1, wt), zi = Math.min(zf, zt) - SINK;
  for (const s of [-1, 1]) {
    // one order for the right half, turned round for the left, so that every face looks outward
    const F = (...p) => S.face(...(s > 0 ? p : p.slice().reverse()));
    const w = (y) => [s * half(y), y, e], sh = [s * h.shoulder[1], h.shoulder[0], e], tip = [0, h.tip, e + (z1 - e) * 0.25];
    F([0, 0, z1], w(0), w(n.from), [s * n.half0, n.from, zf], [0, n.from, z1]);                       // blade from the boss to the inlay
    F([s * n.half0, n.from, zf], w(n.from), sh, [s * n.half1, n.to, zt]);                             // the frame beside it
    F([s * n.half1, n.to, zt], sh, tip, [0, n.point, z1 - (z1 - e) * 0.3]);                           // the point
    const [a, b, c] = h.tail;
    F([0, 0, z1], [0, b[0], z1], [s * b[1], b[0], e], [s * a[1], a[0], e]);                           // tail
    F([0, b[0], z1], [0, c[0], z1 - (z1 - e) * 0.12], [s * c[1], c[0], e], [s * b[1], b[0], e]);
    // walls down to the underside, tail end to tip
    const rim = [[0, c[0], z1 - (z1 - e) * 0.12], [s * c[1], c[0], e], [s * b[1], b[0], e], [s * a[1], a[0], e]], rim2 = [w(0), sh, tip];
    for (const line of [rim, rim2]) for (let i = 0; i < line.length - 1; i++) { const p = line[i], q = line[i + 1]; F(p, [p[0], p[1], z0], [q[0], q[1], z0], q); }
    F([0, c[0], z0], [0, 0, z0], [s * a[1], 0, z0], [s * b[1], b[0], z0], [s * c[1], c[0], z0]);      // underside
    F([0, 0, z0], [0, h.tip, z0], [s * h.shoulder[1], h.shoulder[0], z0], [s * h.foot[1], 0, z0]);
    // the inlay's bed: walls from the frame down to it
    const bed = [[0, n.from, z1], [s * n.half0, n.from, zf], [s * n.half1, n.to, zt], [0, n.point, z1 - (z1 - e) * 0.3]];
    for (let i = 0; i < 3; i++) { const p = bed[i], q = bed[i + 1]; F(p, q, [q[0], q[1], zi], [p[0], p[1], zi]); }
    const J = (...p) => I.face(...(s > 0 ? p : p.slice().reverse()));
    J([0, n.from, zi], [s * n.half0, n.from, zi], [s * n.half1, n.to, zi], [0, n.point, zi]);
  }
  out.add(new THREE.Mesh(S.geometry(), steel), new THREE.Mesh(I.geometry(), lume));
  return out;
}

export async function buildHands({ F }) {
  const group = new THREE.Group();
  group.name = 'hands';
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xc4c9c9, metalness: 1, roughness: 0.33 });   // fine satin, no lines to be seen [R]
  // A lamp's glint on a leaned facet is many times the lamp. By day that is white either way; at night, with the lamps at a few per cent, the
  // tail still shone white among the lume. So a glint is never more than GLINT of the lamp that makes it, and of a faint lamp less.
  steel.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
      { float lamp = 0.0;
        #pragma unroll_loop_start
        for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) { lamp = max( lamp, max( directionalLights[ i ].color.r, max( directionalLights[ i ].color.g, directionalLights[ i ].color.b ) ) ); }
        #pragma unroll_loop_end
        reflectedLight.directSpecular = min( reflectedLight.directSpecular, vec3( ${GLINT.toFixed(2)} * lamp * min( lamp, 1.0 ) ) ); }
      #endif`);
  };
  steel.customProgramCacheKey = () => 'gm-2110d hands';
  const hour = makeHand(HOUR, steel, F.lume), minute = makeHand(MINUTE, steel, F.lume);
  hour.name = 'hour'; minute.name = 'minute';
  // The hour hand's collar shows as a ring round the minute hand's boss; the boss is turned, with a bright groove and the pin's end.
  const [h0, h1] = D.hourZ, [m0, m1] = D.minuteZ, top = D.bossTop;
  hour.add(new THREE.Mesh(lathe([[[1.2, h0], [1.2, h1 + 0.04]], [[1.2, h1 + 0.04], [0.4, h1 + 0.04]]], { segs: 72 }), steel));
  const boss = steel.clone(); boss.roughness = 0.27;
  minute.add(new THREE.Mesh(lathe([[[1.04, m0], [1.04, top - 0.06]], [[1.04, top - 0.06], [0.98, top]], [[0.98, top], [0.62, top - 0.05]], [[0.62, top - 0.05], [0.5, top + 0.02]], [[0.5, top + 0.02], [0.4, top - 0.02]], [[0.4, top - 0.02], [0.37, top - 0.09]], [[0.37, top - 0.09], [0, top - 0.09]]], { segs: 72 }), boss));
  group.add(hour, minute);
  const tick = (date, dt, camera, state) => {
    if (!state) return;
    hour.rotation.z = -state.hour * Math.PI / 180;
    minute.rotation.z = -state.minute * Math.PI / 180;
  };
  return { group, tick };
}
