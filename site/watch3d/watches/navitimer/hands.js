// Hands: roof-shaped hour and minute hands with lume let into them, the red chronograph needle with its steel arrow of a
// counterweight, and the three register hands.
// The time comes from the clock passed to tick(); the chronograph keeps its own elapsed time.
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, bevelPlate, merge } from '../../kit/geo.js';
import { D } from './dims.js';
import { facets, dialSteel } from './applied.js';

// Heights above the dial plate, mm [E, from Breitling's three-quarter picture: low discs, one on another]. The crystal's
// inner face is 2.1 mm up over the tip of the red hand.
const Z = {
  hour: [0.62, 0.86],
  minute: [0.98, 1.2],
  chrono: [1.32, 1.44],
  sub: [0.1, 0.2],
};
const BEAT = 8;          // 28,800 vibrations an hour: eight steps of the seconds hands a second

const mesh = (geo, mat, name) => {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = true; m.receiveShadow = true;
  return m;
};

/** A disc with a wide chamfered edge, standing from z0 to z1, its top very slightly domed so the light moves on it. */
function boss(r, z0, z1, chamfer = 0.05, segs = 64) {
  return lathe([
    [[0, z0], [r, z0]], [[r, z0], [r, z1 - chamfer]], [[r, z1 - chamfer], [r - chamfer, z1]],
    [[r - chamfer, z1], [r * 0.6, z1 + 0.012], [r * 0.3, z1 + 0.018], [0, z1 + 0.02]],
  ], { segs });
}

/**
 * A roof-shaped hand: two long faces falling from a ridge, with the lume let into them. `out` is the right-hand edge from
 * the hub to the tip and `cut` the right-hand edge of the lume, both [x, y] and both starting and ending on the ridge.
 */
function roofHand(out, cut, z0, z1, fall) {
  const wide = Math.max(...out.map(p => p[0])), top = ([x, y]) => [x, y, z1 - fall * x / wide];
  const flip = (f) => f.map(([x, y, z]) => [-x, y, z]).reverse();
  const right = [];
  const n = out.length;
  for (let i = 1; i < n; i++) {
    const a = out[i - 1], b = out[i];
    right.push([[a[0], a[1], z0], [b[0], b[1], z0], top(b), top(a)]);
  }
  // the face between the outer edge and the ridge, less the lume
  const poly = [...out, ...[...cut].reverse()].map(p => new THREE.Vector2(p[0], p[1]));
  for (const t of THREE.ShapeUtils.triangulateShape(poly, [])) {
    const q = t.map(i => [poly[i].x, poly[i].y]);
    const up = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1]) > 0;
    right.push((up ? q : [q[0], q[2], q[1]]).map(top));
  }
  const floor = z1 - fall * Math.max(...cut.map(p => p[0])) / wide - 0.035;
  for (let i = 1; i < cut.length; i++) {
    const a = cut[i - 1], b = cut[i];
    right.push([[b[0], b[1], floor], [a[0], a[1], floor], top(a), top(b)]);
  }
  for (let i = 2; i < n; i++) right.push([[out[0][0], out[0][1], z0], [out[i][0], out[i][1], z0], [out[i - 1][0], out[i - 1][1], z0]]);
  const lume = [];
  for (let i = 2; i < cut.length; i++) lume.push([[...cut[0], floor + 0.01], [...cut[i - 1], floor + 0.01], [...cut[i], floor + 0.01]]);
  return { metal: facets([...right, ...right.map(flip)]), lume: facets([...lume, ...lume.map(flip)]) };
}

function mainHand(M, steel, name, { out, cut, z, hub, fall }) {
  const g = new THREE.Group();
  g.name = name;
  const made = roofHand(out, cut, z[0], z[1], fall);
  g.add(mesh(merge([made.metal, boss(hub, z[0] - 0.1, z[1] + 0.02).toNonIndexed()]), steel, `${name} blade`));
  const l = mesh(made.lume, M.lume, `${name} lume`);
  l.castShadow = false;
  g.add(l);
  g.position.z = D.dialZ;
  return g;
}

function chronoHand(M, steel) {
  const g = new THREE.Group();
  g.name = 'chronograph seconds hand';
  const [z0, z1] = Z.chrono;
  const needle = bevelPlate([[-0.135, 0.92], [0.135, 0.92], [0.12, 13.7], [0, 13.82], [-0.12, 13.7]], z0, z1, 0.035, { under: true });
  g.add(mesh(needle, M.red, 'chronograph needle'));
  // the steel half: hub, the stub that carries the needle, the arrow-shaped counterweight, and the turned pin
  const tail = roofHand([[0, -4.1], [0.38, -3.6], [0.14, -1.0], [0.16, -0.5], [0, -0.4]], [[0, -0.6], [0.001, -0.55], [0, -0.5]], z0, z1 + 0.05, 0.12).metal;
  const stub = bevelPlate([[-0.17, 0.5], [0.17, 0.5], [0.15, 0.95], [-0.15, 0.95]], z0 - 0.01, z1 + 0.02, 0.03, { under: true });
  const pin = lathe([
    [[0.27, z1 + 0.06], [0.27, z1 + 0.13], [0.22, z1 + 0.18]], [[0.22, z1 + 0.18], [0.15, z1 + 0.18]],
    [[0.15, z1 + 0.18], [0.1, z1 + 0.1], [0, z1 + 0.08]],
  ], { segs: 40 }).toNonIndexed();
  g.add(mesh(merge([boss(0.8, z0 - 0.1, z1 + 0.05).toNonIndexed(), tail, stub, pin]), steel, 'chronograph hub and counterweight'));
  g.position.z = D.dialZ;
  return g;
}

function subHand(M, steel, name, at) {
  const g = new THREE.Group();
  g.name = name;
  const [z0, z1] = Z.sub;
  const stick = bevelPlate([[-0.17, 0.2], [0.17, 0.2], [0.17, 3.75], [0, 4.42], [-0.17, 3.75]], z0, z1, 0.06, { drop: 0.05, under: true });
  const hub = lathe([
    [[0, z0 - 0.05], [0.6, z0 - 0.05]], [[0.6, z0 - 0.05], [0.6, z1]], [[0.6, z1], [0.54, z1 + 0.05]],
    [[0.54, z1 + 0.05], [0.3, z1 + 0.06]], [[0.3, z1 + 0.06], [0.3, z1 + 0.13], [0.25, z1 + 0.17]],
    [[0.25, z1 + 0.17], [0.14, z1 + 0.17]], [[0.14, z1 + 0.17], [0.09, z1 + 0.09], [0, z1 + 0.08]],
  ], { segs: 40 }).toNonIndexed();
  g.add(mesh(merge([stick, hub]), steel, `${name} stick`));
  g.add(mesh(lathe([[[0.2, -D.subInnerDrop], [0.2, z0]]], { segs: 20 }), M.dark, `${name} post`));
  g.position.set(at[0], at[1], D.dialZ);
  return g;
}

export function buildHands({ M, frozen = false, report }) {
  const group = new THREE.Group();
  group.name = 'hands';
  const steel = dialSteel(M);

  // Edges read off Breitling's front picture, to 0.05 mm. The faces fall by 13 degrees: at 22 the minute hand's left
  // face threw the main lamp straight at the front view at ten past ten, and the whole hand went white.
  const hour = mainHand(M, steel, 'hour hand', {
    z: Z.hour, hub: 1.38, fall: 0.15,
    out: [[0, 0.9], [0.36, 1.2], [0.64, 2.4], [0.64, 7.8], [0, 9.0]], cut: [[0, 2.2], [0.33, 2.6], [0.33, 7.25], [0, 7.8]],
  });
  const minute = mainHand(M, steel, 'minute hand', {
    z: Z.minute, hub: 1.1, fall: 0.12,
    out: [[0, 0.7], [0.24, 1.0], [0.5, 2.0], [0.5, 12.2], [0, 13.05]], cut: [[0, 2.5], [0.27, 2.9], [0.25, 11.7], [0, 12.1]],
  });
  const chronoSeconds = chronoHand(M, steel);
  const seconds = subHand(M, steel, 'running seconds hand', [-D.subOff, 0]);
  const minutes = subHand(M, steel, 'minute counter hand', [D.subOff, 0]);
  const hours = subHand(M, steel, 'hour counter hand', [0, -D.subOff]);
  // the cannon the hands ride on
  const post = mesh(lathe([[[1.0, D.dialZ - 0.05], [1.0, D.dialZ + Z.hour[0] - 0.1]], [[0.7, D.dialZ + Z.hour[1]], [0.7, D.dialZ + Z.chrono[0] - 0.1]]], { segs: 40 }), M.polished, 'hand post');
  group.add(hour, minute, chronoSeconds, seconds, minutes, hours, post);

  // --- chronograph: started and stopped by the top pusher, zeroed by the bottom one when stopped
  const chrono = {
    running: !frozen,
    elapsed: 0,
    back: null,              // fly-back animation after a reset
    toggle() { this.running = !this.running; this.back = null; },
    reset() {
      if (this.running) return false;
      this.back = { from: this.elapsed, t: 0 };
      this.elapsed = 0;
      return true;
    },
  };

  const turn = (hand, degrees) => { hand.rotation.z = -degrees * DEG; };
  const step = (s) => Math.floor(s * BEAT + 1e-6) / BEAT;

  function tick(now, dt) {
    const s = now.getSeconds() + now.getMilliseconds() / 1000;
    const m = now.getMinutes() + s / 60;
    const h = (now.getHours() % 12) + m / 60;
    turn(hour, h * 30);
    turn(minute, m * 6);
    turn(seconds, step(s) * 6);

    if (chrono.running) chrono.elapsed += dt;
    let e = step(chrono.elapsed);
    let cs = (e % 60) * 6, cm = ((e / 60) % 30) * 12, ch = ((e / 3600) % 12) * 30;
    if (chrono.back) {
      // hands snap home the short way round
      chrono.back.t = Math.min(1, chrono.back.t + dt / 0.22);
      const k = 1 - Math.pow(1 - chrono.back.t, 3), f = chrono.back.from;
      const home = (deg) => { const d = deg > 180 ? deg - 360 : deg; return d * (1 - k); };
      cs = home((f % 60) * 6); cm = home(((f / 60) % 30) * 12); ch = home(((f / 3600) % 12) * 30);
      if (chrono.back.t >= 1) chrono.back = null;
    }
    turn(chronoSeconds, cs); turn(minutes, cm); turn(hours, ch);
  }

  report.hands = { beat: BEAT, chronographRunning: chrono.running };
  return { group, tick, chrono, hands: { hour, minute, chronoSeconds, seconds, minutes, hours } };
}
