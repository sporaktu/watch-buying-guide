// The live display. segments.js says where every segment is, module.js what is lit; this file draws it:
//   the reflector, the figures 0 and 100 and the two level lines printed on the glass (always there, on or off),
//   the lit segments as one mesh whose pieces are chosen by its index, 0.3 mm in front of the reflector, with their faint shadow on it,
//   the segments that are off, seen only from a slant, as on the real liquid crystal, and the amber light.
//
// The flat dial (site/watch3d/flat.js) looks through an orthographic camera and can only switch the children of the group `hands` by the clock. For it the running
// figures are `pieces` in that group, each with userData.shown = { of, on }; only one of the two ways is ever visible.
import * as THREE from '../../vendor/three.module.js';
import { D, windowLine } from './dims.js';
import { COL } from './finish.js';
import { roundPoly } from '../../kit/geo.js';
import { DAYS, PRINTED, SEGMENTS, SEVEN, blocksOf, checkSegments, light } from './segments.js';
import { LIGHT_FOR, checkModule, makeModule, screens } from './module.js';

const CAST = [0.05, -0.10];                   // [R] where the shadow falls, on Casio's three-quarter picture
const SLANT = [22, 58], OFF = { light: 0.085, dark: 0.10 };   // [E] degrees off the front between which the unlit segments come up, and how strong they get
const FADE = [48, 76, 0.32];                  // [P] "a bit faded at some angles" (a WatchCrunch owner): the figures lose up to a third at a slant

/** Shapes [[outline, ...holes], ...] as triangles: [points, faces]. */
function tris(shapes) {
  const P = [], F = [];
  for (const s of shapes) {
    const n = P.length, [o, ...h] = s.map(l => l.map(p => new THREE.Vector2(p[0], p[1])));
    if (THREE.ShapeUtils.isClockWise(o)) o.reverse();
    for (const l of h) if (!THREE.ShapeUtils.isClockWise(l)) l.reverse();
    F.push(...THREE.ShapeUtils.triangulateShape(o, h).flat().map(i => i + n));
    for (const l of [o, ...h]) for (const p of l) P.push([p.x, p.y]);
  }
  return [P, F];
}
function flat(P, F, z, dynamic = 0) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap(([x, y]) => [x, y, z]), 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(P.flatMap(() => [0, 0, 1]), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(P.flat(), 2));
  const index = new THREE.BufferAttribute(new Uint16Array(dynamic || F), 1);
  if (dynamic) index.setUsage(THREE.DynamicDrawUsage);
  g.setIndex(index); g.computeBoundingSphere();
  return g;
}
const mesh = (g, mat, name) => { const m = new THREE.Mesh(g, mat); m.name = name; return m; };

export async function buildDisplay({ F, look, frozen = false, report, module = makeModule() }) {
  const group = new THREE.Group(), hands = new THREE.Group(), kind = look.lcd, digit = F[`${kind}Digit`];
  group.name = 'display'; hands.name = 'hands';
  report.warnings.push(...checkSegments(screens()).map(f => `display: ${f}`), ...checkModule().map(f => `display: ${f}`));

  // the reflector, a little under the window's walls all round
  const pane = tris([[roundPoly(windowLine(0.5), 0.3, 5)]]);
  const ground = mesh(flat(...pane, D.groundZ), F[`${kind}Ground`], 'display ground');
  ground.receiveShadow = true;
  const inks = mesh(flat(...tris(PRINTED.figures), D.lcdZ + 0.01), F[`${kind}Print`], 'display print');
  const across = (y) => [[[-D.window.x - 0.3, y - PRINTED.lineWidth / 2], [D.window.x + 0.3, y - PRINTED.lineWidth / 2], [D.window.x + 0.3, y + PRINTED.lineWidth / 2], [-D.window.x - 0.3, y + PRINTED.lineWidth / 2]]];
  const lines = mesh(flat(...tris(PRINTED.lines.map(across)), D.lcdZ + 0.01), F[`${kind}Line`], 'display lines');
  group.add(ground, inks, lines, hands);

  // every segment in one mesh; the index says which are lit, and the shadow and the light share it
  const P = [], at = new Map(); let total = 0;
  for (const s of SEGMENTS) { const [p, f] = tris(s.shapes), n = P.length; P.push(...p); at.set(s.id, f.map(i => i + n)); total += f.length; }
  const g = flat(P, null, D.lcdZ, total), lit = mesh(g, digit, 'display figures');
  const shade = mesh(g, F.shadow, 'display shadow'), glow = mesh(g, F.wash, 'display figures lit');
  shade.position.set(CAST[0], CAST[1], D.groundZ + 0.03 - D.lcdZ); shade.renderOrder = 1; shade.visible = kind === 'light';
  glow.position.z = 0.012; glow.renderOrder = 3; glow.visible = false;
  const off = mesh(flat(P, [...at.values()].flat(), D.lcdZ - 0.02), F.unlit, 'display unlit'); off.renderOrder = 2;
  const wash = mesh(flat(...pane, D.groundZ + 0.015), F.wash, 'display light'); wash.visible = false;
  group.add(lit, shade, glow, off, wash);
  const choose = (ids) => { let n = 0; for (const id of ids) for (const i of at.get(id) || []) g.index.array[n++] = i; g.setDrawRange(0, n); g.index.needsUpdate = true; };

  // ---- for the flat dial: what the date screen shows, by the clock
  const two = (n) => String(n).padStart(2, '0'), blank = (n) => String(n).padStart(2, ' '), h12 = (h) => blank(h % 12 || 12);
  const TIME = { hour1: ['hour', 24, v => h12(v)[0]], hour0: ['hour', 24, v => h12(v)[1]], min1: ['minute', 60, v => two(v)[0]], min0: ['minute', 60, v => two(v)[1]], sec1: ['second', 60, v => two(v)[0]], sec0: ['second', 60, v => two(v)[1]],
    up5: ['year', 100, v => two(v)[0]], up4: ['year', 100, v => two(v)[1]], up3: ['month', 12, v => blank(v + 1)[0]], up2: ['month', 12, v => blank(v + 1)[1]], up1: ['date', 32, v => blank(v)[0]], up0: ['date', 32, v => blank(v)[1]] };
  const shapesOf = new Map(SEGMENTS.map(s => [s.id, s.shapes])), pieces = [];
  const piece = (ids, of, on, name) => {
    if (!on.includes('1')) return;
    const [p, f] = tris(ids.flatMap(id => shapesOf.get(id))), o = new THREE.Group(), cast = mesh(flat(p, f, D.groundZ + 0.03), F.shadow, 'shadow');
    cast.position.set(CAST[0], CAST[1], 0); cast.visible = kind === 'light';
    o.add(mesh(flat(p, f, D.lcdZ), digit, 'figure'), cast); o.name = name; o.visible = false; o.userData.shown = { of, on }; pieces.push(o); hands.add(o);
  };
  for (const [p, [of, n, char]] of Object.entries(TIME)) {
    const rules = new Map();                  // segments of a figure that always go on and off together are one piece
    for (const s of 'abcdefg') { const on = Array.from({ length: n }, (_, v) => ((SEVEN[char(v)] || '').includes(s) ? '1' : '0')).join(''); rules.set(on, [...(rules.get(on) || []), `d:${p}:${s}`]); }
    for (const [on, ids] of rules) piece(ids, of, on, ids.join(' '));
  }
  DAYS.forEach((d, i) => piece(blocksOf(d), 'day', DAYS.map((_, k) => (k === i ? '1' : '0')).join(''), d));
  piece(['s:p'], 'hour', Array.from({ length: 24 }, (_, h) => (h >= 12 ? '1' : '0')).join(''), 'afternoon');

  // ---- every frame
  const field = (d) => ({ second: d.getSeconds(), minute: d.getMinutes(), hour: d.getHours(), day: d.getDay(), date: d.getDate(), month: d.getMonth(), year: d.getFullYear() % 100 });
  const ink = new THREE.Color(COL[kind].digit), pale = new THREE.Color(COL[kind].ground).lerp(ink, 1 - FADE[2]), way = new THREE.Vector3(), mine = new THREE.Vector3(), here = new THREE.Vector3(), q = new THREE.Quaternion();
  const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  let was = null, wasFlat = null;
  function tick(date, dt = 0, camera = null) {
    const isFlat = Boolean(camera && camera.isOrthographicCamera), s = module.screen(date, frozen || isFlat);
    if (isFlat !== wasFlat) { wasFlat = isFlat; was = null; if (!isFlat) for (const o of pieces) o.visible = false; }
    if (isFlat) { const f = field(date); for (const o of pieces) o.visible = o.userData.shown.on[f[o.userData.shown.of]] === '1'; }
    let ids = light(s);
    if (isFlat) ids = ids.filter(id => !id.startsWith('d:') && !id.startsWith('b:') && id !== 's:p');
    const key = ids.join();
    if (key !== was) { was = key; choose(ids); }
    const on = Math.min(1, module.state.light / 0.25);        // it goes out over the last quarter of a second [M] "afterglow"
    F.wash.opacity = 0.62 * on; wash.visible = on > 0 && kind === 'light'; glow.visible = on > 0 && kind === 'dark';
    if (camera && !isFlat) {
      group.getWorldQuaternion(q); mine.set(0, 0, 1).applyQuaternion(q);
      way.setFromMatrixPosition(camera.matrixWorld).sub(group.getWorldPosition(here)).normalize();
      const lean = Math.acos(Math.min(1, Math.abs(mine.dot(way)))) * 180 / Math.PI;
      F.unlit.opacity = OFF[kind] * step(...SLANT, lean);
      digit.color.lerpColors(ink, pale, step(FADE[0], FADE[1], lean));
    } else F.unlit.opacity = 0;
    off.visible = F.unlit.opacity > 0.002;
  }
  return { group, hands, pieces, tick, module, lightFor: LIGHT_FOR };
}
