// The hands. Hour and minute: two bars that slope away from a black slot between them, steel to 4.8 mm and yellow from
// there, the slot filled with lume but for its last bit. The stopwatch's centre seconds with its ring, the two counters'
// black hands, and the pins they all turn on. Materials by role only (finish.js), so another version can swap them.
// Every hand is built pointing at 12 from its own pivot and turned by rotation.z = -degrees.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge, insetPoly } from '../../kit/geo.js';
import { D, DEG, polar } from './dims.js';
import { Soup, UP, SECONDS } from './dial.js';           // the seconds counter's middle is measured there, not in dims.js

// NOT IN DIMS: the centre seconds is 12.77 long (dims 13.1) and 0.15 wide at its tip (dims 0.2), read at its own height of z 7.54
const SWEEP = { length: 12.77, tip: 0.15 };
const HAND = { edge: 0.045, soft: 0.02, floor: 0.06, lume: 0.115, end: 0.045, paint: 0.012 };   // [E] heights over the hand's underside; paint: the yellow's thickness
const HUB = { collar: 0.33, rise: 0.08, hole: 0.15, pin: 0.1 };                                  // [R] on hands.png, the rise [E]

/** A bar of one section from y0 to y1. prof: closed [x, z], anticlockwise. e0, e1: how far each end is broken; fan: the broad face's normals spread. */
function bar(soup, prof, y0, y1, e0, e1, z, broad = -1) {
  const mx = prof.reduce((s, p) => s + p[0], 0) / prof.length, shrink = (e) => prof.map(([x, h]) => [x + Math.sign(mx - x) * Math.min(e, Math.abs(mx - x)), Math.max(0, h - e * 0.7)]);
  const at = ([x, h], y) => [x, y, z + h];
  prof.forEach((p, i) => {
    const j = (i + 1) % prof.length, q = prof[j], out = [q[1] - p[1], 0, p[0] - q[0]], t = Math.atan2(out[0], out[2]);
    // the broad sloping face is rounded by a few degrees, so the light falls off across it
    const ns = i === broad ? [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const n = [Math.sin(t - a * 0.07), b * 0.03, Math.cos(t - a * 0.07)], l = Math.hypot(...n); return n.map(v => v / l); }) : null;
    soup.quad(at(p, y0 + e0), at(q, y0 + e0), at(q, y1 - e1), at(p, y1 - e1), out, { ns });
    for (const [y, e, s] of [[y0, e0, 1], [y1, e1, -1]]) if (e) { const c = shrink(e); soup.quad(at(p, y + s * e), at(q, y + s * e), at(c[j], y), at(c[i], y), [out[0], -s * 0.02, out[2]]); }
  });
  for (const [y, e, s] of [[y0, e0, -1], [y1, e1, 1]]) {
    const c = e ? shrink(e) : prof; for (let i = 1; i + 1 < c.length; i++) soup.quad(at(c[0], y), at(c[i], y), at(c[i + 1], y), at(c[i + 1], y), [0, s, 0]);
  }
}
const mirrored = (prof) => prof.map(([x, z]) => [-x, z]).reverse();

/** The hour or minute hand, `length` from pivot to tip: { steel, yellow, slot, lume }. */
function bladed(length, [z, top]) {
  const steel = new Soup(), yellow = new Soup(), slot = new Soup(), lume = new Soup(), h = top - z, a = D.handSlot / 2, b = D.handW / 2;
  const section = (up) => [[a, 0], [b + up / 2, 0], [b + up / 2, HAND.edge + up], [b - HAND.soft, HAND.edge + HAND.soft + up], [a + HAND.soft, h - up / 2 + up], [a, h - HAND.soft + up]];
  for (const [soup, y0, y1, e0, e1, up] of [[steel, -D.handTail, D.handColour + 0.1, HAND.end, 0, 0], [yellow, D.handColour, length, 0, HAND.end * 0.6, HAND.paint]]) {
    const right = section(up), left = mirrored(right);
    bar(soup, right, y0, y1, e0, e1, z, 3); bar(soup, left, y0, y1, e0, e1, z, 1);
  }
  const strip = (soup, y0, y1, up) => bar(soup, [[-a - 0.01, 0.01], [a + 0.01, 0.01], [a + 0.01, up], [-a - 0.01, up]], y0, y1, 0, 0, z);
  strip(slot, -D.handTail + 0.03, length - 0.03, HAND.floor);
  strip(steel, -D.handTail + 0.01, -D.handTail + 0.05, HAND.floor + 0.02);      // a thin line of steel closes the slot at the tail [R]
  strip(lume, D.handColour, length - D.handLumeEnd, HAND.lume);
  // the disc the bars cross at the pivot
  const r = D.hubR, disc = lathe([[[r, z - 0.02], [r, z + 0.02]], [[r, z + 0.02], [r - 0.025, z + 0.045]], [[r - 0.025, z + 0.045], [0.3, z + 0.045]], [[0.3, z - 0.02], [r, z - 0.02]]], { segs: 72 });
  return { steel: merge([steel.geo(), disc.toNonIndexed()]), yellow: yellow.geo(), slot: slot.geo(), lume: lume.geo() };
}

/** A flat hand cut from sheet: an outline with holes (all anticlockwise), upright walls and a rounded upper edge b wide. */
function sheet(soup, outline, holes, [z0, z1], b) {
  const wall = (p, q, s) => {
    const n = p.length, side = p.map((v, i) => { const w = p[(i + 1) % n], l = Math.hypot(w[0] - v[0], w[1] - v[1]); return [s * (w[1] - v[1]) / l, -s * (w[0] - v[0]) / l]; });
    // round where the outline is round, crisp where it has a corner
    const near = (i, k) => { const u = side[i], v = side[(k + n) % n]; if (u[0] * v[0] + u[1] * v[1] < 0.9) return u; const x = u[0] + v[0], y = u[1] + v[1], l = Math.hypot(x, y); return [x / l, y / l]; };
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, A = near(i, i - 1), B = near(i, i + 1), tip = (v, t) => [v[0] * Math.cos(t), v[1] * Math.cos(t), Math.sin(t)], out = [...side[i], 0.01];
      soup.quad([...p[i], z0], [...p[j], z0], [...p[j], z1 - b], [...p[i], z1 - b], out, { ns: [tip(A, 0), tip(B, 0), tip(B, 0.3), tip(A, 0.3)] });
      soup.quad([...p[i], z1 - b], [...p[j], z1 - b], [...q[j], z1], [...q[i], z1], [side[i][0], side[i][1], 1], { ns: [tip(A, 0.3), tip(B, 0.3), tip(B, 1.35), tip(A, 1.35)] });
    }
  };
  const top = insetPoly(outline, b), open = holes.map(h => insetPoly(h, -b));
  wall(outline, top, 1); holes.forEach((h, i) => wall(h, open[i], -1));
  soup.face(top, z1, open);
  soup.face(outline, z0, holes, 1, true);                 // an underside, or its shadow is hollow
}
/** Points of a circle about (0, y) from angle a to b, degrees anticlockwise from 3 o'clock. */
const arc = (y, r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * DEG; return [r * Math.cos(t), y + r * Math.sin(t)]; });
const reach = (half, r) => Math.asin(half / r) / DEG;     // where a bar 2 x half wide leaves a disc of radius r, from the bar's line
/** The raised collar round a hand's hole, on a hand whose top is at z. */
const collar = (z, r = HUB.collar) => lathe([[[r, z - 0.02], [r, z + HUB.rise - 0.03], [r - 0.03, z + HUB.rise], [HUB.hole + 0.05, z + HUB.rise]], [[HUB.hole + 0.05, z + HUB.rise], [HUB.hole, z + HUB.rise - 0.05], [HUB.hole, z - 0.1]]], { segs: 48 }).toNonIndexed();

/** The stopwatch's centre seconds: a long taper, a disc at the pivot, a widening tail and a ring near its end. */
function sweep() {
  const s = new Soup(), w0 = D.sweepW[0], w1 = SWEEP.tip, R = D.sweepHub, [ry, ro, ri] = D.sweepRing, t = D.sweepTailW, up = reach(w0 / 2, R), down = reach(t * 0.47, R), ring = reach(t / 2, ro);
  const outline = [
    ...arc(0, R, 90 + up, 270 - down, 34), ...arc(-ry, ro, 90 + ring, 450 - ring, 56), ...arc(0, R, 270 + down, 450 - up, 34),
    [w1 / 2, SWEEP.length], [-w1 / 2, SWEEP.length],
  ];
  sheet(s, outline, [arc(0, HUB.hole + 0.02, 0, 352.5, 47), arc(-ry, ri, 0, 353.57, 55)], D.sweepZ, 0.045);
  return merge([s.geo(), collar(D.sweepZ[1])]);
}
/** A counter's hand: a straight bar on a thick round hub. */
function small(length) {
  const s = new Soup(), w = D.subHandW / 2, r = D.subHandHub, up = reach(w, r);
  sheet(s, [...arc(0, r, 90 + up, 450 - up, 56), [w, length], [-w, length]], [arc(0, HUB.hole + 0.02, 0, 352.5, 47)], D.subHandZ, 0.05);
  const z = D.subHandZ[0], boss = lathe([[[r - 0.12, D.dialZ - D.subDepth + 0.05], [r - 0.12, z + 0.02]]], { segs: 48 });   // the hub's tube, down to the counter
  return merge([s.geo(), collar(D.subHandZ[1], 0.31), boss.toNonIndexed()]);
}
/** A pin with a domed end: radius r from z0 up to z1. */
const pin = (x, y, r, z0, z1) => lathe([[[r, z0], [r, z1 - r * 0.6]], Array.from({ length: 7 }, (_, i) => [r * Math.cos(i * 15 * DEG), z1 - r * 0.6 + r * 0.6 * Math.sin(i * 15 * DEG)])], { segs: 28 }).translate(x, y, 0).toNonIndexed();

export async function buildHands({ F, chrono }) {
  const group = new THREE.Group(), hands = new THREE.Group(), own = [];
  hands.name = 'hands'; group.add(hands);
  const part = (name, pieces, into, at = [0, 0]) => {
    const g = new THREE.Group(); g.name = name; g.position.set(at[0], at[1], 0); into.add(g);
    for (const [role, geometry] of Object.entries(pieces)) {
      const m = new THREE.Mesh(geometry, F[role]); m.name = `${name} ${role}`; m.castShadow = m.receiveShadow = true; own.push(geometry); g.add(m);
    }
    return g;
  };
  const roles = ({ steel, ...rest }) => ({ polished: steel, ...rest });
  const minutes = polar(D.subMinutes.dist, D.subMinutes.angle), seconds = polar(SECONDS.dist, SECONDS.angle);
  const hour = part('hour', roles(bladed(D.hourL, D.hourZ)), hands), minute = part('minute', roles(bladed(D.minuteL, D.minuteZ)), hands);
  const running = part('seconds', { black: small(D.secondsL) }, hands, seconds);
  const sweepHand = part('chrono seconds', { orange: sweep() }, group), counter = part('chrono minutes', { black: small(D.minuteCounterL) }, group, minutes);

  // what stands still: the pins, the tube the centre hands sit on, and the dark in the hubs' holes
  const sub = D.subHandZ[1] + HUB.rise + 0.02, floor = (x, y, z) => { const s = new Soup(); s.face(arc(0, HUB.hole + 0.03, 0, 345, 23).map(p => [p[0] + x, p[1] + y]), z); return s.geo(); };
  const tube = lathe([[[0.42, D.dialZ - 0.02], [0.42, D.sweepZ[0] + 0.01]]], { segs: 48 }).toNonIndexed();
  part('pins', {
    polished: merge([pin(0, 0, HUB.pin, 7, D.pinTop), pin(...minutes, HUB.pin, 5.7, sub), pin(...seconds, HUB.pin, 5.7, sub), tube]),
    slot: merge([floor(0, 0, D.sweepZ[1] - 0.06), floor(...minutes, D.subHandZ[1] - 0.06), floor(...seconds, D.subHandZ[1] - 0.06)]),
  }, group);

  const turn = (o, degrees) => { o.rotation.z = -degrees * DEG; };
  const tick = (date) => {
    const s = date.getSeconds(), m = date.getMinutes() + (s + date.getMilliseconds() / 1000) / 60;
    turn(hour, (date.getHours() % 12) * 30 + m / 2); turn(minute, m * 6);
    turn(running, s * 6);                                  // a quartz movement: one jump a second
    const c = chrono.read(); turn(sweepHand, c.seconds); turn(counter, c.minutes);
  };
  return { group, tick, dispose() { for (const g of own) g.dispose(); } };
}
