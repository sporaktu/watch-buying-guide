// The hands: hour and minute swords with their lume panels, the small seconds at 6, and the date hand with its red arrow.
// Every hand is drawn pointing at 12 (+Y) and turned about Z; heights come from dims.js (each is the hand's underside).
// Outlines were read on the maker's picture with each hand turned upright, at the hand's own height. The time comes from the
// Date handed to tick(); nothing here moves by dt.
// Shortcuts: the hub, blade and slot of a sword are one plate with a flat-bottomed slot; the tubes under the hubs are plain.
import * as THREE from '../../vendor/three.module.js';
import { DEG, arc, lathe, merge, xform } from '../../kit/geo.js';
import { D, dialAt, dateAngle, glassInner } from './dims.js';
import { plate, soften, trace } from './dial.js';

const BEAT = 8;                                 // steps of the small seconds a second: 28,800 an hour
// The date hand crosses the small seconds from the 13th to the 19th, so it stands 0.13 over it. Its top reads about 0.65 above
// the dial on the maker's picture; here it is 0.56, as high as the hour hand's hub lets it with 0.1 of air.
const STUB = 0.12;                              // [R] the red reaches this far down the needle below the arrow
const EASE = 0.045, SLOT = 0.09, LUME_DOWN = 0.03;      // [E] rounded top edges; the slot's depth; lume below the hand's top
const NECK_R = [1.36, 1.86];                    // [R] the blade is narrowest just outside the hub, and full width from here
const DOME = 0.14;                              // [E] sideways slope of the top at a blade's edge: it runs from white to light grey

const mesh = (geo, mat, name, cast = true) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = cast; m.receiveShadow = true; return m; };
const mirrored = (right) => [...right, ...right.filter(p => p[0] > 1e-6).reverse().map(([x, y]) => [-x, y])];
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A turned disc z0 to z1 with a rounded top edge, on a tube down to tubeZ; hole: an open middle down to z0. */
function disc(r, z0, z1, { c = 0.04, tubeR = 0, tubeZ = z0, hole = 0, segs = 72 } = {}) {
  const runs = [[[tubeR, z0], [r, z0]], [[r, z0], ...arc(r - c, z1 - c, c, 0, Math.PI / 2, 5)], [[r - c, z1], [hole, z1]]];
  if (tubeR) runs.push([[tubeR, tubeZ], [tubeR, z0]]);
  if (hole) runs.push([[hole, z1], [hole, z0]]);
  return lathe(runs, { segs });
}

/** An hour or minute hand. The hub's circle and the blade are one outline, so the top runs on from one to the other. */
function sword(name, F, { z, len, width, pointR, lume: [r0, r1], lumeW, hubUnder, tubeZ, hole }) {
  const g = new THREE.Group(), h = D.handThick, half = width / 2, neck = D.handNeckW / 2, a0 = Math.asin(neck / D.handHubR);
  g.name = name;
  // the right-hand side from the tip in to the hub, then round the hub's back
  const [n0, n1] = NECK_R, blade = trace([[0.035, len], [half, pointR], [half, n1 + 0.12], [half, n1 - 0.02, half - 0.03, n1 - 0.08, half - 0.08, n1 - 0.15], [neck + 0.05, n0 + 0.08], [neck, n0 + 0.02, neck, n0 - 0.03, neck, D.handHubR * Math.cos(a0) + 0.01]], 8);
  const hub = arc(0, 0, D.handHubR, Math.PI / 2 - a0, -3 * Math.PI / 2 + a0, 64);
  const outline = soften([...blade, ...hub, ...blade.slice().reverse().map(([x, y]) => [-x, y])].reverse(), 0.07, 0.06);
  const w = lumeW / 2, slot = soften(mirrored([[0, r1], [w, r1 - (len - pointR) * w / half * 0.98], [w, r0]]), 0.06);
  const lean = (x, y) => DOME * Math.max(-1, Math.min(1, x / half)) * smooth(1.2, 2.4, y);
  const holes = [slot]; if (hole) holes.push(arc(0, 0, hole, 0, 2 * Math.PI, 48).slice(0, -1));
  const body = plate(outline, holes, { foot: 0, rise: h, ease: EASE, steps: 3, floor: h - SLOT, lean, under: true });
  const collar = lathe([[[0.7, hubUnder], [D.handHubR - 0.012, hubUnder]], [[D.handHubR - 0.012, hubUnder], [D.handHubR - 0.012, z + 0.03]], [[0.7, tubeZ], [0.7, hubUnder]]], { segs: 72 });
  g.add(mesh(merge([xform(body, { t: [0, 0, z] }), collar]), F.hand, `${name} body`));
  // the panel reaches a little under the slot's edge, so no light shows round it
  const wide = soften(mirrored([[0, r1 + 0.05], [w + 0.03, r1 - (len - pointR) * w / half * 0.98 + 0.01], [w + 0.03, r0 - 0.03]]), 0.06);
  g.add(mesh(xform(plate(wide, [], { foot: 0, rise: 0.05, ease: 0.02, steps: 1 }), { t: [0, 0, z + h - LUME_DOWN - 0.05] }), F.panel, `${name} lume`, false));
  return g;
}

function minuteHand(F) {
  const g = sword('minute', F, { z: D.minuteZ, len: D.minuteLen, width: D.minuteW, pointR: D.minutePointR, lume: [D.minuteLumeR0, D.minuteLumeR1], lumeW: D.minuteLumeW, hubUnder: D.minuteHubZ, tubeZ: D.hourZ + D.handThick - 0.02, hole: D.pinR + 0.045 });
  // The centre pin stands in the hub with a dark line round it. It turns with the minute hand, which cannot be seen.
  const z = D.capZ, r = D.pinR;
  g.add(mesh(lathe([[[r, D.minuteZ + 0.02], [r, z - 0.07], [r - 0.012, z - 0.045], [r - 0.045, z - 0.018], [r - 0.1, z - 0.008], [r - 0.25, z - 0.002], [0, z]]], { segs: 56 }), F.hand, 'minute pin'));
  g.add(mesh(lathe([[[r + 0.07, D.minuteZ + D.handThick - SLOT + 0.005], [r - 0.03, D.minuteZ + D.handThick - SLOT + 0.005]]], { segs: 48 }), F.dark, 'minute pin gap', false));
  return g;
}

function secondHand(F) {
  const g = new THREE.Group(), t = D.secThick;
  g.name = 'second';
  // half-widths [R]: the needle 0.132 at the hub to 0.1 at its end; the tail 0.16, its end cut to a blunt point
  const line = mirrored([[0.045, D.secLen], [0.1, D.secLen - 0.04], [0.132, 0.6], [0.16, -0.6], [0.16, -D.secTail + 0.12], [0.06, -D.secTail]]);
  const needle = xform(plate(soften(line, 0.03), [], { foot: 0, rise: t, ease: 0.03, under: true, lean: (x) => 0.5 * x }), { t: [0, 0, D.secZ] });
  const hub = disc(D.secHubR, D.secZ - 0.03, D.secZ + t + 0.015, { c: 0.035, tubeR: 0.3, tubeZ: D.dialZ - 0.05 });
  // the pin: a small tube standing in the hub, wider at its foot, with a dark bore
  const z = D.secZ + t + 0.01, top = D.secZ + t + 0.2;
  const pin = lathe([[[0.24, z], [0.19, z + 0.02], [0.155, z + 0.06], [0.145, z + 0.1], [0.145, top - 0.03], [0.135, top - 0.008], [0.115, top]], [[0.115, top], [0.085, top - 0.012]]], { segs: 40 });
  g.add(mesh(merge([needle, hub, pin]), F.hand, 'second needle'));
  g.add(mesh(lathe([[[0.088, top - 0.011], [0.075, top - 0.07], [0, top - 0.09]]], { segs: 24 }), F.dark, 'second bore', false));
  g.position.y = D.subY;
  return g;
}

function dateHand(F) {
  const g = new THREE.Group(), t = D.dateThick, n = D.dateNeedleW / 2, w = D.dateArrowW / 2, foot = D.dateArrowR - STUB;
  g.name = 'date hand';
  const needle = xform(plate(mirrored([[n * 0.94, foot + 0.1], [n * 1.1, D.dateHubR - 0.3]]), [], { foot: 0, rise: t, ease: 0.04, under: true, lean: (x) => 0.7 * x }), { t: [0, 0, D.dateZ] });
  const ring = disc(D.dateHubR, D.dateZ - 0.03, D.dateZ + t, { c: 0.035, tubeR: 0.95, tubeZ: D.dialZ - 0.05, hole: 0.5 });
  g.add(mesh(merge([needle, ring]), F.hand, 'date hand needle'));
  // The paint is a coat over the metal: 0.01 proud of the needle above and below, its edges well rounded.
  const head = soften(mirrored([[0.03, D.dateLen], [w, D.dateArrowR], [n * 1.12, D.dateArrowR], [n * 1.12, foot]]), 0.075, 0.03);
  g.add(mesh(xform(plate(head, [], { foot: 0, rise: t + 0.02, ease: 0.055, steps: 4, under: true }), { t: [0, 0, D.dateZ - 0.01] }), F.red, 'date hand arrow'));
  return g;
}

export async function buildHands({ F, frozen, report }) {
  void frozen;                                  // the hands follow the date alone, so a pinned time stands still by itself
  const warn = (text) => report.warnings.push(`hands: ${text}`), group = new THREE.Group();
  const hour = sword('hour', F, { z: D.hourZ, len: D.hourLen, width: D.hourW, pointR: D.hourPointR, lume: [D.hourLumeR0, D.hourLumeR1], lumeW: D.hourLumeW, hubUnder: D.hourHubZ, tubeZ: D.dateZ + D.dateThick - 0.02 });
  const minute = minuteHand(F), second = secondHand(F), date = dateHand(F);
  group.add(hour, minute, second);
  // The date hand jumps once a day, so it may not be one of the steadily turning `hands` (the flat dial's still takes those).
  const below = new THREE.Group();
  below.name = 'date pointer';
  below.add(date);

  // ---- checks: heights, from the dial up, of what passes over what
  const secTop = D.secZ + D.secThick + 0.015, pinTop = D.secZ + D.secThick + 0.2, dateTop = D.dateZ + D.dateThick + 0.01, hourTop = D.hourZ + D.handThick, minuteTop = D.minuteZ + D.handThick;
  for (const [what, air, least] of [
    ['the dial and the small seconds', D.secZ - 0.03 - D.dialZ, 0.1], ['the small seconds and the date hand', D.dateZ - 0.01 - secTop, 0.1], ['the hour figures and the date hand', D.dateZ - 0.01 - D.dialZ - 0.1, 0.1],
    ['the date hand and the hour hand', D.hourZ - dateTop, 0.1], ["the date hand's ring and the hour hub", D.hourHubZ - D.dateZ - D.dateThick, 0.1], ["the seconds' pin and the hour hand", D.hourZ - pinTop, 0.1],
    ['the hour and minute hubs', D.minuteHubZ - hourTop, 0.1], ['the hour and minute hands', D.minuteZ - hourTop, 0.1], ['the pin and the crystal', glassInner(0) - D.capZ, 0.3],
    ["the minute hand's tip and the crystal", glassInner(D.minuteLen) - minuteTop, 0.2], ["the date hand's tip and the dial", D.dateZ - 0.01 - dialAt(D.dateLen), 0.2],
  ]) if (air < least - 1e-9) warn(`only ${air.toFixed(3)} mm between ${what}`);
  // the pin stands up beside the date needle, never under it: no date points straight at 6
  const beside = Math.min(...Array.from({ length: 31 }, (_, i) => Math.abs(dateAngle(i + 1) - 180) * DEG)) * -D.subY;
  if (beside < 0.24 + D.dateNeedleW / 2 + 0.1) warn("the date needle comes down on the seconds' pin");
  if (D.dateLen > D.dateR - D.dateH / 2 - 0.2) warn('the date hand covers its figures');
  let count = 0; const lit = [], box = new THREE.Box3();
  for (const g of [group, below]) g.traverse(o => { if (o.isMesh) { count += o.geometry.index.count / 3; if (o.material.userData.lume) lit.push(o.name); } });
  if (count > 25000) warn(`${count} triangles, over the 25,000 allowed`);
  if (lit.join() !== 'hour lume,minute lume') warn(`what glows is ${lit.join(', ') || 'nothing'}`);
  for (const [hand, len] of [[hour, D.hourLen], [minute, D.minuteLen], [second, D.subY + D.secLen], [date, D.dateLen]]) { box.setFromObject(hand); if (Math.abs(box.max.y - len) > 0.06) warn(`${hand.name} ends at ${box.max.y.toFixed(2)}, not ${len.toFixed(2)}`); }

  const shown = report.hands = { triangles: count, hour: 0, minute: 0, second: 0, date: 0 };
  const turn = (hand, key, degrees) => { shown[key] = +degrees.toFixed(4); hand.rotation.z = -degrees * DEG; };
  /** Hour and minute turn smoothly, the small seconds in eight steps a second, the date hand jumps at midnight. */
  function tick(now) {
    const s = now.getSeconds() + now.getMilliseconds() / 1000, m = now.getMinutes() + s / 60, h = now.getHours() % 12 + m / 60;
    turn(hour, 'hour', h * 30); turn(minute, 'minute', m * 6); turn(second, 'second', Math.floor(s * BEAT + 1e-6) / BEAT * 6); turn(date, 'date', dateAngle(now.getDate()));
  }
  return { group, below, tick };
}
