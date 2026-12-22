// The display: small and light on dark. An upper row of 17 by 5 blocks for words and figures, a line, two seven-segment digits
// under it, and marks for the afternoon, a split time, summer time, shifted hands, and mute, alarm and hourly signal (Operation
// Guide 5611, page E-61's figure "Main Indicators"). What it says comes from module.js; this file only draws it.
//
// In the 3D view the blocks and the segments are two meshes whose lit pieces are chosen by their index. The flat dial cannot do that:
// it moves and switches the children of the group 'hands' by the clock alone, so for it (state.flat) the running figures are drawn by
// `pieces` instead, which hands.js puts in that group: a whole figure for each value of a place, and each segment of the seconds, with
// userData.shown = { of, on } (the rule of site/watch3d/flat.js). Only one of the two is ever visible.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
import { COL, LED } from './finish.js';
import { line, place } from './letters.js';
import { ROW_COLUMNS, SEVEN, columns, dots } from './module.js';

// Placed on Casio's front picture (90 pixels a mm in measure/lcd.png), the marks on the guide's figure and the line drawing.
const ROW = { x: 3.84, y: -2.7, dx: 0.297, dy: 0.42, air: 0.035 };             // [R] upper left corner, a block's pitch, the dark lines between blocks
const SEC = { x: [2.82, 4.46], y: -5.6, w: 1.43, h: 2.1, v: 0.42, t: 0.19, air: 0.035 };    // [R] the two digits: left edges, top, size, thickness of uprights and of level strokes
const RULE = { x0: 1.25, x1: 9.25, y: -5.1, t: 0.09 };                         // [R]
const BARS = { y0: -8.8, y1: -8.45, lean: 0.36, x: [[-2.35, -0.3], [0.12, 2.6], [3.02, 5.85]] };   // [R] MUTE, ALM, SIG: lower left and right corners
const MARKS = { p: { x: 3.35, y: -4.35, cap: 0.72 }, spl: { x: 1.25, y: -7.35, cap: 0.7, fit: 2.1 }, dst: [9.5, -3.1, 9.98, -2.4], hnd: [9.5, -4.2, 9.98, -3.5] };   // [R] guide's figure, drawing
const UP = 0.02;       // the figures lie this far over the ground

const flat = (shapes, z) => {
  const list = shapes.map(lines => { const s = new THREE.Shape(lines[0].map(p => new THREE.Vector2(...p))); s.holes = lines.slice(1).map(l => new THREE.Path(l.map(p => new THREE.Vector2(...p)))); return s; });
  const g = new THREE.ShapeGeometry(list, 1); g.translate(0, 0, z); return g;
};
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const block = (col, row) => { const a = ROW.air / 2, x = ROW.x + col * ROW.dx, y = ROW.y - row * ROW.dy; return rect(x + a, y - ROW.dy + a, x + ROW.dx - a, y - a); };

/** The segment `s` of the digit whose left edge is x: thick uprights, thin level strokes, mitred, as on the picture. */
function segment(x, s) {
  const { y, w, h, v, t, air: a } = SEC, m = y - h / 2, r = x + w, b = y - h, k = 0.14;
  const left = (y0, y1, top, foot) => [[x, y0 + foot], [x + v * 0.45, y0], [x + v, y0 + (foot ? t : t / 2)], [x + v, y1 - (top ? t : t / 2)], [x + v * 0.45, y1], [x, y1 - top]];
  const mirror = (p) => p.map(([px, py]) => [2 * x + w - px, py]).reverse();
  if (s === 'a') return [[x + k, y - a], [x + k + 0.1, y], [r - k - 0.1, y], [r - k, y - a], [r - v - a * 0.5, y - t], [x + v + a * 0.5, y - t]].reverse();
  if (s === 'd') return [[x + v + a * 0.5, b + t], [r - v - a * 0.5, b + t], [r - k, b + a], [r - k - 0.1, b], [x + k + 0.1, b], [x + k, b + a]].reverse();
  if (s === 'g') return [[x + v * 0.5, m], [x + v, m + t / 2], [r - v, m + t / 2], [r - v * 0.5, m], [r - v, m - t / 2], [x + v, m - t / 2]].reverse();
  const up = left(m + a, y - a * 2, k, 0), low = left(b + a * 2, m - a, 0, k);
  return { f: up, e: low, b: mirror(up), c: mirror(low) }[s];
}

/** One mesh of many flat outlines of which only some show: set(list of numbers) picks them. */
function choosing(outlines, z, mat, name) {
  const P = [], tris = outlines.map(o => { const n = P.length / 3; o.forEach(([x, y]) => P.push(x, y, z)); return THREE.ShapeUtils.triangulateShape(o.map(p => new THREE.Vector2(...p)), []).flatMap(f => f.map(i => i + n)); });
  const g = new THREE.BufferGeometry(), count = tris.reduce((s, t) => s + t.length, 0), index = new THREE.BufferAttribute(new Uint16Array(count), 1);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: P.length / 3 * 2 }, (_, i) => P[(i >> 1) * 3 + (i & 1)]), 2));
  index.setUsage(THREE.DynamicDrawUsage); g.setIndex(index); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, mat); m.name = name;
  return { mesh: m, set(on) { let n = 0; for (const i of on) for (const v of tris[i]) index.array[n++] = v; g.setDrawRange(0, n); index.needsUpdate = true; } };
}

const SEGS = 'abcdefg', litIn = (ch) => SEVEN[ch] ?? SEVEN[' '];
const each = (n, test) => Array.from({ length: n }, (_, i) => (test(i) ? '1' : '0')).join('');

export async function buildLcd({ report }) {
  const group = new THREE.Group(); group.name = 'display';
  const groundMat = new THREE.MeshPhysicalMaterial({ color: COL.lcd, roughness: 0.32, metalness: 0, specularIntensity: 0.6, emissive: LED.ground, emissiveIntensity: 0 });
  const ink = new THREE.MeshStandardMaterial({ color: COL.lcdInk, roughness: 0.5, metalness: 0, emissive: LED.ink, emissiveIntensity: 0 });
  groundMat.name = 'ga2100 lcd'; ink.name = 'ga2100 lcd ink';
  const add = (g, mat, name) => { const m = new THREE.Mesh(g, mat); m.name = name; m.receiveShadow = true; group.add(m); return m; };
  const z = D.lcdZ + UP, words = (text, m) => place(line(text, m.cap, 'print', m.fit ? { fit: m.fit } : {}), m.x, m.y).map(q => q.shape).filter(Boolean);
  // the ground runs a little under the dial's frame, so no gap shows
  const mid = D.lcd.reduce((s, p) => [s[0] + p[0] / D.lcd.length, s[1] + p[1] / D.lcd.length], [0, 0]);
  add(flat([[D.lcd.map(([x, y]) => [mid[0] + (x - mid[0]) * 1.04, mid[1] + (y - mid[1]) * 1.04]).reverse()]], D.lcdZ), groundMat, 'display ground');
  add(flat([[rect(RULE.x0, RULE.y - RULE.t / 2, RULE.x1, RULE.y + RULE.t / 2)]], z), ink, 'display line');
  const bar = ([x0, x1]) => [[[x0, BARS.y0], [x1, BARS.y0], [x1 + BARS.lean, BARS.y1], [x0 + BARS.lean, BARS.y1]]];
  const marks = {
    mute: add(flat([bar(BARS.x[0])], z), ink, 'display mute'), alm: add(flat([bar(BARS.x[1])], z), ink, 'display alarm'), sig: add(flat([bar(BARS.x[2])], z), ink, 'display signal'),
    p: add(flat(words('P', MARKS.p), z), ink, 'display P'), spl: add(flat(words('SPL', MARKS.spl), z), ink, 'display SPL'),
    dst: add(flat([[rect(...MARKS.dst)]], z), ink, 'display DST'), hnd: add(flat([[rect(...MARKS.hnd)]], z), ink, 'display HND'),
  };
  const cells = Array.from({ length: ROW_COLUMNS * 5 }, (_, i) => block(i % ROW_COLUMNS, Math.floor(i / ROW_COLUMNS)));
  const row = choosing(cells, z, ink, 'display row'), sec = choosing(SEC.x.flatMap(x => [...SEGS].map(s => segment(x, s))), z, ink, 'display seconds');
  group.add(row.mesh, sec.mesh);

  // which blocks a text lights: set to the right, or running from right to left when it is longer than the row
  const lay = (text, scroll) => {
    const on = []; let c = scroll === null ? ROW_COLUMNS - columns(text) : ROW_COLUMNS - scroll;
    for (const ch of text) { const g = dots(ch); g.forEach((r, j) => [...r].forEach((b, i) => { if (b === '1' && c + i >= 0 && c + i < ROW_COLUMNS) on.push(j * ROW_COLUMNS + c + i); })); c += g[0].length + 1; }
    return on;
  };
  const pair = (text) => [...text].flatMap((ch, d) => [...litIn(ch)].map(s => d * 7 + SEGS.indexOf(s)));

  // the flat dial's figures: hour and minute as set in "10:08", which always ends at the row's right edge
  const pieces = [], piece = (shapes, of, on, name) => { const m = new THREE.Mesh(flat(shapes, z), ink), o = new THREE.Group(); o.add(m); o.name = name; o.visible = false; o.userData.shown = { of, on }; pieces.push(o); };
  const figure = (ch, col) => dots(ch).flatMap((r, j) => [...r].flatMap((b, i) => (b === '1' ? [[block(col + i, j)]] : [])));
  const at = { tens: 0, ones: 4, colon: 8, m10: 10, m1: 14 }, h12 = (h) => h % 12 || 12;
  piece(figure('1', at.tens), 'hour', each(24, h => h12(h) >= 10), 'hour 1x');
  for (let n = 0; n < 10; n++) { piece(figure(String(n), at.ones), 'hour', each(24, h => h12(h) % 10 === n), `hour x${n}`); piece(figure(String(n), at.m1), 'minute', each(60, m => m % 10 === n), `minute x${n}`); }
  for (let n = 0; n < 6; n++) piece(figure(String(n), at.m10), 'minute', each(60, m => Math.floor(m / 10) === n), `minute ${n}x`);
  SEC.x.forEach((x, d) => [...SEGS].forEach(s => piece([[segment(x, s)]], 'second', each(60, v => litIn(String(d ? v % 10 : Math.floor(v / 10))).includes(s)), `second ${d} ${s}`)));
  piece(words('P', MARKS.p), 'hour', each(24, h => h >= 12), 'afternoon');
  const colon = add(flat(figure(':', at.colon), z), ink, 'display colon');
  if (columns('10:08') !== ROW_COLUMNS || lay('10:08', null).length !== ['1', '0', ':', '0', '8'].reduce((n, ch) => n + dots(ch).join('').replace(/0/g, '').length, 0)) report.warnings.push('lcd: 10:08 does not fill the upper row');

  // The light: the ground turns blue and the figures white-blue; the lamp lights its own
  // panel between 4 and 5 and hardly anything else (Casio's picture of the light, catalogue im-021; G-Central: it does not reach the hands well).
  const N = 64, px = new Uint16Array(N * N * 4), half = THREE.DataUtils.toHalfFloat, c = new THREE.Color(LED.spill).convertLinearToSRGB(), R = D.ringR, la = 135 * Math.PI / 180, lx = 14.3 * Math.sin(la), ly = 14.3 * Math.cos(la);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i + 0.5) / N * 2 * R - R, y = (j + 0.5) / N * 2 * R - R, d = Math.hypot(x - lx, y - ly), e = 0.015 + 0.48 * Math.exp(-(d * d) / 8) + 0.07 * Math.exp(-(d * d) / 40), k = (j * N + i) * 4;
    [c.r, c.g, c.b].forEach((v, n) => { px[k + n] = half((v * e) ** 2.2); }); px[k + 3] = half(1);     // e is brightness as seen; half floats, or so dim a wash shows rings
  }
  const wash = new THREE.DataTexture(px, N, N, THREE.RGBAFormat, THREE.HalfFloatType); wash.magFilter = wash.minFilter = THREE.LinearFilter; wash.needsUpdate = true;
  const spill = new THREE.Mesh(new THREE.CircleGeometry(R - 0.3, 64), new THREE.MeshBasicMaterial({ map: wash, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, toneMapped: false }));
  spill.position.z = D.hour.z - 0.04; spill.name = 'display spill'; spill.visible = false; group.add(spill);

  let shown = null, was = null;
  const summer = (d) => d.getTimezoneOffset() < Math.max(new Date(d.getFullYear(), 0, 1).getTimezoneOffset(), new Date(d.getFullYear(), 6, 1).getTimezoneOffset());
  function tick(date, dt, camera, { view, flat: isFlat }) {
    if (was !== isFlat) { was = isFlat; row.mesh.visible = sec.mesh.visible = !isFlat; colon.visible = isFlat; if (!isFlat) for (const o of pieces) o.visible = false; shown = null; }
    if (isFlat) { const f = { hour: date.getHours(), minute: date.getMinutes(), second: date.getSeconds() }; for (const o of pieces) o.visible = o.userData.shown.on[f[o.userData.shown.of]] === '1'; }
    if (shown !== view.key) {
      shown = view.key; row.set(lay(view.top, view.scroll)); sec.set(pair(view.bottom));
      marks.p.visible = view.p && !isFlat; marks.spl.visible = view.spl; marks.hnd.visible = view.hnd; marks.mute.visible = view.mute; marks.alm.visible = view.alm; marks.sig.visible = view.sig;
      marks.dst.visible = summer(date);
    }
    groundMat.emissiveIntensity = 0.9 * view.light; ink.emissiveIntensity = 0.55 * view.light;
    spill.visible = view.light > 0; spill.material.opacity = view.light;
  }
  return { group, pieces, tick, dispose() { wash.dispose(); } };
}
