// The small display of the GM-2110D at half past four: what lies in the dial's window. The dial cuts the hole and stands round it;
// index.js says what is shown (module5611.js's view()), this file only draws it.
// Three layers, as in a real one: the grey-green ground, the shadow the segments throw on it, and the segments a little above.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
import { COL, LED, css } from './finish.js';
import { DOTS, textDots } from './module5611.js';

const PX = 80, UNDER = 0.4;                          // canvas pixels a mm; how far the ground runs on under the dial's edge
const X0 = -4.6, X1 = 11.0, Y0 = -9.5, Y1 = -1.6;    // the canvas in the dial's mm
// [R] all from Casio's front picture on the millimetre grid.
const ROW = { right: 9.1, top: -2.7, dx: 0.3, dy: 0.43, w: 0.262, h: 0.37, lean: 0.035 };       // upper row: a grid of small blocks
const SEG = { x: [2.85, 4.52], top: -5.75, w: 1.36, h: 2.2, t: 0.31, gap: 0.05, lean: 0.05 };   // lower row: seven segments
const BARS = [[-3.4, 0.17], [0.63, 3.15], [3.58, 6.05]];   // over MUTE, ALM and SIG: the top edges; the bottoms stand 0.45 to the left
const BAR_Y = [-8.42, -8.89];

// The upper row's letters, five rows of three (or one, or five) blocks.
const FONT = {
  0: '111 101 101 101 111', 1: '010 110 010 010 111', 2: '111 001 111 100 111', 3: '111 001 111 001 111', 4: '101 101 111 001 001', 5: '111 100 111 001 111',
  6: '111 100 111 101 111', 7: '111 101 001 001 001', 8: '111 101 111 101 111', 9: '111 101 111 001 111', '-': '000 000 111 000 000', ' ': '00 00 00 00 00',
  '.': '0 0 0 1 1', ':': '0 1 0 1 0', "'": '1 1 0 0 0', I: '1 1 1 1 1',
  A: '111 101 111 101 101', B: '110 101 110 101 110', C: '111 100 100 100 111', D: '110 101 101 101 110', E: '111 100 111 100 111', F: '111 100 111 100 100',
  G: '111 100 101 101 111', H: '101 101 111 101 101', J: '001 001 001 101 111', K: '101 101 110 101 101', L: '100 100 100 100 111', O: '111 101 101 101 111',
  P: '111 101 111 100 100', Q: '111 101 101 111 001', R: '111 101 110 101 101', S: '111 100 111 001 111', T: '111 010 010 010 010', U: '101 101 101 101 111',
  X: '101 101 010 101 101', Y: '101 101 111 010 010', Z: '111 001 010 100 111',
  M: '10001 11011 10101 10001 10001', N: '10001 11001 10101 10011 10001', V: '10001 10001 10001 01010 00100', W: '10001 10001 10101 10101 01010',
};
const GLYPH = Object.fromEntries(Object.entries(FONT).map(([k, v]) => [k, v.split(' ')]));
// Seven segments: a top, b upper right, c lower right, d bottom, e lower left, f upper left, g middle.
const SEVEN = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abcf', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', O: 'abcdef', N: 'abcef', ' ': '' };

/** A canvas over the display's area whose drawing is in the dial's mm, y up. */
function sheet() {
  const c = document.createElement('canvas');
  c.width = Math.round((X1 - X0) * PX); c.height = Math.round((Y1 - Y0) * PX);
  const ctx = c.getContext('2d');
  ctx.setTransform(PX, 0, 0, -PX, -X0 * PX, Y1 * PX);
  return { c, ctx };
}
const path = (ctx, pts) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); };

/** The upper row. right: the x its last column ends at; only columns inside the row's own width are drawn (for scrolling text). */
function drawRow(ctx, text, right, scale = 1) {
  const { dx, dy, w, h, top, lean } = ROW, left = ROW.right - 17 * dx - 0.01;
  let x = right - textDots(text) * dx;
  for (const ch of text) {
    const g = GLYPH[ch] || GLYPH['-'];
    for (let r = 0; r < 5; r++) for (let k = 0; k < g[r].length; k++) {
      const cx = x + k * dx;
      if (g[r][k] !== '1' || cx < left || cx > ROW.right - dx + 0.02) continue;
      const y = top - r * dy, s = (4 - r) * dy * lean;
      path(ctx, [[cx + s, y - h], [cx + w + s, y - h], [cx + w + s + h * lean, y], [cx + s + h * lean, y]]);
      ctx.fill();
    }
    x += (DOTS(ch) + 1) * dx;
  }
}

/** The outlines of a seven-segment character's parts, a to g, standing at x. */
function sevenShapes(x, { top, w, h, t, gap: g, lean }) {
  const m = h / 2, c = t * 0.9, shapes = {
    a: [[g, 0], [w - g, 0], [w - g - c, -t * 0.86], [g + c, -t * 0.86]],
    d: [[g + c, -h + t * 0.86], [w - g - c, -h + t * 0.86], [w - g, -h], [g, -h]],
    g: [[g + t * 0.45, -m], [g + c, -m + t * 0.43], [w - g - c, -m + t * 0.43], [w - g - t * 0.45, -m], [w - g - c, -m - t * 0.43], [g + c, -m - t * 0.43]],
    f: [[0, -g], [0, -m + g * 0.6], [t, -m + g * 0.6 + t * 0.5], [t, -g - c]], b: [[w, -g], [w, -m + g * 0.6], [w - t, -m + g * 0.6 + t * 0.5], [w - t, -g - c]],
    e: [[0, -m - g * 0.6], [0, -h + g], [t, -h + g + c], [t, -m - g * 0.6 - t * 0.5]], c: [[w, -m - g * 0.6], [w, -h + g], [w - t, -h + g + c], [w - t, -m - g * 0.6 - t * 0.5]],
  };
  for (const s in shapes) shapes[s] = shapes[s].map(([px, py]) => [x + px + (h + py) * lean, top + py]);
  return shapes;
}
function drawSeven(ctx, ch, x, o = SEG) {
  const shapes = sevenShapes(x, o);
  for (const s of SEVEN[ch] ?? '') { path(ctx, shapes[s]); ctx.fill(); }
}

/**
 * The seconds for the flat dial, whose picture is baked once a day: 14 pieces, each with the seconds at which it is dark, as
 * docs/watch3d-lessons.md asks of a live display. They come from the table the canvas is drawn from, and never show in the 3D watch.
 */
function flatSeconds() {
  const ink = new THREE.MeshBasicMaterial({ color: COL.lcdInk }), out = [];
  SEG.x.forEach((x, place) => {
    const shapes = sevenShapes(x, SEG);
    for (const seg in shapes) {
      const on = Array.from({ length: 60 }, (_, v) => (SEVEN[String(v).padStart(2, '0')[place]].includes(seg) ? '1' : '0')).join('');
      const m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(shapes[seg].map(p => new THREE.Vector2(...p)))), ink);
      m.name = `second ${place}${seg}`; m.position.z = D.lcdZ + 0.13; m.visible = false; m.userData.shown = { of: 'second', on };
      out.push(m);
    }
  });
  return out;
}

/** Everything that can be dark, for one view of the module. */
function drawSegments(ctx, v) {
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore();
  ctx.fillStyle = '#fff';
  drawRow(ctx, v.top, v.shift === null ? ROW.right : ROW.right + (textDots(v.top) - v.shift) * ROW.dx);
  [...v.bottom].forEach((ch, i) => drawSeven(ctx, ch, SEG.x[i]));
  ctx.fillRect(X0, D.lcdLineY - 0.05, X1 - X0, 0.1);
  const small = { top: -4.05, w: 0.42, h: 0.72, t: 0.1, gap: 0.02, lean: 0.05 };       // P for the afternoon, low at the row's left; SPL beside the lower row [R] WEBC
  if (v.p) letters(ctx, 'P', 3.1, small);
  if (v.spl) letters(ctx, 'SPL', 0.75, { ...small, top: -7.15, w: 0.45, h: 0.8 });
  // DST and HND: a small block beside each printed word [M] GUIDE
  if (v.dst) ctx.fillRect(9.62, -2.76, 0.52, 0.36);
  if (v.hnd) ctx.fillRect(9.62, -3.88, 0.52, 0.36);
  [v.mute, v.alm, v.sig].forEach((on, i) => { if (on) { const [a, b] = BARS[i]; path(ctx, [[a, BAR_Y[0]], [b, BAR_Y[0]], [b - 0.45, BAR_Y[1]], [a - 0.45, BAR_Y[1]]]); ctx.fill(); } });
}
const LETTER = { P: 'abfge', S: 'afgcd', L: 'fed' };
function letters(ctx, text, x, o) { for (const ch of text) { const keep = SEVEN[ch]; SEVEN[ch] = LETTER[ch]; drawSeven(ctx, ch, x, o); if (keep === undefined) delete SEVEN[ch]; else SEVEN[ch] = keep; x += o.w + 0.2; } }

export async function buildLcd({ M, frozen }) {
  const group = new THREE.Group();
  group.name = 'lcd';
  // the window grown on every side, so that no gap shows at the dial's edge from a slant
  const mid = D.lcd.reduce((a, p) => [a[0] + p[0] / D.lcd.length, a[1] + p[1] / D.lcd.length], [0, 0]);
  const wide = D.lcd.map(([x, y]) => { const l = Math.hypot(x - mid[0], y - mid[1]); return [x + (x - mid[0]) / l * UNDER, y + (y - mid[1]) / l * UNDER]; });
  const area = new THREE.ShapeGeometry(new THREE.Shape(wide.map(p => new THREE.Vector2(...p))));
  const uv = area.attributes.uv, at = area.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (at.getX(i) - X0) / (X1 - X0), (at.getY(i) - Y0) / (Y1 - Y0));

  // The ground, with the shade the dial's edge throws in from above and from the left [R]: stated in NOTES.md, it is painted.
  const g = sheet();
  g.ctx.fillStyle = css(COL.lcd); g.ctx.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
  g.ctx.save(); path(g.ctx, D.lcd); g.ctx.clip();
  for (const [a, b, reach, dark] of [[D.lcd[0], D.lcd[1], 0.55, 0.5], [D.lcd[4], D.lcd[0], 0.85, 0.62]]) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L], sh = g.ctx.createLinearGradient(a[0], a[1], a[0] + n[0] * reach, a[1] + n[1] * reach);
    for (let k = 0; k <= 6; k++) sh.addColorStop(k / 6, `rgba(28,30,30,${(dark * (1 - k / 6) ** 1.8).toFixed(3)})`);
    g.ctx.fillStyle = sh; g.ctx.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
  }
  g.ctx.restore();
  const groundMap = new THREE.CanvasTexture(g.c);
  groundMap.colorSpace = THREE.SRGBColorSpace; groundMap.anisotropy = M.maxAniso || 8;
  const glow = new THREE.Color(LED.lcd);
  const ground = new THREE.MeshPhysicalMaterial({ map: groundMap, emissiveMap: groundMap, emissive: 0x000000, metalness: 0, roughness: 0.5, specularIntensity: 0.35, clearcoat: 0.3, clearcoatRoughness: 0.12 });

  const s = sheet(), segMap = new THREE.CanvasTexture(s.c);
  segMap.anisotropy = M.maxAniso || 8;
  const ink = (color, opacity) => new THREE.MeshStandardMaterial({ color, alphaMap: null, map: segMap, transparent: true, opacity, depthWrite: false, metalness: 0, roughness: 0.6, envMapIntensity: 0.5 });
  const segments = ink(COL.lcdInk, 0.97), shadow = ink(0x3a3d38, 0.3);
  const layer = (mat, z, order, dx = 0, dy = 0) => { const m = new THREE.Mesh(area, mat); m.position.set(dx, dy, z); m.renderOrder = order; group.add(m); return m; };
  layer(ground, D.lcdZ, 0);
  layer(shadow, D.lcdZ + 0.012, -3, 0.06, -0.07).name = 'lcd shadow';
  layer(segments, D.lcdZ + 0.13, -2).name = 'lcd segments';

  let key = null;
  const seconds = flatSeconds();     // index.js puts them among the hands
  const tick = (date, dt, camera, state) => {
    if (!state || !state.view) return;
    for (const m of seconds) m.visible = !!state.flat && m.userData.shown.on[date.getSeconds()] === '1';
    ground.emissive.copy(glow).multiplyScalar(0.95 * (state.light || 0));
    if (state.view.key === key) return;
    key = state.view.key;
    drawSegments(s.ctx, state.view);
    segMap.needsUpdate = true;
  };
  return { group, seconds, tick, dispose() { groundMap.dispose(); segMap.dispose(); } };
}
