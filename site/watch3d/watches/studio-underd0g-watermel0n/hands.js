// The five hands: black, cut from flat sheet with a small bevel all round. Hour and minute are batons with a square-shouldered point and a
// stripe of lume let into them; the stopwatch's two hands end in white. Widths and lengths are read off the maker's straight-on photo
// (22.8 px a mm) and checked on its close one (37 px a mm).
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { plate } from '../../kit/finishes.js';
import { D } from './dims.js';
import { BEAT } from './chrono.js';

const T = Math.PI * 2;
const arcPts = (r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [r * Math.sin(a), r * Math.cos(a)]; });   // clock angles

/** Half an outline [half width, y] from the foot to the tip, joined to a round boss of radius R, and mirrored. */
function outline(R, right, n = 40) {
  const w = right[0][0], a = Math.asin(Math.min(1, w / R)), body = [...right], left = body.slice().reverse().filter(p => p[0] > 1e-6).map(([x, y]) => [-x, y]);
  return [...body, ...left, ...arcPts(R, -a, -(T - a), n).slice(1, -1)];
}

/** A hand's sheet: its flat top and bevelled edge in one mesh. */
function sheet(name, pts, z1, thick, mat, { holes = [], bevel = 0.045, holeBevel = 0.012 } = {}) {
  const { top, edge } = plate(pts, { holes, z0: z1 - thick, z1, bevel, holeBevel });
  const m = new THREE.Mesh(merge([top, edge]), mat);
  m.name = name; m.castShadow = m.receiveShadow = true;
  return m;
}
/** A turned disc or tube on the axis: runs of [r, z]. */
function turned(name, runs, mat, segs = 48) {
  const m = new THREE.Mesh(lathe(runs, { segs }), mat);
  m.name = name; m.castShadow = m.receiveShadow = true;
  return m;
}
/** A disc with a rolled edge, open in the middle down to `hole`. */
const disc = (r, z0, z1, hole, e = 0.05) => [[[r, z0], [r, z1 - e]], [[r, z1 - e], [r - e * 0.3, z1 - e * 0.3], [r - e, z1]], [[r - e, z1], [hole + e * 0.6, z1]], [[hole + e * 0.6, z1], [hole, z1 - e * 0.6]], [[hole, z1 - e * 0.6], [hole, z0]]];

// Hour and minute. [R] 0.99 wide, the lume 0.35; the point is 45 degrees a side, the minute hand's a little blunt.
const HALF = 0.495, STRIPE = 0.175;
function baton(F, name, L, blunt, stripe0, R, z1) {
  const g = new THREE.Group(); g.name = name;
  const s = L - (HALF - blunt) * 1.02, tip = blunt > 0 ? [[blunt, L - 0.02], [blunt * 0.55, L]] : [[0, L]];
  // the stripe: square at the foot, a pointed arch under the tip
  const e = s - 0.02, arch = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [STRIPE * Math.cos(t * Math.PI / 2) ** 0.8, e - 0.34 + 0.34 * t]; });
  const slot = (d) => { const p = [[STRIPE - d, stripe0 + d], ...arch.map(([x, y]) => [Math.max(0, x - d), y - d])]; return [...p, ...p.slice(0, -1).reverse().map(([x, y]) => [-x, y])]; };
  g.add(sheet(`${name} hand`, outline(R, [[HALF, Math.sqrt(R * R - HALF * HALF)], [HALF, s], ...tip]), z1, 0.16, F.handBlack, { holes: [slot(0)] }));
  // lume lies a hair under the face, as poured lume does; its sheet closes the slot from below
  const { top } = plate(slot(-0.012), { z0: z1 - 0.12, z1: z1 - 0.022, bevel: 0 });
  const lume = new THREE.Mesh(top, F.lume); lume.name = `${name} lume`; lume.receiveShadow = true; g.add(lume);
  return g;
}

/** A thin hand with a white end: `half` gives its half width at y. The black part and the white part are one sheet, cut across. */
function needle(F, name, { L, white, R, half, z1, tail = null, hole }) {
  const g = new THREE.Group(); g.name = name; const thick = 0.13, cut = L - white;
  const a = Math.asin(half(R) / R), h0 = [half(R), Math.sqrt(R * R - half(R) ** 2)];
  const up = [h0, [half(cut), cut]], up2 = up.slice().reverse().map(([x, y]) => [-x, y]);
  let foot;
  if (tail) { const b = Math.asin(tail[0][0] / R), t = tail.map(([x, y]) => [x, -y]); foot = [...arcPts(R, -a, -(Math.PI - b), 18).slice(1), ...t.map(([x, y]) => [-x, y]).slice(1), ...t.slice(1).reverse(), ...arcPts(R, Math.PI - b, a, 18).slice(0, -1)]; }
  else foot = arcPts(R, -a, -(T - a), 36).slice(1, -1);
  const round = Array.from({ length: 24 }, (_, i) => [hole * Math.cos(i / 24 * T), hole * Math.sin(i / 24 * T)]);
  g.add(sheet(`${name} hand`, [...up, ...up2, ...foot], z1, thick, F.handBlack, { holes: [round], bevel: 0.035 }));
  if (white) g.add(sheet(`${name} tip`, [[half(cut), cut - 0.03], [half(L), L - 0.03], [half(L) * 0.5, L], [-half(L) * 0.5, L], [-half(L), L - 0.03], [-half(cut), cut - 0.03]], z1 + 0.006, thick + 0.004, F.handWhite, { bevel: 0.03 }));
  return g;
}

/** Each hand moves as one body, so its pieces of one material are one mesh. */
function tidy(g) {
  const by = new Map();
  for (const m of [...g.children]) { m.updateMatrix(); m.geometry.applyMatrix4(m.matrix); if (!by.has(m.material)) by.set(m.material, []); by.get(m.material).push(m); }
  g.clear();
  for (const [mat, list] of by) { const m = new THREE.Mesh(merge(list.map(o => (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry))), mat); m.name = list[0].name; m.castShadow = m.receiveShadow = true; g.add(m); }
  return g;
}

export function buildHands({ F }) {
  const group = new THREE.Group(), small = new THREE.Group();
  const at = (o, x) => { o.position.x = x; return o; };

  // --- hour and minute, with their round feet: the hour's 2.48 across, the minute's 2.0 on top of it [R]
  const hour = baton(F, 'hour', D.hourLen, 0, 1.33, 1.24, D.hourZ);
  hour.add(turned('hour pipe', [[[0.62, D.plateZ - 0.3], [0.62, D.hourZ - 0.1]]], F.handBlack));
  const minute = baton(F, 'minute', D.minuteLen, 0.07, 1.21, 1.0, D.minuteZ);
  minute.add(turned('minute pipe', [[[0.5, D.hourZ - 0.25], [0.5, D.minuteZ - 0.1]]], F.handBlack));

  // --- the stopwatch's seconds, over them all: boss, needle, and a stem that opens into a paddle [R]
  const chrono = needle(F, 'chrono seconds', { L: D.chronoLen, white: 1.4, R: 0.72, half: (y) => 0.125 - 0.0028 * y, z1: D.chronoZ, tail: [[0.2, 0.7], [0.235, 1.35], [0.375, 1.85], [0.375, D.chronoTail - 0.04], [0.335, D.chronoTail]], hole: 0.36 });
  chrono.add(turned('chrono seconds boss', disc(0.5, D.minuteZ - 0.1, D.capZ, 0.16), F.handBlack));

  // --- the two small ones
  const counterHalf = (y) => 0.14 - 0.012 * y, counter = needle(F, 'chrono minutes', { L: D.counterLen, white: 1.6, R: 0.5, half: counterHalf, z1: D.smallHandZ, hole: 0.25 });
  counter.add(turned('chrono minutes tube', disc(0.26, D.ringZ - 0.25, D.smallHandZ + 0.07, 0.12, 0.035), F.post, 32));
  const seconds = needle(F, 'seconds', { L: D.secondsLen, white: 0, R: 0.57, half: (y) => 0.1 + 0.008 * y, z1: D.smallHandZ - 0.12, hole: 0.24 });
  seconds.add(turned('seconds tube', disc(0.25, D.secondsZ - 0.25, D.smallHandZ - 0.05, 0.12, 0.035), F.handBlack, 32));
  at(seconds, -D.subX); at(counter, D.subX);

  // --- the middle post, seen down the hole in the boss, turns with nothing; it is the 'cap'
  const cap = new THREE.Group(); cap.name = 'cap';
  cap.add(turned('centre post', [[[0.17, D.plateZ - 0.3], [0.17, D.capZ - 0.14]], [[0.17, D.capZ - 0.14], [0, D.capZ - 0.14]]], F.post, 24));
  for (const [x, z] of [[-D.subX, D.smallHandZ - 0.2], [D.subX, D.smallHandZ - 0.06]]) cap.add(at(turned(x < 0 ? 'seconds post' : 'chrono minutes post', [[[0.16, D.secondsZ - 0.3], [0.16, z]], [[0.16, z], [0, z]]], F.post, 32), x));

  group.add(...[hour, minute, seconds, cap].map(tidy)); small.add(...[chrono, counter].map(tidy));
  const turn = (o, degrees) => { o.rotation.z = -degrees * Math.PI / 180; };
  return {
    group, small,
    tick(date) {
      const ms = date.getMilliseconds(), s = date.getSeconds() + ms / 1000, m = date.getMinutes() + s / 60, h = date.getHours() % 12 + m / 60;
      turn(hour, h * 30); turn(minute, m * 6);
      turn(seconds, Math.floor(s * BEAT + 1e-6) / BEAT * 6);     // the beat shows: six steps a second
    },
    setChrono({ seconds: a, minutes: b }) { turn(chrono, a); turn(counter, b); },
  };
}
