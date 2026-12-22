// The live display: a module 3479 as far as its owner sees it. Every segment is a small flat plate of its own in front of
// the reflector and is switched, never moved. The three buttons drive it as the manual says (index.js wires them).
//
// The group is named `hands`, because the flat dial (site/watch3d/flat.js) draws what is in that group live. Each child is one
// segment with userData.shown = { of, on }: the field of the clock it follows and, for each value, whether it is lit. Segments
// that no time of day lights (24H, the parts only the stopwatch uses) are in `extras`, outside it.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
import { COL } from './finish.js';
import { PLACES, COLON, DAYS, PM, outline, segmentsOf, lit, rule, checkSegments } from './segments.js';
import { roundPoly } from '../../kit/geo.js';

const LIGHT_FOR = 1.5;      // [E] seconds the light stays on after a press: the manual gives no figure
const ALARM = [12, 0];      // [E] the alarm's time: the manual gives no factory setting

const plate = (lines, z) => {
  const s = new THREE.Shape(lines[0].map(p => new THREE.Vector2(p[0], p[1])));
  s.holes = lines.slice(1).map(l => new THREE.Path(l.map(p => new THREE.Vector2(p[0], p[1]))));
  const g = new THREE.ShapeGeometry(s, 1);
  g.translate(0, 0, z);
  return g;
};
const circle = (x, y, r, n = 24) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(i / n * 2 * Math.PI), y + r * Math.sin(i / n * 2 * Math.PI)]);
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

// The fixed signs. Each is a list of [outline, ...holes].
const at = (x, y, list) => list.map(lines => lines.map(l => l.map(([a, b]) => [x + a, y + b])));
const letterP = (c, s) => [[[...rect(0, 0, s, c).slice(0, 2), [s, 0.40 * c], [0.42 * c, 0.40 * c], [0.66 * c, 0.52 * c], [0.70 * c, 0.70 * c], [0.66 * c, 0.88 * c], [0.42 * c, c], [0, c]], [[s, 0.58 * c], [s, 0.83 * c], [0.40 * c, 0.83 * c], [0.50 * c, 0.77 * c], [0.52 * c, 0.70 * c], [0.50 * c, 0.63 * c], [0.40 * c, 0.58 * c]]]];
const letterM = (c, s) => [[[[0, 0], [s, 0], [s, 0.68 * c], [0.40 * c, 0], [0.55 * c, 0], [0.95 * c - s, 0.68 * c], [0.95 * c - s, 0], [0.95 * c, 0], [0.95 * c, c], [0.72 * c, c], [0.475 * c, 0.30 * c], [0.23 * c, c], [0, c]]]];
const letterH = (c, s) => [[[[0, 0], [s, 0], [s, 0.41 * c], [0.76 * c - s, 0.41 * c], [0.76 * c - s, 0], [0.76 * c, 0], [0.76 * c, c], [0.76 * c - s, c], [0.76 * c - s, 0.59 * c], [s, 0.59 * c], [s, c], [0, c]]]];
const figure2 = (c, s) => [[[[0, 0], [0.66 * c, 0], [0.66 * c, s], [0.26 * c, s], [0.58 * c, 0.44 * c], [0.66 * c, 0.68 * c], [0.60 * c, 0.88 * c], [0.45 * c, c], [0.21 * c, c], [0.06 * c, 0.88 * c], [0.01 * c, 0.67 * c], [0.18 * c, 0.67 * c], [0.23 * c, 0.80 * c], [0.33 * c, 0.84 * c], [0.44 * c, 0.79 * c], [0.47 * c, 0.67 * c], [0.41 * c, 0.52 * c], [0, 0.17 * c]]]];
const figure4 = (c, s) => [[[[0.40 * c, 0], [0.40 * c + s, 0], [0.40 * c + s, 0.22 * c], [0.70 * c, 0.22 * c], [0.70 * c, 0.38 * c], [0.40 * c + s, 0.38 * c], [0.40 * c + s, c], [0.38 * c, c], [0, 0.38 * c], [0, 0.22 * c], [0.40 * c, 0.22 * c]], [[0.40 * c, 0.38 * c], [0.17 * c, 0.38 * c], [0.40 * c, 0.75 * c]]]];
// the alarm's sound: a solid half disc and five bars bowed the same way, thinning to the right
const bars = () => {
  const y = 2.605, h = 0.425, bow = (x, w, k = 0.13) => { const p = []; for (let i = 0; i <= 8; i++) { const t = -1 + i / 4; p.push([x + w + k * (1 - t * t), y + h * t]); } for (let i = 8; i >= 0; i--) { const t = -1 + i / 4; p.push([x + k * (1 - t * t), y + h * t]); } return p; };
  const first = bow(-8.45, 0.30, 0.20).slice(0, 9).concat([[-8.45, y + h], [-8.45, y - h]]);
  return [[first], ...[[-7.98, 0.19], [-7.62, 0.17], [-7.26, 0.15], [-6.93, 0.13], [-6.62, 0.11]].map(([x, w]) => [bow(x, w)])];
};
// the hourly signal: a bell drawn as a line, with its clapper
const bell = () => {
  const x = -5.21, y = 2.6, s = 0.12;
  const body = (d) => roundPoly([[-0.50 + d * 1.9, -0.36 + d, 0.03], [0.50 - d * 1.9, -0.36 + d, 0.03], [0.32 - d, -0.12, 0.08], [0.30 - d, 0.42 - d, 0.24], [-0.30 + d, 0.42 - d, 0.24], [-0.32 + d, -0.12, 0.08]], 0.02, 5);
  return at(x, y, [[body(0), body(s).reverse()], [rect(-0.07, 0.36, 0.07, 0.60)], [roundPoly([[-0.13, -0.60, 0.1], [0.13, -0.60, 0.1], [0.13, -0.30, 0.02], [-0.13, -0.30, 0.02]], 0.05, 4)]]);
};

export async function buildDisplay({ F, frozen = false, report }) {
  const hands = new THREE.Group(), extras = new THREE.Group(), segs = [];
  hands.name = 'hands'; extras.name = 'display extras';
  report.warnings.push(...checkSegments().map(f => `display: ${f}`));

  const add = (lines, shown, tag) => {
    const list = Array.isArray(lines[0][0][0]) ? lines : [lines];
    const make = (z, mat, dx = 0, dy = 0) => {
      const g = new THREE.Group();
      for (const l of list) { const m = new THREE.Mesh(plate(l, z), mat); m.position.set(dx, dy, 0); g.add(m); }
      return g;
    };
    const o = make(D.digitZ, F.digit), shade = make(D.groundZ + 0.02, F.digitShadow, 0.05, -0.10);
    shade.children.forEach(m => { m.userData.shade = true; });
    o.add(shade);
    o.name = tag;
    const never = shown && !shown.on.includes('1');
    if (shown && !never) o.userData.shown = shown;
    (never ? extras : hands).add(o);
    segs.push(o);
    return o;
  };
  const digits = {};
  for (const place of Object.keys(PLACES)) {
    digits[place] = {};
    for (const seg of segmentsOf(place)) digits[place][seg] = add([outline(place, seg)], rule(place, seg), `${place} ${seg}`);
  }
  const colon = add(COLON.at.map(([x, y]) => [circle(x, y, COLON.r)]), null, 'colon');
  const pm = add([...at(-8.48, 0.64, letterP(0.96, 0.19)), ...at(-7.62, 0.64, letterM(0.96, 0.19))].map(l => l), PM, 'pm');
  const h24 = add([...at(-6.3, 0.64, figure2(1.0, 0.17)), ...at(-5.46, 0.64, figure4(1.0, 0.17)), ...at(-4.58, 0.64, letterH(1.0, 0.19))], { of: 'hour', on: '0'.repeat(24) }, '24h');
  const alarmSign = add(bars(), null, 'alarm'), signalSign = add(bell(), null, 'signal');

  // The light, by day: a white wash over the reflector, under the digits. In the night view the kit lights the reflector itself.
  const wash = new THREE.Mesh(plate([roundPoly([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [x * D.window.w / 2, D.window.y + y * D.window.h / 2, D.window.r]), 0.7, 6)], D.groundZ + 0.01), F.wash);
  wash.name = 'display light'; wash.visible = false;
  extras.add(wash);

  // ---- the module
  const S = { mode: 'time', h24: false, light: 0, alarm: true, signal: true, sw: { run: false, sum: 0, split: null } };
  let clock = 0;     // seconds, from the stage's dt: the stopwatch's own time
  const two = (n) => String(n).padStart(2, '0'), blank = (n) => String(n).padStart(2, ' ');
  const show = (place, ch) => { for (const seg in digits[place]) digits[place][seg].visible = lit(place, seg, ch); };
  const pair = (name, text) => { show(`${name}1`, text[0]); show(`${name}0`, text[1]); };
  const hours = (h) => blank(S.h24 ? h : h % 12 || 12);

  function draw(date) {
    const h = date.getHours();
    colon.visible = true;
    alarmSign.visible = S.alarm; signalSign.visible = S.signal;
    if (S.mode === 'time' || S.mode === 'set') {
      pair('day', DAYS[date.getDay()]); pair('date', blank(date.getDate()));
      pair('hour', hours(h)); pair('min', two(date.getMinutes()));
      pair('sec', S.mode === 'set' && date.getMilliseconds() >= 500 ? '  ' : two(date.getSeconds()));
      pm.visible = !S.h24 && h >= 12; h24.visible = S.h24;
    } else if (S.mode === 'alarm') {
      pair('day', 'AL'); pair('date', '  '); pair('hour', hours(ALARM[0])); pair('min', two(ALARM[1])); pair('sec', '  ');
      pm.visible = !S.h24 && ALARM[0] >= 12; h24.visible = S.h24;
    } else {
      const s = S.sw.split !== null ? S.sw.split : elapsed(), c = Math.floor(s * 100 + 1e-6);
      pair('day', 'ST'); pair('date', '  '); pair('hour', two(Math.floor(c / 6000) % 60)); pair('min', two(Math.floor(c / 100) % 60)); pair('sec', two(c % 100));
      pm.visible = h24.visible = false;
    }
  }
  const elapsed = () => Math.min(3599.99, S.sw.sum + (S.sw.run ? clock - S.sw.from : 0));

  const buttons = {
    light() {                                      // A
      S.light = LIGHT_FOR;
      if (S.mode !== 'stopwatch') return;
      if (S.sw.split !== null) S.sw.split = null;  // the split is let go
      else if (S.sw.run) S.sw.split = elapsed();   // or held
      else S.sw.sum = 0;                           // or, stopped, the time is cleared
    },
    mode() { S.mode = { time: 'alarm', alarm: 'stopwatch', stopwatch: 'set', set: 'time' }[S.mode]; if (S.mode === 'set') S.sw.split = null; },   // B
    start() {                                      // C
      if (S.mode === 'time') S.h24 = !S.h24;
      else if (S.mode === 'alarm') { const k = (S.alarm ? 2 : 0) + (S.signal ? 1 : 0), next = { 3: [false, false], 0: [true, false], 2: [false, true], 1: [true, true] }[k]; [S.alarm, S.signal] = next; }
      else if (S.mode === 'stopwatch') { if (S.sw.run) { S.sw.sum = elapsed(); S.sw.run = false; } else { S.sw.from = clock; S.sw.run = true; } }
    },
  };

  const front = new THREE.Color(COL.digit), side = new THREE.Color(COL.digitSide), way = new THREE.Vector3(), mine = new THREE.Vector3(), q = new THREE.Quaternion();
  function tick(date, dt = 0, camera) {
    if (!frozen) { clock += dt; S.light = Math.max(0, S.light - dt); }
    draw(date);
    F.wash.opacity = 0.5 * Math.min(1, S.light / 0.25);
    wash.visible = S.light > 0;
    if (camera) {                                  // a lit segment is black from the front and blue from the side
      hands.getWorldQuaternion(q);
      mine.set(0, 0, 1).applyQuaternion(q);
      way.setFromMatrixPosition(camera.matrixWorld).sub(hands.getWorldPosition(new THREE.Vector3())).normalize();
      const t = Math.min(1, Math.max(0, (Math.acos(Math.min(1, Math.abs(mine.dot(way)))) * 180 / Math.PI - 24) / 34));
      F.digit.color.lerpColors(front, side, t * t * (3 - 2 * t));
    }
  }
  const group = new THREE.Group();
  group.name = 'display';
  group.add(hands, extras);
  return { group, hands, tick, buttons, state: S };
}
