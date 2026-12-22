// The 6190's three hands: an arrow for the hours, a long lance for the minutes, both of satin steel with lume let into
// them, and a thin flat bar with a widening tail for the seconds.
// Every hand is drawn pointing at 12 (+Y) and turned about Z. The group holds one child a hand and nothing else that moves.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, DEG, arc, insetPoly, lathe, merge, polyArea } from '../../kit/geo.js';
import { D, HANDS, glassZ } from './dims.js';

const BEAT = 8;              // 28,800 beats an hour: eight steps of the seconds hand a second
const LUME_DOWN = 0.03;      // the lume's face lies this far under the steel round it
const BEVEL = 0.05;          // the polished edge round every blade [E]
const SECONDS_LEN = 13.45;   // [R] front picture, from the hands' pivot (dims.js has 13.1)

// Right-hand halves, [x, y] from tail to tip, [R] off the front picture turned upright at each hand's own angle. Both
// blades end behind the hub in a point: the film shows it too (frames-2/f-008.jpg, f-009.jpg).
const HOUR = {
  blade: [[0, -1.7], [1.36, -0.15], [0.42, 3.72], [2.2, 3.4], [0, D.hourLen]],
  lume: [[0, 4.28], [1.5, 4.0], [0, 6.45]],
};
const MINUTE = {
  blade: [[0, -1.78], [0.97, 0.2], [0.745, 5], [0.525, 9], [0.385, 11.4], [0.17, 12.5], [0.03, D.minuteLen]],
  lume: [[0.58, 2.83], [0.27, 9.25], [0, 9.95]],
};
const SECONDS = {
  blade: [[0.45, -4.43], [0.22, -0.7], [0.21, 2], [0.145, SECONDS_LEN]],
  hub: 0.68, ring: 0.24, hole: 0.135,
};

const both = (half) => {
  const out = half.map(p => [p[0], p[1]]);
  for (let i = half.length - 1; i >= 0; i--) if (half[i][0] > 1e-6) out.push([-half[i][0], half[i][1]]);
  return polyArea(out) < 0 ? out.reverse() : out;
};
const lift = (p, z) => [p[0], p[1], z];
const bank = () => ({ P: [], tri(a, b, c) { for (const v of [a, b, c]) this.P.push(...v); }, quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); } });

/** Flat-shaded faces; the grain runs along the hand. */
function skin({ P }) {
  const g = new THREE.BufferGeometry(), U = [];
  for (let i = 0; i < P.length; i += 3) U.push(P[i + 1] / BRUSH_TILE, P[i] / BRUSH_TILE);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.computeVertexNormals();
  return g;
}

function cap(to, rim, holes, z, up) {
  const all = [rim, ...holes].flat(), v = (l) => l.map(p => new THREE.Vector2(p[0], p[1]));
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v(rim), holes.map(v))) {
    const [A, B, C] = [all[a], all[b], all[c]], ccw = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0;
    if (ccw === up) to.tri(lift(A, z), lift(B, z), lift(C, z)); else to.tri(lift(A, z), lift(C, z), lift(B, z));
  }
}

/** A blade from z0 to z1 with a bevelled edge and, if asked, a window for the lume: { top, edge } for two finishes. */
function blade(outline, window, z0, z1) {
  const top = bank(), edge = bank(), drop = Math.min(0.05, (z1 - z0) * 0.5), rim = insetPoly(outline, BEVEL);
  outline.forEach((p, i) => {
    const j = (i + 1) % outline.length, q = outline[j];
    edge.quad(lift(p, z0), lift(q, z0), lift(q, z1 - drop), lift(p, z1 - drop));
    edge.quad(lift(p, z1 - drop), lift(q, z1 - drop), lift(rim[j], z1), lift(rim[i], z1));
  });
  if (window) window.forEach((p, i) => { const q = window[(i + 1) % window.length]; edge.quad(lift(q, z0), lift(p, z0), lift(p, z1), lift(q, z1)); });
  cap(top, rim, window ? [window] : [], z1, true);
  cap(edge, outline, [], z0, false);
  return { top: skin(top), edge: skin(edge) };
}

export function buildHands({ M, F, report }) {
  const group = new THREE.Group();
  group.name = 'hands';
  const hand = (name, parts) => {
    const g = new THREE.Group();
    g.name = `${name} hand`;
    for (const [geo, mat, cast = true] of parts) { const o = new THREE.Mesh(geo, mat); o.castShadow = cast; o.receiveShadow = true; g.add(o); }
    group.add(g);
    return g;
  };
  const lit = (name, shape, [z0, z1], pipe) => {
    const window = both(shape.lume), b = blade(both(shape.blade), window, z0, z1), fill = bank();
    cap(fill, insetPoly(window, -0.02), [], z1 - LUME_DOWN, true);
    const tube = lathe([[[0.55, pipe], [0.55, z0 + 0.02]]], { segs: 32 });
    return hand(name, [[b.top, M.satin], [merge([b.edge.index ? b.edge.toNonIndexed() : b.edge, tube.toNonIndexed()]), M.polished], [skin(fill), F.lumeHand, false]]);
  };
  const hour = lit('hour', HOUR, D.hourZ, D.dialZ - 0.1);
  const minute = lit('minute', MINUTE, D.minuteZ, D.hourZ[1] - 0.05);

  const [z0, z1] = D.secondsZ, s = SECONDS, b = blade(both(s.blade), null, z0, z1), e = 0.05;
  const hub = lathe([
    [[0.3, D.minuteZ[1] - 0.05], [0.3, z0]], [[0.3, z0 - 0.01], [s.hub - 0.02, z0 - 0.01], [s.hub, z0 + 0.01], [s.hub, D.capZ - e], ...arc(s.hub - e, D.capZ - e, e, 0, Math.PI / 2, 5, true)],
  ], { segs: 64 });
  const face = lathe([[[s.hub - e, D.capZ], [s.ring + 0.03, D.capZ]], [[s.ring, D.capZ - 0.03], [s.hole, D.capZ - 0.03]]], { segs: 64 });
  const ring = lathe([[[s.ring + 0.03, D.capZ], [s.ring, D.capZ - 0.03]], [[s.hole, D.capZ - 0.03], [s.hole, D.capZ - 0.14]]], { segs: 48 });
  const seconds = hand('seconds', [
    [merge([b.top, face.toNonIndexed()]), M.satin],
    [merge([b.edge, hub.toNonIndexed(), ring.toNonIndexed()]), M.polished],
    [lathe([[[s.hole + 0.02, D.capZ - 0.12], [0, D.capZ - 0.12]]], { segs: 24 }), M.ink, false],
  ]);

  const gap = glassZ(SECONDS_LEN, true) - z1;
  if (gap < 0.15) report.warnings.push(`hands: the seconds hand's tip is ${gap.toFixed(2)} under the crystal`);
  void HANDS;

  const turn = (g, degrees) => { g.rotation.z = -degrees * DEG; };
  function tick(date) {
    const sec = date.getSeconds() + date.getMilliseconds() / 1000, min = date.getMinutes() + sec / 60;
    turn(hour, (date.getHours() % 12 + min / 60) * 30);
    turn(minute, min * 6);
    turn(seconds, Math.floor(sec * BEAT + 1e-6) / BEAT * 6);
  }
  tick(new Date(2026, 10, 26, 10, 8, 30));
  return { group, tick };
}
