// The hands: black syringe hour and minute hands with lume in their blades, and the thin seconds hand with a lume diamond
// near its tip and a black paddle for a tail. Each is drawn pointing at 12 (+Y) and turned about Z.
// Outlines were measured on straightened pieces of the maker's picture (research/watch3d/sinn-104.md). The time comes from
// the Date passed to tick(); nothing moves by dt, so a frozen clock needs no special case.
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, roundPoly, polyArea, merge } from '../../kit/geo.js';
import { D, HANDS } from './dims.js';

const BEAT = 8;              // 28,800 beats an hour: eight steps of the seconds hand a second [M]
const SINK = 0.05;           // the lume lies this far below the frame's top [E]
const HUB = { hour: 1.32, minute: 0.97, second: 0.6, pin: 0.16 };   // [R]
const CAP = 8.12;            // top of the seconds hand's hub [E]

const mesh = (geo, mat, name, cast = true) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = cast; m.receiveShadow = true; return m; };
const flat = list => merge(list.map(g => (g.index ? g.toNonIndexed() : g)));

/** A closed outline from its right-hand edge, tail to tip: the left edge is the mirror image. */
function mirrored(right) {
  const out = right.map(p => [...p]);
  for (let i = right.length - 1; i >= 0; i--) if (right[i][0] > 1e-6) out.push([-right[i][0], ...right[i].slice(1)]);
  return polyArea(out) < 0 ? out.reverse() : out;
}
const pathOf = pts => pts.map(p => new THREE.Vector2(p[0], p[1]));

/** A flat metal piece with softened edges, from z0 to z1, with an optional hole for lume. */
function plate(outline, hole, z0, z1, bevel = 0.03) {
  const s = new THREE.Shape(pathOf(outline));
  if (hole) s.holes.push(new THREE.Path(pathOf(hole).reverse()));
  const g = new THREE.ExtrudeGeometry(s, { depth: z1 - z0 - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, steps: 1, curveSegments: 1 });
  g.translate(0, 0, z0 + bevel);
  return g;
}
const bed = (outline, z0, z1) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pathOf(outline)), { depth: z1 - z0, bevelEnabled: false, curveSegments: 1 }); g.translate(0, 0, z0); return g; };

/** The concave shoulder from the blade's corner [x0, y0] to the needle's side [x1, y1]. */
function shoulder(x0, y0, x1, y1, n = 8) {
  const out = [];
  for (let i = 1; i < n; i++) { const u = i / n, v = 1 - u; out.push([v * v * x0 + 2 * v * u * (x1 + (x0 - x1) * 0.18) + u * u * x1, v * v * y0 + 2 * v * u * (y0 + (y1 - y0) * 0.42) + u * u * y1]); }
  return out;
}

/** An hour or minute hand. s: half widths and places along the hand. */
function syringe(F, name, s, [z0, z1], hub, hubFrom) {
  const g = new THREE.Group();
  g.name = name;
  const right = [
    [s.neck + 0.16, hub * 0.8], [s.neck, hub + 0.14], [s.neck + 0.03, s.foot - 0.32], [s.half * 0.72, s.foot - 0.1], [s.half, s.foot + 0.06],
    [s.half, s.top], ...shoulder(s.half, s.top, s.needle, s.point), [s.needle, s.point], [s.needle, s.tip],
  ];
  const f = s.frame, field = [
    [s.half - f, s.foot + f + 0.02, 0.05], [s.half - f, s.top - 0.02, 0.05], [0.0, s.top + (s.point - s.top) * 0.62, 0.05],
    [-(s.half - f), s.top - 0.02, 0.05], [-(s.half - f), s.foot + f + 0.02, 0.05],
  ];
  const hole = roundPoly(field, 0.05, 3), under = roundPoly(field.map(([x, y]) => [x * 1.03, y]), 0.05, 3);
  const ring = lathe([
    [[0.25, z0 - 0.04], [hub, z0 - 0.04]], [[hub, z0 - 0.04], [hub, z1 - 0.01]], [[hub, z1 - 0.01], [hub - 0.05, z1 + 0.03]],
    [[hub - 0.05, z1 + 0.03], [hub * 0.8, z1 + 0.03]], [[hub * 0.8, z1 + 0.03], [hub * 0.78, z1 + 0.012]], [[hub * 0.78, z1 + 0.012], [0.25, z1 + 0.012]],
  ], { segs: 96 });
  const tube = lathe([[[0.62, hubFrom], [0.62, z0]]], { segs: 48 });
  g.add(mesh(flat([plate(mirrored(right), hole, z0, z1), ring, tube]), F.black, `${name} hand`));
  g.add(mesh(bed(under, z0 + 0.01, z1 - SINK), F.lume, `${name} hand lume`, false));
  return g;
}

function secondsHand(M, F) {
  const [z0, z1] = HANDS.second.z, g = new THREE.Group();
  g.name = 'second';
  const outline = mirrored([
    [0, -HANDS.second.tail], [0.18, -4.55], [0.32, -4.05], [0.33, -3.9], [0.13, -1.3], [0.12, 0], [0.1, 0.7], [0.07, 9.0], [0.13, 9.16],
    [0.58, 9.82], [0.62, 9.95], [0.59, 10.12], [0.2, 11.32], [0.1, 11.75], [0.055, 12.2], [0.05, HANDS.second.tip],
  ]);
  const hole = roundPoly([[0, 9.34, 0.03], [0.42, 9.97, 0.05], [0, 11.25, 0.02], [-0.42, 9.97, 0.05]], 0.04, 3);
  const hub = lathe([
    [[0.2, z0 - 0.03], [HUB.second, z0 - 0.03]], [[HUB.second, z0 - 0.03], [HUB.second, z1 + 0.05]], [[HUB.second, z1 + 0.05], [HUB.second - 0.04, z1 + 0.09]],
    [[HUB.second - 0.04, z1 + 0.09], [0.36, z1 + 0.09]], [[0.36, z1 + 0.09], [0.33, CAP - 0.05]], [[0.33, CAP - 0.05], [0.28, CAP]], [[0.28, CAP], [HUB.pin, CAP]],
    [[HUB.pin, CAP], [HUB.pin, CAP - 0.1]],
  ], { segs: 72 });
  g.add(mesh(flat([plate(outline, hole, z0, z1, 0.02), hub]), F.black, 'second hand'));
  g.add(mesh(bed(hole, z0 + 0.01, z1 - 0.03), F.lume, 'second hand lume', false));
  g.add(mesh(lathe([[[HUB.pin, CAP - 0.09], [HUB.pin - 0.03, CAP - 0.05], [0, CAP - 0.03]]], { segs: 32 }), M.polished, 'centre pin', false));
  return g;
}

export async function buildHands({ M, F, report }) {
  const group = new THREE.Group();
  group.name = 'hands';
  const h = HANDS.hour, m = HANDS.minute;
  const hour = syringe(F, 'hour', { neck: 0.36, foot: 1.95, half: 0.8, frame: 0.26, top: 6.45, point: 7.2, needle: 0.12, tip: h.tip }, h.z, HUB.hour, D.dialZ - 0.05);
  const minute = syringe(F, 'minute', { neck: 0.34, foot: 1.95, half: 0.66, frame: 0.16, top: 9.25, point: 9.95, needle: 0.1, tip: m.tip }, m.z, HUB.minute, h.z[1]);
  const second = secondsHand(M, F);
  group.add(hour, minute, second);

  const air = [['hour hand over the dial', h.z[0] - 0.04 - D.dialZ - 0.045], ['minute hand over the hour hand', m.z[0] - 0.04 - h.z[1] - 0.03],
    ['seconds hand over the minute hand', HANDS.second.z[0] - 0.03 - m.z[1] - 0.03], ['hub under the crystal', D.glassUnder - CAP]];
  for (const [what, gap] of air) if (gap < 0.1) report.warnings.push(`hands: ${what}: ${gap.toFixed(3)} mm, under 0.1`);
  const shown = report.hands = { hour: 0, minute: 0, second: 0 };
  const round = v => Math.round(v * 1e4) / 1e4;
  /** The reader's local time: the hour and minute hands move smoothly, the seconds hand in eighths of a second. */
  function tick(now) {
    const s = now.getSeconds() + now.getMilliseconds() / 1000, mins = now.getMinutes() + s / 60;
    shown.hour = round(((now.getHours() % 12) + mins / 60) * 30); shown.minute = round(mins * 6); shown.second = round(Math.floor(s * BEAT + 1e-6) / BEAT * 6);
    hour.rotation.z = -shown.hour * DEG; minute.rotation.z = -shown.minute * DEG; second.rotation.z = -shown.second * DEG;
  }
  return { group, tick };
}
