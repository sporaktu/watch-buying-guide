// The dial: the pressed sea (waves.js) under lacquer, the sloping ring with the minute track, the brushed wall above it, twelve
// bevelled markers with their beds of lume, the applied GS, the raised name, the print, and the power reserve gauge.
// The gauge's hand stands at full, as on the maker's pictures: the watch on the page is always wound.
import * as THREE from '../../vendor/three.module.js';
import { DEG, insetPoly, lathe, merge, rng } from '../../kit/geo.js';
import { mmCanvas } from '../../kit/type.js';
import { D, DIAL } from './dims.js';
import { COL } from './finish.js';
import { GS, WORD, fillMark, raisedMark } from './emblem.js';
import { arcSans, sans } from './letters.js';
import { PEBBLE_MM, pebbled, pebbleMap } from './pebble.js';
import { ccw, face, flat, mirrored, strip } from './plates.js';
import { sea, seaColor, seaNormal } from './waves.js';

const HALF = 14.4, Z = D.dialZ;        // half the painted square, mm; it takes in the ring
const GRID = 2048;                     // the sea's own grid
const clock = (r, a, [x, y] = [0, 0]) => [x + r * Math.sin(a * DEG), y + r * Math.cos(a * DEG)];
const turned = (poly, a) => { const c = Math.cos(a * DEG), s = Math.sin(a * DEG); return poly.map(([x, y]) => [x * c + y * s, y * c - x * s]); };

// ---------------------------------------------------------------------------------------------------------------
// Markers: a low upright foot, a broad polished slope up to a sharp inner edge, and the lume bed just under that edge, with
// a flat plate standing proud in its middle. The 12 is two such halves, whose slopes meet in a deep groove.
// ---------------------------------------------------------------------------------------------------------------
const FOOT = 0.3, SLOPE = 0.215;       // [R] height of the foot [E], width of the slope seen from above
const RIM = 0.14, PROUD = 0.045;       // [R] the bed's border round the plate; [E] how far the plate stands over it
const GROOVE = 0.04;                   // [R] the thin line round the plate, a pixel wide on the maker's front picture
const LIP = 0.075;                     // [E] the bed lies this far under the edge

function marker(outline, h) {
  const out = ccw(outline), edge = insetPoly(out, SLOPE), bed = insetPoly(edge, 0.015), plate = insetPoly(bed, RIM), top = insetPoly(plate, 0.035);
  const z = Z + h, low = z - LIP, back = (p) => [...p].reverse();
  return {
    frame: [...strip(out, Z - 0.06, out, Z + FOOT), ...strip(out, Z + FOOT, edge, z), ...strip(back(bed), low - 0.03, back(edge), z)],
    groove: face(insetPoly(plate, -GROOVE), [plate], low + 0.02),
    lume: [...face(insetPoly(bed, -0.01), [], low), ...strip(plate, low - 0.01, top, low + PROUD), ...face(top, [], low + PROUD)],
  };
}
const barOf = ({ r0, r1, w }) => [[-w / 2, r0], [w / 2, r0], [w / 2, r1], [-w / 2, r1]];

function markers() {
  const frame = [], lume = [], groove = [], add = (m) => { frame.push(...m.frame); lume.push(...m.lume); groove.push(...m.groove); };
  for (let i = 1; i < 12; i++) { const m = i % 3 ? DIAL.marker : DIAL.marker369; add(marker(turned(barOf(m), i * 30), m.h)); }
  const t = DIAL.marker12, right = [[0, t.y0], [t.x0, t.y0], [t.x1, t.shoulderY], [t.topX, t.y1], [0, t.y1]];
  for (const s of [1, -1]) add(marker(right.map(([x, y]) => [s * x, y]), t.h));
  return { frame: flat(frame), lume: flat(lume, PEBBLE_MM), groove: flat(groove) };
}

/** The gauge's hand: a tapering bar with a ridge of slopes on a turned boss, polished all over. */
function gaugeHand() {
  const g = DIAL.reserve, at = [g.x, g.y], z0 = Z + 0.2, z1 = Z + g.up;
  const bar = turned(mirrored([[0, 0], [0.2, 0], [0.07, g.r - 0.16], [0, g.r - 0.06]]), g.full).map(([x, y]) => [x + at[0], y + at[1]]);
  const out = ccw(bar), top = insetPoly(out, 0.045);
  const arm = flat([...strip(out, z0, out, z1 - 0.1), ...strip(out, z1 - 0.1, top, z1 - 0.04), ...face(top, [], z1 - 0.04)]);
  const boss = lathe([[[g.boss, Z - 0.02], [g.boss, z1]], [[g.boss, z1], [g.boss - 0.09, z1 + 0.08]], [[g.boss - 0.09, z1 + 0.08], [0, z1 + 0.08]]], { segs: 72 }).toNonIndexed();
  boss.translate(at[0], at[1], 0);
  return merge([arm, boss]);
}

// ---------------------------------------------------------------------------------------------------------------
// The painted surface
// ---------------------------------------------------------------------------------------------------------------

/** The gauge: a sickle in three parts, a day each, the last two in a grainy silver, and a short line down at empty. */
function gauge(x, plain, grainy) {
  const g = DIAL.reserve, at = [g.x, g.y], w = (a) => g.wEmpty + (g.wFull - g.wEmpty) * (a / g.full) ** 1.1, gap = g.gap / g.r / DEG / 2;
  for (let part = 0; part < 3; part++) {
    const a0 = g.full * part / 3 - (part ? gap : 0), a1 = g.full * (part + 1) / 3 + (part < 2 ? gap : 0), n = 24;
    x.fillStyle = part ? grainy : plain;
    x.beginPath();
    for (let i = 0; i <= n; i++) x.lineTo(...clock(g.r, a0 + (a1 - a0) * i / n, at));
    for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; x.lineTo(...clock(g.r - w(a), a, at)); }
    x.closePath(); x.fill();
  }
  x.fillStyle = plain;
  x.fillRect(g.x - 0.04, g.y + g.r - g.hook, 0.08, g.hook);
}

/** Everything printed, in the current fill and stroke. */
function print(x) {
  for (const [str, y, fit, cap] of DIAL.lines) { x.save(); x.translate(0, y); sans(x, str.replace("'", '’'), cap, { weight: 0.118, fit }); x.restore(); }
  for (const [str, a, fit, cap] of DIAL.foot.lines) arcSans(x, str, DIAL.foot.r, a, cap, { weight: 0.15, wide: 1.12, fit, inward: true });
  for (let i = 0; i < 60; i++) {
    const t = i % 5 ? DIAL.tick : DIAL.block;
    x.save(); x.rotate(-i * 6 * DEG); x.fillRect(-t.w / 2, t.r0, t.w, t.r1 - t.r0); x.restore();
  }
}

/** Soft shade on the plate round whatever stands on it: the stage's shadows are too coarse to seat a part this low. */
function shade(x, k) {
  x.save();
  x.fillStyle = 'rgba(3,6,14,0.55)'; x.shadowColor = 'rgba(3,6,14,0.6)'; x.shadowBlur = 0.38 * k; x.shadowOffsetY = 0.1 * k;
  const fill = (p) => { x.beginPath(); p.forEach((q) => x.lineTo(...q)); x.closePath(); x.fill(); };
  for (let i = 1; i < 12; i++) fill(turned(barOf(i % 3 ? DIAL.marker : DIAL.marker369), i * 30));
  const t = DIAL.marker12;
  fill(mirrored([[t.x0, t.y0], [t.x1, t.shoulderY], [t.topX, t.y1]]));
  x.shadowBlur = 0.2 * k; x.shadowOffsetY = 0.05 * k;
  fillMark(x, GS, { width: DIAL.gs.w, at: [0, DIAL.gs.y] });
  x.shadowBlur = 0.1 * k; x.shadowOffsetY = 0.03 * k;
  fillMark(x, WORD, { width: DIAL.word.w, at: [0, DIAL.word.y] });
  const g = DIAL.reserve;
  x.shadowBlur = 0.3 * k; x.shadowOffsetY = 0.12 * k; x.shadowColor = 'rgba(3,6,14,0.5)';
  x.beginPath(); x.arc(g.x, g.y, g.boss * 0.9, 0, 7); x.fill();
  x.restore();
}

const ring = (x, style) => { x.fillStyle = style; x.beginPath(); x.rect(-HALF, -HALF, 2 * HALF, 2 * HALF); x.arc(0, 0, D.flangeR0 - 0.02, 0, 2 * Math.PI); x.fill('evenodd'); };
const sheet = (data) => { const c = document.createElement('canvas'); c.width = c.height = GRID; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data.buffer), GRID, GRID), 0, 0); return c; };
const lay = (x, c) => { x.save(); x.scale(1, -1); x.drawImage(c, -HALF, -HALF, 2 * HALF, 2 * HALF); x.restore(); };

/** A square of silver grains, for the gauge's thick parts. */
function grains() {
  const c = document.createElement('canvas'), n = 128, r = rng(9); c.width = c.height = n;
  const x = c.getContext('2d'), d = x.createImageData(n, n);
  for (let i = 0; i < n * n; i++) { const v = 128 + 92 * r(); d.data.set([v, v + 1, v + 3, 255], i * 4); }
  x.putImageData(d, 0, 0);
  return c;
}

/** A version's paint: all that has its color. */
function paintColor(h, look) {
  const f = mmCanvas(4096, HALF), x = f.x;
  lay(x, sheet(seaColor(h, GRID, HALF, look.paint, D.dialR)));
  shade(x, f.k);
  ring(x, look.flange);
  const white = `#${COL.white.toString(16)}`, silver = x.createPattern(grains(), 'repeat');
  silver.setTransform(new DOMMatrix().scale(0.022));                     // a grain every 0.022 mm
  gauge(x, '#c9ccd0', silver);
  x.fillStyle = x.strokeStyle = white;
  print(x);
  return f.c;
}

/** Green: roughness, blue: metal. The sea is satin lacquer over bright metal, the ring matt, the print and gauge a silver ink. */
function paintSurface() {
  const s = mmCanvas(2048, HALF), x = s.x;
  x.fillStyle = 'rgb(0,118,40)'; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  ring(x, 'rgb(0,165,0)');
  gauge(x, 'rgb(0,120,150)', 'rgb(0,120,170)');
  x.fillStyle = x.strokeStyle = 'rgb(0,140,30)';
  print(x);
  return s.c;
}

/** Lacquer that keeps its color: what it mirrors takes most of the paint's hue and is bent over towards `most`, so no tilt
 *  turns the dial grey, and the warm lamps leave no brown on it. */
function lacquer(m, most, lamps) {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 hue = mix( vec3( 1.0 ), diffuseColor.rgb / max( 1e-3, max( diffuseColor.r, max( diffuseColor.g, diffuseColor.b ) ) ), 0.5 );
        reflectedLight.indirectSpecular = hue * dot( reflectedLight.indirectSpecular, vec3( 0.3333 ) );
        reflectedLight.directSpecular = hue * dot( reflectedLight.directSpecular, vec3( 0.3333 ) );
        vec3 a = reflectedLight.indirectSpecular, b = reflectedLight.directSpecular;
        reflectedLight.indirectSpecular *= ${most.toFixed(3)} / ( ${most.toFixed(3)} + max( a.r, max( a.g, a.b ) ) );
        reflectedLight.directSpecular *= ${lamps.toFixed(3)} / ( ${lamps.toFixed(3)} + max( b.r, max( b.g, b.b ) ) ); }`);
  };
  m.customProgramCacheKey = () => `gs ushio lacquer ${most} ${lamps}`;
  return m;
}

export async function buildDial({ M, F, report, look }) {
  const group = new THREE.Group(), aniso = (M && M.maxAniso) || 8, t0 = performance.now();
  const add = (g, m, name) => { const mesh = new THREE.Mesh(g, m); mesh.name = name; mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); return mesh; };
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };

  const height = sea(GRID, HALF), bumps = mmCanvas(GRID, HALF);
  lay(bumps.x, sheet(seaNormal(height, GRID, HALF)));
  ring(bumps.x, 'rgb(128,128,255)');
  const normalMap = tex(bumps.c), surface = tex(paintSurface());
  const paint = (h, version) => lacquer(new THREE.MeshPhysicalMaterial({
    name: `sea, ${version.dial}`, map: tex(paintColor(h, version), true), normalMap, normalScale: new THREE.Vector2(0.9, 0.9),
    roughnessMap: surface, roughness: 1, metalnessMap: surface, metalness: 1, specularIntensity: 0.45,
  }), 0.06, 0.14);

  // the plate and the ring in one piece of paint, laid from above
  const plate = new THREE.CircleGeometry(D.dialR + 0.02, 180).translate(0, 0, Z).toNonIndexed();
  const track = lathe([[[D.flangeR0, D.flangeZ0], [D.flangeR0, Z - 0.05]], [[D.flangeR1, D.flangeZ1], [D.flangeR0, D.flangeZ0]]], { segs: 240 }).toNonIndexed();
  for (const g of [plate, track]) {
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i), py = p.getY(i), k = g === track ? Math.max(1, (D.flangeR0 + 0.05) / Math.hypot(px, py)) : 1;   // the step takes the ring's own color
      uv.setXY(i, 0.5 + k * px / (2 * HALF), 0.5 + k * py / (2 * HALF));
    }
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
  }
  const face3d = add(merge([plate, track]), paint(height, look), 'dial plate and minute ring');
  add(lathe([[[D.rehautR, D.rehautZ], [D.flangeR1, D.flangeZ1 - 0.02]]], { segs: 200 }), F.tiWall, 'wall above the dial');

  const marks = markers(), pebble = pebbleMap();
  add(marks.frame, F.rhodium, 'markers');
  add(marks.lume, pebbled(F.lume, pebble), 'markers, lume');
  add(marks.groove, F.groove, 'markers, groove').castShadow = false;
  add(gaugeHand(), F.rhodium, 'reserve hand');
  const frost = F.again(F.rhodium.clone(), 'rh'); frost.name = 'frosted rhodium'; frost.roughness = 0.3; frost.color.set(0xe9eaea);
  if (F.room) { frost.envMap = F.room; frost.envMapIntensity = 1.45; }
  const gs = raisedMark(GS, { width: DIAL.gs.w, at: [0, DIAL.gs.y], z0: Z - 0.02, z1: Z + DIAL.gs.up, bevel: 0.035 });
  add(merge(gs.map((l) => l.top)), frost, 'applied GS, tops');
  add(merge(gs.map((l) => l.edge)), F.rhodium, 'applied GS, edges');
  const word = raisedMark(WORD, { width: DIAL.word.w, at: [0, DIAL.word.y], z0: Z - 0.02, z1: Z + DIAL.word.up, bevel: 0.015 });
  add(merge(word.flatMap((l) => [l.top, l.edge])), F.white, 'name');

  const took = performance.now() - t0;
  report.dialPaintMs = Math.round(took);
  if (took > 4000) report.warnings.push(`dial: painting took ${Math.round(took)} ms`);
  return {
    group,
    async recolor(next) {
      const fresh = paint(sea(GRID, HALF), next), free = (m) => { m.map.dispose(); m.dispose(); };
      return { apply() { const old = face3d.material; face3d.material = fresh; free(old); }, drop() { free(fresh); } };
    },
  };
}
