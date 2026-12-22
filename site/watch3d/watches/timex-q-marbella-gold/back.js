// The Marbella's closed back: plain steel, though the rest of the watch is gold-tone. A polished ring slopes up to a flat,
// pale field with Timex's engraving: the name, a ring of rays, and the wording round it. Everything lies below z 0 inside
// the case's round opening; only the wall runs up a little past it, so that no gap shows.
//
// Built facing +Z in a group turned half a turn about the 12-6 line, so here +X is on the right as you look at the back
// with 12 up (the crown is on the left), and a height h is -z on the watch.
//
// The angles were read off w5.png after the known pattern of rays was laid on it to take out the camera's slant and the
// watch's small turn: good to about 1 degree. Degrees run clockwise from 12, seen from behind.
// Marks: [M] maker, [R] read off a picture, [E] estimate, as in dims.js.
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, planarUV } from '../../kit/geo.js';
import { mmCanvas, onCircle, arcLetters } from '../../kit/type.js';
import { D } from './dims.js';
import { TIMEX_W, traceTimex } from './wordmark.js';

const TOP = -D.backZ;             // the flat field, the lowest point of the watch
const RING_H = 0.66;              // [E] height of the polished ring at its outer edge; it rises to TOP at the field
const GROOVE = 0.05;              // [E] the fine line between ring and field is this deep, and as wide each way

const GLOW = 0.2;                 // [E] light the field keeps in shade: it lies face down, away from every lamp
const PALE = '#ffffff', CUT = '#cccccc';   // [R] the lines are (204,204,204) on a field that is near white in w5.png
const RAY_R0 = 7.8, RAY_LONG = 10.9, RAY_SHORT = 9.7, STROKE_R1 = 8.65;   // [R]
const RAYS_TO = 123;              // [R] the rays run this far down each side; the short strokes fill the rest
const RAY_W = [0.045, 0.145], STROKE_W = [0.04, 0.07];      // [R] width at the inner and the outer end
const NAME_W = 13.2, NAME_H = 2.47;                         // [R]

// the wording: text, first and last degree, radius of the letters' middle, height, weight [R]
const BOLD = [12.17, 0.93, 600], LIGHT = [12.02, 0.84, 400];
const OVER = [
  ['WATCHMAKERS', -53.4, 10.4, ...BOLD], ['EST.', 14.1, 31.9, ...BOLD], ['1854', 36.2, 54.4, ...BOLD],
  ['STAINLESS', 63.4, 97.8, ...LIGHT], ['STEEL', 100.0, 119.7, ...LIGHT],
  ['WR', -89.5, -79.2, ...LIGHT], ['50M', -77.0, -64.3, ...LIGHT],
];
const BELOW = [                   // feet outward, so these run anticlockwise
  ['DESIGNED', 235.6, 204.6, ...BOLD], ['&', 202.7, 199.2, ...BOLD], ['ENGINEERED', 197.3, 158.1, ...BOLD],
  ['BY', 156.4, 148.1, ...BOLD], ['TIMEX', 146.3, 127.4, ...BOLD],
];
const CE_AT = -117.5, UKCA_AT = -111.05, SIGN_R = 12.05;    // [R]

/** A ray from r0 to r1 at a, wider outside, with a round outer end. */
function ray(x, a, r0, r1, [w0, w1]) {
  onCircle(x, 0, a, () => {
    x.beginPath();
    x.moveTo(-w0 / 2, r0); x.lineTo(w0 / 2, r0); x.lineTo(w1 / 2, r1 - w1 / 2);
    x.arc(0, r1 - w1 / 2, w1 / 2, 0, Math.PI);
    x.closePath(); x.fill();
  });
}

/** The CE mark, h high: two arcs of the same circle, the E's with a bar. */
function markCE(x, h) {
  const s = 0.15 * h, r = (h - s) / 2, c = -0.43 * h, e = 0.42 * h;
  x.lineWidth = s; x.lineCap = 'butt';
  for (const m of [c, e]) { x.beginPath(); x.arc(m, 0, r, 82 * DEG, 278 * DEG); x.stroke(); }
  x.beginPath(); x.moveTo(e - r, 0); x.lineTo(e - 0.04 * h, 0); x.stroke();
}

/** The UKCA mark, h high: UK over CA in plain strokes, the A as an arch. */
function markUKCA(x, h) {
  const s = 0.095 * h, W = 0.4 * h, H = 0.46 * h - s, r = 0.15 * h;
  const line = (...p) => { x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); };
  const at = (cx, cy, fn) => { x.save(); x.translate(cx - W / 2, cy - H / 2); fn(); x.restore(); };
  x.lineWidth = s; x.lineCap = 'butt'; x.lineJoin = 'miter';
  const L = -0.25 * h, R = 0.27 * h, up = 0.27 * h;
  at(L, up, () => { x.beginPath(); x.moveTo(0, H); x.arcTo(0, 0, W / 2, 0, r); x.arcTo(W, 0, W, H, r); x.lineTo(W, H); x.stroke(); });
  at(R, up, () => { line([0, -s / 2], [0, H + s / 2]); line([W, H + s / 2], [0.03 * h, H * 0.42]); line([W * 0.36, H * 0.62], [W, -s / 2]); });
  at(L, -up, () => { x.beginPath(); x.moveTo(W, H); x.arcTo(0, H, 0, H / 2, r); x.arcTo(0, 0, W, 0, r); x.lineTo(W, 0); x.stroke(); });
  at(R, -up, () => { x.beginPath(); x.moveTo(0, -s / 2); x.arcTo(0, H, W / 2, H, r); x.arcTo(W, H, W, 0, r); x.lineTo(W, -s / 2); x.stroke(); line([0, H * 0.38], [W, H * 0.38]); });
}

/** The engraving, on one square canvas over the field. It serves as colour and, a little, as height. */
function engraving(M, renderer) {
  const { c, x } = mmCanvas(Math.min(2048, renderer.capabilities.maxTextureSize), D.backFieldR);   // all drawing is in mm
  x.fillStyle = PALE; x.fillRect(-D.backFieldR, -D.backFieldR, 2 * D.backFieldR, 2 * D.backFieldR);
  x.fillStyle = x.strokeStyle = CUT;

  const cap = NAME_H, squeeze = NAME_W / (TIMEX_W * cap);
  x.save(); x.scale(squeeze, 1); x.beginPath(); traceTimex(x, -TIMEX_W * cap / 2, -cap / 2, cap); x.fill(); x.restore();

  for (let a = 0; a < 360; a += 3) {
    if (Math.min(a, 360 - a) > RAYS_TO) ray(x, a, RAY_R0, STROKE_R1, STROKE_W);
    else ray(x, a, RAY_R0, a % 6 ? RAY_LONG : RAY_SHORT, RAY_W);          // a short one stands at 12, long ones beside it
  }
  for (const [text, from, to, r, h, weight] of OVER) arcLetters(x, text, r, (from + to) / 2, h, { weight, fit: (to - from) * DEG * r });
  for (const [text, from, to, r, h, weight] of BELOW) arcLetters(x, text, r, (from + to) / 2, h, { weight, fit: (from - to) * DEG * r, inward: true });
  onCircle(x, SIGN_R, CE_AT, () => markCE(x, 0.87));
  onCircle(x, SIGN_R, UKCA_AT, () => markUKCA(x, 0.92));

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = M.maxAniso;
  return t;
}

export async function buildBack({ M, renderer, gold }) {
  const group = new THREE.Group();
  group.name = 'back';
  const add = (name, geo, mat, cast) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name; m.castShadow = cast; m.receiveShadow = true;
    group.add(m);
  };
  await Promise.all([400, 600].map(w => document.fonts.load(`${w} 40px Jost`)));

  // Runs go from the outside in, so they face out of the back. The ring's outer corner is rolled over by 0.08.
  const R = D.backR, r1 = D.backFieldR + GROOVE, slope = Math.atan2(TOP - RING_H, R - r1), roll = 0.08;
  const a = [R, RING_H - roll], b = [R - roll * Math.cos(slope), RING_H + roll * Math.sin(slope)];
  const corner = [0.2, 0.4, 0.6, 0.8].map(t => [0, 1].map(k => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * [R, RING_H][k] + t * t * b[k]));
  add('back ring', lathe([
    [[R, -0.4], a, ...corner, b, [r1, TOP]],
    [[r1, TOP], [D.backFieldR, TOP - GROOVE]],
    [[D.backFieldR, TOP - GROOVE], [D.backFieldR - GROOVE, TOP]],
  ], { segs: 192 }), gold.steel, true);

  const map = engraving(M, renderer);
  const pale = M.satin.clone();                               // plain: neither grain nor streak
  pale.normalMap = null; pale.anisotropy = 0; pale.roughness = 0.42;
  pale.map = map; pale.bumpMap = map; pale.bumpScale = 0.6;
  pale.envMap = gold.steel.envMap;                            // the light room: the studio is dark below
  pale.color.set(0xffffff);                                   // [R] near white in w5.png, so it also gets a floor of light
  pale.emissive.set(0xffffff); pale.emissiveMap = map; pale.emissiveIntensity = GLOW;
  pale.userData = { ...pale.userData, sparkle: { room: 'soft', strength: 0.3 } };   // the display case's lamps burnt the engraving out
  add('back field', planarUV(lathe([[[D.backFieldR - GROOVE, TOP], [7, TOP], [0.001, TOP]]], { segs: 128 }), D.backFieldR), pale, true);

  group.rotation.y = Math.PI;
  return { group, dispose() { map.dispose(); pale.dispose(); } };
}
