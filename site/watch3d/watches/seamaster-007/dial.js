// The dial of the Seamaster 007 Edition: a flat matt brown disc with a fine sandy grain, its raised print, the red
// Seamaster script, the minute track, the lume blocks in their grey frames, and the dark wall up to the crystal.
// Millimetres; the dial faces +Z, 12 o'clock is +Y. Sizes come from dims.js, the lettering and the raised shapes from
// script.js. The hands are hands.js's. The print is there twice: raised, and painted under itself on the disc, so that
// from far off, where a raised stroke is thinner than a pixel, it still reads evenly.
import * as THREE from '../../vendor/three.module.js';
import { DEG, BRUSH_TILE, lathe, rng } from '../../kit/geo.js';
import { D, DIAL } from './dims.js';
import { COL } from './finish.js';
import { seamaster, omega, arrow, smallPrint, paint, raised, heap, plate, oval, bend, lumeSkin, tile, LUME_TILE } from './script.js';

const HALF = 15.6;                  // half-extent of the dial's canvas, mm
const SIZE = 4096;
const GRAIN_TILE = 3.9;             // mm of one tile of the grain
const SPARKS = 150;                 // grains in one tile that catch the light, about ten to the square millimetre [R]
const HIGH = { word: 0.035, small: 0.025, script: 0.055, tick: 0.022 };    // [E] how far the print stands off the dial
// NOT IN DIMS: the ticks at 29 and 31 minutes stop at r 14.62, above SWISS and MADE (front picture).
const SHORT = { at: [29, 31], r1: 14.62 };
// The arcs of the track: [first minute, last]. Seen from 41 round to 19 (front picture); from 21 to 39 the crystal's edge
// hides them in every picture. Beside 6 o'clock they are taken to stop at 28 and 32, clear of SWISS and MADE [E].
const ARCS = Array.from({ length: 12 }, (_, i) => (i === 5 ? [26, 28] : i === 6 ? [32, 34] : [i * 5 + 1, i * 5 + 4]));
const WALL = 0x17120f;              // the wall round the dial: plain, matt, nearly black
const SHEEN = 0.45;                 // the most the disc may reflect, so that it stays brown when it turns

const css = c => '#' + c.toString(16).padStart(6, '0');
const polar = (r, minute) => { const a = minute * 6 * DEG; return [r * Math.sin(a), r * Math.cos(a)]; };

/** The minute track as strokes. */
function track() {
  const { r0, r1, five0, one, five } = DIAL.track, out = [];
  for (let m = 0; m < 60; m++) {
    if (m % 5 === 0) out.push({ line: [polar(five0, m), polar(r1, m)], w: five, butt: true });
    else out.push({ line: [polar(r0 + one / 2, m), polar(SHORT.at.includes(m) ? SHORT.r1 : r1 - 0.03, m)], w: one });
  }
  for (const [a, b] of ARCS) out.push({ line: Array.from({ length: 15 }, (_, i) => polar(r1 - 0.03, a + (b - a) * i / 14)), w: 0.06, butt: true });
  return out;
}

/** The applied markers: [frame's outline, lume's outline] of each. */
function markers() {
  const { frame, bar, pair, plot } = DIAL, out = [];
  const box = (wide, long, r) => bend([[-wide / 2, -long / 2], [wide / 2, -long / 2], [wide / 2, long / 2], [-wide / 2, long / 2]], { closed: true, r, steps: 3 });
  const put = (loop, x, y, deg) => { const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG); return loop.map(([a, b]) => [(a + x) * c + (b + y) * s, (b + y) * c - (a + x) * s]); };
  const block = ({ wide, long, r }, x, deg) => out.push([put(box(wide + 2 * frame, long + 2 * frame, 0.045), x, r, deg), put(box(wide, long, 0.11), x, r, deg)]);
  for (const deg of [90, 180, 270]) block(bar, 0, deg);
  for (const x of [-pair.x, pair.x]) block(pair, x, 0);
  for (const h of plot.at) { const [x, y] = polar(plot.r, h * 5); out.push([oval(x, y, plot.frameR, plot.frameR, 0, 360, 72), oval(x, y, plot.R, plot.R, 0, 360, 72)]); }
  return out;
}

/** The disc's colour: the brown, its grain (lying exactly on the relief's; here and there one grain that catches the light),
 *  darker close round the markers and towards the wall, and the print. */
function paintDisc(size, blocks, beige, red, { h, n }) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d', { willReadFrequently: true }), k = size / (2 * HALF);       // kept off the graphics card, which can drop big fills
  x.fillStyle = css(COL.dial); x.fillRect(0, 0, size, size);
  const s = document.createElement('canvas');
  s.width = s.height = n;
  const y = s.getContext('2d'), img = y.createImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    const v = h[i];
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v > 0 ? 255 : 0;
    img.data[i * 4 + 3] = v > 0 ? v * 9 : -v * 38;
  }
  const r = rng(11);
  for (let j = 0; j < SPARKS; j++) {                      // single grains, faintly lit: three pixels of the tile across
    const u = Math.floor(r() * n), w = Math.floor(r() * n), a = 18 + 42 * r() * r();
    for (let e = -1; e <= 1; e++) for (let f = -1; f <= 1; f++) {
      const i = (((w + e + n) % n) * n + ((u + f + n) % n)) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; img.data[i + 3] = a / (1 + 0.7 * (e * e + f * f));
    }
  }
  y.putImageData(img, 0, 0);
  const pebbles = x.createPattern(s, 'repeat'), q = size * GRAIN_TILE / (2 * HALF * n);
  pebbles.setTransform(new DOMMatrix([q, 0, 0, -q, 0, size]));      // the relief starts at the bottom left, the canvas at the top
  x.fillStyle = pebbles; x.fillRect(0, 0, size, size);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  const g = x.createRadialGradient(0, 0, 14.3, 0, 0, D.dialR);
  g.addColorStop(0, 'rgba(12,9,8,0)'); g.addColorStop(0.6, 'rgba(12,9,8,0.16)'); g.addColorStop(1, 'rgba(12,9,8,0.6)');
  x.fillStyle = g; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  x.lineJoin = 'round';
  for (const [outer] of blocks) {
    for (let i = 1; i <= 7; i++) {
      x.beginPath(); outer.forEach((p, j) => (j ? x.lineTo(p[0], p[1] - 0.05) : x.moveTo(p[0], p[1] - 0.05))); x.closePath();
      x.lineWidth = 0.09 * i; x.strokeStyle = 'rgba(6,4,3,0.1)'; x.stroke();
    }
  }
  x.fillStyle = x.strokeStyle = css(COL.print); paint(x, beige, 0.012);
  x.fillStyle = x.strokeStyle = css(COL.red); paint(x, red, 0.02);
  return { c, x, k };
}

/** The grain: a fine sand, grains 0.03 to 0.05 mm across, pressed close together. Heights of one tile, about -1.6 to 1.6. */
function grain(n = 512) {
  const r = rng(29);
  const blur = (a, s) => {                                // 1 2 1 both ways, s pixels apart, wrapping round
    const b = new Float32Array(n * n), o = new Float32Array(n * n), w = n - 1;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) b[y * n + x] = (a[y * n + ((x - s) & w)] + 2 * a[y * n + x] + a[y * n + ((x + s) & w)]) / 4;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) o[y * n + x] = (b[((y - s) & w) * n + x] + 2 * b[y * n + x] + b[((y + s) & w) * n + x]) / 4;
    return o;
  };
  let h = Float32Array.from({ length: n * n }, () => r() - 0.5);
  for (let i = 0; i < 3; i++) h = blur(h, 1);
  let wide = h;
  for (let i = 0; i < 2; i++) wide = blur(wide, 2);
  h = h.map((v, i) => v - wide[i]);                       // without the broad swells: grains of one size, no waves
  let sum = 0; for (const v of h) sum += v * v;
  const rms = Math.sqrt(sum / h.length);
  return { h: h.map(v => 1.6 * Math.tanh(v / rms / 1.6)), n };
}
/** Its relief as a repeating normal map. */
function relief({ h, n }, aniso) {
  const d = new Uint8Array(n * n * 4);
  const at = (x, y) => h[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * 0.62, dy = (at(x, y + 1) - at(x, y - 1)) * 0.62, l = Math.hypot(dx, dy, 1), k = (y * n + x) * 4;
    d[k] = 127.5 - 127.5 * dx / l; d[k + 1] = 127.5 - 127.5 * dy / l; d[k + 2] = 127.5 + 127.5 / l; d[k + 3] = 255;
  }
  const t = tile(d, n, aniso, false);
  t.repeat.setScalar(2 * HALF / GRAIN_TILE);
  return t;
}

export async function buildDial({ M, F, renderer, report }) {
  const group = new THREE.Group();
  group.name = 'dial';
  const t0 = performance.now();
  const add = (g, m, name, cast = false) => {
    const o = new THREE.Mesh(g, m);
    o.name = name; o.castShadow = cast; o.receiveShadow = true;
    group.add(o);
  };

  const blocks = markers(), pebbles = grain(), word = [...omega(), ...arrow()], small = smallPrint(), ticks = track(), red = seamaster();
  const { c, x, k } = paintDisc(Math.min(SIZE, renderer.capabilities.maxTextureSize), blocks, [...word, ...small, ...ticks], red, pebbles);
  const probe = x.getImageData(Math.round(c.width / 2), Math.round(c.width / 2 + 7.4 * k), 1, 1).data;      // the arrow's middle leg
  if (probe[0] < 180) report.warnings.push('dial: the print did not reach the canvas');
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = M.maxAniso;
  const paintMs = performance.now() - t0;

  // F.dial with its colour painted. Not metallic, and with a ceiling on its reflection, unlike F.dial: metal reflects
  // everything at a glancing angle, and the dial turned from brown to silver when the watch was tipped.
  const skin = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: F.dial.roughness, specularIntensity: SHEEN, map });
  skin.name = 'dial disc';
  skin.normalMap = relief(pebbles, M.maxAniso); skin.normalScale.setScalar(0.16);
  const disc = new THREE.CircleGeometry(D.dialR + 0.05, 180), p = disc.attributes.position, uv = disc.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / (2 * HALF), 0.5 + p.getY(i) / (2 * HALF));
  disc.translate(0, 0, D.dialZ);
  add(disc, skin, 'dial disc');

  // The wall: black-brown, and with next to no gloss, or its lower half turns grey under the lamps. It starts a hair
  // inside and below the disc's edge and ends in a level lip that runs under the crystal's gasket.
  const wall = new THREE.MeshPhysicalMaterial({ color: WALL, metalness: 0, roughness: 0.9, specularIntensity: 0.25 });
  wall.name = 'dial wall';
  add(lathe([[[D.glassR + 0.05, D.rehautZ], [D.rehautR, D.rehautZ]], [[D.rehautR, D.rehautZ], [D.dialR - 0.04, D.dialZ - 0.05]]], { segs: 180 }), wall, 'dial wall');

  const frames = heap(), lume = heap();
  for (const [outer, inner] of blocks) {
    plate(frames, outer, [inner.map(q => [q[0], q[1], 'well'])], D.dialZ - 0.05, D.markerTop, { bevel: 0.04, well: D.lumeTop - 0.06 });
    plate(lume, inner, [], D.lumeTop - 0.05, D.lumeTop, { bevel: 0.02 });
  }
  // The frames are an even satin: the steel's streak, without the coarser scratches it wears on the case. Their upright sides
  // need both coordinates to change over them, or the steel has no direction there to draw its streak in: hence the z.
  const satin = F.frame.clone();
  satin.map = null; satin.normalScale.setScalar(0.12);
  add(frames.build((a, b, z) => [(b + z / 2) / BRUSH_TILE, (a + z) / BRUSH_TILE]), satin, 'dial marker frames', true);
  add(lume.build((a, b) => [a / LUME_TILE, b / LUME_TILE]), lumeSkin(M, F.lume), 'dial marker lume');

  const z = D.dialZ, none = () => [0, 0], print = heap();
  raised(word, z - 0.01, z + HIGH.word, { bevel: 0.015 }, print);
  raised(small, z - 0.01, z + HIGH.small, { bevel: 0.012 }, print);
  raised(ticks, z - 0.01, z + HIGH.tick, { bevel: 0.01 }, print);
  add(print.build(none), F.print, 'dial print');
  add(raised(red, z - 0.01, z + HIGH.script, { flat: false }).build(none), F.red, 'dial Seamaster');

  let triangles = 0;
  group.traverse((o) => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  report.dial = { triangles, pxPerMm: +k.toFixed(1), paintMs: Math.round(paintMs) };
  if (triangles > 60000) report.warnings.push(`dial: ${triangles} triangles, over 60000`);
  if (DIAL.track.r1 + 0.03 > D.dialR) report.warnings.push('dial: the minute track runs into the wall');
  return { group };
}
