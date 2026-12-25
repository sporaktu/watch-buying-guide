// The hands. Hour: a blunt bar that widens past the middle into a cut-off tail. Minute: an arrow head on a tapering bar. Both
// are flat plates, brushed along their length, with a hair-thin polished edge and lume let into windows. Seconds: a thin
// needle whose short end carries a round lume plot in a polished ring, under a turned cap with a dimple.
// Outlines are read off the maker's front picture laid flat at each hand's own height, 90 px/mm.
// The seconds hand GLIDES: a Spring Drive has no beat, so its angle follows the time without a step.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, DEG, insetPoly, lathe, merge, polyArea } from '../../kit/geo.js';
import { D, HANDS } from './dims.js';
import { PEBBLE_MM, pebbled, pebbleMap } from './pebble.js';

const EDGE = 0.045;   // [E] the polished break round a hand's edge
const SINK = 0.05;    // [E] the lume stands this far under the top: a dark hairline round it, no step to speak of
const MIN_AIR = 0.1;

const mirrored = (right) => [...right, ...right.filter(([x]) => x > 1e-6).reverse().map(([x, y]) => [-x, y])];
const ccw = (p) => (polyArea(p) < 0 ? [...p].reverse() : p);

/** Flat triangles from a list of corners; u runs along the hand, as its brushing does. */
function flat(P, tile = BRUSH_TILE) {
  const g = new THREE.BufferGeometry(), U = [];
  for (let i = 0; i < P.length; i += 3) U.push(P[i + 1] / tile, P[i] / tile);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.computeVertexNormals();
  return g;
}
/** The flat between an outline (anticlockwise) and its windows, at height z, looking up or down. */
function face(outline, windows, z, up = true) {
  const v = (p) => new THREE.Vector2(p[0], p[1]), all = [outline, ...windows].flat(), P = [];
  for (const t of THREE.ShapeUtils.triangulateShape(outline.map(v), windows.map((w) => w.map(v)))) {
    let [a, b, c] = t.map((i) => all[i]);
    if (((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) !== up) [b, c] = [c, b];
    for (const p of [a, b, c]) P.push(p[0], p[1], z);
  }
  return P;
}
/** The strip between two outlines of the same corners, a at za and b at zb; outward for an anticlockwise pair going up. */
function strip(a, za, b, zb) {
  const P = [];
  for (let i = 0; i < a.length; i++) {
    const j = (i + 1) % a.length, p = [...a[i], za], q = [...a[j], za], r = [...b[j], zb], s = [...b[i], zb];
    P.push(...p, ...q, ...r, ...p, ...r, ...s);
  }
  return P;
}

/** A hand's plate: { top (brushed), edge (polished), lume } for an outline with windows. */
function plate(outline, windows, [z0, z1]) {
  const out = ccw(outline), inner = insetPoly(out, EDGE), wins = windows.map((w) => ccw(w));
  const beds = wins.map((w) => insetPoly(w, -0.01));
  return {
    top: flat(face(inner, wins, z1)),
    edge: flat([
      ...strip(out, z0, out, z1 - EDGE), ...strip(out, z1 - EDGE, inner, z1), ...face(out, [], z0, false),
      ...wins.flatMap((w) => { const back = [...w].reverse(); return strip(back, z1 - SINK - 0.04, back, z1); }),
    ]),
    lume: windows.length ? flat(beds.flatMap((w) => face(w, [], z1 - SINK)), PEBBLE_MM) : null,
  };
}

const boss = (r, z0, z1, e = 0.05) => lathe([[[r, z0], [r, z1 - e]], [[r, z1 - e], [r - e, z1]], [[r - e, z1], [0, z1]]], { segs: 72 });

export function buildHands({ F, report }) {
  const group = new THREE.Group();
  group.name = 'hands';
  const lume = pebbled(F.lume, pebbleMap());
  const hand = (name, parts) => {
    const g = new THREE.Group();
    g.name = name;
    for (const [geo, mat, cast = true] of parts) {
      if (!geo) continue;
      const m = new THREE.Mesh(geo, mat);
      m.name = name; m.castShadow = cast; m.receiveShadow = true;
      g.add(m);
    }
    group.add(g);
    return g;
  };

  // --- hour. The bar goes on widening past the middle; the tail is cut off by two long corners [R]
  const h = HANDS.hour;
  const hp = plate(mirrored([[0.4, -h.tail], [1.62, -0.97], [h.tipW / 2, h.tip]]), [[[-0.76, 2.17], [0.76, 2.17], [0.39, 7.7], [-0.39, 7.7]]], D.hourZ);
  const hour = hand('hour', [[hp.top, F.handTop], [hp.edge, F.rhodium], [hp.lume, lume, false], [boss(0.8, D.dialZ - 0.05, D.hourZ[0] + 0.02), F.dark]]);

  // --- minute: the head, its neck and the bar are one plate with two windows [R]
  const m = HANDS.minute, base = 8.62;
  const mp = plate(
    mirrored([[0.37, -m.tail - 0.1], [1.43, -2.42], [0.57, base], [m.headW / 2 + 0.03, base], [0, m.tip]]),
    [[[-0.55, 2.15], [0.55, 2.15], [0.205, 8.52], [-0.205, 8.52]], [[-1.1, 9.02], [1.1, 9.02], [0, 11.52]]], D.minuteZ);
  const minute = hand('minute', [[mp.top, F.handTop], [mp.edge, F.rhodium], [mp.lume, lume, false], [boss(0.95, D.hourZ[1] - 0.03, D.minuteZ[0] + 0.02), F.dark]]);

  // --- seconds: needle, the short arm with its plot, the cap [R]
  const s = HANDS.seconds, [z0, z1] = D.secondsZ, w = s.w / 2, R = s.lumeR, r = 0.77, at = [0, -s.lume];
  const circle = (q, n = 72) => Array.from({ length: n }, (_, i) => [at[0] + q * Math.cos(i / n * 2 * Math.PI), at[1] + q * Math.sin(i / n * 2 * Math.PI)]);
  const needle = plate(mirrored([[w, 0], [0.075, s.tip - 0.3], [0, s.tip]]), [], D.secondsZ);
  const arm = plate(mirrored([[0.15, -s.lume + R - 0.1], [0.15, 0]]), [], [z0, z1 - 0.01]);
  // the ring round the plot: a wall, a rounded top, and the wall down to the lume
  const ring = lathe([
    [[R, z0], [R, z1 - 0.05]], [[R, z1 - 0.05], [R - 0.06, z1], [r + 0.05, z1], [r, z1 - 0.04]], [[r, z1 - 0.04], [r, z1 - 0.1]], [[0, z0], [R, z0]],
  ], { segs: 72 }).translate(at[0], at[1], 0);
  const cap = lathe([
    [[s.cap, z0 - 0.02], [s.cap, D.capTop - 0.1]], [[s.cap, D.capTop - 0.1], [s.cap - 0.14, D.capTop]],
  ], { segs: 96 });
  const crown = lathe([[[s.cap - 0.14, D.capTop], [0.13, D.capTop]], [[0.13, D.capTop], [0.05, D.capTop - 0.05], [0, D.capTop - 0.06]]], { segs: 96 });
  const flatten = (g) => (g.index ? g.toNonIndexed() : g);
  const seconds = hand('seconds', [
    [needle.top, F.handTop], [merge([needle.edge, arm.top, arm.edge, ring, cap].map(flatten)), F.rhodium], [crown, F.handTop],
    [flat(face(circle(r + 0.01), [], z1 - 0.06), PEBBLE_MM), lume, false], [boss(0.7, D.minuteZ[1] - 0.03, z0 + 0.01), F.dark],
  ]);

  const gaps = {
    'hour hand over the markers': D.hourZ[0] - (D.dialZ + 0.72), 'minute over hour': D.minuteZ[0] - D.hourZ[1],
    'seconds over minute': z0 - D.minuteZ[1], 'cap under the crystal': D.glassUnder - D.capTop, 'needle over the flange': z0 - D.flangeZ1,
  };
  if (report) for (const [what, gap] of Object.entries(gaps)) if (!(gap >= MIN_AIR - 1e-6)) report.warnings.push(`hands: ${what}: ${gap.toFixed(3)} mm, under ${MIN_AIR}`);

  return { group, tick(date) {
    const sec = date.getSeconds() + date.getMilliseconds() / 1000, min = date.getMinutes() + sec / 60, hr = (date.getHours() % 12) + min / 60;
    seconds.rotation.z = -sec * 6 * DEG;
    minute.rotation.z = -min * 6 * DEG;
    hour.rotation.z = -hr * 30 * DEG;
  } };
}
