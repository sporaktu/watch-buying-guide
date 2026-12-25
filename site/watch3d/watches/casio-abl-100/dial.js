// The printed plate under the glass: its ground, the ring and the thin line round it, every word (dial-print.js), the bright rim of the window, the window's cut
// walls down to the reflector and the soft shade the plate throws in at the upper left. The figures in the window are display.js's.
//
// One painter runs twice: for the color, and for the surface (red its relief, green its roughness, blue how much of it is metal). Two grounds [R]: 'gloss', a dark
// lacquer that stays dark whichever way it is tipped, and 'grain', metal paint with grains like fine sand, on the gold and the silver-gray plate.
import * as THREE from '../../vendor/three.module.js';
import { merge, polyArea, polyNormals, rng, roundPoly } from '../../kit/geo.js';
import { D, LINE, round4 } from './dims.js';
import { checkPrint, printed } from './dial-print.js';

const HALF = [16, 14.5];           // half of what the canvases cover, mm: 128 and 64 px a mm
const UNDER = 0.3;                 // the plate runs on under the bezel
const THIN = 0.17;                 // [R] the thin line's width
const EASE = 0.045;                // [E] the window's cut edge
const RIM = 0.055;                 // [R] the fine light line round the window, seen on both pictures
const SHADE = { z: 4.6, wide: 0.95, deep: 0.62 };   // [R] how far the plate's shade reaches in and how dark it is at the edge; z lies clear of everything display.js stacks there
// How each ground takes the light. sand: the grains' strength in the color. relief: of the bump map. metal, rough: of the ground; ink has its own. crown: radians a mm
// the normals open outwards, so that the tone runs across the plate, as on the pictures (gold: 205 on the left, 182 on the right).
const GROUND = {
  gloss: { sand: 0, relief: 0.012, metal: 0, rough: 0.30, specular: 0.35, strength: 0.4, crown: 0.002 },
  grain: { sand: 0.062, relief: 0.010, metal: 0.72, rough: 0.43, specular: 0.6, strength: 0.9, crown: 0.0035 },
};
const INK = { rough: 0.55, high: 0.62 };
// The gold plate has no colored ring, but the same ring is there as a step in its tone, and the plate darkens again under the glass's edge [R]: shares of the
// ground's own tone, sampled over 12 and at 3 and 9 and freed of the light's fall from left to right.
const STEP = { ring: 0.87, rim: 0.84, rimWide: 0.42 };

/** Sand: a tile of heights about 0, spread 1, that repeats without a seam. Grains of about 0.04 mm, one pixel of the picture, over a few slower ones, so that it still reads from afar. */
function sand(n, pxmm) {
  const r = rng(3565);
  const blurred = (radius) => {
    let a = Float32Array.from({ length: n * n }, () => r() - 0.5), b = new Float32Array(n * n);
    for (let pass = 0; pass < 4; pass++) {          // along the rows, then turned over: twice each way
      for (let y = 0; y < n; y++) {
        let sum = 0; for (let k = -radius; k <= radius; k++) sum += a[y * n + ((k + n) % n)];
        for (let x = 0; x < n; x++) { b[x * n + y] = sum; sum += a[y * n + ((x + radius + 1) % n)] - a[y * n + ((x - radius + n) % n)]; }
      }
      [a, b] = [b, a];
    }
    let sq = 0; for (const v of a) sq += v * v;
    const k = 1 / Math.sqrt(sq / a.length); return a.map(v => v * k);
  };
  const fine = blurred(Math.max(1, Math.round(0.010 * pxmm))), slow = blurred(Math.max(2, Math.round(0.055 * pxmm)));
  return fine.map((v, i) => (v * 0.99 + slow[i] * 0.10));
}
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
/** The sand as a picture to lay: light and dark grains over any color, or relief, roughness and metal. */
function sandTile(n, pxmm, set, surface, ground) {
  const h = sand(n, pxmm), c = canvas(n, n), x = c.getContext('2d'), img = x.createImageData(n, n), d = img.data;
  // the grains are the ground's own color, nearly white where they catch the light and nearly black where they do not
  const own = new THREE.Color(ground).convertLinearToSRGB().toArray(), pale = own.map(q => 255 * (q + (1 - q) * 0.78)), deep = own.map(q => 255 * q * 0.08);
  for (let i = 0; i < h.length; i++) {
    const v = h[i], p = i * 4;
    if (surface) { d[p] = 100 + 30 * v; d[p + 1] = 255 * set.rough * (1 - 0.10 * v); d[p + 2] = 255; d[p + 3] = 255; } else {
      const spark = v > 2.2 ? 0.16 : 0;            // here and there a grain stands to the light
      const c = v > 0 ? pale : deep;
      d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]; d[p + 3] = 255 * Math.min(0.6, Math.abs(v) * set.sand * 1.5 + spark);
    }
  }
  x.putImageData(img, 0, 0);
  return c;
}

/** Paints the plate on a canvas w pixels wide. kind: 'color' or 'surface'. */
function paint(kind, w, plate) {
  const set = GROUND[plate.finish], color = kind === 'color', k = w / (2 * HALF[0]), c = canvas(w, Math.round(2 * HALF[1] * k)), x = c.getContext('2d');
  const gray = (...rgb) => `rgb(${rgb.map(v => Math.round(v * 255)).join()})`, ink = (name) => (color ? plate[name] : gray(INK.high, INK.rough, 0));
  const trace = (...lines) => { x.beginPath(); for (const l of lines) { l.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); } };
  const grown = (line, d) => { const n = polyNormals(line); return line.map((p, i) => [p[0] + n[i][0] * d, p[1] + n[i][1] * d]); };
  const ground = new THREE.Color(plate.ground), tone = (f) => `#${ground.clone().convertLinearToSRGB().multiplyScalar(f).convertSRGBToLinear().getHexString()}`;
  const glass = round4(LINE.glass), out = round4(LINE.ringOut), inn = round4(LINE.ringIn);
  x.fillStyle = color ? plate.ground : gray(0.39, set.rough, set.metal ? 1 : 0);
  x.fillRect(0, 0, c.width, c.height);
  const mm = () => x.setTransform(k, 0, 0, -k, c.width / 2, c.height / 2);
  mm();
  if (color && !plate.ring) {                       // the steps of tone lie under the grains
    x.fillStyle = tone(STEP.ring); trace(out, inn); x.fill('evenodd');
    x.lineJoin = 'round';
    for (let i = 0; i < 8; i++) { x.globalAlpha = 0.3; x.strokeStyle = tone(STEP.rim); x.lineWidth = 2 * STEP.rimWide * (1 - i / 8); trace(glass); x.stroke(); }
    x.globalAlpha = 1; x.fillStyle = tone(STEP.rim); trace(grown(glass, 1), glass); x.fill('evenodd');
  }
  if (set.sand) { x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = x.createPattern(sandTile(color ? 1024 : 512, k, set, !color, plate.ground), 'repeat'); x.fillRect(0, 0, c.width, c.height); mm(); }
  if (plate.ring) { x.fillStyle = ink('ring'); trace(out, inn); x.fill('evenodd'); }
  x.strokeStyle = ink('line'); x.lineWidth = THIN; x.lineJoin = 'round'; trace(round4(LINE.white, 3)); x.stroke();
  if (color) {
    x.fillStyle = `#${ground.clone().lerp(new THREE.Color(1, 1, 1), set.sand ? 0.36 : 0.07).getHexString()}`; trace(hole(RIM), hole(-0.2)); x.fill('evenodd');
  }
  for (const { ink: name, piece } of printed()) { x.fillStyle = ink(name); trace(...piece); x.fill('evenodd'); }
  return c;
}

/** Strips between closed anticlockwise lines of equally many points, each { line, z, lean }: lean is how far the normal turns from +Z towards the middle. They face up and inwards. */
function strips(rows, color = null) {
  const P = [], N = [], U = [], C = [], I = [], n = rows[0].line.length;
  rows.forEach(({ line, z, lean }, r) => {
    const nor = polyNormals(line), s = Math.sin(lean), c = Math.cos(lean);
    for (let i = 0; i <= n; i++) { const p = line[i % n], u = nor[i % n]; P.push(p[0], p[1], z); N.push(-u[0] * s, -u[1] * s, c); U.push(0.5 + p[0] / (2 * HALF[0]), 0.5 + p[1] / (2 * HALF[1])); if (color) C.push(...color(r, u)); }
  });
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < n; i++) { const a = r * (n + 1) + i, b = a + n + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }   // the lines run inwards
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  if (color) g.setAttribute('color', new THREE.Float32BufferAttribute(C, C.length / (P.length / 3)));
  g.setIndex(I);
  return g;
}
// NOT IN DIMS: the window's corners. D.window cuts them by 1.20 with a round of 0.35; on both flat pictures the cut is 1.02 either way and runs into the sides by a
// broad round of about 0.8 (upper left: upright to y 5.5, level from x -9.0) [R]. Everything of display.js still reaches under it.
const CUT = 1.02, ROUND = 0.8;
const hole = (d) => { const { x, y0, y1 } = D.window, X = x + d, A = y0 - d, B = y1 + d, u = CUT + d * 0.6, r = ROUND + d * 0.3; return roundPoly([[X, A + u, r], [X, B - u, r], [X - u, B, r], [-X + u, B, r], [-X, B - u, r], [-X, A + u, r], [-X + u, A, r], [X - u, A, r]], r, 7); };
/** Lines of equally many points, one inside the other, given points between every 0.4 mm: what changes along them must not run askew across long triangles. */
const dense = (lines) => { const n = lines[0].map((p, i, l) => Math.max(1, Math.ceil(Math.hypot(l[(i + 1) % l.length][0] - p[0], l[(i + 1) % l.length][1] - p[1]) / 0.4))); return lines.map(l => l.flatMap((p, i) => { const q = l[(i + 1) % l.length]; return Array.from({ length: n[i] }, (_, k) => [p[0] + (q[0] - p[0]) * k / n[i], p[1] + (q[1] - p[1]) * k / n[i]]); })); };

/** The plate's face with its window. */
export function plateShape(crown = 0) {
  const line = round4(LINE.glass), nor = polyNormals(line), v = (l) => l.map(([a, b]) => new THREE.Vector2(a, b)), shape = new THREE.Shape(v(line.map((p, i) => [p[0] + nor[i][0] * UNDER, p[1] + nor[i][1] * UNDER])));
  shape.holes.push(new THREE.Path(v(hole(EASE)).reverse()));
  const g = new THREE.ShapeGeometry(shape, 1), p = g.attributes.position, uv = g.attributes.uv, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const a = crown * p.getX(i), b = crown * p.getY(i), l = Math.hypot(a, b, 1); n.setXYZ(i, a / l, b / l, 1 / l);
    p.setZ(i, D.plateZ); uv.setXY(i, 0.5 + p.getX(i) / (2 * HALF[0]), 0.5 + p.getY(i) / (2 * HALF[1]));
  }
  return g;
}
export const easeShape = () => strips([{ line: hole(EASE), z: D.plateZ, lean: 0.35 }, { line: hole(0), z: D.plateZ - EASE, lean: 1.2 }]);
// The walls stand on the liquid crystal, so its reflector runs on under them; down to the reflector they cut it short of the level lines from the side.
export const wallShape = () => strips([[D.plateZ - EASE, 1], [D.plateZ - 0.5, 0.6], [D.lcdZ + 0.03, 0.35]].map(([z, t]) => ({ line: hole(0), z, lean: Math.PI / 2, t })), (r) => Array(3).fill([1, 0.6, 0.35][r]));
/** The shade on what lies below: only from the upper left, as in both of Casio's pictures, and fading inwards. */
export const shadeShape = () => {
  const steps = [0, 0.12, 0.25, 0.4, 0.58, 0.78, 1];
  return strips(dense(steps.map(t => hole(-t * SHADE.wide))).map(line => ({ line, z: SHADE.z, lean: 0 })), (r, u) => [0.03, 0.03, 0.028, SHADE.deep * (1 - steps[r]) ** 1.6 * Math.min(1, 0.06 + Math.max(0, u[1]) + 0.85 * Math.max(0, -u[0]))]);
};

export async function buildDial({ M, look, renderer, report, module = null }) {
  const group = new THREE.Group(), plate = look.plate, set = GROUND[plate.finish], t0 = performance.now();
  report.warnings.push(...checkPrint(hole(0), round4(LINE.white)).map(f => `dial: ${f}`));
  if (polyArea(hole(0)) < 0) report.warnings.push('dial: the window runs the wrong way round');

  const wide = Math.min(4096, renderer ? renderer.capabilities.maxTextureSize : 4096);
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.anisotropy = M.maxAniso || 1; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const map = tex(paint('color', wide, plate), true), surface = tex(paint('surface', wide >> 1, plate), false);
  report.dialPainted = Math.round(performance.now() - t0);
  if (report.dialPainted > 2000) report.warnings.push(`dial: the plate took ${report.dialPainted} ms to paint`);
  const face = new THREE.MeshPhysicalMaterial({ map, roughnessMap: surface, roughness: 1, metalnessMap: surface, metalness: set.metal, bumpMap: surface, bumpScale: set.relief * 20, specularIntensity: set.specular });
  if (set.sand) face.color.setRGB(0.80, 0.83, 0.855);        // the lamps are bright and warm: this brings the ground back to the color it is given, measured on our pictures through Casio's camera
  face.userData.sparkle = { room: 'soft', strength: set.strength };
  const wall = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(plate.ground).multiplyScalar(set.sand ? 0.05 : 0.5), roughness: 0.8, metalness: 0, specularIntensity: 0.3, vertexColors: true });
  const shade = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, depthWrite: false });

  const put = (g, m, name, receive = true) => { const o = new THREE.Mesh(g, m); o.name = name; o.receiveShadow = receive; group.add(o); return o; };
  put(merge([plateShape(set.crown), easeShape()]), face, 'plate'); put(wallShape(), wall, 'window walls');
  const cast = put(shadeShape(), shade, 'window shade', false); cast.renderOrder = 2;
  // with the LED on, the light comes from below and the shade goes
  const tick = () => { const on = module ? Math.min(1, module.state.light / 0.25) : 0; shade.opacity = 1 - 0.75 * on; };
  tick();
  return { group, tick };
}
