// Canvases for engraving, shared by the case back's ring and the movement behind it.
import * as THREE from '../../vendor/three.module.js';
import { DEG } from '../../kit/geo.js';

export const texture = (canvas, srgb, aniso) => {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  return t;
};

/** A texture for parts whose UVs are millimetres from the centre; the canvas covers +-half. */
export const mmTexture = (canvas, srgb, aniso, half) => {
  const t = texture(canvas, srgb, aniso);
  t.repeat.set(1 / (2 * half), 1 / (2 * half));
  t.offset.set(0.5, 0.5);
  return t;
};

/**
 * A canvas whose drawing units are millimetres from its centre, +Y up, as kit/type.js mmCanvas makes, but drawn
 * by the processor: the graphics card's canvas came back blank after stroking arcs on the machine this was built on.
 */
export function mmCanvas(size, half) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d', { willReadFrequently: true });
  const k = size / (2 * half);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  return { c, x, k };
}

/** IWC in serif capitals as filled shapes (the page carries no serif face), `cap` tall and centred on the origin. */
export function serifIWC(x, cap, gap = 0.16) {
  const poly = pts => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.fill(); };
  const serif = (cx, y, w) => poly([[cx - w / 2, y], [cx + w / 2, y], [cx + w / 2, y + 0.07], [cx - w / 2, y + 0.07]]);
  // a slanted stroke between the baseline and the cap line, `w` wide measured across the page
  const stroke = (x0, x1, w) => poly([[x0 - w / 2, 1], [x0 + w / 2, 1], [x1 + w / 2, 0], [x1 - w / 2, 0]]);
  const wI = 0.44, wW = 1.3, wC = 0.92, total = wI + wW + wC + 2 * gap;
  x.save();
  x.scale(cap, cap);
  x.translate(-total / 2, -0.5);
  // I
  stroke(wI / 2, wI / 2, 0.19); serif(wI / 2, 0, wI); serif(wI / 2, 0.93, wI);
  // W: thick strokes fall, thin strokes rise
  x.translate(wI + gap, 0);
  stroke(0.2, 0.44, 0.19); stroke(0.66, 0.44, 0.08); stroke(0.66, 0.9, 0.19); stroke(1.12, 0.9, 0.08);
  serif(0.2, 0.93, 0.4); serif(0.66, 0.93, 0.36); serif(1.12, 0.93, 0.34);
  // C: a ring that is heavy on the left and thins to its two ends, with a beak on the upper one
  x.translate(wW + gap, 0);
  const cOut = [], cIn = [];
  for (let i = 0; i <= 40; i++) {
    const a = (42 + 276 * i / 40) * DEG;
    cOut.push([0.5 + 0.5 * Math.cos(a), 0.5 + 0.52 * Math.sin(a)]);
    cIn.push([0.54 + 0.34 * Math.cos(a), 0.5 + 0.44 * Math.sin(a)]);
  }
  poly([...cOut, ...cIn.reverse()]);
  poly([[0.8, 0.62], [0.88, 0.62], [0.88, 0.93], [0.8, 0.8]]);
  x.restore();
}
