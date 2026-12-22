// The Aria's hands: hour and minute hand in rose gold, each a flat grained strip with a polished facet falling away on both
// sides, a slot near the hub, a lume bar and a tip that steps in; a slender small seconds hand at 6; a polished pin.
// Every hand is drawn pointing at 12 (+Y) about its own axis and turned about Z. The time comes from the Date given to
// tick(); nothing moves by dt, so a frozen clock needs no special case. Heights come from dims.js.
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';
import { Soup, handShape, slotShape, ridged } from './dial-shapes.js';

const BEAT = 7;            // FX01, 25,200 beats an hour: seven steps a second [M]
// NOT IN DIMS: all measured on the maker's square-on picture (f40.png, both hands turned upright). dims has 11.95 and 14.7,
// read off a picture on which everything on the dial is 1.5 % larger against the dial's own edge.
const HOUR = { hub: 1.235, w1: 0.885, s0: 8.05, s1: 8.35, tip: 0.585, len: 11.6, slot: [1.27, 6.28, 0.3], bar: [6.58, 11.3, 0.31], slope: 0.287 };
const MINUTE = { hub: 1.12, w1: 0.705, s0: 10.6, s1: 10.98, tip: 0.515, len: 14.5, slot: [1.3, 6.8, 0.285], bar: [7.2, 14.27, 0.31], slope: 0.287 };
const SECOND = { hub: 0.58, w0: 0.28, w1: 0.075, from: 0.45, thick: 0.13 };   // [R] the needle's half widths at the hub and at the tip
// slope: 16 degrees [E], where one side of both hands meets a lamp of the studio and the other stays dark
const PIN = 0.4;           // [R] radius

const mesh = (geo, mat, name, cast = true) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = cast; m.receiveShadow = true; return m; };

function mainHand(name, h, z, F, brushed) {
  const p = ridged(handShape(h), { f: h.tip + 0.003, z0: z, z1: z + D.handT, slope: h.slope, slot: slotShape(...h.slot), bar: slotShape(...h.bar), under: true });
  const g = new THREE.Group(); g.name = name;
  g.add(mesh(p.top.geo(), brushed, `${name} flat`), mesh(p.facets.geo(), F.copperPol, `${name} facets`), mesh(p.lume.geo(), F.lume, `${name} lume`, false));
  return g;
}

/** A needle with a low ridge along its middle on a round hub with a dished collar and a small hole. */
function secondHand(F) {
  const z0 = D.subHandZ, z1 = z0 + SECOND.thick, s = new Soup(), { w0, w1, from } = SECOND, y1 = D.subHand;
  const drop = 0.3;
  for (const k of [-1, 1]) {
    const a = [0, from, z1], b = [0, y1, z1], c = [k * w1, y1, z1 - drop * w1], d = [k * w0, from, z1 - drop * w0];
    s.quad(a, b, c, d);
    const n = [k, (w0 - w1) / (y1 - from), 0], l = Math.hypot(n[0], n[1]);
    s.quad(d, c, [c[0], c[1], z0], [d[0], d[1], z0], n.map(v => v / l));
    s.tri(b, c, [0, y1, z0], [0, 1, 0]); s.tri(c, [c[0], c[1], z0], [0, y1, z0], [0, 1, 0]);
    s.quad([0, from, z0], [0, y1, z0], [c[0], c[1], z0], [d[0], d[1], z0], [0, 0, -1]);
  }
  const r = SECOND.hub, hub = lathe([
    [[0.2, z0], [r, z0]], [[r, z0], [r, z1 - 0.05]], [[r, z1 - 0.05], [r - 0.02, z1 - 0.015], [r - 0.06, z1 + 0.005]], [[r - 0.06, z1 + 0.005], [0.29, z1 + 0.02]],
    [[0.29, z1 + 0.02], [0.27, z1 + 0.06], [0.22, z1 + 0.09], [0.15, z1 + 0.1]], [[0.15, z1 + 0.1], [0.1, z1 + 0.06], [0.085, z1 - 0.02]],
    [[0.24, D.subFloor - 0.05], [0.24, z0 + 0.02]],
  ], { segs: 56 });
  const g = new THREE.Group(); g.name = 'small seconds hand'; g.position.y = D.subY;
  g.add(mesh(merge([s.geo(), hub.toNonIndexed()]), F.copperPol, 'small seconds hand body'));
  g.add(mesh(lathe([[[0.1, z1 - 0.01], [0, z1 - 0.01]]], { segs: 20 }), F.gap, 'small seconds hand hole', false));
  return g;
}

export async function buildHands({ M, F, report }) {
  const group = new THREE.Group(); group.name = 'hands';
  // the flats carry a grain along the hand, three times finer than the case's and faint, or it reads as wood close up; colour and roughness stay finish.js's
  const brushed = F.copper.clone(); brushed.normalMap = M.brushN; brushed.normalScale = new THREE.Vector2(0.06, 0.06);
  const hour = mainHand('hour hand', HOUR, D.hourZ, F, brushed), minute = mainHand('minute hand', MINUTE, D.minuteZ, F, brushed), seconds = secondHand(F);
  // the pin is round, so it rides in the minute hand's group and the hands group keeps one child a hand
  const zp = D.minuteZ + D.handT, dome = Array.from({ length: 9 }, (_, i) => { const a = i / 8 * 90 * DEG; return [PIN * Math.cos(a), D.capTop - 0.11 + 0.11 * Math.sin(a)]; });
  minute.add(mesh(lathe([[[PIN, D.dialZ - 0.2], [PIN, D.capTop - 0.11]], dome], { segs: 48 }), F.pol, 'pin'));
  minute.add(mesh(lathe([[[PIN + 0.1, zp - 0.005], [PIN + 0.1, zp + 0.012]], [[PIN + 0.1, zp + 0.012], [PIN + 0.06, zp + 0.03], [PIN - 0.01, zp + 0.03]]], { segs: 48 }), F.copperPol, 'pin collar', false));
  group.add(hour, minute, seconds);

  const round = v => Math.round(v * 1e4) / 1e4, shown = { hour: 0, minute: 0, seconds: 0 };
  if (report) {
    report.hands = shown;
    if (D.minuteZ - D.hourZ - D.handT < 0.1 - 1e-6) report.warnings.push('hands: less than 0.1 between hour and minute hand');
    if (D.hourZ - (D.subHandZ + SECOND.thick + 0.1) < 0.1 - 1e-6) report.warnings.push('hands: the small seconds hand is too near the hour hand');
  }
  /** The reader's local time. The hour angle holds the minutes, the minute angle the seconds; the seconds hand steps by the beat. */
  function tick(now) {
    const s = now.getSeconds() + now.getMilliseconds() / 1000, m = now.getMinutes() + s / 60, h = now.getHours() % 12 + m / 60;
    shown.hour = round(h * 30); shown.minute = round(m * 6); shown.seconds = round(Math.floor(s * BEAT + 1e-6) / BEAT * 6);
    hour.rotation.z = -shown.hour * DEG; minute.rotation.z = -shown.minute * DEG; seconds.rotation.z = -shown.seconds * DEG;
  }
  tick(new Date(2026, 0, 1, 10, 8, 30));
  return { group, tick, dispose() { group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); brushed.dispose(); } };
}
