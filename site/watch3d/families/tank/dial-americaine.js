// The Tank Américaine's dials: a plate bent from 12 to 6 like the crystal over it, with the print laid on it from the front. The grounds and the
// light on them are dial.js's; the shapes of the print are in numerals-americaine.js. The burgundy dial has a second, small picture that says
// which of its fields is matt, brushed or in rays; the silver lines over their borders hide its coarse dots.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, merge } from '../../kit/geo.js';
import { widest } from './finish.js';
import { curve } from './size.js';
import { LOOK, plateMaterial, picture } from './dial.js';
import { printFor, drawPrint, drawDeco, drawFields } from './numerals-americaine.js';

/** A plate X by Y (half sizes) and `thick` mm deep whose upper face has the height top(y); the case's frame hides its edge. */
function bentPlate(X, Y, top, thick, rows = 48) {
  const y = (j) => Y * (2 * j / rows - 1), sheet = (at, n) => gridGeo(rows + 1, 2, (j, i, o) => at(j, i, o), null, n);
  const upper = sheet((j, i, o) => { o[0] = X * (1 - 2 * i); o[1] = y(j); o[2] = top(o[1]); }), lower = sheet((j, i, o) => { o[0] = X * (2 * i - 1); o[1] = y(j); o[2] = top(o[1]) - thick; });
  const sides = [1, -1].map((s) => sheet((j, i, o) => { o[0] = s * X; o[1] = y(j); o[2] = top(o[1]) - (s > 0 ? 1 - i : i) * thick; }));
  const ends = [1, -1].map((s) => gridGeo(2, 2, (j, i, o) => { o[0] = s * X * (1 - 2 * i); o[1] = s * Y; o[2] = top(Y) - j * thick; }, null));
  // The upper face's normals from the curve itself, so that the light runs over it without steps. The makers' big soft lamps leave the ground even up to
  // 9 mm from the middle and darken only its foot [R] WSTA0083-1, WSTA0117-1, WGTA0296-1; the page's one lamp needs a gentler lean for that.
  const p = upper.attributes.position, n = upper.attributes.normal, e = 0.01;
  for (let i = 0; i < p.count; i++) { const v = p.getY(i), t = (top(v + e) - top(v - e)) / (2 * e), s = t * Math.min(1, Math.abs(t) / 0.72), l = Math.hypot(1, s); n.setXYZ(i, 0, -s / l, 1 / l); }
  return merge([upper, lower, ...sides, ...ends]);
}

export default (size) => ({
  buildDial({ face, model, renderer }) {
    const D = size.of(model), look = face(model), group = new THREE.Group(), own = [], glass = curve(D.glass), deco = look.print === 'deco'; group.name = 'dial';
    const w = 2 * D.openX, h = 2 * D.openY, high = widest(renderer), p = deco ? null : printFor(D, look.print);
    const print = picture(w, h, high, renderer, (x) => (deco ? drawDeco(x) : drawPrint(x, p))); own.push(print);
    const more = {};
    if (deco) {
      const tone = { O: '#808080', V: '#fff', R: '#000' }, fields = picture(w, h, Math.round(high / 4), renderer, (x) => drawFields(x, (kind) => { x.fillStyle = tone[kind]; }));
      own.push(fields); more.uFields = { value: fields };
    }
    const plate = bentPlate(D.bezelX - 0.1, D.bezelY - 0.1, (y) => glass(y) - D.dialUnder, D.dialT), m = plateMaterial(print, high / h, [w, h], look, LOOK[look.finish], null, { bent: true, more }); own.push(plate, m);
    const mesh = new THREE.Mesh(plate, m); mesh.name = 'dial plate'; mesh.receiveShadow = true; group.add(mesh);
    return { group, dispose() { for (const o of own) o.dispose(); } };
  },
});
