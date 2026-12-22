// The 6190's three hands: an arrow for the hours, a long lance for the minutes, both of matt steel with lume let into
// them, and a thin flat bar with a widening tail for the seconds.
// Every hand is drawn pointing at 12 (+Y) and turned about Z. The group holds one child a hand and nothing else that moves.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, DEG, arc, insetPoly, lathe, merge, polyArea } from '../../kit/geo.js';
import { D, glassZ } from './dims.js';

const BEAT = 8;              // 28,800 beats an hour: eight steps of the seconds hand a second
const LUME_DOWN = 0.03;      // the lume's face lies this far under the steel round it [E]
const LUME_LAP = 0.02;       // and reaches this far into the steel, so that no gap shows
const BEVEL = 0.05;          // the polished edge round every blade [E]
const SECONDS_LEN = 13.45;   // [R] front picture, from the hands' pivot (dims.js has 13.1)

// Right-hand halves, [x, y] from tail to tip, [R] off the front picture turned upright at each hand's own angle; the minute
// hand's last 1.5 mm off the white and "tuxedo" sister watches, where no tick lies under them. The hour and minute hands
// end behind the hub in a point: the film shows it too (frames-2/f-008.jpg, f-009.jpg).
const HOUR = {
  blade: [[0, -1.7], [1.34, -0.2], [0.42, 3.72], [2.25, 3.4], [0, D.hourLen]],
  lume: [[0, 4.28], [1.5, 4], [0, 6.45]],
};
const MINUTE = {
  blade: [[0, -1.78], [0.98, 0.2], [0.745, 5], [0.525, 9], [0.385, 11.4], [0.31, 11.75], [0.22, 12.2], [0.115, 12.6],
    [0.015, D.minuteLen]],
  lume: [[0.58, 2.83], [0.27, 9.25], [0, 9.95]],
};
const SECONDS = { blade: [[0.45, -4.43], [0.22, -0.7], [0.21, 2], [0.145, SECONDS_LEN]] };
const HUB = { r: 0.69, ring: 0.27, hole: 0.135, edge: 0.05 };      // [R] the same picture
const PIPE = 0.55;           // radius of the tubes the two broad hands sit on [E]

/** A right-hand half with its mirror image: the whole outline, anticlockwise. */
const both = (half) => [...half, ...half.filter(p => p[0] > 0).reverse().map(([x, y]) => [-x, y])];

/** Flat faces, one bank for each finish; the grain runs along the hand. */
function bank() {
  const P = [];
  return {
    tri(...v) { P.push(...v.flat()); },
    quad(a, b, c, d) { P.push(...a, ...b, ...c, ...a, ...c, ...d); },
    geometry() {
      const g = new THREE.BufferGeometry(), uv = [];
      for (let i = 0; i < P.length; i += 3) uv.push(P[i + 1] / BRUSH_TILE, P[i] / BRUSH_TILE);
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.computeVertexNormals();
      return g;
    },
  };
}
/** The area inside `rim` and outside `holes` at height z, facing up or down. */
function face(to, rim, holes, z, up = true) {
  const all = [rim, ...holes].flat(), flat = (l) => l.map(p => new THREE.Vector2(...p));
  for (const t of THREE.ShapeUtils.triangulateShape(flat(rim), holes.map(flat))) {
    const [a, b, c] = t.map(i => [...all[i], z]);
    if ((polyArea([a, b, c]) > 0) === up) to.tri(a, b, c); else to.tri(a, c, b);
  }
}
/** A flat blade from z0 to z1 with bevelled edges and, if asked, a window for the lume. */
function blade(outline, window, [z0, z1]) {
  const top = bank(), edge = bank(), rim = insetPoly(outline, BEVEL), z = z1 - Math.min(BEVEL, (z1 - z0) / 2);
  outline.forEach((p, i) => {
    const j = (i + 1) % outline.length, q = outline[j];
    edge.quad([...p, z0], [...q, z0], [...q, z], [...p, z]);
    edge.quad([...p, z], [...q, z], [...rim[j], z1], [...rim[i], z1]);
  });
  (window || []).forEach((p, i) => {
    const q = window[(i + 1) % window.length];
    edge.quad([...q, z0], [...p, z0], [...p, z1], [...q, z1]);
  });
  face(top, rim, window ? [window] : [], z1);
  face(edge, outline, [], z0, false);
  return { top: top.geometry(), edge: edge.geometry() };
}

export function buildHands({ M, F, report }) {
  const group = new THREE.Group();
  group.name = 'hands';
  // The film shows the tops smooth and matt, with no grain to be seen, and paler than the bezel beside them.
  const matt = M.satin.clone();
  matt.color.copy(M.rhodium.color);
  matt.map = null;
  matt.normalScale.setScalar(0.05);
  matt.roughness = 0.5;       // wide enough that no hand mirrors only the dark between two lamps, whichever way it points
  matt.anisotropy = 0.25;
  const hand = (name, parts) => {
    const g = new THREE.Group();
    g.name = `${name} hand`;
    for (const [geometry, material, cast = true] of parts) {
      const o = new THREE.Mesh(geometry, material);
      o.castShadow = cast; o.receiveShadow = true;
      g.add(o);
    }
    group.add(g);
    return g;
  };
  /** A broad hand: steel, its tube down to `foot`, and the lume in its window. */
  const broad = (name, shape, level, foot) => {
    const window = both(shape.lume), { top, edge } = blade(both(shape.blade), window, level), lume = bank();
    face(lume, insetPoly(window, -LUME_LAP), [], level[1] - LUME_DOWN);
    const tube = lathe([[[PIPE, foot], [PIPE, level[0] + 0.02]]], { segs: 32 }).toNonIndexed();
    return hand(name, [[top, matt], [merge([edge, tube]), F.steel], [lume.geometry(), F.lumeHand, false]]);
  };
  const hour = broad('hour', HOUR, D.hourZ, D.dialZ - 0.1);
  const minute = broad('minute', MINUTE, D.minuteZ, D.hourZ[1] - 0.05);

  // The seconds hand's hub: a disc on a thinner tube, with a shallow dish round the hole that shows the dark pin.
  const { r, ring, hole, edge: e } = HUB, z0 = D.secondsZ[0] - 0.01, z1 = D.capZ;
  const side = lathe([
    [[0.3, D.minuteZ[1] - 0.05], [0.3, z0]],
    [[0.3, z0], [r - 0.02, z0]],
    [[r - 0.02, z0], [r, z0 + 0.02], [r, z1 - e], ...arc(r - e, z1 - e, e, 0, Math.PI / 2, 5, true)],
    [[ring, z1], [ring - 0.03, z1 - 0.03]],
    [[hole, z1 - 0.03], [hole, z1 - 0.14]],
  ], { segs: 64 }).toNonIndexed();
  const flat = lathe([[[r - e, z1], [ring, z1]], [[ring - 0.03, z1 - 0.03], [hole, z1 - 0.03]]], { segs: 64 }).toNonIndexed();
  const pin = lathe([[[hole + 0.02, z1 - 0.09], [0.01, z1 - 0.09]]], { segs: 24 });     // clear of the bar's top
  const bar = blade(both(SECONDS.blade), null, D.secondsZ);
  const seconds = hand('seconds', [
    [merge([bar.top, flat]), matt], [merge([bar.edge, side]), F.steel], [pin, M.ink, false],
  ]);

  const gap = glassZ(SECONDS_LEN, true) - D.secondsZ[1];
  if (gap < 0.2) report.warnings.push(`hands: the seconds hand's tip is ${gap.toFixed(2)} under the crystal`);

  const turn = (g, degrees) => { g.rotation.z = -degrees * DEG; };
  function tick(date) {
    const s = date.getSeconds() + date.getMilliseconds() / 1000, m = date.getMinutes() + s / 60;
    turn(hour, (date.getHours() % 12 + m / 60) * 30);
    turn(minute, m * 6);
    turn(seconds, Math.floor(s * BEAT + 1e-6) / BEAT * 6);
  }
  return { group, tick };
}
