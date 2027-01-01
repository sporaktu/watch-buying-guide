// The hands: cathedral hands of black gloss lacquer. The hour hand carries a pear with a needle point, the minute hand two long windows and a
// needle point; the frames are open and filled with lume. The small seconds hand is a bar with a round counterweight, black too but for the black dial's, which is polished steel. Every edge is
// turned over by a narrow rounded bevel, which draws a line of light along the lacquer. Each hand is one child of the group and carries its
// own hub and pin: those are round, so they may turn with it.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { plate } from '../../kit/finishes.js';
import { dialLit, placesOf } from './dial.js';
import { faceOf } from './faces.js';

const DEG = Math.PI / 180, BEAT = 6;      // steps a second: 21,600 beats an hour [S]

// NOT IN DIMS: the hands [R] each hand of Hamilton's fronts turned upright and read row by row, 31.6 to 32.1 px a mm: the 34's from H36139520 and
// H36149710, the 30's from H36109720 and H36109710, the mean of both pictures and both sides. Half widths and heights from the axis: [half width, y].
// A list is a smooth line; where one ends and the next begins there is a corner. The frame's lines run from the hub up to the point, which ends round.
// Their reach: hour 9.62 and 8.95, minute 12.05 and 11.0 (D.hourLen 8.3 and 7.5, D.minuteLen 12.35 and 11.2).
// windows: the fillings, from their foot up; round: the radius of a window's corners. hub: the radius of the hour hand's and of the minute hand's.
// second: reach, where its point begins, half width, hub, counterweight [distance, radius]
const HANDS = {
  34: {
    hour: { frame: [[[0.53, 0.7], [0.529, 1.15], [0.503, 2.0], [0.476, 3.0], [0.449, 4.07]],
      [[0.449, 4.07], [0.57, 4.2], [0.675, 4.3], [0.748, 4.4], [0.815, 4.5], [0.914, 4.7], [0.979, 4.9], [1.01, 5.1], [1.013, 5.22], [0.997, 5.4], [0.947, 5.6], [0.868, 5.8], [0.772, 6.0]],
      [[0.772, 6.0], [0.58, 6.4], [0.395, 6.8], [0.255, 7.1], [0.178, 7.3], [0.136, 7.5], [0.114, 7.7], [0.109, 8.2], [0.103, 9.3], [0.102, 9.5]]], tip: 9.62,
    windows: [{ side: [[[0.318, 1.43], [0.308, 2.0], [0.279, 3.0], [0.243, 3.96]]], round: 0.07 },
      { foot: 4.205, side: [[[0.0, 4.205], [0.17, 4.222], [0.33, 4.29], [0.47, 4.385], [0.585, 4.5], [0.708, 4.7], [0.783, 4.9], [0.815, 5.1], [0.82, 5.2], [0.8, 5.4], [0.745, 5.6], [0.66, 5.8], [0.563, 6.0]], [[0.563, 6.0], [0.365, 6.4], [0.175, 6.8], [0.1, 6.94], [0.055, 7.005], [0.0, 7.03]]] }] },
    minute: { frame: [[[0.475, 0.5], [0.477, 1.2], [0.491, 2.0], [0.51, 3.0], [0.531, 4.0], [0.553, 5.0], [0.573, 6.0], [0.598, 7.0], [0.617, 8.0], [0.626, 8.53]],
      [[0.626, 8.53], [0.545, 8.8], [0.487, 9.0], [0.387, 9.4], [0.297, 9.8], [0.262, 10.0], [0.216, 10.3], [0.174, 10.65], [0.138, 11.0], [0.112, 11.3], [0.104, 11.5], [0.1, 11.94]]], tip: 12.05,
    windows: [{ side: [[[0.297, 1.45], [0.308, 2.0], [0.331, 3.0], [0.354, 4.0], [0.362, 4.74]]], round: 0.07 },
      { foot: 4.96, round: 0.07, side: [[[0.366, 4.96], [0.391, 6.0], [0.415, 7.0], [0.431, 8.0], [0.441, 8.47]], [[0.441, 8.47], [0.364, 8.8], [0.308, 9.0], [0.207, 9.4], [0.108, 9.8], [0.06, 9.9], [0.0, 9.94]]] }] },
    hub: [1.1, 0.9], second: { long: 3.82, point: 3.5, half: 0.1, hub: 0.48, weight: [1.47, 0.295] },
  },
  30: {
    hour: { frame: [[[0.53, 0.7], [0.52, 1.15], [0.483, 2.0], [0.444, 3.0], [0.432, 3.46]],
      [[0.432, 3.46], [0.507, 3.6], [0.604, 3.7], [0.69, 3.8], [0.817, 4.0], [0.905, 4.2], [0.965, 4.4], [0.997, 4.6], [1.0, 4.75], [0.981, 5.0], [0.934, 5.2], [0.86, 5.4], [0.758, 5.6]],
      [[0.758, 5.6], [0.534, 6.0], [0.333, 6.4], [0.238, 6.6], [0.16, 6.8], [0.118, 7.0], [0.113, 7.3], [0.112, 8.0], [0.106, 8.83]]], tip: 8.95,
    windows: [{ side: [[[0.328, 1.43], [0.32, 2.0], [0.302, 2.6], [0.272, 3.34]]], round: 0.07 },
      { foot: 3.565, side: [[[0.0, 3.565], [0.17, 3.59], [0.3, 3.66], [0.46, 3.8], [0.62, 4.0], [0.726, 4.2], [0.794, 4.4], [0.832, 4.6], [0.841, 4.75], [0.822, 5.0], [0.77, 5.2], [0.688, 5.4], [0.578, 5.6]], [[0.578, 5.6], [0.355, 6.0], [0.147, 6.4], [0.085, 6.5], [0.05, 6.54], [0.0, 6.56]]] }] },
    minute: { frame: [[[0.47, 0.5], [0.471, 1.3], [0.486, 2.0], [0.508, 3.0], [0.533, 4.0], [0.557, 5.0], [0.58, 6.0], [0.602, 7.0], [0.613, 7.56]],
      [[0.613, 7.56], [0.558, 7.8], [0.497, 8.0], [0.391, 8.4], [0.297, 8.8], [0.262, 9.0], [0.205, 9.3], [0.157, 9.65], [0.119, 10.0], [0.094, 10.3], [0.087, 10.5], [0.087, 10.9]]], tip: 11.0,
    windows: [{ side: [[[0.303, 1.45], [0.318, 2.0], [0.34, 3.0], [0.358, 4.0], [0.362, 4.28]]], round: 0.07 },
      { foot: 4.47, round: 0.07, side: [[[0.368, 4.47], [0.392, 5.5], [0.424, 7.0], [0.44, 7.52]], [[0.44, 7.52], [0.386, 7.75], [0.32, 8.0], [0.213, 8.4], [0.11, 8.8], [0.06, 8.89], [0.0, 8.92]]] }] },
    hub: [1.1, 0.9], second: { long: 3.24, point: 2.9, half: 0.1, hub: 0.48, weight: [1.47, 0.295] },
  },
};
const PIN = { r: 0.385, bore: 0.44, small: 0.215, smallBore: 0.24 };      // [R] the metal in the middle of the hands, and in the small one

/** A smooth line through points: three steps between two. */
function smooth(p, steps = 3) {
  const out = [], at = (i) => p[Math.max(0, Math.min(p.length - 1, i))];
  for (let i = 0; i + 1 < p.length; i++) for (let k = 0; k < steps; k++) {
    const t = k / steps, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], m = (j) => { const u = (c[j] - a[j]) / Math.max(1e-6, Math.hypot(c[0] - a[0], c[1] - a[1])), v = (d[j] - b[j]) / Math.max(1e-6, Math.hypot(d[0] - b[0], d[1] - b[1])), l = Math.hypot(c[0] - b[0], c[1] - b[1]); return [u * l, v * l]; };
    out.push([0, 1].map((j) => { const [u, v] = m(j), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b[j] + (t3 - 2 * t2 + t) * u + (3 * t2 - 2 * t3) * c[j] + (t3 - t2) * v; }));
  }
  return [...out, p[p.length - 1]];
}
const side = (runs) => runs.flatMap((r, i) => { const s = smooth(r); return i ? s.slice(1) : s; });
/** Right side and its mirror as one closed line, counterclockwise; points on the axis are taken once. */
const both = (right) => [...right, ...right.slice().reverse().filter(([x]) => x > 1e-6).map(([x, y]) => [-x, y])];
/** A corner at the end of a side turned round with radius r, towards the axis. up: the corner at the head, else at the foot. */
function corner([x, y], r, up) { return Array.from({ length: 5 }, (_, i) => { const a = i / 4 * Math.PI / 2; return up ? [x - r + r * Math.cos(a), y - r + r * Math.sin(a)] : [x - r + r * Math.sin(a), y + r - r * Math.cos(a)]; }); }
function windowLine({ side: runs, round }) {
  let s = side(runs);
  if (round) {
    s = [...corner(s[0], round, false), ...s.slice(1).filter(([, y]) => y > s[0][1] + round)];
    const end = s[s.length - 1];
    if (end[0] > 0.1) s = [...s.filter(([, y]) => y < end[1] - round), ...corner(end, round, true)];
  }
  return both(s);
}
function frameLine({ frame, tip }) {
  const s = side(frame), [r, y] = s[s.length - 1], point = Array.from({ length: 5 }, (_, i) => { const a = (i + 1) / 5 * Math.PI / 2; return [Math.max(r * Math.cos(a), i === 4 ? 0 : 0.001), y + (tip - y) * Math.sin(a)]; });
  return both([...s, ...point]);
}

const clean = (g) => { const o = g.index ? g.toNonIndexed() : g; if (o !== g) g.dispose(); o.deleteAttribute('uv'); return o; };
/** A round hub with a rounded rim and a bore. */
function hub(r, bore, z0, z1, e = 0.05) {
  const rim = Array.from({ length: 6 }, (_, i) => { const a = i / 5 * Math.PI / 2; return [r - e + e * Math.cos(a), z1 - e + e * Math.sin(a)]; });
  return clean(lathe([[[bore, z0], [r, z0]], [[r, z0], rim[0]], rim, [[r - e, z1], [bore + 0.02, z1]], [[bore + 0.02, z1], [bore, z1 - 0.02]], [[bore, z1 - 0.02], [bore, z0]]], { segs: 72 }));
}
/** A pin with flat ends and a rounded, bright rim; hollow: a tube, with a dark floor left to another mesh. */
function pin(r, z0, z1, e, hollow = 0) {
  const rim = Array.from({ length: 6 }, (_, i) => { const a = i / 5 * Math.PI / 2; return [r - e + e * Math.cos(a), z1 - e + e * Math.sin(a)]; });
  const runs = [[[0.0005, z0], [r, z0]], [[r, z0], rim[0]], rim];
  runs.push(...(hollow ? [[[r - e, z1], [hollow, z1 - 0.01]], [[hollow, z1 - 0.01], [hollow, z1 - 0.08]], [[hollow, z1 - 0.08], [0.0005, z1 - 0.08]]] : [[[r - e, z1], [0.0005, z1]]]));
  return clean(lathe(runs, { segs: 48 }));
}

export default (size) => ({
  async buildHands({ M, report, model }) {
    const { D } = size, H = HANDS[size.over.across], P = placesOf(size), face = faceOf(model.dial), group = new THREE.Group(), own = []; group.name = 'hands';
    const lacquer = new THREE.MeshPhysicalMaterial({ color: 0x070708, metalness: 0, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.13 });
    lacquer.userData.sparkle = { room: 'sharp', strength: 0.5 };
    const day = 0.2126 * lacquer.color.r + 0.7152 * lacquer.color.g + 0.0722 * lacquer.color.b;
    const lume = dialLit(face.handLume, { lamp: lacquer.color, was: day, most: 1.05, grain: 0.04 }); lume.userData.lume = { color: face.glow, strength: 1 };
    const steel = M.polished.clone(); steel.roughness = 0.16; own.push(lacquer, lume, steel);
    const under = D.dialZ - D.dialThick + 0.02;      // the dial's underside: tube and pins end there, clear of the movement
    const make = (name, parts, y = 0) => {
      const g = new THREE.Group(); g.name = name; g.position.y = y; group.add(g);
      for (const [part, list, m] of parts) { const o = new THREE.Mesh(merge(list), m); o.name = part; o.castShadow = o.receiveShadow = true; own.push(o.geometry); g.add(o); }
      return g;
    };
    const solid = (line, holes, z0, z1, bevel) => { const p = plate(line, { holes, z0, z1, bevel, steps: 3 }); return [clean(p.top), clean(p.edge)]; };
    /** A frame with its windows and their fillings, which lie a little under the lacquer. */
    const cathedral = (h, z) => {
      const windows = h.windows.map(windowLine), t = D.handThick;
      return { frame: solid(frameLine(h), windows, z, z + t, 0.045), fill: windows.flatMap((w) => solid(w, [], z + 0.01, z + t - 0.03, 0.012)) };
    };
    const hz = D.hourZ, mz = D.minuteZ, sz = D.secondsZ, t = D.handThick, a = cathedral(H.hour, hz), b = cathedral(H.minute, mz), hourTop = hz + t + 0.02, minuteTop = mz + t + 0.05, smallTop = sz + t + 0.015;

    const hour = make('hour', [['hour hand', [...a.frame, hub(H.hub[0], PIN.bore, hz - 0.03, hourTop), clean(lathe([[[PIN.r, under], [0.62, under]], [[0.62, under], [0.62, hz]]], { segs: 48 }))], lacquer], ['hour hand lume', a.fill, lume]]);
    const minute = make('minute', [['minute hand', [...b.frame, hub(H.hub[1], PIN.bore, mz - 0.05, minuteTop)], lacquer], ['minute hand lume', b.fill, lume], ['hands pin', [pin(PIN.r, under, D.pinZ, 0.05)], steel]]);
    const s = H.second, [far, r] = s.weight, neck = Math.sqrt(r * r - (s.half * 0.98) ** 2);
    const disc = Array.from({ length: 29 }, (_, i) => { const from = Math.asin(s.half * 0.98 / r), q = Math.PI / 2 - from - (2 * Math.PI - 2 * from) * i / 28; return [r * Math.cos(q), -far + r * Math.sin(q)]; }).reverse();
    const bar = [...disc, [s.half * 0.98, -far + neck + 0.02], [s.half, 0], [s.half * 0.97, s.point], [s.half * 0.45, (s.point + s.long) / 2 + 0.03], [0, s.long], [-s.half * 0.45, (s.point + s.long) / 2 + 0.03], [-s.half * 0.97, s.point], [-s.half, 0], [-s.half * 0.98, -far + neck + 0.02]];
    const seconds = make('seconds', [['seconds hand', [...solid(bar, [], sz, sz + t, 0.04), hub(s.hub, PIN.smallBore, sz - 0.03, smallTop, 0.045)], face.seconds === 'steel' ? steel : lacquer], ['seconds pin', [pin(PIN.small, under, smallTop + 0.035, 0.035, 0.075)], steel]], P.subY);

    const stack = [['the small seconds\' floor', D.dialZ], ['the seconds hand', sz - 0.03], ['its pin', smallTop + 0.035], ['the hour hand', hz - 0.03], ['its hub', hourTop], ['the minute hand\'s hub', mz - 0.05], ['its top', minuteTop], ['the pin', D.pinZ], ['the crystal', size.domeUnder(0)]];
    for (let i = 1; i < stack.length; i++) if (stack[i][1] - stack[i - 1][1] < 0.02) report.warnings.push(`hands: ${stack[i][0]} does not clear ${stack[i - 1][0]}`);

    /** The reader's own time. Hour and minute hand glide, the small seconds step with the balance. */
    const tick = (now) => {
      const sec = now.getSeconds() + Math.floor(now.getMilliseconds() * BEAT / 1000) / BEAT, min = now.getMinutes() + (now.getSeconds() + now.getMilliseconds() / 1000) / 60;
      seconds.rotation.z = -sec * 6 * DEG; minute.rotation.z = -min * 6 * DEG; hour.rotation.z = -((now.getHours() % 12) + min / 60) * 30 * DEG;
    };
    return { group, tick, dispose() { for (const o of own) o.dispose(); } };
  },
});
