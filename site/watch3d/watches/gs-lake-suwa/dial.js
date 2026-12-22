// The Lake Suwa dial: the rippled blue plate (waves.js), the sloping flange ring with its silver minute ticks, eleven
// faceted markers with cut lines, the applied GS, the print, and the framed date.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { mmCanvas } from '../../kit/type.js';
import { D, DIAL } from './dims.js';
import { COL } from './finish.js';
import { GS, WORD, fillMark, raisedMark } from './emblem.js';
import { sans, arcSans } from './lettering.js';
import { Facets } from './facets.js';
import { dialMaps } from './waves.js';

const HALF = 16;                       // half the painted canvas, mm
const DEG = Math.PI / 180;
const Z = D.dialZ;

// ---------------------------------------------------------------------------------------------------------------
// Markers. Lengthways lines, each a point of the cross-section: across from the middle at the inner end and at the outer
// one, and height over the dial. Both ends are cut by sloping planes, which every line meets where it meets them.
// ---------------------------------------------------------------------------------------------------------------

const H = DIAL.marker.h, FOOT = 0.14;  // [E] height of the upright foot under the sloping sides
const TIP = 0.95, TAIL = 4;            // [R] slope of the inner end face, and of the outer, nearly upright one

// The bundles of fine cut lines are a texture on the flat top, not shapes: at arm's length a line is thinner than a pixel,
// and only a texture can be averaged there instead of breaking up into dots.
const CUT = 0.062, CUTS = 8;           // [R] mm from one line to the next; lines in one turn of the texture

/** The kit's brushed steel with a ruled pattern in place of its hair: rounded ridges, a darker line in each valley. */
function ruled(M, aniso) {
  const h = 512, make = (at) => {
    const c = document.createElement('canvas'); c.width = 8; c.height = h;
    const x = c.getContext('2d'), d = x.createImageData(8, h);
    for (let j = 0; j < h; j++) { const v = at(((h - 1 - j + 0.5) / h * CUTS) % 1); for (let i = 0; i < 8; i++) d.data.set([...v, 255], (j * 8 + i) * 4); }
    x.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; return t;
  };
  const m = M.brushed.clone();
  m.name = 'cut lines'; m.color.set('#e2e4e8'); m.normalScale.set(1, 1);
  m.map = make(u => { const v = 255 * (1 - 0.42 * Math.exp(-((Math.min(u, 1 - u) / 0.13) ** 2))); return [v, v, v]; });
  m.map.colorSpace = THREE.SRGBColorSpace;
  m.normalMap = make(u => { const s = 0.42 * Math.sin((u - 0.5) * 2 * Math.PI), k = 127 / Math.hypot(s, 1); return [128, 128 + s * k, 128 + k]; });
  return m;
}

/** half: [[across, height]...] from the middle outwards to the top edge; then the sloping side falls to w0/w1. */
function facetedBar({ r0, r1, half, w0, w1, shoulder = null }) {
  const right = half.map(([x, z]) => ({ x0: x, x1: x, z }));
  right.push({ x0: w0 / 2, x1: w1 / 2, z: FOOT });
  const line = [...right.slice(right[0].x0 === 0 ? 1 : 0).reverse().map(p => ({ x0: -p.x0, x1: -p.x1, z: p.z })), ...right];
  const top = new Facets([0, (r0 + r1) / 2, -4]), lines = new Facets([0, 0, -4], CUT * CUTS);
  const inner = (z) => r0 + (z - FOOT) / TIP, outer = (z) => r1 - (z - FOOT) / TAIL;
  const last = (p) => (shoulder && p.z === FOOT ? shoulder : outer(p.z));                 // the 12's corners are cut off
  const xAt = (p, y) => p.x0 + (p.x1 - p.x0) * (y - r0) / ((shoulder ?? r1) - r0);
  const at = (p, y) => [xAt(p, y), y, p.z];
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i], b = line[i + 1];
    (a.z === H && b.z === H ? lines : top).face([at(a, inner(a.z)), at(b, inner(b.z)), at(b, last(b)), at(a, last(a))], [-(b.z - a.z), 0, b.x0 - a.x0]);
    top.face([at(a, inner(a.z)), at(b, inner(b.z)), [b.x0, r0, FOOT], [a.x0, r0, FOOT]], [0, -1, 0.5]);
    if (!shoulder || (a.z !== FOOT && b.z !== FOOT)) top.face([at(a, last(a)), at(b, last(b)), [xAt(b, last(b)), r1, FOOT], [xAt(a, last(a)), r1, FOOT]], [0, 1, 0.2]);
  }
  const e = line[line.length - 1], i0 = [e.x0, r0], o0 = [xAt(e, last(e)), last(e)], cut = shoulder ? xAt(line[line.length - 2], last(line[line.length - 2])) : 0;
  const plan = [[-i0[0], i0[1]], [i0[0], i0[1]], [o0[0], o0[1]], ...(shoulder ? [[cut, r1], [-cut, r1]] : []), [-o0[0], o0[1]]];
  if (shoulder) for (const s of [1, -1]) {                                                 // the clipped corners' own small faces
    const p = line[line.length - 2], t = [s * cut, last(p), p.z];
    top.face([t, [s * o0[0], o0[1], FOOT], [s * cut, r1, FOOT]], [s, 1, 0.8]);
  }
  plan.forEach((a, i) => { const b = plan[(i + 1) % plan.length]; top.face([[...a, FOOT], [...b, FOOT], [...b, 0], [...a, 0]]); });
  return { top, lines };
}

function markers() {
  const m = DIAL.marker, t = DIAL.marker12, top = [], lines = [];
  const groove = 0.17, edge = 0.5;                          // [R] the middle groove's half width; where the sloping sides start
  const bar = facetedBar({ r0: m.r0, r1: m.r1, w0: m.w0, w1: m.w1, half: [[0, H - 0.17], [groove, H], [edge, H]] });
  const mid = 0.62, e12 = 1.38;                             // [R] the 12: grooves centred 0.62 out, top edge at 1.38
  const twelve = facetedBar({ r0: t.r0, r1: t.r1, w0: 2.93, w1: t.w1, shoulder: 13.5,
    half: [[0, H], [mid - groove, H], [mid, H - 0.17], [mid + groove, H], [e12, H]] });
  for (let h = 0; h < 12; h++) {
    if (h === 3) continue;
    const b = h ? bar : twelve;
    top.push(b.top.geometry({ deg: h * 30, at: [0, 0, Z] })); lines.push(b.lines.geometry({ deg: h * 30, at: [0, 0, Z] }));
  }
  return { top: merge(top), lines: merge(lines) };
}

/** The date's frame: outer slope, a narrow flat, inner slope, and the opening's upright walls. */
function frame() {
  const d = DIAL.date, f = new Facets(), cx = (d.ox0 + d.ox1) / 2;
  const rect = (x0, x1, y, z) => [[x0, -y, z], [x1, -y, z], [x1, y, z], [x0, y, z]];
  const loops = [
    rect(d.x0, d.x1, d.y, Z), rect(d.x0, d.x1, d.y, Z + 0.12), rect(d.x0 + 0.24, d.x1 - 0.2, d.y - 0.24, Z + 0.42),
    rect(d.x0 + 0.34, d.x1 - 0.28, d.y - 0.33, Z + 0.42), rect(d.ox0, d.ox1, d.oy, Z + 0.1), rect(d.ox0, d.ox1, d.oy, Z - 0.32),
  ];
  for (let i = 0; i + 1 < loops.length; i++) for (let k = 0; k < 4; k++) {
    const l = (k + 1) % 4, a = loops[i], b = loops[i + 1], out = [[0, -1], [1, 0], [0, 1], [-1, 0]][k], s = i < 2 ? 1 : -1;
    f.face([a[k], a[l], b[l], b[k]], [s * out[0], s * out[1], i === 0 || i === 4 ? 0 : 1]);
  }
  return { geometry: f.geometry(), cx };
}

/** The numbers on the white disc: a wide sans, wider still when it stands alone (Monochrome's picture shows the 6). */
function dateFace(aniso) {
  const w = 1024, h = 736, c = document.createElement('canvas'), map = new THREE.CanvasTexture(c);
  c.width = w; c.height = h;
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = aniso;
  const x = c.getContext('2d'), k = w / 3.6;
  let shown = 0;
  return {
    map, size: [3.6, 3.6 * h / w],
    show(day) {
      if (day === shown) return;
      shown = day;
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.fillStyle = COL.dateDisc; x.fillRect(0, 0, w, h);
      x.setTransform(k, 0, 0, -k, w / 2, h / 2);
      x.strokeStyle = COL.ink;
      const one = day < 10;
      sans(x, String(day), 1.57, { weight: 0.14, wide: one ? 2.1 : 1.32, gap: 0.13 });   // [R] 1.57 high; the 6 is 2.0 wide
      map.needsUpdate = true;
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// The painted surface
// ---------------------------------------------------------------------------------------------------------------

/** Everything printed, in the current fill and stroke. */
export function print(x) {
  const m = DIAL;
  fillMark(x, WORD, { width: m.word.w, at: [0, m.word.y] });
  const row = (str, { y, w, cap }, wide) => { x.save(); x.translate(0, y); sans(x, str, cap, { weight: 0.122, wide, fit: w }); x.restore(); };
  row('SPRING DRIVE', m.drive, 0.98);
  row('5 DAYS', m.days, 0.98);
  for (const [str, deg, fit, cap] of m.foot.lines) arcSans(x, str, m.foot.r, deg, cap, { weight: 0.17, wide: 1.3, gap: 0.3, fit, inward: true });
  const [t0, t1] = m.tickR;
  for (let i = 0; i < 60; i++) {
    const w = (i % 5 ? m.tick : m.tick5) / 2, narrow = i % 5 ? 1 : 0.82;    // the hour blocks taper towards the middle
    x.save(); x.rotate(-i * 6 * DEG);
    x.beginPath(); x.moveTo(-w, t1); x.lineTo(w, t1); x.lineTo(w * narrow, t0); x.lineTo(-w * narrow, t0); x.closePath(); x.fill();
    x.restore();
  }
}

/** Soft shade on the plate round whatever stands on it: the parts are too low for the stage's shadows to show it. */
function shade(x, k) {
  const m = DIAL.marker, t = DIAL.marker12, d = DIAL.date;
  x.save();
  x.fillStyle = 'rgba(6,9,20,0.62)'; x.shadowColor = 'rgba(6,9,20,0.75)'; x.shadowBlur = 0.42 * k; x.shadowOffsetY = 0.1 * k;
  const quad = (deg, w0, r0, w1, r1) => { x.save(); x.rotate(-deg * DEG); x.beginPath(); x.moveTo(-w0, r0); x.lineTo(w0, r0); x.lineTo(w1, r1); x.lineTo(-w1, r1); x.closePath(); x.fill(); x.restore(); };
  for (let h = 1; h < 12; h++) if (h !== 3) quad(h * 30, m.w0 / 2, m.r0, m.w1 / 2, m.r1);
  quad(0, 1.46, t.r0, t.w1 / 2, 13.5); quad(0, t.w1 / 2, 13.5, 1.45, t.r1);
  x.fillRect(d.x0, -d.y, d.x1 - d.x0, 2 * d.y);
  x.shadowBlur = 0.2 * k; x.shadowOffsetY = 0.06 * k; x.shadowColor = 'rgba(6,9,20,0.6)';
  fillMark(x, GS, { width: DIAL.gs.w, at: [0, DIAL.gs.y] });
  x.restore();
}

function paint(aniso) {
  const n = 2048, { color, normal } = dialMaps(n, HALF);
  const sheet = (data) => { const c = document.createElement('canvas'); c.width = c.height = n; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data.buffer), n, n), 0, 0); return c; };
  const ringOf = (x, style) => { x.fillStyle = style; x.beginPath(); x.arc(0, 0, HALF * 1.5, 0, Math.PI * 2); x.arc(0, 0, D.dialR, 0, Math.PI * 2, true); x.fill('evenodd'); };

  const face = mmCanvas(4096, HALF), x = face.x;
  x.save(); x.scale(1, -1); x.drawImage(sheet(color), -HALF, -HALF, 2 * HALF, 2 * HALF); x.restore();
  shade(x, face.k);
  ringOf(x, COL.flange);
  x.fillStyle = x.strokeStyle = COL.print;
  print(x);

  // green: roughness, blue: metal. The plate is satin lacquer, the ring matt, the print a silver ink with a little metal in it.
  const surf = mmCanvas(2048, HALF), s = surf.x;
  s.fillStyle = 'rgb(0,120,0)'; s.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  ringOf(s, 'rgb(0,175,0)');
  s.fillStyle = s.strokeStyle = 'rgb(0,125,90)';
  print(s);

  const bumps = mmCanvas(n, HALF), b = bumps.x;
  b.save(); b.scale(1, -1); b.drawImage(sheet(normal), -HALF, -HALF, 2 * HALF, 2 * HALF); b.restore();
  ringOf(b, 'rgb(128,128,255)');

  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: tex(face.c, true), surface: tex(surf.c), normalMap: tex(bumps.c) };
}

/** Lacquer that keeps its blue: what it mirrors is bent over towards `most`, so no tilt turns the dial grey. */
function lacquer(m, most, lamps, key) {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 a = reflectedLight.indirectSpecular, b = reflectedLight.directSpecular;
        reflectedLight.indirectSpecular *= ${most.toFixed(3)} / ( ${most.toFixed(3)} + max( a.r, max( a.g, a.b ) ) );
        reflectedLight.directSpecular *= ${lamps.toFixed(3)} / ( ${lamps.toFixed(3)} + max( b.r, max( b.g, b.b ) ) ); }`);
  };
  m.customProgramCacheKey = () => `lake suwa ${key}`;
  return m;
}

export async function buildDial({ M, F, report }) {
  const group = new THREE.Group(), aniso = M.maxAniso ?? 8, t0 = performance.now();
  const add = (g, m, name) => { const mesh = new THREE.Mesh(g, m); mesh.name = name; mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); return mesh; };
  const art = paint(aniso);
  if (performance.now() - t0 > 4000) report.warnings.push(`dial: painting took ${Math.round(performance.now() - t0)} ms`);

  const d = DIAL.date, plate = new THREE.Shape().absarc(0, 0, D.dialR + 0.02, 0, Math.PI * 2);
  plate.holes.push(new THREE.Path([[d.ox0 - 0.05, -d.oy - 0.05], [d.ox1 + 0.05, -d.oy - 0.05], [d.ox1 + 0.05, d.oy + 0.05], [d.ox0 - 0.05, d.oy + 0.05]].map(p => new THREE.Vector2(...p))));
  const field = new THREE.ShapeGeometry(plate, 160).translate(0, 0, Z).toNonIndexed();
  const ring = lathe([[[D.dialR, Z - 0.05], [D.dialR, D.flangeZ0]].reverse(), [[D.flangeR, D.flangeZ1], [D.dialR, D.flangeZ0]]], { segs: 240 }).toNonIndexed();
  for (const g of [field, ring]) {
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i), py = p.getY(i), k = g === ring ? Math.max(1, (D.dialR + 0.06) / Math.hypot(px, py)) : 1;   // the ring's wall takes the ring's own blue
      uv.setXY(i, 0.5 + k * px / (2 * HALF), 0.5 + k * py / (2 * HALF));
    }
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
  }
  const blue = lacquer(new THREE.MeshPhysicalMaterial({
    name: 'lake blue', map: art.map, normalMap: art.normalMap, normalScale: new THREE.Vector2(1.3, 1.3),
    roughnessMap: art.surface, roughness: 1, metalnessMap: art.surface, metalness: 1, specularIntensity: 0.42,
  }), 0.05, 0.12, 'lacquer');
  add(merge([field, ring]), blue, 'dial plate and flange');
  add(lathe([[[D.flangeR + 0.06, D.rehautZ], [D.flangeR, D.flangeZ1 - 0.02]]], { segs: 200 }), M.rehaut, 'rehaut');

  const marks = markers();
  add(marks.top, F.silver, 'markers');
  add(marks.lines, ruled(M, aniso), 'markers, cut lines');
  const f = frame();
  add(f.geometry, F.silver, 'date frame');
  const gs = raisedMark(GS, { width: DIAL.gs.w, at: [0, DIAL.gs.y], z0: Z, z1: Z + DIAL.gs.up, bevel: 0.035 });
  add(merge(gs.map(l => l.top)), M.satin, 'applied GS, tops');
  add(merge(gs.map(l => l.edge)), F.silver, 'applied GS, edges');

  const date = dateFace(aniso), disc = new THREE.PlaneGeometry(...date.size).translate(f.cx, 0, Z - 0.3);
  add(disc, lacquer(new THREE.MeshPhysicalMaterial({ name: 'date disc', map: date.map, roughness: 0.6, specularIntensity: 0.4 }), 0.05, 0.1, 'date'), 'date disc').castShadow = false;
  return { group, tick(now) { date.show(report.date = now.getDate()); } };
}
