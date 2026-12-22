// The Essence 39's Alpine White dial: a matt white plate with nineteen machined grooves, some cut short round the mark, the
// print and the date; the minute ring; blue applied markers with white lume; the mark, applied; the print; the date.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, bevelPlate, merge, planarUV, rng, roundPoly } from '../../kit/geo.js';
import { mmCanvas } from '../../kit/type.js';
import { D, ringZ } from './dims.js';
import { COL } from './finish.js';
import { MARK, wordmark } from './logo.js';
import { stroke, textLine, textRing } from './letters.js';
import { Faces, discShade, marker, minuteRing, plate } from './dial-shapes.js';

const MARK_Y = 6.17, NAME_Y = 4.03, ESSENCE_Y = -5.02, CHRONO_Y = -6.04;   // NOT IN DIMS: [R] middles of the mark and the lines
const SWISS_R = 13.85;           // NOT IN DIMS: [R]
const MARK_UP = 0.26;            // NOT IN DIMS: [E] height of the applied mark
const PRINT = { cy: -0.9, half: 5.6, px: 2048 }, RING = { half: 14.7, px: 4096 };

/** The fine tooth of the lacquer: a tileable normal map. */
function toothMap(size = 256) {
  const r = rng(39), h = Float32Array.from({ length: size * size }, () => r() + r() - 1), d = new Uint8Array(size * size * 4), H = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (H(x + 1, y) + H(x + 2, y) - H(x - 1, y) - H(x - 2, y)) * 0.16, dy = (H(x, y + 1) + H(x, y + 2) - H(x, y - 1) - H(x, y - 2)) * 0.16, l = Math.hypot(dx, dy, 1), k = (y * size + x) * 4;
    d[k] = (-dx / l * 0.5 + 0.5) * 255; d[k + 1] = (-dy / l * 0.5 + 0.5) * 255; d[k + 2] = (1 / l * 0.5 + 0.5) * 255; d[k + 3] = 255;
  }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  t.repeat.set(2, 2); return t;
}
/** White strokes on black as an alpha map: the ink's colour is the material's, so no dark or light rim shows. */
function inkMap(size, half, draw, aniso) {
  const { c, x } = mmCanvas(size, half); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, size, size); x.restore(); draw(x);
  const t = new THREE.CanvasTexture(c); t.anisotropy = aniso; return t;
}

export async function buildDial({ M, F, frozen }) {
  const group = new THREE.Group(), own = []; void frozen;
  group.name = 'dial';
  const add = (g, m, name, { cast = false, receive = true, order = 0 } = {}) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = cast; o.receiveShadow = receive; o.renderOrder = order; group.add(o); return o; };

  // plate, slots, recess and ring: one white lacquer, shaded by vertex colour where little light gets in
  const tooth = toothMap(), white = F.dial.clone(); own.push(tooth, white);
  white.vertexColors = true; white.normalMap = tooth; white.normalScale = new THREE.Vector2(0.22, 0.22);
  const p = plate(), ring = minuteRing();
  add(merge([p.flat, p.recess[0]]), white, 'dial plate'); add(merge([...p.slots, ...p.recess.slice(1), ring]), white, 'dial grooves and ring', { cast: true });

  // the applied markers and the mark
  const cut = { land: new Faces(), cut: new Faces(), lume: new Faces() };
  for (let h = 1; h < 12; h++) marker(cut, h === 6 ? D.mark6In : D.markIn, D.markOut, h * 30);
  for (const s of [-1, 1]) marker(cut, D.markIn, D.markOut, 0, s * D.mark12);
  const mark = bevelPlate(roundPoly(MARK, 0, 4), D.dialZ - 0.02, D.dialZ + MARK_UP, 0.045); mark.translate(0, MARK_Y, 0);
  { const P = mark.attributes.position, U = mark.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getY(i) / BRUSH_TILE, P.getX(i) / BRUSH_TILE); }
  add(merge([cut.land.geometry(), mark]), F.marker, 'markers brushed', { cast: true });
  add(cut.cut.geometry(), F.markerPol, 'markers cut', { cast: true });
  add(cut.lume.geometry(), F.lume, 'markers lume');

  // print: FORMEX, ESSENCE, CHRONOMETER on the plate; the ticks and SWISS MADE on the ring
  const ink = (map) => { const m = F.print.clone(); m.alphaMap = map; m.transparent = true; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; own.push(map, m); return m; };
  const up = (lines, y) => lines.map(l => l.map(q => [q[0], q[1] + y - PRINT.cy]));
  const name = wordmark(0.926);
  const words = inkMap(PRINT.px, PRINT.half, (x) => {
    stroke(x, up(name.strokes, NAME_Y), name.stroke, '#fff');
    stroke(x, up(textLine('ESSENCE', 0.63 - 0.1, { wide: 1.08, width: 4.75 }).strokes, ESSENCE_Y), 0.1, '#fff');
    stroke(x, up(textLine('CHRONOMETER', 0.63 - 0.1, { wide: 1.08, width: 7.75 }).strokes, CHRONO_Y), 0.1, '#fff');
  }, M.maxAniso);
  const sheet = new THREE.PlaneGeometry(8.4, 11); sheet.translate(0, PRINT.cy, D.dialZ + 0.006); planarUV(sheet, PRINT.half, 0, PRINT.cy);
  add(sheet, ink(words), 'dial print', { order: 1 });
  const scale = inkMap(RING.px, RING.half, (x) => {
    x.strokeStyle = '#fff'; x.lineCap = 'butt';
    for (let m = 0; m < 60; m++) {
      if (Math.abs(m - 30) <= 2) continue;   // SWISS MADE stands there
      const a = m * 6 * Math.PI / 180, bold = m % 5 === 0; x.lineWidth = bold ? 0.27 : 0.16; x.beginPath();
      x.moveTo(13.65 * Math.sin(a), 13.65 * Math.cos(a)); const r = bold ? 14.45 : 14.15; x.lineTo(r * Math.sin(a), r * Math.cos(a)); x.stroke();
    }
    stroke(x, textRing('SWISS MADE', 0.42 - 0.075, SWISS_R, 180, { inward: true, wide: 1.45, width: 5.6 }), 0.1, '#fff');
  }, M.maxAniso);
  const n = 240, P = [], U = [], idx = [];
  for (let i = 0; i <= n; i++) for (const r of [13.3, 14.6]) { const a = 2 * Math.PI * i / n, x = r * Math.cos(a), y = r * Math.sin(a); P.push(x, y, ringZ(r) + 0.006); U.push(0.5 + x / 2 / RING.half, 0.5 + y / 2 / RING.half); }
  for (let i = 0; i < n; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  const band = new THREE.BufferGeometry(); band.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); band.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); band.setIndex(idx); band.computeVertexNormals();
  add(band, ink(scale), 'ring print', { order: 1 });

  // the date: a white disc under the opening with its figure, drawn again when the day changes
  const { c, x } = mmCanvas(512, 1.7), figure = new THREE.CanvasTexture(c); figure.anisotropy = M.maxAniso; figure.colorSpace = THREE.SRGBColorSpace;
  const disc = F.dial.clone(); disc.map = figure; disc.color.set(0xffffff); own.push(figure, disc);
  const face = '#' + new THREE.Color(COL.dial).getHexString(), blue = '#' + new THREE.Color(COL.date).getHexString();
  const shade = document.createElement('canvas'); shade.width = shade.height = 128;   // the opening's shadow on the disc, painted: the page's own is too coarse for it
  { const s = shade.getContext('2d'), px = s.createImageData(128, 128); for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const k = (j * 128 + i) * 4, u = ((i + 0.5) / 64 - 1) * 1.7, v = (1 - (j + 0.5) / 64) * 1.7 + D.dateY; px.data[k] = 70; px.data[k + 1] = 76; px.data[k + 2] = 92; px.data[k + 3] = 18 + 125 * discShade(u, v); } s.putImageData(px, 0, 0); }
  let shown = 0;
  const setDate = (day) => {
    if (day === shown) return; shown = day;
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = face; x.fillRect(0, 0, 512, 512); x.restore();
    const s = String(day), wide = s.length === 1 ? 1 : s.includes('1') ? 0.8 : 0.56;
    stroke(x, textLine(s, 1.83, { face: 'date', wide, gap: s.length > 1 && !s.includes('1') ? 0.17 : 0.2 }).strokes, s.length === 1 ? 0.235 : 0.215, blue);
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(shade, 0, 0, 512, 512); x.restore(); figure.needsUpdate = true;
  };
  setDate(new Date().getDate());
  const card = new THREE.PlaneGeometry(3.4, 3.4); card.translate(0, D.dateY, D.dateDiscZ); add(card, disc, 'date disc');

  return { group, tick: (date) => setDate(date.getDate()), dispose: () => own.forEach(o => o.dispose()) };
}
