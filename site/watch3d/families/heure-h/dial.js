// The Heure H's dial: a white plate sunk under the glass, the words, the raised line round the middle and the raised numerals
// (numerals.js). Places are read off the front of the Small in mm and follow the dial opening in the other sizes [R].
import * as THREE from '../../vendor/three.module.js';
import { merge } from '../../kit/geo.js';
import { letters } from '../../kit/type.js';
import { square, face } from './shape.js';
import { numeralLines, bar } from './numerals.js';
import { slab } from './lettering.js';

const ACROSS = 7.5, PIXELS = 4096;
const INK = '#1b1b1d', WHITE = 0xf1f0ee;                                  // [R]
const NAME = { y: 3.36, cap: 0.67, wide: 4.8, more: 0.025 }, CITY = { y: 2.59, cap: 0.4, wide: 2.27, weight: 700 }, SWISS = { y: -7.2, cap: 0.3, wide: 3.84, more: 0.08 };   // [R]
const FIGURE = { wide: 0.17, high: 0.13, ease: 0.05 }, LINE = { wide: 0.1, high: 0.07, ease: 0.03, r: 0.62 };                         // [R] widths; [E] heights

export default (size) => {
  const { D, own } = size, k = D.openX / ACROSS, half = D.openX + 0.1;
  const name = own('dial', 'NAME', NAME), city = own('dial', 'CITY', CITY), swiss = own('dial', 'SWISS', SWISS);

  /** The plate's picture: plain white and the three lines of print. */
  async function print(aniso) {
    if (globalThis.document?.fonts) await document.fonts.load(`${city.weight} 100px Jost`);
    const c = document.createElement('canvas'), x = c.getContext('2d'), s = PIXELS / (2 * half); c.width = c.height = PIXELS;
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, PIXELS, PIXELS);
    x.setTransform(s, 0, 0, -s, PIXELS / 2, PIXELS / 2); x.fillStyle = x.strokeStyle = INK;
    const y = D.figureY || 0;
    slab(x, 'HERMÈS', 0, name.y * k + y, name.cap * k, name.wide * k, name.more);
    slab(x, 'SWISS MADE', 0, swiss.y * k, swiss.cap * k, swiss.wide * k, swiss.more);
    x.save(); x.translate(0, city.y * k + y); letters(x, 'PARIS', city.cap * k, { weight: city.weight, fit: city.wide * k }); x.restore();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso || 8;
    return t;
  }

  async function buildDial({ trim, model, M }) {
    const group = new THREE.Group(), T = trim(model); group.name = 'dial';
    const add = (label, geometry, material, casts) => { const m = new THREE.Mesh(geometry, material); m.name = label; m.castShadow = casts; m.receiveShadow = true; group.add(m); };
    const plate = face(square(half, half, D.rimX * 0.17), D.dialZ), p = plate.attributes.position, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / (2 * half) + 0.5; uv[i * 2 + 1] = p.getY(i) / (2 * half) + 0.5; }
    plate.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    add('dial', plate, new THREE.MeshPhysicalMaterial({ color: WHITE, map: await print(M.maxAniso), roughness: 0.55, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.35 }), false);
    add('dial line', bar({ line: square(D.frameX, D.frameY, LINE.r * k), closed: true }, LINE.wide * k, D.dialZ, D.dialZ + LINE.high, LINE.ease), T.figure, true);
    add('dial numerals', merge(numeralLines(D).map((l) => bar(l, FIGURE.wide * k, D.dialZ, D.dialZ + FIGURE.high, FIGURE.ease))), T.figure, true);
    return { group };
  }
  return { buildDial };
};
