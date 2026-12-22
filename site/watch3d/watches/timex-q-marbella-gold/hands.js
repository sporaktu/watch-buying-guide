// The three hands of the gold Q Timex Marbella. Hour and minute are straight bars with a polished frame round a long
// channel of lume, on a short slim neck; the seconds hand is a plain needle with a short lume-filled baton opposite. Each
// sits on its own round polished step, the hour hand's the widest, under a flat cap with the pin's end in its middle.
// Every hand is drawn pointing at 12 and turned about Z. The time is the Date's alone and nothing moves by dt: a quartz
// movement, so the seconds hand steps once a second [E] and the other two move with it.
// Marks as in dims.js. The heights in D are each hand's top.
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, arc, merge, roundPoly } from '../../kit/geo.js';
import { D } from './dims.js';
import { framed, channel, frameGold, frameLume } from './dial.js';

const THICK = 0.18;                                  // [E]
const EDGE = { bevel: 0.085, drop: 0.08, sink: 0.035, shoulder: 0.03 };   // [E] the bevelled edge, and how deep the lume lies
// NOT IN DIMS: some lengths and lume ends, read again on straightened strips of w1.png; lume widths; and the neck between
// hub and lume: its width, where it ends, where the hand has its full width
const HOUR = { w: D.hourW, len: 7.5, lume: [0.42, D.hourLume0, D.hourLume1], neck: [0.42, 1.12, 1.34] };             // [R]
const MINUTE = { w: D.minuteW, len: D.minuteLen, lume: [0.42, 1.68, D.minuteLume1], neck: [0.42, 1.18, 1.5] };    // [R]
const BATON = { w: D.batonW, len: 4.5, lume: [0.35, D.batonLume0, 4.26], neck: [0.3, 1.24, 1.42] };         // [R]
const TIP = 0.2, EASE = 0.17;                        // [R] the cut corners at the tips; [E] how far they are eased
const NEEDLE_LEN = 11.17;                            // [R]
const BATON_THICK = 0.16;                            // [E] a little thinner, for 0.16 of air over the minute hand
const ROOT = 0.45;                                   // the hands start this far out, inside their hubs
const MINUTE_HUB = 0.83;                             // [R] the middle step, between hubR and capR
const PIN = 0.23, PIN_HOLE = 0.09;                   // [R] the pin's end and the dimple in it

/** A bar pointing at 12: a neck, a shoulder on each side, straight flanks and a tip with cut corners. Anticlockwise. */
function outline({ w, len, neck: [nw, n0, n1] }) {
  const h = w / 2, k = nw / 2;
  const right = [[k, ROOT, 0], [k, n0, 0.1], [h, n1, 0.18], [h, len - TIP], [h - TIP, len]];
  return roundPoly([...right, ...right.map(([x, y, r]) => [-x, y, r]).reverse()], EASE, 3);
}

/**
 * One round step of the hub: a polished side, a chamfer that catches the light, a narrow flat, and inside that a cone
 * down to the foot of the next step, which is what draws the dark rings between the steps [R]. Without `inner` the top is flat.
 */
function step(r, z0, z1, inner = 0, segs = 72) {
  const c = 0.05, runs = [[[r, z0], [r, z1 - c]], [[r, z1 - c], [r - c, z1]]];
  if (inner) runs.push([[r - c, z1], [inner + 0.035, z1]], [[inner + 0.035, z1], [inner - 0.03, z1 - 0.065]], [[inner - 0.03, z1 - 0.065], [0, z1 - 0.065]]);
  else runs.push([[r - c, z1], [0, z1]]);
  return { body: lathe(runs.filter((_, i) => i !== 1), { segs }), rim: lathe([runs[1]], { segs }) };
}

export async function buildHands({ M, report, gold }) {
  const group = new THREE.Group();
  group.name = 'hands';
  const own = [], lume = frameLume(M), frame = frameGold(gold);
  own.push(lume, frame.top, frame.bevel);
  const hand = (name) => { const g = new THREE.Group(); g.name = name; group.add(g); return g; };
  const add = (to, name, g, m, cast = true) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.name = `${to.name} hand: ${name}`; mesh.castShadow = cast; mesh.receiveShadow = true;
    own.push(g); to.add(mesh);
  };
  const bar = (spec, z, thick = THICK) => framed(outline(spec), channel(0, ...spec.lume), z - thick, z, EDGE);

  // A hub's top stands a hair above its hand's, so the two flat faces do not flicker where they cross.
  const HAIR = 0.015, GAP = 0.035;
  const hour = hand('hour'), h = bar(HOUR, D.hourZ), h1 = step(D.hubR, D.dialZ + 0.1, D.hourZ + HAIR, MINUTE_HUB), post = lathe([[[0.6, D.dialZ - 0.05], [0.6, D.dialZ + 0.2]]], { segs: 48 });
  add(hour, 'frame and hub', merge([h.top, h1.body, post].map(flatten)), frame.top);
  add(hour, 'bevels', merge([h.edge, h1.rim].map(flatten)), frame.bevel);
  add(hour, 'lume', h.lume, lume, false);

  const minute = hand('minute'), m = bar(MINUTE, D.minuteZ), m1 = step(MINUTE_HUB, D.hourZ + GAP, D.minuteZ + HAIR, D.capR);
  add(minute, 'frame and hub', merge([m.top, m1.body].map(flatten)), frame.top);
  add(minute, 'bevels', merge([m.edge, m1.rim].map(flatten)), frame.bevel);
  add(minute, 'lume', m.lume, lume, false);

  // the needle points at the second; the baton is drawn the same way and turned half round
  const seconds = hand('seconds'), half = D.secondsW / 2, z = D.secondsZ;
  const needle = framed([[-half, ROOT], [half, ROOT], [half, NEEDLE_LEN], [-half, NEEDLE_LEN]], null, z - 0.13, z, { bevel: 0.035, drop: 0.035 });
  const b = bar(BATON, z, BATON_THICK), cap = step(D.capR, D.minuteZ + GAP, z + HAIR);
  for (const g of Object.values(b)) g.rotateZ(Math.PI);
  const pz = D.capZ, pin = lathe([
    [[PIN, z], [PIN, pz - 0.05], ...arc(PIN - 0.05, pz - 0.05, 0.05, 0, Math.PI / 2, 4, true), [PIN_HOLE + 0.02, pz]],
    [[PIN_HOLE + 0.02, pz], [PIN_HOLE, pz - 0.02], [PIN_HOLE, pz - 0.09]], [[PIN_HOLE, pz - 0.09], [0, pz - 0.09]],
  ], { segs: 32 });
  add(seconds, 'needle, baton and cap', merge([needle.top, b.top, cap.body].map(flatten)), frame.top);
  add(seconds, 'bevels and pin', merge([needle.edge, b.edge, cap.rim, pin].map(flatten)), frame.bevel);
  add(seconds, 'lume', b.lume, lume, false);

  let triangles = 0, meshes = 0;
  group.traverse(o => { if (o.isMesh) { meshes++; triangles += o.geometry.attributes.position.count / 3; } });
  if (report) {
    if (triangles > 12000) report.warnings.push(`hands: ${triangles} triangles, over 12000`);
    report.hands = { triangles, meshes };
  }

  const tick = (date) => {
    const s = date.getSeconds(), min = date.getMinutes() + s / 60;
    hour.rotation.z = -((date.getHours() % 12) * 30 + min * 0.5) * DEG;
    minute.rotation.z = -min * 6 * DEG;
    seconds.rotation.z = -s * 6 * DEG;
  };
  return { group, tick, dispose() { for (const o of own) o.dispose(); } };
}
/** The kit's round parts are indexed and the frames are not; merged, they must be alike. */
function flatten(g) { return g.index ? g.toNonIndexed() : g; }
