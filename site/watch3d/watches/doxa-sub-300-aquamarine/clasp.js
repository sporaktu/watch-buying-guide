// The folding clasp, closed: a bowed brushed cover with the jumping fish cut into it as lines, the fold-over lock with
// DOXA and its V-shaped lower edge, four spring-bar holes in each side, and the folding blade on the wrist side.
// Drawn with x to the right and y up as one reads it from below the wrist, z away from the wrist, 0 on the pin line.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, gridGeo, merge, planarUV } from '../../kit/geo.js';
import { mmCanvas } from '../../kit/type.js';
import { CLASP, solveBand } from './dims.js';
import { doxa, fishLines } from './glyphs.js';
import { agree, alike, canvasTexture, circle, laid, part } from './shapes.js';

const C = CLASP, X = C.width / 2, E = C.half;
const bow = (y) => (E * E - y * y) / (2 * C.bowR);                   // the cover follows the wrist
const tilt = (y) => { const l = Math.hypot(y / C.bowR, 1); return [0, y / C.bowR / l, 1 / l]; };
const over = (z) => (x, y) => [x, y, z + bow(y), ...tilt(y)];

/** A section [[x, z, nx, nz], ...] run along the bowed clasp from y0 to y1. */
function run(sec, y0, y1, { inside = false, ny = 18, grain = 'x' } = {}) {
  const at = [0]; for (let i = 1; i < sec.length; i++) at.push(at[i - 1] + Math.hypot(sec[i][0] - sec[i - 1][0], sec[i][1] - sec[i - 1][1]));
  const g = gridGeo(sec.length, ny + 1, (i, j, o) => { const y = y0 + (y1 - y0) * j / ny; o[0] = sec[i][0]; o[1] = y; o[2] = sec[i][1] + bow(y); },
    (i, j, o) => { const y = (y0 + (y1 - y0) * j / ny) / BRUSH_TILE, u = at[i] / BRUSH_TILE; o[0] = grain === 'x' ? u : y; o[1] = grain === 'x' ? y : u; });
  const n = g.attributes.normal, w = ny + 1;
  for (let i = 0; i < sec.length; i++) for (let j = 0; j < w; j++) { const t = tilt(y0 + (y1 - y0) * j / ny), s = sec[i], d = inside ? -1 : 1; n.setXYZ(i * w + j, d * s[2], d * s[3] * t[1], d * s[3] * t[2]); }
  return agree(g);
}
/** The outside of a channel: up one side, over the top, down the other. */
function hood(x, top, low, r) {
  const s = [[x, low, 1, 0], [x, top - r, 1, 0]];
  for (let i = 1; i <= 6; i++) { const a = Math.PI / 2 * i / 6; s.push([x - r + r * Math.cos(a), top - r + r * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  s.push([x * 0.4, top, 0, 1]);
  return [...s, ...s.slice().reverse().map(p => [-p[0], p[1], -p[2], p[3]])];
}
/** The rim of the channel at one end: the steel between the outer and the inner skin. */
function rim(outer, inner, y, dir) {
  return gridGeo(outer.length, 2, (i, j, o) => { const s = (j ? inner : outer)[i]; o[0] = s[0]; o[1] = y; o[2] = s[1] + bow(y); }, (i, j, o) => { o[0] = i / 9; o[1] = j / 9; }, { flip: dir < 0 });
}

export async function buildClasp({ M, F, report }) {
  const group = new THREE.Group(); group.name = 'clasp';
  const { L } = solveBand();
  group.rotation.y = Math.PI; group.position.set(0, L.seam[0], L.seam[1]);
  const yl = E - C.lock, top = C.up, low = -1.5, textures = [];

  const outer = hood(X, top, low, 0.45), inner = hood(X - 0.95, top - 0.75, low, 0.2);
  const lockOut = hood(X + 0.12, top + 0.5, low + 0.5, 0.6), lockIn = hood(X - 0.8, top - 0.1, low + 0.5, 0.3);
  const brushed = [run(outer, -E, E - 0.5)], satin = [run(inner, -E, E - 0.5, { inside: true })], polished = [];
  polished.push(rim(outer, inner, -E, -1), rim(outer, inner, E - 0.5, 1));
  // the low edge of the side walls
  for (const s of [-1, 1]) polished.push(gridGeo(2, 13, (i, j, o) => { const y = -E + (2 * E - 0.5) * j / 12; o[0] = s * (X - (i ? 0.95 : 0)); o[1] = y; o[2] = low + bow(y); }, (i, j, o) => { o[0] = j / 9; o[1] = i / 9; }, { flip: s < 0 }));

  // the fold-over lock: a polished band toward the bracelet, then the brushed plate with DOXA and its V edge
  polished.push(run(lockOut, E - 3.4, E, { ny: 6 }), rim(lockOut, lockIn, E, 1), rim(lockOut, lockIn, E - 3.4, -1));
  const V = [[-X - 0.12, yl + 1.0], [-3.4, yl + 0.2], [0, yl - 1.55], [3.4, yl + 0.2], [X + 0.12, yl + 1.0], [X + 0.12, E - 3.4], [-X - 0.12, E - 3.4]];
  const plateZ = top + 0.62;
  brushed.push(laid(V, [], over(plateZ), { max: 1.4, grain: 'x' }));
  const side = (a, b, z0, z1) => {
    const g = gridGeo(2, 7, (i, j, o) => { const x = a[0] + (b[0] - a[0]) * j / 6, y = a[1] + (b[1] - a[1]) * j / 6; o[0] = x; o[1] = y; o[2] = (i ? z1 : z0) + bow(y); }, (i, j, o) => { o[0] = j / 9; o[1] = i / 9; }, { flip: true });
    return g;
  };
  V.forEach((p, i) => polished.push(side(p, V[(i + 1) % V.length], i === 5 ? top + 0.3 : top - (i === 4 || i === 6 ? 2.6 : 0.05), plateZ)));

  // spring-bar holes in the sides, and the stamped blade underneath [E]: no picture shows the inside
  const holes = [];
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
    const y = -13.2 + 2.25 * k, g = new THREE.CircleGeometry(0.36, 18).rotateY(s * Math.PI / 2).translate(s * (X + 0.012), y, 0.35 + bow(y));
    holes.push(g);
  }
  const blade = (x, y0, y1, z, t) => { const o = [[-x, y0 + 1], [-x + 1, y0], [x - 1, y0], [x, y0 + 1], [x, y1 - 1], [x - 1, y1], [-x + 1, y1], [-x, y1 - 1]];
    const hole = [circle(1.5, 32, 0, (y0 + y1) / 2 + 4), circle(1.5, 32, 0, (y0 + y1) / 2 - 4)];
    satin.push(laid(o, hole, (px, py) => { const v = over(z)(px, py); return [v[0], v[1], v[2], 0, -v[4], -v[5]]; }, { max: 2, grain: 'y', down: true }));
    satin.push(laid(o, hole, over(z + t), { max: 2, grain: 'y' }));
    o.forEach((p, i) => polished.push(side(p, o[(i + 1) % 8], z, z + t))); };
  blade(7.2, -E + 1.2, E - 3, -1.35, 0.7);
  blade(8.6, -E + 4, E - 1.5, -0.4, 0.7);

  const edges = F.polished.clone(); edges.side = THREE.DoubleSide; textures.push(edges);
  group.add(part(merge(alike(brushed)), F.satin, 'clasp cover'), part(merge(alike(satin)), F.satin, 'clasp inside'), part(merge(alike(polished)), edges, 'clasp edges'));
  group.add(part(merge(alike(holes)), F.gap, 'clasp holes', { cast: false }));

  // the engravings, each on a clear sheet a hair above the steel: a dark cut with a bright lower lip
  const cut = (half, w, h, cx, cy, z, draw, name) => {
    const { c, x } = mmCanvas(2048, half);
    x.save(); x.translate(0.045, -0.05); x.strokeStyle = x.fillStyle = 'rgba(255,255,255,.85)'; draw(x); x.restore();
    x.strokeStyle = x.fillStyle = '#4d5054'; draw(x);
    const t = canvasTexture(c, M); textures.push(t);
    const m = new THREE.MeshPhysicalMaterial({ map: t, metalness: 0.55, roughness: 0.35, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    textures.push(m);
    const g = planarUV(laid([[cx - w, cy - h], [cx + w, cy - h], [cx + w, cy + h], [cx - w, cy + h]], [], over(z), { max: 1.5 }), half, cx, cy);
    const mesh = part(g, m, name, { cast: false }); mesh.renderOrder = 1; group.add(mesh);
  };
  const FY = (yl - 1.5 - E) / 2;                                       // the fish stands in the middle of the plain part of the cover
  cut(8, 7.6, 6.4, 0, FY, top + 0.014, (x) => fishLines(x, 12.6 / 1.48, 0.26), 'clasp fish');
  cut(6, 5.9, 1.5, 0, yl + 2.15, plateZ + 0.014, (x) => doxa(x, -5.2, -1.0, 10.4), 'clasp wordmark');
  if (top - 0.75 + bow(E) < 1.5) report.warnings.push('clasp: the last link touches the cover');
  return { group, dispose() { for (const t of textures) t.dispose(); } };
}
