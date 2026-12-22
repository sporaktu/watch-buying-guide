// The hands: hour and minute (long leaves on round feet), the two small ones, and the cap with its steel pin on top of the stack.
// Every hand is drawn pointing at 12 (+Y) and turned about Z. Widths were read across each hand on the maker's front of IW501702
// (81.75 px a mm, every 0.25 mm along it) and the two edges averaged; the shapes of the feet come from SJX's macro of IW501705.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, gridGeo, lathe, arc, merge, xform } from '../../kit/geo.js';
import { D } from './dims.js';
import { coat } from './applied.js';

const BEAT = 8;            // 28,800 an hour: eight steps of the small seconds a second
const TILE = 9;            // uv in mm / 9, as the kit's steel wants it
const ARCH = 0.34;         // a leaf's middle stands this much of its half-width over its edges, so its flanks lean 34 degrees all the way
                           // down and one light runs from the foot to the tip
const WALL = 0.07;         // its upright edge
const EDGE = 0.022;        // the radius between the two

// Half the width by the distance from the centre.
const HOUR = [[1.2, 0.225], [1.75, 0.235], [2, 0.25], [2.5, 0.31], [3, 0.36], [3.5, 0.4], [4, 0.445], [4.5, 0.485], [5, 0.5], [5.5, 0.505], [6, 0.505], [6.5, 0.493], [7, 0.4775],
  [7.5, 0.455], [8, 0.4275], [8.5, 0.395], [9, 0.36], [9.5, 0.33], [10, 0.302], [10.5, 0.272], [11, 0.235], [11.5, 0.1875], [12, 0.1375], [12.3, 0.105], [12.5, 0.085], [12.65, 0.068]];
const MINUTE = [[1.05, 0.275], [1.75, 0.29], [2.5, 0.32], [3.5, 0.358], [4.5, 0.392], [5.5, 0.415], [6.5, 0.425], [7.5, 0.42], [8.5, 0.4125], [9.5, 0.3925], [10.5, 0.365], [11.5, 0.33],
  [12.5, 0.295], [13.5, 0.26], [14.5, 0.225], [15.5, 0.19], [16, 0.17], [16.5, 0.145], [17, 0.1175], [17.5, 0.095]];
// NOT IN DIMS: the small hands, read the same way: the needle ends 5.68 from its axis (seconds) and 5.64 (power reserve), the tail 2.27.
const SMALL = {
  needle: [[0.4, 0.187], [1.1, 0.178], [1.9, 0.16], [2.7, 0.14], [3.5, 0.118], [4.3, 0.096], [4.9, 0.08], [5.5, 0.063]],
  tail: [[0.4, 0.215], [0.9, 0.22], [1.5, 0.231], [2.1, 0.243], [2.2, 0.244]],
  tip: 5.66, tailEnd: 2.27,
  bossR: 0.6,              // the round boss is 1.2 across
  pinR: 0.225,             // and its pin 0.45, with a dimple 0.16 across
};
// NOT IN DIMS: the power reserve hand of a full watch. On both of the maker's fronts it lies 29.25 degrees right of 12 (its own axis fitted
// through 200 widths), just off the end of the scale's seventh field, not 26.5.
const FULL = 29.25;
// NOT IN DIMS: the hub's rings, read along eight radii of the maker's picture.
const HUB = {
  capR: 1.08, pinR: 0.445,   // the cap over the stack, and the steel pin in it
  minuteR: 1.27,             // the ledge the minute hand springs from
  hourR: 1.42, coveR: 1.52,  // the hour hand's ledge, and where its hollow meets the sloped rim that runs out to D.hubR
};

/** Smooth interpolation through a table of [y, value]. */
function along(table) {
  const n = table.length, y = table.map((p) => p[0]), v = table.map((p) => p[1]);
  const m = v.map((_, i) => { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); return (v[b] - v[a]) / (y[b] - y[a]); });
  return (s) => {
    let i = 0; while (i < n - 2 && y[i + 1] < s) i++;
    const h = y[i + 1] - y[i], t = Math.min(1, Math.max(0, (s - y[i]) / h)), t2 = t * t, t3 = t2 * t;
    return v[i] * (2 * t3 - 3 * t2 + 1) + h * m[i] * (t3 - 2 * t2 + t) + v[i + 1] * (3 * t2 - 2 * t3) + h * m[i + 1] * (t3 - t2);
  };
}

/** Stations along a hand: even steps, then the rounded end, close together. half(y) falls to nothing at `end`. */
function stations(half, y0, end, step, round) {
  const out = [], y1 = end - round, n = Math.max(2, Math.ceil((y1 - y0) / step)), w1 = half(y1);
  for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n; out.push([y, half(y)]); }
  for (let k = 1; k <= 5; k++) { const a = Math.PI / 2 * k / 5; out.push([y1 + round * Math.sin(a), Math.max(0.0015, w1 * Math.cos(a))]); }
  return out;
}

/**
 * A leaf lying on z0: an upright edge, a small radius and a domed top, with true curved normals; and a flat underside, which the shadow is
 * cast from. sign -1 draws it towards 6 o'clock.
 */
function leaf(rows, z0, { sign = 1, arch = ARCH, wall = WALL, edge = EDGE } = {}) {
  const lean = Math.atan(2 * arch), across = [];
  // the section from the left edge to the middle: [share of the half-width, mm in from the edge, share of the arch, mm up]
  for (const h of [0, wall - edge]) across.push([-1, 0, 0, h]);
  for (let k = 1; k <= 3; k++) { const a = (Math.PI / 2 - lean) * k / 3; across.push([-1, edge * (1 - Math.cos(a)), 0, wall - edge + edge * Math.sin(a)]); }
  const rise = wall - edge + edge * Math.sin(Math.PI / 2 - lean);
  for (const u of [-0.8, -0.6, -0.4, -0.2, 0]) across.push([u, 0, 1 - u * u, rise]);
  const right = across.slice(0, -1).reverse().map(([u, i, a, h]) => [-u, i, a, h, 1]);
  const line = [...across.map((p) => [...p, 0]), ...right], n = line.length;
  const pos = (i, j, out) => {
    const [y, w] = rows[i], [u, d, a, h, r] = line[j], k = Math.min(1, w / 0.06), x = u * w + (r ? -d : d) * k;
    out[0] = x * sign; out[1] = y * sign; out[2] = z0 + (a ? h + arch * w * a : h);
  };
  const uv = (i, j, out) => { const [y, w] = rows[i]; out[0] = y / TILE; out[1] = line[j][0] * w / TILE; };
  const top = gridGeo(rows.length, n, pos, uv, { flip: true });
  const under = gridGeo(rows.length, 2, (i, j, out) => { out[0] = (j ? 1 : -1) * rows[i][1] * sign; out[1] = rows[i][0] * sign; out[2] = z0; }, uvFlat(rows), {});
  const [y, w] = rows[rows.length - 1];
  return w > 0.01 ? [top, under, endWall(line.map((_, j) => { const o = []; pos(rows.length - 1, j, o); return o; }), y * sign, z0, sign)] : [top, under];
}
/** The upright end of a hand that stops square: a fan from the middle of its foot over its section. */
function endWall(edge, y, z0, sign) {
  const P = [0, y, z0], N = [0, sign, 0], U = [0, 0], I = [];
  for (const [x, , z] of edge) { P.push(x, y, z); N.push(0, sign, 0); U.push(x / TILE, (z - z0) / TILE); }
  for (let i = 1; i < edge.length; i++) I.push(0, i, i + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}
const uvFlat = (rows) => (i, j, out) => { out[0] = rows[i][0] / TILE; out[1] = (j ? 1 : -1) * rows[i][1] / TILE; };

const mesh = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = true; return m; };
const named = (name, x = 0) => { const g = new THREE.Group(); g.name = name; g.position.x = x; return g; };
/** A rounded outer corner from the wall r up to the face z, for a turned part. */
const shoulder = (r, z, e, n = 5) => arc(r - e, z - e, e, 0, Math.PI / 2, n);

function hourHand(metal) {
  const g = named('hour'), half = along(HOUR), z0 = D.hourZ - ARCH * 0.505 - WALL, s = 96;
  const ledge = D.hourZ - 0.03, rim = z0 + 0.03, foot = rim - 0.13;
  // the hollow is a quarter of an oval that meets both neighbours, so no light comes through the foot
  const hollow = [0, 1, 2, 3, 4, 5, 6].map((k) => { const a = Math.PI / 12 * k, top = ledge - 0.045; return [HUB.coveR - (HUB.coveR - HUB.hourR) * Math.sin(a), top - (top - rim - 0.004) * Math.cos(a)]; });
  // The round foot, from the dial's side up: a pipe, the rim's wall, its slope, a hollow, and the ledge the hand springs from.
  const hub = lathe([
    [[0.85, D.dialZ - 0.05], [0.85, foot]],
    [[0.85, foot], [D.hubR - 0.02, foot]],
    [[D.hubR - 0.02, foot], [D.hubR, foot + 0.02], [D.hubR, foot + 0.035], ...arc(D.hubR - 0.02, foot + 0.035, 0.02, 0, 1.05, 3, true)],
    [[D.hubR - 0.011, foot + 0.053], [HUB.coveR + 0.02, rim]],
    [[HUB.coveR + 0.02, rim], [HUB.coveR, rim + 0.004]],
    hollow,
    shoulder(HUB.hourR, ledge, 0.045),
    [[HUB.hourR - 0.045, ledge], [0.9, ledge + 0.004]],
  ], { segs: s });
  g.add(mesh(merge([...leaf(stations(half, 1.2, D.hourLen, 0.2, 0.06), z0), hub]), metal, 'hour'));
  return g;
}

function minuteHand(metal) {
  const g = named('minute'), half = along(MINUTE), z0 = D.minuteZ - ARCH * 0.425 - WALL, s = 96, ledge = D.minuteZ - 0.035;
  const hub = lathe([
    [[0.98, D.hourZ - 0.06], [0.98, z0 - 0.05]],
    [[0.98, z0 - 0.05], [HUB.minuteR - 0.03, z0 - 0.05]],
    [...arc(HUB.minuteR - 0.03, z0 - 0.02, 0.03, -Math.PI / 2, 0, 3), ...shoulder(HUB.minuteR, ledge, 0.05)],
    [[HUB.minuteR - 0.05, ledge], [0.9, ledge + 0.004]],
  ], { segs: s });
  g.add(mesh(merge([...leaf(stations(half, 1.05, D.minuteLen, 0.25, 0.07), z0), hub]), metal, 'minute'));
  return g;
}

function smallHand(name, x, metal, pinMetal) {
  const g = named(name, x), S = SMALL, z0 = D.subHandZ - ARCH * 0.187 - WALL - 0.02, top = D.subHandZ + 0.03, arch = ARCH;
  const boss = lathe([
    [[0.3, D.dialZ - D.subDrop - 0.05], [0.3, z0 - 0.03]],
    [[0.3, z0 - 0.03], [S.bossR - 0.02, z0 - 0.03]],
    [[S.bossR - 0.02, z0 - 0.03], [S.bossR, z0 - 0.01], ...shoulder(S.bossR, top, 0.035)],
    [[S.bossR - 0.035, top], [S.bossR * 0.7, top + 0.006], [0.2, top + 0.01]],
  ], { segs: 56 });
  const body = [boss, ...leaf(stations(along(S.needle), 0.4, S.tip, 0.35, 0.05), z0, { arch, edge: 0.016 }), ...leaf(stations(along(S.tail), 0.4, S.tailEnd, 0.3, 0.06).map(squared(S)), z0, { arch: 0.26, sign: -1 })];
  g.add(mesh(merge(body), metal, name));
  // the arbor's end: a small polished dome with a dimple
  const h = D.subCapZ, r = S.pinR;
  const pin = lathe([
    [[r, top - 0.03], [r, top + 0.03], ...arc(r - 0.075, h - 0.075, 0.075, 0.12, Math.PI / 2, 6)],
    [...arc(r - 0.075, h - 0.03, 0.03, Math.PI / 2, Math.PI, 4), [0.085, h - 0.065], [0.04, h - 0.085], [0, h - 0.09]],
  ], { segs: 36 });
  g.add(mesh(pin, pinMetal, `${name} pin`));
  return g;
}
// The tail ends square, with rounded corners, not in a half circle.
const squared = (S) => ([y, w]) => {
  const w1 = 0.244, c = 0.05, d = y - (S.tailEnd - c);
  return d <= 0 ? [y, w] : [y, Math.max(0.0015, d >= c - 1e-6 ? w1 - c : w1 - c + Math.sqrt(Math.max(0, c * c - d * d)))];
};

function cap(metal, M) {
  const g = named('cap'), z = D.capZ - 0.075, s = 96;
  const body = lathe([
    [[HUB.capR - 0.05, D.minuteZ - 0.06], [HUB.capR, D.minuteZ - 0.02], ...shoulder(HUB.capR, z, 0.045)],
    [[HUB.capR - 0.045, z], [0.8, z + 0.008], [HUB.pinR + 0.03, z + 0.012]],
    [[HUB.pinR + 0.03, z + 0.012], [HUB.pinR + 0.01, z + 0.004], [HUB.pinR, z - 0.03]],
  ], { segs: s });
  g.add(mesh(body, metal, 'cap'));
  // the steel pin: polished, a low dome
  const r = HUB.pinR, dome = [];
  for (let k = 0; k <= 10; k++) { const u = 1 - k / 10; dome.push([r * u, D.capZ - 0.062 * u * u - 0.02 * u ** 8]); }
  g.add(mesh(lathe([[[r, z - 0.03], [r, dome[0][1]]], dome], { segs: 64 }), M.polished, 'cap pin'));
  return g;
}

export async function buildHands({ M, F, model, report }) {
  const group = new THREE.Group();
  group.name = 'hands';
  const metal = coat(F, model), gold = model.hands === 'gold';
  const hour = hourHand(metal), minute = minuteHand(metal);
  const seconds = smallHand('small seconds', -D.subX, metal, gold ? metal : M.polished);
  const reserve = smallHand('power reserve', D.subX, metal, gold ? metal : M.polished);
  group.add(hour, minute, seconds, reserve, cap(metal, M));

  const warn = (t) => report.warnings.push(`hands: ${t}`), box = new THREE.Box3();
  const high = (o) => box.setFromObject(o).max;
  if (Math.abs(high(hour).z - D.hourZ) > 0.03) warn(`the hour hand's top is at ${box.max.z.toFixed(3)}, not ${D.hourZ}`);
  if (Math.abs(box.max.y - D.hourLen) > 0.01) warn(`the hour hand ends at ${box.max.y.toFixed(3)}, not ${D.hourLen}`);
  if (Math.abs(high(minute).z - D.minuteZ) > 0.03) warn(`the minute hand's top is at ${box.max.z.toFixed(3)}, not ${D.minuteZ}`);
  if (Math.abs(box.max.y - D.minuteLen) > 0.01) warn(`the minute hand ends at ${box.max.y.toFixed(3)}, not ${D.minuteLen}`);
  if (high(seconds).z > D.subCapZ + 1e-3) warn(`a small hand stands ${box.max.z.toFixed(3)} high`);
  if (high(group).z > D.capZ + 1e-3) warn(`the cap stands ${box.max.z.toFixed(3)} high, not ${D.capZ}`);

  const turn = (hand, degrees) => { hand.rotation.z = -degrees * DEG; };
  turn(reserve, FULL);
  /** All of it is read from the time given, so a pinned time stands still. */
  function tick(now) {
    const s = now.getSeconds() + now.getMilliseconds() / 1000, m = now.getMinutes() + s / 60, h = (now.getHours() % 12) + m / 60;
    turn(hour, h * 30); turn(minute, m * 6); turn(seconds, Math.floor(s * BEAT + 1e-6) / BEAT * 6);
  }
  return { group, tick };
}
