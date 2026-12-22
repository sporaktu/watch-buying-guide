// The four hands. Hour and minute: brushed titanium frames with bevelled edges round a long white window, on round hubs
// with a square tail, under one polished cap. Small seconds and power reserve: thin plates with a round hub and a white
// front half. Outlines: dial-shapes.js. Heights: dims.js.
//
// The group 'hands' holds what turns at a steady rate. The reserve hand does not (its scale is uneven and it follows the
// spring), so it is made here by reserveHand() and mounted by dial.js: the flat dial then shows it standing still.
import * as THREE from '../../vendor/three.module.js';
import { merge, lathe, TAU, BRUSH_TILE } from '../../kit/geo.js';
import { plate } from '../../kit/finishes.js';
import { D } from './dims.js';
import { HANDS, SEC, CAP_R, CAP_HOLE, PWR_DEG } from './dial-shapes.js';

/** Lay a flat part's grain along the hand: u follows y. */
function alongHand(g) {
  const u = g.attributes.uv;
  for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) / BRUSH_TILE, u.getX(i) / BRUSH_TILE);
  return g;
}
const mesh = (g, m, name, cast = false) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = cast; o.receiveShadow = true; return o; };
const put = (name, ...parts) => { const g = new THREE.Group(); g.name = name; g.add(...parts); return g; };
/** Give every corner of a part one shade: what lies deep in a hole is made nearly black by it, the rest is left at white. */
function shade(g, v) {
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(v), 3));
  return g;
}
const DARK = 0.02;
/** A material of the watch that takes shade()'s shades. */
const shaded = m => { const c = m.clone(); c.vertexColors = true; c.name = `${m.name || 'metal'} shaded`; return c; };
/** A lathe without its index, to go with what plate() makes. */
const turnedPart = (runs, segs) => lathe(runs, { segs }).toNonIndexed();

/** Hour or minute hand: the frame's top, its bevels and walls, and the white body in the window. */
function big(F, edge, name, { outline, window, core }, z0, z1, more = [], bore = null) {
  const holes = bore ? [window, bore] : [window];
  // [M] the bevels are narrow: 0.04 on the close pictures
  const frame = plate(outline, { holes, z0, z1, bevel: 0.045, holeBevel: 0.035, steps: 2 });
  // the white lies a little under the frame's face; its body runs on under the frame and casts the hand's shadow
  const white = plate(core, { z0: z0 + 0.03, z1: z1 - 0.04, bevel: 0, holes: bore ? [bore.map(p => [p[0] * 1.3, p[1] * 1.3])] : [] });
  return put(name, mesh(alongHand(frame.top), F.ti, `${name} frame`), mesh(merge([shade(frame.edge, 1), ...more]), edge, `${name} edges`), mesh(white.top, F.lume, `${name} lume`, true));
}

/** The bush in a small hand's hub: a bright ring standing up a little round a dark hole, with the end of the pin deep in it. */
const bush = (z0, z1) => [
  shade(turnedPart([[[0.215, z1 - 0.1], [0.215, z1 - 0.03]], [[0.215, z1 - 0.03], [0.19, z1]], [[0.19, z1], [0.145, z1]], [[0.3, z0 - 0.35], [0.3, z0 + 0.03]], [[0.07, z1 - 0.07], [0.04, z1 - 0.045], [0.0005, z1 - 0.04]]], 36), 1),
  shade(turnedPart([[[0.145, z1], [0.125, z1 - 0.03]], [[0.125, z1 - 0.03], [0.125, z1 - 0.12]], [[0.125, z1 - 0.12], [0.07, z1 - 0.12]], [[0.07, z1 - 0.12], [0.07, z1 - 0.07]]], 36), DARK),
];
/** Small seconds or power reserve hand, its front half painted `paint`. */
function small(F, name, { outline, white }, z0, z1, hubTop, paint) {
  const body = plate(outline, { z0, z1, bevel: 0.035, steps: 1 });
  // the white is a skin over the front half: the same outline cut off at `white`, a hair wider
  const n = outline.length, front = [];
  outline.forEach((p, i) => {
    const q = outline[(i + 1) % n];
    if (p[1] >= white) front.push([p[0] + Math.sign(p[0]) * 0.008, p[1]]);
    if ((p[1] >= white) !== (q[1] >= white)) { const t = (white - p[1]) / (q[1] - p[1]); front.push([(p[0] + (q[0] - p[0]) * t) * 1.02, white]); }
  });
  const skin = plate(front, { z0: z0 + 0.02, z1: z1 + 0.02, bevel: 0.035, steps: 2 });
  // all its metal is one piece, the bright line along its edges is thinner than on the big hands
  const metal = shaded(F.ti), hand = put(name, mesh(merge([shade(alongHand(body.top), 1), shade(alongHand(body.edge), 1.25), ...bush(z0, hubTop)]), metal, `${name} body`, true), mesh(merge([skin.top, skin.edge]), paint, `${name} white`));
  hand.userData.metal = metal;
  return hand;
}

/** The power reserve hand, for dial.js. It does not glow on the night pictures, so it is painted, not filled. */
export const reserveHand = F => small(F, 'power reserve hand', HANDS.reserve, D.pwrHandZ, D.pwrHandTop, D.smallHubTop, F.print);
/** Clock angle of the reserve hand with `days` left: straight lines between the scale's marks. */
export function reserveDeg(days) {
  const d = Math.max(0, Math.min(10, days)), i = Math.min(9, Math.floor(d));
  return PWR_DEG[i] + (PWR_DEG[i + 1] - PWR_DEG[i]) * (d - i);
}

export function buildHands({ M, F }) {
  const group = new THREE.Group();
  // pipes: from the dial up to the hour hand, and between the hour and the minute hand. [E] no picture shows them clearly
  const edge = shaded(F.edge), pipe = (r, z0, z1) => shade(turnedPart([[[r, z0], [r, z1]]], 48), 1);
  const hour = big(F, edge, 'hour', HANDS.hour, D.hourZ, D.hourTop, [pipe(0.95, D.dialZ - 0.1, D.hourZ + 0.03), pipe(0.72, D.hourTop - 0.1, D.minuteZ + 0.03)]);
  // the hole for the cap is dark at its foot
  const minute = big(F, edge, 'minute', HANDS.minute, D.minuteZ, D.minuteTop, [shade(turnedPart([[[0.7, D.minuteZ + 0.05], [0.3, D.minuteZ + 0.05]]], 32), DARK)], CAP_HOLE);
  // the cap: a low polished button with a rounded edge, slightly domed: light and dark meet across it on every picture
  const z = D.capTop, DOME = 0.045, cap = [[CAP_R, D.minuteTop - 0.05], [CAP_R, z - DOME - 0.055]], round = [], dome = [];
  for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; round.push([CAP_R - 0.06 + 0.06 * Math.cos(a), z - DOME - 0.055 + 0.055 * Math.sin(a)]); }
  for (let i = 0; i <= 8; i++) { const r = (CAP_R - 0.06) * (1 - i / 8); dome.push([Math.max(r, 0.0005), z - DOME * (r / (CAP_R - 0.06)) ** 2]); }
  minute.add(mesh(lathe([cap, [...round, ...dome.slice(1)]], { segs: 64 }), M.polished, 'cap'));
  const seconds = small(F, 'small seconds', HANDS.seconds, D.secHandZ, D.secHandTop, D.smallHubTop, F.lume);
  seconds.position.set(SEC[0], SEC[1], 0);
  group.add(hour, minute, seconds);

  return {
    group,
    tick(date) {
      const ms = date.getMilliseconds(), s = date.getSeconds(), m = date.getMinutes() + (s + ms / 1000) / 60, h = date.getHours() % 12 + m / 60;
      hour.rotation.z = -h / 12 * TAU;
      minute.rotation.z = -m / 60 * TAU;
      seconds.rotation.z = -(s + Math.floor(ms * 6 / 1000) / 6) / 60 * TAU;   // six steps a second: the balance beats at 3 Hz
    },
    dispose() { edge.dispose(); seconds.userData.metal.dispose(); },
  };
}
