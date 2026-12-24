// The hands: syringe-shaped hour and minute hands of white gold with a sunk filling of luminous paste, the straight central stopwatch hand with its
// spear of a tail, and the two small leaf-shaped hands, small seconds at 9 and the minute counter at 3. On the 5172G-001 the stopwatch hand is grey
// and the small ones are white; on the 5172G-010 all five are charcoal.
//
// Every outline was read off the maker's straight front picture, each hand turned upright and enlarged to 90 to 240 px a mm (the hands stand at 10:09,
// the stopwatch at zero). An outline is [distance from the pivot, half width]; both sides are the same.
import * as THREE from '../../vendor/three.module.js';
import { arc, lathe, merge, rng } from '../../kit/geo.js';
import { plate, ringPts } from '../../kit/finishes.js';
import { BEAT } from './chrono.js';

const HOUR = {
  side: [[1.05, 0.31], [1.52, 0.31], [1.62, 0.36], [1.9, 0.815], [6.5, 0.815], [6.64, 0.68], [6.8, 0.52], [7.0, 0.385], [7.25, 0.295], [7.6, 0.225], [8.1, 0.165], [8.7, 0.125], [9.38, 0.1]],
  window: [[1.78, 0], [2.0, 0.455], [6.32, 0.455], [6.85, 0]], boss: 1.2,
};
const MINUTE = {
  side: [[0.85, 0.3], [1.62, 0.3], [1.7, 0.34], [2.0, 0.8], [10.35, 0.8], [10.5, 0.65], [10.7, 0.49], [10.95, 0.37], [11.3, 0.285], [11.8, 0.205], [12.5, 0.145], [13.3, 0.108], [14.4, 0.085]],
  window: [[1.9, 0], [2.12, 0.47], [10.1, 0.47], [10.66, 0]], boss: 1.03,
};
const SWEEP = { head: [[0.6, 0.24], [0.8, 0.165], [1.05, 0.13], [3, 0.12], [15.27, 0.08]], tail: [[-0.6, 0.29], [-0.8, 0.27], [-4.75, 0.58], [-5.18, 0]], boss: 0.71 };
const SMALL = { head: [[0.5, 0.17], [0.62, 0.135], [1.0, 0.142], [1.6, 0.2], [2.25, 0.268], [2.7, 0.238], [3.4, 0.17], [4.2, 0.115], [4.7, 0.09], [4.81, 0.06], [4.86, 0.0]],
  tail: [[-0.5, 0.17], [-0.62, 0.145], [-0.9, 0.18], [-1.3, 0.235], [-1.75, 0.09], [-1.88, 0.045], [-1.92, 0]], boss: 0.6 };

/** Head, boss and tail as one closed outline, anticlockwise. The boss is a circle about the pivot; head and tail grow out of it. */
function handOutline(head, tail, boss) {
  const up = Math.asin(Math.min(1, head[0][1] / boss)), right = [], left = [];
  const start = head.filter(([d, w]) => Math.hypot(d, w) >= boss - 1e-6);
  if (tail) {
    const down = Math.asin(Math.min(1, tail[0][1] / boss)), end = tail.filter(([d, w]) => Math.hypot(d, w) >= boss - 1e-6);
    right.push(...end.slice().reverse().map(([d, w]) => [w, d]));
    right.push(...arc(0, 0, boss, -Math.PI / 2 + down, Math.PI / 2 - up, 22));
    left.push(...arc(0, 0, boss, Math.PI / 2 + up, Math.PI * 1.5 - down, 22));
    left.push(...end.map(([d, w]) => [-w, d]));
  } else {
    right.push(...arc(0, 0, boss, -Math.PI / 2, Math.PI / 2 - up, 26));
    left.push(...arc(0, 0, boss, Math.PI / 2 + up, Math.PI * 1.5, 26, false).slice(0, -1));
  }
  const top = [...start.map(([d, w]) => [w, d]), ...start.slice().reverse().map(([d, w]) => [-w, d])];
  const all = [...right, ...top, ...left];
  return all.filter((p, i) => { const q = all[(i + all.length - 1) % all.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.004; });
}
const windowOutline = (w) => [...w.map(([d, x]) => [x, d]), ...w.slice(1, -1).reverse().map(([d, x]) => [-x, d])];

export async function buildHands({ M, F, D, look, frozen, report }) {
  const group = new THREE.Group(), more = new THREE.Group(), made = []; more.name = 'stopwatch hands';
  const c = look.hands, charcoal = look.ref === '5172G-010';
  const mat = (o) => { const m = new THREE.MeshPhysicalMaterial(o); made.push(m); return m; };
  const flat = mat({ name: 'hands, flat', color: c.metal, metalness: 1, roughness: charcoal ? 0.36 : 0.26, envMapIntensity: charcoal ? 1.7 : 1.25 });
  const edge = mat({ name: 'hands, edge', color: c.metal, metalness: 1, roughness: 0.09, envMapIntensity: charcoal ? 1.9 : 1.2 });
  // the paste is a little cloudy: soft grey patches of about a third of a millimetre
  const N = 64, px = new Uint8Array(N * N * 4), rnd = rng(5172), cell = Array.from({ length: 256 }, () => rnd());
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i / 4, y = j / 4, a = Math.floor(x), b = Math.floor(y), f = x - a, g = y - b, q = (u, v) => cell[(u % 16) + 16 * (v % 16)], k = (q(a, b) * (1 - f) + q(a + 1, b) * f) * (1 - g) + (q(a, b + 1) * (1 - f) + q(a + 1, b + 1) * f) * g, w = Math.round(255 * (0.94 + 0.035 * k + 0.025 * rnd())); px.set([w, w, w, 255], 4 * (j * N + i)); }
  const cloud = new THREE.DataTexture(px, N, N); cloud.wrapS = cloud.wrapT = THREE.RepeatWrapping; cloud.magFilter = THREE.LinearFilter; cloud.minFilter = THREE.LinearMipmapLinearFilter; cloud.generateMipmaps = true; cloud.colorSpace = THREE.SRGBColorSpace; cloud.needsUpdate = true;
  const lume = mat({ name: 'hands, lume', color: c.lume, metalness: 0, roughness: 0.75, map: cloud }); lume.userData.lume = { color: look.glow.color, strength: look.glow.strength };
  const sweepM = mat({ name: 'stopwatch hand', color: c.chrono, metalness: charcoal ? 1 : 0.75, roughness: charcoal ? 0.38 : 0.42, envMapIntensity: charcoal ? 1.7 : 1.15 });
  const smallM = charcoal ? sweepM : mat({ name: 'small hands', color: c.small, metalness: 0, roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.15 });
  const mesh = (g, m, to, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; to.add(o); return o; };
  const laid = (g) => { const p = g.attributes.position, u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { u[2 * i] = p.getX(i) / 5; u[2 * i + 1] = p.getY(i) / 5; } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); };
  const hand = (name, to, x = 0, y = 0) => { const h = new THREE.Group(); h.name = name; h.position.set(x, y, 0); to.add(h); return h; };
  const tube = (r, z0, z1) => lathe([[[r, z0], [r, z1]]], { segs: 48 });
  const T = D.dialTop;

  // hour and minute: a flat blank with polished, bevelled edges outside and round the window; the paste lies 0.05 below the rim on a thin floor
  const syringe = (spec, up, bore, foot, name) => {
    const h = hand(name, group), z0 = T + up, z1 = z0 + D.handT, hole = windowOutline(spec.window);
    const b = plate(handOutline(spec.side, null, spec.boss), { holes: [hole, ringPts(bore, 32)], z0, z1, bevel: 0.06, holeBevel: 0.035 });
    mesh(b.top, flat, h, `${name}, flat`);
    mesh(merge([b.edge, tube(foot, T - 0.3, z0 + 0.02).toNonIndexed()].map((g) => { const k = g.index ? g.toNonIndexed() : g; return k; })), edge, h, `${name}, edge`);
    mesh(plate(hole.map(([x, y]) => [x * 1.06, y]), { z0: z0 + 0.03, z1: z1 - 0.05, bevel: 0 }).top, lume, h, `${name}, lume`); laid(h.children[h.children.length - 1].geometry);
    return h;
  };
  const hour = syringe(HOUR, D.hourUp, 0.8, 0.95, 'hour'), minute = syringe(MINUTE, D.minuteUp, 0.52, 0.78, 'minute');

  // the stopwatch hand: flat, sharp-edged and dull, with a small polished pin through it
  const pin = (r, z0, z1) => lathe([[[r + 0.1, z0], [r + 0.1, z0 + 0.05], [r + 0.03, z0 + 0.1], [r, z1 - 0.05], [r - 0.05, z1], [0.075, z1]]], { segs: 40 });
  const eye = (z) => lathe([[[0.08, z - 0.02], [0, z - 0.02]]], { segs: 24 });       // the dark hollow in the pin's end
  const flatHand = (spec, z0, t, bore, m, bevel) => { const b = plate(handOutline(spec.head, spec.tail, spec.boss), { holes: bore ? [ringPts(bore, 28)] : [], z0, z1: z0 + t, bevel, holeBevel: 0.02 }); return merge([b.top, b.edge]); };
  const sweep = hand('stopwatch', more), zs = T + D.chronoUp;
  mesh(flatHand(SWEEP, zs, D.chronoT, 0.2, sweepM, 0.03), sweepM, sweep, 'stopwatch, blade');
  mesh(merge([pin(0.13, zs + D.chronoT - 0.02, T + D.pinTop), tube(0.5, T + D.minuteUp, zs + 0.01)]), edge, sweep, 'stopwatch, pin'); mesh(eye(T + D.pinTop), F.dark, sweep, 'stopwatch, pin end');

  // the two small hands: lacquered leaves with a rounded edge, their boss a soft dome with the pin's end sunk in it
  const small = (name, to, x) => {
    const h = hand(name, to, x, D.subY), z0 = T + D.subUp, z1 = z0 + 0.13;
    const boss = lathe([[[SMALL.boss, z0], [SMALL.boss, z0 + 0.07], ...arc(SMALL.boss - 0.16, z0 + 0.07, 0.16, 0, Math.PI / 2, 5, true), [0.2, z0 + 0.235], [0.13, z0 + 0.2]]], { segs: 44 }).toNonIndexed();
    mesh(merge([flatHand(SMALL, z0, 0.13, 0, smallM, 0.05), boss]), smallM, h, `${name}, blade`);
    mesh(lathe([[[0.13, T - 0.3], [0.13, z1 + 0.05], [0.1, z1 + 0.075], [0, z1 + 0.08]]], { segs: 24 }), edge, h, `${name}, pin`);
    return h;
  };
  const seconds = small('seconds', group, -D.subX), counter = small('minute counter', more, D.subX);

  // the lengths, read back from what was built
  const reach = (h) => { let up = -9, down = 9; h.traverse((o) => { if (!o.geometry) return; o.geometry.computeBoundingBox(); up = Math.max(up, o.geometry.boundingBox.max.y); down = Math.min(down, o.geometry.boundingBox.min.y); }); return [up, down]; };
  for (const [h, up, down] of [[hour, D.hourLen], [minute, D.minuteLen], [sweep, D.chronoLen, D.chronoTail], [seconds, D.subLen, D.subTail], [counter, D.subLen, D.subTail]]) {
    const [u, d] = reach(h);
    if (Math.abs(u - up) > 0.03 || (down && Math.abs(-d - down) > 0.03)) report.warnings.push(`hands: ${h.name} reaches ${u.toFixed(2)} and ${(-d).toFixed(2)}, not ${up} and ${down || 'its boss'}`);
  }

  let chrono = null;
  const turn = (h, deg) => { h.rotation.z = -deg * Math.PI / 180; };
  return {
    group, more,
    follow(k) { chrono = k; },
    tick(date) {
      const s = date.getSeconds() + Math.floor(date.getMilliseconds() * BEAT / 1000) / BEAT, m = date.getMinutes() + s / 60, h = (date.getHours() % 12) + m / 60;
      turn(hour, h * 30); turn(minute, m * 6); turn(seconds, s * 6);
      const r = chrono ? chrono.read() : { seconds: 0, minutes: 0 };
      turn(sweep, r.seconds); turn(counter, r.minutes);
    },
    dispose() { for (const m of made) m.dispose(); cloud.dispose(); },
  };
}
