// Glashütte Original SeaQ: the three centre hands. Polished blades with narrow bevels and flat white fillings: a broad
// pointed baton for the hours, a baton that ends in a separate large triangle for the minutes (two fillings with metal
// between them), and a needle with a luminous disc and a leaf-shaped counterweight for the seconds.
// Each hand is drawn pointing at 12 and turned clockwise as a whole; the group holds nothing but the three hands.

import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';
import { expand, outline, mesher, signedArea } from './dial-shapes.js';

const DEG = Math.PI / 180;
const BEAT = 8;                  // 28,800 half-swings an hour: the seconds hand steps eight times a second
const MIN_AIR = 0.05;            // least air between two parts that pass each other
const SUNK = 0.04;               // the filling lies this far under the blade's face
const LIP = 0.035;               // the bevel of the metal round a filling: the fine line seen there on the pictures

// Widths measured along each hand on three straightened front pictures. `half` is half a width; the rest are distances
// from the pivot.
const HOUR = {
  z: D.hourZ, thick: 0.2, hub: 1.05, neck: [0.6, 0.862], half: 0.88, from: 1.55, shoulder: 6.45, tip: D.hourLen,
  fill: { half: 0.52, from: 1.85, shoulder: 6.4, tip: 7.15 },
};
const MINUTE = {
  z: D.minuteZ, thick: 0.2, hub: 0.97, neck: [0.55, 0.8], half: 0.82, from: 1.6, tip: D.minuteLen,
  // NOT IN DIMS: the triangle is 3.84 wide where it is broadest, the same on three pictures
  head: { from: 10.1, half: 1.92 },
  fill: { half: 0.48, from: 2.0, shoulder: 8.75, tip: 9.5 },
  headFill: { from: 10.4, half: 1.45, tip: 12.95 },
};
const SECONDS = {
  z: D.secondsZ, thick: 0.15, hub: 0.62, half: 0.13, tipHalf: 0.1, tip: D.secondsLen,
  // NOT IN DIMS: the disc measures 1.54 over its rim (dims.js lumeDiscW is 1.6)
  disc: { r: 0.77, fill: 0.53, at: D.lumeDiscR },
  // NOT IN DIMS: the counterweight's point stands at 5.05 (dims.js secondsTail is 4.7), equal on three pictures
  leaf: { point: 5.05, half: 0.55, wide: 3.97, root: 3.42 },
};
const PIVOT = { r: 0.28, hole: 0.17, floor: D.secondsZ + 0.06 };
// Pipes under the hubs, so that no gap shows between the stacked hands from the side: [radius, bottom, top].
const PIPE = {
  hour: [0.5, D.dialZ - 0.02, D.hourZ - 0.18],
  minute: [0.45, D.hourZ - 0.02, D.minuteZ - 0.18],
  seconds: [0.3, D.minuteZ - 0.05, D.secondsZ - 0.12],
};

// ---------------------------------------------------------------- outlines
const mirror = (right) => [...right, ...right.filter((p) => p[0] > 1e-6).map(([x, y, ...r]) => [-x, y, ...r]).reverse()];

/** Points on a circle round (0, cy), from angle a to angle b in degrees, anticlockwise from +X, without the ends. */
const arcPts = (cy, r, a, b, n) => Array.from({ length: n - 1 }, (_, i) => {
  const t = (a + (b - a) * (i + 1) / n) * DEG;
  return [r * Math.cos(t), cy + r * Math.sin(t)];
});

/** The lower rim of a hub, from the left end of the neck round to the right one. */
function hubArc(r, neck, n = 40) {
  const a = Math.atan2(neck[1], neck[0]) / DEG;
  return arcPts(0, r, 180 - a, 360 + a, n);
}

function hourOutline(s) {
  const right = [[...s.neck, 0.05], [s.half, s.from, 0.15], [s.half, s.shoulder, 0.1], [0, s.tip, 0.05]];
  return [...mirror(right), ...hubArc(s.hub, s.neck)];
}

function minuteOutline(s) {
  const h = s.head;
  const right = [[...s.neck, 0.05], [s.half, s.from, 0.15], [s.half, h.from, 0.04], [h.half, h.from, 0.05], [0, s.tip, 0.05]];
  return [...mirror(right), ...hubArc(s.hub, s.neck)];
}

/** Where a bar of half width w runs into a disc: the curve from the disc's rim to the bar, on the right, above it. */
function fillet(r, w, big, n = 8) {
  const cx = w + big, cy = Math.sqrt((r + big) ** 2 - cx * cx), from = 180 + Math.atan2(cy, cx) / DEG;
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const t = (from + (180 - from) * i / n) * DEG;
    return [cx + big * Math.cos(t), cy + big * Math.sin(t)];
  });
  return { pts, angle: Math.atan2(cy, cx) / DEG };
}

function bezier(a, b, c, d, n) {
  return Array.from({ length: n }, (_, i) => {
    const t = i / n, u = 1 - t;
    return [0, 1].map((k) => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k]);
  });
}

function secondsOutline(s) {
  const { disc, leaf } = s, hub = fillet(s.hub, s.half, 0.5), eye = fillet(disc.r, 0.118, 0.12);
  const up = (pts, y) => pts.map(([x, v]) => [x, y + v]), down = (pts, y) => pts.map(([x, v]) => [x, y - v]).reverse();
  const right = [
    [0, -leaf.point, 0.03],
    ...bezier([0, -leaf.point], [0.2, -4.76], [leaf.half, -4.42], [leaf.half, -leaf.wide], 14).slice(2),
    ...bezier([leaf.half, -leaf.wide], [leaf.half, -3.58], [0.3, -3.5], [s.half, -leaf.root], 10),
    [s.half, -leaf.root, 0.03],
    ...down(hub.pts, 0), ...arcPts(0, s.hub, -hub.angle, hub.angle, 20), ...up(hub.pts, 0),
    ...down(eye.pts, disc.at), ...arcPts(disc.at, disc.r, -eye.angle, eye.angle, 30), ...up(eye.pts, disc.at),
    [s.tipHalf, s.tip, 0.09],
  ];
  return mirror(right);
}

/** The seconds hand's half width near y: leaf, hub, luminous disc, or the needle between them. */
function secondsWide(y) {
  const { hub, half, disc, leaf } = SECONDS;
  if (y < -leaf.root) return leaf.half;
  if (Math.abs(y) < hub) return hub;
  return Math.abs(y - disc.at) < disc.r + 0.05 ? disc.r : half;
}

const baton = (f) => [[-f.half, f.from, 0.05], [f.half, f.from, 0.05], [f.half, f.shoulder, 0.05], [0, f.tip, 0.04], [-f.half, f.shoulder, 0.05]];
const triangle = (f) => [[-f.half, f.from, 0.05], [f.half, f.from, 0.05], [0, f.tip, 0.05]];
const circle = (cy, r, n = 48) => Array.from({ length: n }, (_, i) => [r * Math.cos(i / n * 360 * DEG), cy + r * Math.sin(i / n * 360 * DEG)]);

// ---------------------------------------------------------------- metal
/** A flat polished face seen straight on mirrors only the dark behind the viewer, so its normals lean out to either side:
    evenly with the distance from the hand's middle line, or the triangles of the face would show. `wide(y)` is the half
    width at which the lean is full; the minute hand's triangle, which is wider, leans only a little more. The lean is
    large enough that one edge of a hand still catches a light when the watch is turned. */
function leanTops(g, tilt, wide) {
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    if (n.getZ(i) < 0.9) continue;
    const t = p.getX(i) / wide(p.getY(i)), a = Math.abs(t);
    const x = Math.sign(t) * (a < 1 ? a : 1 + (a - 1) * 0.3) * tilt, y = -0.05, l = Math.hypot(x, y, 1);
    n.setXYZ(i, x / l, y / l, 1 / l);
  }
  return g;
}

/** One blade: the metal with its fields cut in, and the white filling a little under its face. */
function blade(loop, fields, spec, bevel, tilt, wide = () => spec.half) {
  const metal = mesher(), glow = mesher(), z1 = spec.z, z0 = z1 - spec.thick;
  const edge = outline(expand(loop)), holes = fields.map((f) => outline([...f].reverse()));
  metal.sweep(edge, [[0, z0], [0, z1 - bevel], [bevel * 0.35, z1 - bevel * 0.35, true], [bevel, z1]]);
  for (const h of holes) metal.sweep(h, [[0, z1 - SUNK - 0.03], [0, z1 - LIP], [LIP, z1]]);
  metal.cap([{ at: () => edge.at(bevel) }, ...holes.map((h) => ({ at: () => h.at(LIP) }))], 0, z1);
  metal.cap([edge], 0, z0, true);
  for (const f of fields) glow.cap([outline(f)], -0.01, z1 - SUNK);
  return { metal: leanTops(metal.geometry(), tilt, wide), glow: glow.geometry(), area: signedArea(loop) };
}

const pipe = ([r, z0, z1]) => lathe([[[r, z0], [r, z1]]], { segs: 48 });

/** The ring round the pivot's hole, which stands on the seconds hand. */
function pivotRing() {
  const { r, hole, floor } = PIVOT, z0 = D.secondsZ - 0.02, z1 = D.capZ;
  return lathe([
    [[r, z0], [r, z1 - 0.05]],
    [[r, z1 - 0.05], [r - 0.015, z1 - 0.018], [r - 0.045, z1], [hole + 0.03, z1 - 0.004], [hole, z1 - 0.03]],
    [[hole, z1 - 0.03], [hole, floor - 0.02]],
  ], { segs: 48 });
}

export async function buildHands({ F, report }) {
  const group = new THREE.Group();
  group.name = 'hands';
  const warn = (text) => report.warnings.push(`hands: ${text}`);

  const mesh = (parent, geo, mat, name, cast) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name; m.castShadow = cast; m.receiveShadow = true;
    parent.add(m);
  };
  const hand = (name, part, more) => {
    const g = new THREE.Group();
    g.name = `${name} hand`;
    mesh(g, merge([part.metal, ...more]), F.hand, `${name} hand metal`, true);
    mesh(g, part.glow, F.lume, `${name} hand lume`, false);
    if (!(part.area > 0)) warn(`the ${name} hand's outline runs the wrong way round`);
    group.add(g);
    return g;
  };
  const hour = hand('hour', blade(hourOutline(HOUR), [baton(HOUR.fill)], HOUR, 0.06, 0.34), [pipe(PIPE.hour)]);
  const minute = hand('minute', blade(minuteOutline(MINUTE), [baton(MINUTE.fill), triangle(MINUTE.headFill)], MINUTE, 0.055, 0.34), [pipe(PIPE.minute)]);
  const seconds = hand('seconds', blade(secondsOutline(SECONDS), [circle(SECONDS.disc.at, SECONDS.disc.fill)], SECONDS, 0.035, 0.3, secondsWide), [pipe(PIPE.seconds), pivotRing()]);
  mesh(seconds, new THREE.CircleGeometry(PIVOT.hole + 0.02, 32).translate(0, 0, PIVOT.floor), F.shadow, 'pivot hole', false);

  const round = (v) => Math.round(v * 1e4) / 1e4;
  const under = (s) => s.z - s.thick;
  const gaps = {
    'hour hand over the markers': under(HOUR) - D.markerTop,
    'minute hand over the hour hand': under(MINUTE) - D.hourZ,
    'seconds hand over the minute hand': under(SECONDS) - D.minuteZ,
    'cap under the crystal': D.glassUnder - D.capZ,
  };
  for (const [what, gap] of Object.entries(gaps)) if (gap < MIN_AIR) warn(`${what}: ${round(gap)} mm of air, under ${MIN_AIR}`);
  let triangles = 0, drawCalls = 0;
  group.traverse((o) => { if (o.isMesh) { drawCalls++; triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
  if (triangles > 20000) warn(`${triangles} triangles, over the budget of 20000`);
  // How far each hand really reaches, from its mesh: the tips are what the time is read from.
  const reach = {};
  for (const [name, g, want] of [['hour', hour, D.hourLen], ['minute', minute, D.minuteLen], ['seconds', seconds, D.secondsLen]]) {
    g.children[0].geometry.computeBoundingBox();
    reach[name] = round(g.children[0].geometry.boundingBox.max.y);
    if (Math.abs(reach[name] - want) > 0.12) warn(`the ${name} hand reaches ${reach[name]}, not ${want}`);
  }
  const shown = { hour: 0, minute: 0, seconds: 0, reach, triangles, drawCalls, gaps: Object.fromEntries(Object.entries(gaps).map(([k, v]) => [k, round(v)])) };
  report.hands = shown;

  const turn = (g, degrees) => { g.rotation.z = -degrees * DEG; };
  /** Local time from the date alone; when the page is frozen the date stands still, and so do the hands. */
  function tick(now) {
    const s = now.getSeconds() + now.getMilliseconds() / 1000, m = now.getMinutes() + s / 60, h = (now.getHours() % 12) + m / 60;
    shown.hour = round(h * 30); shown.minute = round(m * 6); shown.seconds = round(Math.floor(s * BEAT + 1e-6) / BEAT * 6);
    turn(hour, shown.hour); turn(minute, shown.minute); turn(seconds, shown.seconds);
  }
  return { group, tick };
}
