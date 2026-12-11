// The hands: blue leaf hour and minute hands with a ridge down the middle, the fine centre chronograph seconds
// needle, the two small sub-dial needles on their posts, and the stack of hubs at the centre under a steel pin.
// Every hand is drawn pointing at 12 (+Y) and turned about Z; heights and lengths come from dims.js.
// The time comes from the Date passed to tick(); only the chronograph counts dt, and only when the watch is not frozen.
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, bevelPlate, merge } from '../../kit/geo.js';
import { D, glassInner } from './dims.js';

const BEAT = 8;          // the movement's steps a second (28,800 an hour)
const FLYBACK = 0.22;    // seconds a reset hand takes to get home
const LEAF_THICK = 0.2;  // hour and minute hands, underside to ridge
const NEEDLE_THICK = 0.12;
const SUB_THICK = 0.1;

// Full width of the leaf hands by distance from the centre, measured on the front picture.
const HOUR_WIDTHS = [[0.9, 0.42], [1.5, 0.42], [2, 0.45], [3, 0.6], [4, 0.78], [5, 0.89], [6, 0.95], [6.5, 0.96],
  [7.5, 0.92], [8.5, 0.76], [9.5, 0.57], [10.5, 0.36], [11.3, 0.15], [D.hourLen, 0]];
const MINUTE_WIDTHS = [[0.7, 0.52], [1.5, 0.52], [2, 0.54], [3, 0.62], [4, 0.68], [5.5, 0.74], [7.5, 0.79], [9, 0.76],
  [10, 0.7], [11, 0.59], [12.5, 0.41], [14.5, 0.19], [D.minuteLen, 0]];

const mesh = (geo, mat, name) => {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = true; m.receiveShadow = true;
  return m;
};

/** A closed outline from its right-hand edge, listed from the tail to the tip: the left edge is the mirror image. */
function mirrored(right) {
  const out = right.map(p => [p[0], p[1]]);
  for (let i = right.length - 1; i >= 0; i--) if (right[i][0] > 1e-6) out.push([-right[i][0], right[i][1]]);
  return out;
}

/** Turned parts (discs, pins, posts) from runs of [r, z], centred on (0, y), ready to merge with plates. */
function turned(runs, { segs = 64, y = 0 } = {}) {
  const g = lathe(runs, { segs });
  if (y) g.translate(0, y, 0);
  return g.index ? g.toNonIndexed() : g;
}

/** A disc with a chamfered top edge, from z0 to z1. */
const disc = (r, z0, z1, { chamfer = 0.04, segs = 64, y = 0 } = {}) => turned([
  [[r, z0], [r, z1 - chamfer]],
  [[r, z1 - chamfer], [r - chamfer, z1]],
  [[r - chamfer, z1], [0, z1]],
], { segs, y });

/** A smooth curve through a table of [x, value] pairs (a cubic through each pair of neighbours, no overshoot). */
function curve(table) {
  const n = table.length;
  const slope = table.map((p, i) => {
    if (i === 0 || i === n - 1) return 0;
    const a = (p[1] - table[i - 1][1]) / (p[0] - table[i - 1][0]), b = (table[i + 1][1] - p[1]) / (table[i + 1][0] - p[0]);
    return a * b <= 0 ? 0 : 2 * a * b / (a + b);
  });
  // the last stretch runs straight into the point
  slope[n - 1] = (table[n - 1][1] - table[n - 2][1]) / (table[n - 1][0] - table[n - 2][0]);
  return (x) => {
    let i = 0;
    while (i < n - 2 && x > table[i + 1][0]) i++;
    const [x0, v0] = table[i], [x1, v1] = table[i + 1], h = x1 - x0, t = Math.min(1, Math.max(0, (x - x0) / h));
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * v0 + (t3 - 2 * t2 + t) * h * slope[i] + (-2 * t3 + 3 * t2) * v1 + (t3 - t2) * h * slope[i + 1];
  };
}

/**
 * The blade of a leaf hand, from the first distance in its table of widths to its point. The top is two flat planes
 * that meet in a ridge down the middle and fall away to each edge by `fall` per mm, so each half catches the light
 * as one facet; a narrow chamfer joins them to upright sides whose normals follow the outline.
 */
function leaf(widths, zUnder, zRidge, fall) {
  const half = curve(widths.map(([y, w]) => [y, w / 2]));
  const y0 = widths[0][0], y1 = widths[widths.length - 1][0];
  const count = Math.ceil((y1 - y0) / 0.08);
  const P = [], N = [];
  const roof = 1 / Math.hypot(fall, 1);
  const stations = [];
  for (let i = 0; i <= count; i++) {
    const y = y0 + (y1 - y0) * i / count, w = Math.max(0, half(y));
    const dw = (half(Math.min(y1, y + 0.01)) - half(Math.max(y0, y - 0.01))) / 0.02, l = Math.hypot(1, dw);
    const c = Math.min(0.025, w * 0.3);
    stations.push({ y, w, c, zEdge: zRidge - fall * (w - c), out: [1 / l, -dw / l] });
  }
  // A four-sided face a-b-c-d with a normal at each corner, wound so that it faces the way its normals point.
  const quad = (pts, nors) => {
    const [a, b, c] = pts;
    const gx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
    const gy = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    const gz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const order = gx * nors[0][0] + gy * nors[0][1] + gz * nors[0][2] >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    for (const k of order) { P.push(...pts[k]); N.push(...nors[k]); }
  };
  for (let i = 0; i < count; i++) {
    const s = stations[i], t = stations[i + 1];
    for (const side of [1, -1]) {
      const at = (q, x, z) => [side * x, q.y, z];
      const wall = (q) => [side * q.out[0], q.out[1], 0];
      const edge = (q) => [side * q.out[0] * 0.707, q.out[1] * 0.707, 0.707];
      const top = [side * fall * roof, 0, roof], down = [0, 0, -1];
      quad([at(s, 0, zUnder), at(s, s.w, zUnder), at(t, t.w, zUnder), at(t, 0, zUnder)], [down, down, down, down]);
      quad([at(s, s.w, zUnder), at(s, s.w, s.zEdge - s.c), at(t, t.w, t.zEdge - t.c), at(t, t.w, zUnder)], [wall(s), wall(s), wall(t), wall(t)]);
      quad([at(s, s.w, s.zEdge - s.c), at(s, s.w - s.c, s.zEdge), at(t, t.w - t.c, t.zEdge), at(t, t.w, t.zEdge - t.c)], [edge(s), edge(s), edge(t), edge(t)]);
      quad([at(s, s.w - s.c, s.zEdge), at(s, 0, zRidge), at(t, 0, zRidge), at(t, t.w - t.c, t.zEdge)], [top, top, top, top]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2));
  return g;
}

/** A leaf hand: its blade and the flat round eye it grows from. */
function leafHand(F, name, widths, top, eyeR) {
  const g = new THREE.Group();
  g.name = name;
  const under = top - LEAF_THICK;
  g.add(mesh(merge([leaf(widths, under, top, name === 'hour hand' ? 0.22 : 0.25), disc(eyeR, under - 0.03, top + 0.02, { segs: 96 })]), F.blue, name));
  return g;
}

function chronoHand(F) {
  const g = new THREE.Group();
  g.name = 'chronograph seconds hand';
  const z1 = D.chronoZ, z0 = z1 - NEEDLE_THICK, tail = D.chronoTail;
  // A needle 0.2 wide at the hub thinning to 0.13; the tail 0.23 wide, widening to 0.37 over its last 1.3.
  const needle = mirrored([[0.185, -tail], [0.185, -tail + 0.25], [0.115, -tail + 1.3], [0.115, -0.3], [0.1, 0.5], [0.065, D.chronoLen - 0.08], [0.03, D.chronoLen]]);
  g.add(mesh(merge([
    bevelPlate(needle, z0, z1, 0.025, { drop: 0.025, under: true }),
    disc(0.63, z0 - 0.02, z1 + 0.02, { chamfer: 0.035 }),
  ]), F.blue, 'chronograph seconds hand'));
  return g;
}

/** A sub-dial hand about its own centre: needle and square tail, its hub, the steel pin, and the post it stands on. */
function subHand(M, F, name) {
  const g = new THREE.Group();
  g.name = name;
  const z1 = D.subHandZ, z0 = z1 - SUB_THICK, floor = D.dialZ - D.subDrop;
  const needle = mirrored([[0.22, -D.subHandTail], [0.22, 0], [0.21, 0.5], [0.08, 3.2], [0.02, D.subHandLen]]);
  g.add(mesh(merge([
    bevelPlate(needle, z0, z1, 0.025, { drop: 0.025, under: true }),
    disc(0.575, z0 - 0.02, z1 + 0.05, { chamfer: 0.035 }),
  ]), F.blue, name));
  g.add(mesh(merge([
    turned([[[0.2, floor - 0.03], [0.2, z0]]], { segs: 32 }),
    turned([[[0.16, z1], [0.16, D.subCapZ - 0.03]], [[0.16, D.subCapZ - 0.03], [0.13, D.subCapZ - 0.006], [0.07, D.subCapZ], [0, D.subCapZ]]], { segs: 32 }),
  ]), M.polished, name + ' pin'));
  return g;
}

export async function buildHands({ M, F, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'hands';

  const hour = leafHand(F, 'hour hand', HOUR_WIDTHS, D.hourZ, 1.45);
  const minute = leafHand(F, 'minute hand', MINUTE_WIDTHS, D.minuteZ, 1.1);
  const seconds = chronoHand(F);
  const counter = subHand(M, F, '30-minute counter hand');
  const small = subHand(M, F, 'small seconds hand');
  counter.position.y = D.subY;
  small.position.y = -D.subY;
  group.add(hour, minute, seconds, counter, small);

  // The arbor the centre hands ride on, and the steel pin that tops the stack.
  const pinZ = D.chronoZ + 0.02;
  group.add(mesh(turned([[[0.6, D.dialZ - 0.05], [0.6, D.chronoZ - NEEDLE_THICK]]], { segs: 48 }), F.blue, 'centre arbor'));
  group.add(mesh(turned([
    [[0.385, pinZ - 0.02], [0.385, D.capZ - 0.07]],
    [[0.385, D.capZ - 0.07], [0.34, D.capZ - 0.02], [0.2, D.capZ], [0, D.capZ]],
  ], { segs: 64 }), M.polished, 'centre pin'));

  // The stack, bottom to top: nothing may touch what is under it, the numerals, the sub-dial pins or the crystal.
  const warn = (ok, line) => { if (!ok) report.warnings.push('hands: ' + line); };
  const hourUnder = D.hourZ - LEAF_THICK - 0.03, minuteUnder = D.minuteZ - LEAF_THICK - 0.03, chronoUnder = D.chronoZ - NEEDLE_THICK - 0.02;
  warn(hourUnder - D.numeralTop >= 0.1, 'the hour hand is under 0.1 above the numerals');
  warn(hourUnder - D.subCapZ >= 0.08, 'the hour hand is under 0.08 above the sub-dial pins');
  warn(minuteUnder - (D.hourZ + 0.02) >= 0.08, 'the minute hand is under 0.08 above the hour hand');
  warn(chronoUnder - (D.minuteZ + 0.02) >= 0.08, 'the chronograph hand is under 0.08 above the minute hand');
  warn(D.capZ > D.chronoZ + 0.1, 'the centre pin does not stand over the chronograph hand');
  warn(glassInner(0) - D.capZ >= 0.3, 'the centre pin is under 0.3 from the crystal');
  warn(glassInner(D.chronoLen) - D.chronoZ >= 0.2, 'the chronograph hand\'s tip is under 0.2 from the crystal');
  warn(glassInner(D.minuteLen) - D.minuteZ >= 0.2, 'the minute hand\'s tip is under 0.2 from the crystal');
  warn(D.subHandLen < D.subFloorR - 0.3, 'the sub-dial hands reach the wall of their sub-dial');
  warn(D.subHandZ - SUB_THICK - 0.02 > D.dialZ - D.subDrop + 0.1, 'the sub-dial hands touch their floor');

  // The chronograph: at rest at zero until started. `back` is a fly-back in flight after a reset.
  const chrono = {
    running: false,
    elapsed: 0,
    back: null,
    toggle() { this.running = !this.running; this.back = null; },
    reset() {
      if (this.running) return false;
      if (!frozen && !this.back && this.elapsed > 0) this.back = { from: this.elapsed, t: 0 };
      this.elapsed = 0;
      return true;
    },
  };

  const step = (s) => Math.floor(s * BEAT + 1e-6) / BEAT;
  // Degrees shown by the centre seconds hand (in beats) and the 30-minute counter (creeping) for an elapsed time.
  const reading = (elapsed) => ({ seconds: (step(elapsed) % 60) * 6, counter: ((elapsed / 60) % 30) * 12 });
  const shown = { hour: 0, minute: 0, small: 0, chrono: 0, counter: 0 };
  const turn = (hand, degrees) => { hand.rotation.z = -degrees * DEG; };

  function tick(date, dt) {
    const pace = !frozen && Number.isFinite(dt) && dt > 0 ? dt : 0;
    const s = date.getSeconds() + date.getMilliseconds() / 1000;
    const m = date.getMinutes() + s / 60;
    shown.hour = ((date.getHours() % 12) + m / 60) * 30;
    shown.minute = m * 6;
    shown.small = step(s) * 6;

    if (chrono.running) chrono.elapsed += pace;
    const now = reading(chrono.elapsed);
    shown.chrono = now.seconds;
    shown.counter = now.counter;
    if (chrono.back) {
      // Flying home: each hand eases back to zero the short way round.
      const back = chrono.back;
      back.t = Math.min(1, back.t + pace / FLYBACK);
      const left = Math.pow(1 - back.t, 3), from = reading(back.from);
      const home = (degrees) => (degrees > 180 ? degrees - 360 : degrees) * left;
      shown.chrono = home(from.seconds);
      shown.counter = home(from.counter);
      if (back.t >= 1) chrono.back = null;
    }

    turn(hour, shown.hour);
    turn(minute, shown.minute);
    turn(small, shown.small);
    turn(seconds, shown.chrono);
    turn(counter, shown.counter);
  }

  let triangles = 0;
  group.traverse((o) => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  report.hands = { shown, triangles };
  return { group, tick, chrono };
}
