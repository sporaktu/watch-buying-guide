// Hands: flat white polished steel with a fine bevel all round, wide channels of grained cream lume set a little below the steel,
// and three round hubs that step up to the seconds hand's pinion. Each is drawn pointing at 12 and turned about Z in tick().
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, insetPoly, lathe, merge, polyArea, roundPoly } from '../../kit/geo.js';
import { D } from './dims.js';
import { grained } from './dial.js';
import { alike, buffer, circle, part } from './shapes.js';

const BEAT = 8;                       // 28,800 an hour: eight steps of the seconds hand a second
const T = { hour: 0.13, minute: 0.13, seconds: 0.11 }, SUNK = 0.045;   // [E]
const LUME = '#ae997c';               // painted so that it shows (199,172,133), as on Baltic's picture (dial.js, PAINT)
// [R] front-beads-of-rice at 26.85 px/mm, each hand turned upright and its edges read at half brightness, mm from the middle.
// NOT IN DIMS: the widths. The hour hand is 1.46 wide and the minute hand 1.26 (the brief has 1.17 and 1.05).
const HOUR = { tip: 9.12, half: 0.73, shoulder: 7.42, base: 1.72, neck: 0.5, hub: 1.23, lume: [0.48, 1.68, 7.36] };
const MINUTE = { tip: 12.9, half: 0.63, shoulder: 10.42, base: 1.52, neck: 0.45, hub: 1.03, lume: [0.37, 1.74, 10.36] };
const SECONDS = { tip: 13.4, stem: [0.1, 0.115, 0.125], dot: 7.86, ring: 0.72, lume: 0.565, hub: 0.67, tail: -3.37, disc: 0.43 };
const PINION = { r: 0.25, hole: 0.14 };

/** An outline from its right-hand half, listed from the tip down to the foot. Anticlockwise. */
const mirrored = (half) => { const o = [...half.map(([x, y]) => [-x, y]), ...half.slice().reverse()].filter((p, i, l) => Math.hypot(p[0] - l[(i + l.length - 1) % l.length][0], p[1] - l[(i + l.length - 1) % l.length][1]) > 1e-6); return polyArea(o) < 0 ? o.reverse() : o; };
/** The right side of a circle about (0, y), from where it is `from` wide at its top to where it is `to` wide at its foot. */
const side = (y, r, from, to, n = 22) => { const a = Math.asin(from / r), b = Math.PI - Math.asin(to / r); return Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [r * Math.sin(t), y + r * Math.cos(t)]; }); };
const sword = (h) => mirrored([[0.012, h.tip], [h.half, h.shoulder], [h.half, h.base], ...side(0, h.hub, h.neck, 0, 34)]);
const slot = ([w, a, b]) => roundPoly([[-w, a], [w, a], [w, b], [-w, b]], 0.1, 4);

/**
 * A flat piece with a bevel round it and slots right through: { flat, edge }. The outline and the slots run anticlockwise.
 * The flat is a hair crowned, so the light falls along it and turns over its width: truly flat it was one white from end to end,
 * like paper. [R] Baltic's hands run from (205,208,214) to (250,250,252).
 */
function plate(outline, slots, z0, z1, BEVEL = 0.06) {
  const ys = outline.map(p => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), flat = { P: [], N: [], U: [], C: [] }, edge = { P: [], U: [] };
  const tri = (...v) => { for (const p of v) { edge.P.push(p[0], p[1], p[2]); edge.U.push(p[0] / 9, p[1] / 9); } };
  const face = (...v) => { for (const [x, y, z] of v) {
    const t = (y - y0) / (y1 - y0), nx = x * 0.1, ny = (t - 0.5) * 0.3, l = Math.hypot(nx, ny, 1), g = 0.78 + 0.22 * t;
    flat.P.push(x, y, z); flat.N.push(nx / l, ny / l, 1 / l); flat.U.push(x / 9, y / 9); flat.C.push(g, g, g);
  } };
  const wall = (l, za, m, zb) => l.forEach((p, i) => { const j = (i + 1) % l.length; tri([...p, za], [...l[j], za], [...m[j], zb]); tri([...p, za], [...m[j], zb], [...m[i], zb]); });
  const top = insetPoly(outline, BEVEL), zs = z1 - BEVEL * 0.7, wide = slots.map(s => insetPoly(s, -0.02));
  wall(outline, z0, outline, zs); wall(outline, zs, top, z1);
  slots.forEach((s, i) => { const r = s.slice().reverse(); wall(r, z0, r, z1 - 0.014); wall(r, z1 - 0.014, wide[i].slice().reverse(), z1); });
  const v2 = (l) => l.map(p => new THREE.Vector2(p[0], p[1]));
  for (const [out, hs, z, up] of [[top, wide, z1, true], [outline, slots, z0, false]]) {
    const all = [out, ...hs].flat();
    for (const f of THREE.ShapeUtils.triangulateShape(v2(out), hs.map(s => v2(s.slice().reverse())))) {
      // the holes were handed over turned round, so their points are looked up the same way
      const [a, b, c] = f.map(i => { let k = i - out.length; if (k < 0) return out[i]; for (const h of hs) { if (k < h.length) return h[h.length - 1 - k]; k -= h.length; } return all[i]; });
      const ccw = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0;
      (up ? face : tri)([...a, z], [...(ccw === up ? b : c), z], [...(ccw === up ? c : b), z]);
    }
  }
  return { flat: buffer(flat.P, flat.N, flat.U, flat.C), edge: buffer(edge.P, null, edge.U) };
}
/** The lume in a slot: a flat bed that runs in under the steel's edge. */
function fill(s, z) {
  const P = [], U = [], out = insetPoly(s, -0.015);
  const [cx, cy] = [0, 1].map(k => s.reduce((v, p) => v + p[k], 0) / s.length);
  out.forEach((p, i) => { const q = out[(i + 1) % out.length]; for (const v of [p, q, [cx, cy]]) { P.push(v[0], v[1], z); U.push(v[0] / 2 + 0.5, v[1] / 2 + 0.5); } });
  return buffer(P, null, U);
}
/** A round step under or on a hand: an upright wall and, with `r0`, a flat top in to that radius. */
const step = (r, z0, z1, r0 = null) => lathe(r0 === null ? [[[r, z0], [r, z1]]] : [[[r, z0], [r, z1 - 0.025]], [[r, z1 - 0.025], [r - 0.025, z1]], [[r - 0.025, z1], [r0, z1]]], { segs: 48 });

export async function buildHands({ M, F, report }) {
  const group = new THREE.Group(); group.name = 'hands';
  const lume = grained(F.lume, M, LUME, 17, 0.07), face = F.hand.clone(), { hourZ: h, minuteZ: m, secondsZ: s, hubZ } = D;
  face.vertexColors = true;
  const hand = (name, { flat, edge }, steps, beds, more = []) => {
    const g = new THREE.Group(); g.name = name;
    g.add(part(flat, face, `${name} hand`), part(merge(alike([edge, ...steps])), F.polished, `${name} edges`), part(merge(alike(beds)), lume, `${name} lume`, { cast: false }), ...more);
    group.add(g); return g;
  };
  const hourSlot = slot(HOUR.lume), minuteSlot = slot(MINUTE.lume), dot = circle(SECONDS.lume, 44, 0, SECONDS.dot);
  const hour = hand('hour', plate(sword(HOUR), [hourSlot], h, h + T.hour), [step(0.8, D.dialZ - 0.05, h + 0.02), step(0.9, h + T.hour - 0.01, m - 0.1, 0.5)], [fill(hourSlot, h + T.hour - SUNK)]);
  const minute = hand('minute', plate(sword(MINUTE), [minuteSlot], m, m + T.minute), [step(0.6, h + T.hour, m + 0.02), step(0.52, m + T.minute - 0.01, s - 0.1, 0.2)], [fill(minuteSlot, m + T.minute - SUNK)]);
  const S = SECONDS, [w0, w1, w2] = S.stem;
  const outline = mirrored([[w0, S.tip], ...side(S.dot, S.ring, w1, w1, 26), ...side(0, S.hub, w2, w2, 26), ...side(S.tail, S.disc, w2, 0, 18)]);
  // the pinion: a polished tube end with a dark bore
  const tube = lathe([[[PINION.r, s + T.seconds - 0.02], [PINION.r, hubZ - 0.05]], [[PINION.r, hubZ - 0.05], [PINION.r - 0.045, hubZ]], [[PINION.r - 0.045, hubZ], [PINION.hole, hubZ - 0.012]], [[PINION.hole, hubZ - 0.012], [PINION.hole, hubZ - 0.14]]], { segs: 40 });
  const bore = lathe([[[PINION.hole + 0.02, hubZ - 0.12], [0.05, hubZ - 0.12]], [[0.05, hubZ - 0.12], [0, hubZ - 0.09]]], { segs: 24 });
  const seconds = hand('seconds', plate(outline, [dot], s, s + T.seconds, 0.035), [step(0.36, m + T.minute, s + 0.02), step(0.33, s + T.seconds - 0.01, s + T.seconds + 0.05, 0.2), tube], [fill(dot, s + T.seconds - SUNK)],
    [part(bore, F.gap, 'pinion bore', { cast: false })]);

  const gaps = [['hour hand over the round prints', h - (D.dialZ + 0.133)], ['minute hand over the hour hand', m - (h + T.hour)], ['seconds hand over the minute hand', s - (m + T.minute)], ['pinion under the crystal', D.glassInZ - hubZ]];
  for (const [what, g] of gaps) if (g < 0.1) report.warnings.push(`hands: ${what}: ${g.toFixed(3)} mm`);

  const turn = (o, deg) => { o.rotation.z = -deg * DEG; };
  return {
    group,
    tick(now) {
      const sec = now.getSeconds() + now.getMilliseconds() / 1000, min = now.getMinutes() + sec / 60, hr = now.getHours() % 12 + min / 60;
      const at = { hour: hr * 30, minute: min * 6, seconds: Math.floor(sec * BEAT + 1e-6) / BEAT * 6 };
      turn(hour, at.hour); turn(minute, at.minute); turn(seconds, at.seconds);
      report.hands = Object.fromEntries(Object.entries(at).map(([k, v]) => [k, +v.toFixed(3)]));
    },
    dispose() { lume.dispose(); face.dispose(); },
  };
}
