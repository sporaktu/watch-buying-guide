// The HydroConquest's dial: flat navy lacquer with its print, the applied winged hourglass, twelve o'clock's triangle,
// batons and round markers in polished frames, the date at 3 in its sloped opening, and the plain satin rehaut round it all.
//
// One painter runs twice: once for colour (4096), once for the surface (2048: red is the clear coat, green the
// roughness). Applied parts are swept round their outlines with their true normals, so every frame has a rounded shoulder
// and a bevel in to the lume. The soft dark foot each one stands in is painted on the lacquer.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, merge, planarUV, polyNormals, roundPoly, BRUSH_TILE } from '../../kit/geo.js';
import { mmCanvas } from '../../kit/type.js';
import { D, DEG } from './dims.js';
import { COL, holdSheen, satinLight } from './finish.js';
import { PLATE, PLATE_LINES, drawArc, drawLine, fillPolys, longines, plain, square } from './lettering.js';

const HALF = 15.3;            // the canvases cover this much each side of the centre; the rehaut hides the rest
const LOGO_TOP = 5.93, LOGO_RISE = 0.17;
const GLOSS = 0.04;           // most the lacquer's clear coat adds: less than finish.js's SHEEN, whose grey showed over the blue
const PEN = 0.003;            // the watch's small print is hardly bolder than the font

// NOT IN DIMS: measured on Longines's front picture enlarged (87 to 130 px a mm).
const CORNER = 0.17;          // outer corners of the batons
const TRI = { half: 1.857, tip: 9.135, corner: 0.22 };   // the triangle before its corners are rounded: rounded, it fills dims' sizes
const FRAME = 0.15;           // polished width of the markers' frames (dims 0.13)
const DATE_LINE = 0.13;       // the printed line round the date (dims 0.14)
const FIGURE = { h: 1.46, pitch: 1.13, stroke: 0.19, squeeze: 1.02 };   // the date: "23" is 2.1 to 2.2 wide, 1.46 high

/** Lacquer or ceramic under a clear coat held under `gloss`, its reflections tinted: where Longines's picture mirrors a
 *  lamp the dial turns a lighter blue (49 79 105), never grey. For a clone of F.lacquer or F.ceramic. */
export function blueCoat(material, gloss) {
  holdSheen(material, gloss);
  const hold = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    hold(shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      clearcoatSpecularDirect *= vec3( 0.5, 0.88, 1.15 ); clearcoatSpecularIndirect *= vec3( 0.5, 0.88, 1.15 );`);
  };
  material.customProgramCacheKey = () => `${key} blue`;
  return material;
}

/** Polished steel of the applied parts and hands: it mirrors the room with the pale cards, as the case's flanks do, with
 *  the room's blue tint mostly taken out. Trick, stated: with `split`, a face turned away from the light above is dimmed
 *  to that share, so the two halves of a faceted hand never come out alike. */
export function brightSteel(M, F, split = 1) {
  const material = M.rhodium.clone();
  material.envMap = F.flank.envMap;
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { float grey = dot( reflectedLight.indirectSpecular, vec3( 0.2126, 0.7152, 0.0722 ) );
        vec3 above = normalize( ( viewMatrix * vec4( - 0.35, 0.94, 0.0, 0.0 ) ).xyz );
        reflectedLight.indirectSpecular = mix( reflectedLight.indirectSpecular, vec3( grey ), 0.75 )
          * mix( ${split.toFixed(3)}, 1.0, smoothstep( - 0.14, 0.14, dot( normal, above ) ) ); }`);
  };
  material.customProgramCacheKey = () => `hydroconquest-bright ${split.toFixed(3)}`;
  return material;
}

/** Sweep a closed outline (anticlockwise [x, y]) through rows of [inset, z, out, up, grey?]: each row is the outline moved
 *  in by `inset`, its normal `out` parts outward and `up` parts up. `place` moves the finished points on the dial. */
function sweep(outline, rows, { place = (p) => p, tint = false, to = null } = {}) {
  const nor = polyNormals(outline), n = outline.length;
  const at = (i, j) => {
    const [d, , , , , t = 0] = rows[i], p = outline[j], q = [p[0] - nor[j][0] * d, p[1] - nor[j][1] * d];
    return to ? [q[0] + (to[j % to.length][0] - q[0]) * t, q[1] + (to[j % to.length][1] - q[1]) * t] : q;
  };
  const g = gridGeo(rows.length, n, (i, j, o) => { const p = place(at(i, j)); o[0] = p[0]; o[1] = p[1]; o[2] = rows[i][1]; },
    (i, j, o) => { o[0] = (j / n) * 2; o[1] = i / 9; }, { closedJ: true, flip: true,
      color: tint ? (i, j, o) => { o[0] = o[1] = o[2] = rows[i][4] ?? 1; } : null });
  const N = g.attributes.normal, zero = place([0, 0]);
  for (let i = 0; i < rows.length; i++) for (let j = 0; j <= n; j++) {
    const v = nor[j % n], w = place(v), out = rows[i][2], up = rows[i][3], l = Math.hypot(out, up) || 1;
    N.setXYZ(i * (n + 1) + j, (w[0] - zero[0]) * out / l, (w[1] - zero[1]) * out / l, up / l);
  }
  return g;
}

/** Puts a shape drawn upright at 12 (x along the tangent, y outward) at a clock angle. */
const turned = (deg) => { const s = Math.sin(deg * DEG), c = Math.cos(deg * DEG); return ([x, y]) => [x * c + y * s, -x * s + y * c]; };
const rect = (x0, x1, y0, y1, r) => roundPoly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], r, 7);
const circle = (y, r, n = 72) => Array.from({ length: n }, (_, i) => [r * Math.cos(2 * Math.PI * i / n), y + r * Math.sin(2 * Math.PI * i / n)]);

/** Every applied marker as [clock angle, outline at 12]. */
function markers() {
  const out = [[0, roundPoly([[0, TRI.tip], [TRI.half, D.triBase], [-TRI.half, D.triBase]], TRI.corner, 9)]];
  for (const h of [1, 2, 4, 5, 7, 8, 10, 11]) out.push([h * 30, rect(-D.batonW / 2, D.batonW / 2, D.batonR0, D.batonR1, CORNER)]);
  for (const h of [6, 9]) out.push([h * 30, circle(D.dotR, D.dotOuter)]);
  return out;
}

function frameAndLume(deg, outline) {
  // three even bands, a bevel, a flat and a bevel, whose shading runs on from one to the next: finer rows than these are
  // thinner than a pixel at arm's length and broke the frame into steps
  const top = D.dialZ + D.markerRise, w = FRAME, rows = [[0, D.dialZ - 0.05, 1, 0], [0, top - 0.045, 1, 0.12], [0, top - 0.045, 0.5, 0.87],
    [0.05, top, 0.1, 1], [0.095, top, -0.06, 1], [w, top - 0.045, -0.36, 0.93], [w + 0.003, top - 0.12, -0.75, 0.66]];
  const frame = sweep(outline, rows, { place: turned(deg) });
  // the lume: a shallow dome just under the rim, greyer in the corner where it meets the steel
  const mid = outline.reduce((s, p) => [s[0] + p[0] / outline.length, s[1] + p[1] / outline.length], [0, 0]), z = top - 0.095;
  const lume = sweep(outline, [[w - 0.01, z, 0.4, 1, 0.5, 0], [w - 0.01, z + 0.01, 0.28, 1, 0.76, 0.07], [w - 0.01, z + 0.02, 0.14, 1, 0.92, 0.17], [w - 0.01, z + 0.026, 0.08, 1, 1, 0.3],
    [w - 0.01, z + 0.03, 0.04, 1, 1, 0.5], [w - 0.01, z + 0.032, 0, 1, 1, 1]], { place: turned(deg), tint: true, to: [mid] });
  return [frame, lume];
}

// ------------------------------------------------------------------------------------------------ paint
function paint(size, surface) {
  const { c: canvas, x: c } = mmCanvas(size, HALF);
  const ink = surface ? 'rgb(80,235,0)' : COL.print;
  c.fillStyle = surface ? 'rgb(255,150,0)' : COL.blue;
  c.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  if (!surface) {
    // the shade the rehaut throws on the dial's edge, deepest at the upper left where the light comes from
    const g = c.createRadialGradient(0.25, -0.25, 13.6, 0.25, -0.25, 15.5);
    g.addColorStop(0, 'rgba(0,6,14,0)'); g.addColorStop(0.6, 'rgba(0,6,14,0.35)'); g.addColorStop(1, 'rgba(0,6,14,0.75)');
    c.fillStyle = g; c.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
    // the dark foot of everything applied
    c.lineJoin = 'round';
    const foot = (poly) => {
      for (const [w, a] of [[0.08, 0.3], [0.2, 0.2], [0.36, 0.13], [0.56, 0.08]]) {
        c.beginPath(); poly.forEach((p, i) => (i ? c.lineTo(p[0] + 0.05, p[1] - 0.07) : c.moveTo(p[0] + 0.05, p[1] - 0.07))); c.closePath();
        c.strokeStyle = `rgba(0,5,12,${a})`; c.lineWidth = w; c.stroke();
      }
    };
    for (const [deg, outline] of markers()) foot(outline.map(turned(deg)));
    foot(PLATE.map(([x, y]) => [x, y + LOGO_TOP]));
  }
  c.fillStyle = ink; c.strokeStyle = ink;
  for (let m = 0; m < 60; m++) {
    const w = m % 5 ? D.tickW : D.hourW;
    fillPolys(c, [[[-w / 2, D.tickR0], [w / 2, D.tickR0], [w / 2, D.tickR1], [-w / 2, D.tickR1]].map(turned(m * 6))]);
  }
  drawLine(c, longines(8.57, 0.91), 0, 6.38, 0);
  drawLine(c, square('HYDROCONQUEST', 0.55, { width: 8.96 }), 0, -5.53, PEN);
  drawLine(c, square('AUTOMATIC', 0.51, { width: 5.66 }), 0, -6.37, PEN);
  drawLine(c, square('30bar (300meter)', 0.51, { width: 8.17 }), 0, -7.26, PEN);
  // 13.15 is the middle of the letters, so their feet stand half a letter further out
  drawArc(c, 'SWISS', 0.48, 13.39, 180 + 11.6, { inward: true, bold: 0.003, squeeze: 0.71 });
  drawArc(c, 'MADE', 0.48, 13.39, 180 - 11.6, { inward: true, bold: 0.003, squeeze: 0.71 });
  c.lineWidth = DATE_LINE; c.lineJoin = 'miter';
  c.strokeRect(D.dateX - (D.dateFrameW - DATE_LINE) / 2, -(D.dateFrameH - DATE_LINE) / 2, D.dateFrameW - DATE_LINE, D.dateFrameH - DATE_LINE);
  return canvas;
}

// ------------------------------------------------------------------------------------------------ parts
/** The lacquered plate with the date's opening, and the slope down into it, in one piece. */
function plate() {
  const hole = rect(D.dateX - D.dateW / 2, D.dateX + D.dateW / 2, -D.dateH / 2, D.dateH / 2, D.dateCorner);
  const foot = rect(D.dateX - D.dateFootW / 2, D.dateX + D.dateFootW / 2, -D.dateFootH / 2, D.dateFootH / 2, D.dateCorner * 0.8);
  const shape = new THREE.Shape(circle(0, 15.9, 180).map(p => new THREE.Vector2(p[0], p[1])));
  shape.holes.push(new THREE.Path(hole.map(p => new THREE.Vector2(p[0], p[1])).reverse()));
  const flat = new THREE.ShapeGeometry(shape);
  flat.translate(0, 0, D.dialZ);
  const z = D.dialZ, low = z - D.dateSink;
  const step = sweep(hole, [[0, z, -0.15, 1, 1, 0], [0, z - 0.012, -0.5, 0.86, 1, 0.09], [0, z - 0.04, -0.8, 0.6, 1, 0.2],
    [0, low + 0.09, -0.8, 0.6, 1, 0.94], [0, low + 0.07, -1, 0.2, 1, 1], [0, low - 0.06, -1, 0, 1, 1]], { to: foot });
  return planarUV(merge([flat, step]), HALF);
}

/** The winged hourglass: a plate with a softened edge. Its face is bent a little in its shading, pale at the top and
 *  darker below as on the picture, and its slits are painted on it. */
function logo() {
  const outline = roundPoly([...PLATE].reverse().map(([x, y]) => [x, y + LOGO_TOP]), 0.055, 4);
  const top = D.dialZ + LOGO_RISE, k = 0.04, rows = [[0, D.dialZ - 0.05, 1, 0], [0, top - k, 1, 0]];
  for (let i = 1; i <= 3; i++) { const a = Math.PI / 2 * i / 3 * 0.9; rows.push([k * (1 - Math.cos(a)), top - k + k * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  const rim = sweep(outline, rows), nor = polyNormals(outline), d = rows[rows.length - 1][0];
  const face = outline.map((p, i) => new THREE.Vector2(p[0] - nor[i][0] * d, p[1] - nor[i][1] * d));
  const cap = new THREE.ShapeGeometry(new THREE.Shape(face)), N = cap.attributes.normal, P = cap.attributes.position;
  for (let i = 0; i < P.count; i++) {
    P.setZ(i, top);
    const v = (P.getY(i) - LOGO_TOP + 0.62) / 0.65, ny = v * 0.05, nx = P.getX(i) * 0.012, l = Math.hypot(nx, ny, 1);
    N.setXYZ(i, nx / l, ny / l, 1 / l);
  }
  const g = merge([rim, cap]), Q = g.attributes.position, U = g.attributes.uv;
  for (let i = 0; i < Q.count; i++) U.setXY(i, 0.5 + Q.getX(i) / 6.6, 1 - (LOGO_TOP + 0.08 - Q.getY(i)) / 1.44);
  return g;
}
function logoCanvas() {
  const canvas = document.createElement('canvas'), k = 220;
  canvas.width = 6.6 * k; canvas.height = Math.round(1.44 * k);
  const c = canvas.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, canvas.width, canvas.height);
  c.setTransform(k, 0, 0, -k, canvas.width / 2, 0.08 * k);
  const g = c.createLinearGradient(0, 0, 0, -1.29);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#f4f4f5'); g.addColorStop(1, '#b4b6b8');
  c.fillStyle = g; c.fillRect(-3.3, -1.4, 6.6, 1.5);
  c.lineCap = 'butt'; c.lineJoin = 'miter';
  for (const [w, s] of [[0.1, 'rgba(20,22,26,0.22)'], [0.06, '#08090b']]) {
    c.lineWidth = w; c.strokeStyle = s;
    PLATE_LINES.slice(0, 6).forEach(([a, b]) => { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); });
    c.beginPath(); PLATE_LINES.slice(6).forEach(([a], i) => (i ? c.lineTo(a[0], a[1]) : c.moveTo(a[0], a[1]))); c.closePath(); c.stroke();
  }
  return canvas;
}

function rehaut() {
  // Tricks, stated: this steep wall truly mirrors the dark behind the reader, so its shading leans toward the reader
  const rows = [[D.dialR, D.dialZ - 0.05, 0.9, 0.42], [D.dialR + 0.06, 5, 0.9, 0.44], [15.3, 5.8, 0.88, 0.47], [D.rehautR - 0.03, 6.95, 0.86, 0.51],
    [D.rehautR, D.rehautZ - 0.02, 0.5, 0.86], [D.rehautR + 0.02, D.rehautZ, 0, 1], [15.8, D.rehautZ - 0.002, 0, 1]], n = 200;
  const g = gridGeo(rows.length, n, (i, j, o) => { const a = 2 * Math.PI * j / n; o[0] = rows[i][0] * Math.cos(a); o[1] = rows[i][0] * Math.sin(a); o[2] = rows[i][1]; },
    (i, j, o) => { o[0] = j / n * 11; o[1] = rows[i][1] / BRUSH_TILE; }, { closedJ: true, flip: false });
  const N = g.attributes.normal;
  for (let i = 0; i < rows.length; i++) for (let j = 0; j <= n; j++) {
    const a = 2 * Math.PI * j / n, [, , inn, up] = rows[i], l = Math.hypot(inn, up);
    N.setXYZ(i * (n + 1) + j, -Math.cos(a) * inn / l, -Math.sin(a) * inn / l, up / l);
  }
  return g;
}

/** The white disc under the opening, with the day's figures. */
function dateDisc(M) {
  const W = 3.3, H = 2.7, k = 300, canvas = document.createElement('canvas');
  canvas.width = W * k; canvas.height = H * k;
  const c = canvas.getContext('2d'), texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = M.maxAniso || 8;
  const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.95, metalness: 0, envMapIntensity: 0.8 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(W, H), material);
  mesh.position.set(D.dateX, 0, D.dialZ - D.dateSink);
  let day = 0;
  const show = (d) => {
    day = d;
    c.setTransform(k, 0, 0, -k, W * k / 2, H * k / 2);
    c.fillStyle = COL.dateDisc; c.fillRect(-W / 2, -H / 2, W, H);
    c.strokeStyle = COL.dateInk;
    plain(c, String(d), FIGURE.h, 0, -FIGURE.h / 2, { w: FIGURE.pitch, stroke: FIGURE.stroke, squeeze: FIGURE.squeeze });
    // shade under the opening's upper and left edges
    const x0 = -D.dateFootW / 2, y1 = D.dateFootH / 2;
    for (const g of [[c.createLinearGradient(0, y1, 0, y1 - 0.42), 0.62], [c.createLinearGradient(x0, 0, x0 + 0.3, 0), 0.5], [c.createLinearGradient(-x0, 0, -x0 - 0.12, 0), 0.25], [c.createLinearGradient(0, -y1, 0, -y1 + 0.1), 0.2]]) {
      g[0].addColorStop(0, `rgba(10,14,20,${g[1]})`); g[0].addColorStop(0.45, `rgba(10,14,20,${g[1] * 0.3})`); g[0].addColorStop(1, 'rgba(10,14,20,0)');
      c.fillStyle = g[0]; c.fillRect(-W / 2, -H / 2, W, H);
    }
    texture.needsUpdate = true;
  };
  return { mesh, tick(now) { const d = now.getDate(); if (d !== day) show(d); }, dispose() { texture.dispose(); material.dispose(); } };
}

export async function buildDial({ M, F, report }) {
  const group = new THREE.Group(), t0 = performance.now();
  const add = (name, geometry, material) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name; mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const colour = new THREE.CanvasTexture(paint(4096, false)), surface = new THREE.CanvasTexture(paint(2048, true));
  colour.colorSpace = THREE.SRGBColorSpace;
  for (const t of [colour, surface]) t.anisotropy = M.maxAniso || 8;
  const lacquer = blueCoat(F.lacquer.clone(), GLOSS);
  lacquer.map = colour; lacquer.clearcoatMap = lacquer.roughnessMap = surface;
  lacquer.roughness = Math.min(1, F.lacquer.roughness * 255 / 150);
  lacquer.clearcoatRoughness = 0.17;      // softer than F.lacquer's: the reflections' edges showed the steps of the room's map
  const bright = brightSteel(M, F), plated = brightSteel(M, F);
  bright.roughness = 0.19; bright.envMapIntensity *= 1.2; plated.envMapIntensity *= 1.3;
  add('plate', plate(), lacquer);

  const frames = [], lumes = [];
  for (const [deg, outline] of markers()) { const [f, l] = frameAndLume(deg, outline); frames.push(f); lumes.push(l); }
  add('marker frames', merge(frames), bright);
  const lume = F.lume.clone();        // keeps its glow; vertex colours grey it where it meets the steel
  lume.vertexColors = true;
  add('marker lume', merge(lumes), lume);

  const slits = new THREE.CanvasTexture(logoCanvas());
  slits.colorSpace = THREE.SRGBColorSpace; slits.anisotropy = M.maxAniso || 8;
  plated.map = slits; plated.roughness = 0.12;
  add('winged emblem', logo(), plated);     // no "glass" in the name: flat.js takes such parts for the crystal and hides them
  const shaded = satinLight(M.satin.clone());   // satin steel in the shade of its own well
  shaded.normalScale.set(0.13, 0.13); shaded.color.multiplyScalar(0.58);
  add('rehaut', rehaut(), shaded);
  const date = dateDisc(M);
  date.mesh.name = 'date'; date.mesh.receiveShadow = true;
  group.add(date.mesh);

  let triangles = 0, meshes = 0;
  group.traverse(o => { if (o.isMesh) { meshes++; triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
  report.dial = { triangles, meshes, paintMs: Math.round(performance.now() - t0) };
  if (report.dial.paintMs > 4000) report.warnings.push(`dial: painting took ${report.dial.paintMs} ms`);
  return { group, tick(now) { date.tick(now); }, dispose() { for (const t of [colour, surface, slits]) t.dispose(); date.dispose(); } };
}
