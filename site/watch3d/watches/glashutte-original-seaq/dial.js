// Glashütte Original SeaQ: the blue sunray dial with everything printed on it, the applied numerals and bars, the
// luminous minute rectangles, the date in its sunk window, and the tall satin ring round the dial.
//
// The blue is one metal plate brushed in rays from the centre. Only the fall from a lighter middle to a dark edge is
// painted; the light and dark wedges come from the brushing's direction (the anisotropy map), so they travel round the
// dial as the watch turns. The print is painted in millimetres by one painter that runs twice, once for colour and once
// for the surface (height, roughness, metal), so white ink is never metal and stays white in a dark wedge.
// No font is used: the lettering is outlines and strokes of its own (dial-shapes.js).

import * as THREE from '../../vendor/three.module.js';
import { planarUV, roundPoly, rng } from '../../kit/geo.js';
import { kept } from '../../kit/kept.js';
import { D } from './dims.js';
import { COL } from './finish.js';
import {
  expand, outline, mesher, signedArea, NUMERALS, WORDMARK, ORIGINAL, ROMAN, SMALL, SMALL_H, SMALL_STROKE,
  FIGURES, FIGURE_STROKE, FIGURE_GAP,
} from './dial-shapes.js';

const TAU = Math.PI * 2, DEG = Math.PI / 180;
const PLATE_R = D.dialR + 0.2;   // the plate runs on under the foot of the rehaut
const HALF = PLATE_R + 0.05;     // the canvas covers the dial from -HALF to +HALF mm
const EDGE = 240;                // points round the plate

// The sunray: `lean` scatters the brushing's direction a little from ray to ray, so the wedges have a grain.
const SUNRAY = { anisotropy: 0.88, rays: 42000, bump: 0.03, lean: [[1440, 3], [2880, 5]] };   // lean: [rays round the dial, degrees]
const TONE = [[0, COL.dialCentre], [0.25, 0x1b426b], [0.62, COL.dialMid], [0.86, 0x0f2b4a], [1, COL.dialEdge]];
// The page's studio is bright and lifts a blue that is painted as it should look; it is painted this much darker (in
// linear light) and a touch less saturated, so that the dial comes out as deep as on the maker's picture.
const DEEP = { scale: 0.7, grey: 0.2 };

const HIGH = D.markerTop - D.dialZ;
const RIM = 0.19;                // polished rim of the applied markers, measured on the front pictures
const FILL = HIGH - 0.05;        // the white filling lies just under the rim
const RECT = { w: 1.4, h: 0.95, high: 0.05 };   // the twelve luminous rectangles, all alike
const TICK_W = 0.15;
const DATE = {
  line: 0.12,                    // white line round the window; D.dateW and D.dateH are measured over it
  lowW: 2.55, lowH: 1.95,        // the opening at the foot of the sloping walls
  clear: 0.06,                   // from the disc to the walls' foot
  cap: 1.36,                     // height of the figures
  w: 3.2, h: 2.6, px: 200,       // the piece of disc that is drawn, and its pixels to the millimetre
};
// Where the lettering stands, from the straightened front pictures.
const ROMAN_AT = [-0.05, -5.88];
const SMALL_R = 13.25;           // feet of MADE IN and GERMANY, their tops toward the centre
const SMALL_WORDS = [
  { text: 'MADE IN', from: 197.4, to: 187.0 },
  { text: 'GERMANY', from: 173.2, to: 161.1 },
];
const WORD_SPACE = 0.16;

const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
/** A painted tone made deeper by DEEP. */
function deep(n) {
  const c = new THREE.Color(n), l = 0.2 * c.r + 0.7 * c.g + 0.1 * c.b;
  return `#${c.lerp(new THREE.Color(l, l, l), DEEP.grey).multiplyScalar(DEEP.scale).getHexString()}`;
}
const rectAt = (cx, cy, w, h) => [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]];

// ---------------------------------------------------------------- canvases
// A 4096 canvas on the GPU can come out blank after one large fill, with no message: paint in software.
function softCanvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return { c, x: c.getContext('2d', { willReadFrequently: true }) };
}

function canvasTexture(canvas, aniso, srgb = true) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  return t;
}

/** Which way the brushing runs at each point of the dial (raw bytes, for sunrayMap() or kept()). */
function sunrayBytes(size = 2048) {
  const r = rng(11), TABLE = 1440 * 4;   // a quarter of a degree, in four steps
  const lean = new Float32Array(TABLE);
  for (const [cells, amount] of SUNRAY.lean) {
    const v = Array.from({ length: cells }, () => (r() + r() + r() - 1.5) * 2 * amount * DEG);
    for (let i = 0; i < TABLE; i++) {
      const t = i / TABLE * cells, k = Math.floor(t), f = t - k, e = f * f * (3 - 2 * f);
      lean[i] += v[k] * (1 - e) + v[(k + 1) % cells] * e;
    }
  }
  const data = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const xm = (i + 0.5) / size * 2 - 1, ym = (j + 0.5) / size * 2 - 1, k = (j * size + i) * 4;
      const at = Math.atan2(ym, xm), a = at + lean[Math.floor(((at / TAU + 1) % 1) * TABLE) % TABLE];
      data[k] = Math.round(127.5 - 127.5 * Math.sin(a));
      data[k + 1] = Math.round(127.5 + 127.5 * Math.cos(a));
      data[k + 2] = 255;
      data[k + 3] = 255;
    }
  }
  return data;
}
function sunrayTex(data, aniso, size = 2048) {
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.anisotropy = aniso;   // seen from the side, unfiltered rays would crawl
  t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------- the painter
// Surface palette: red is height, green roughness (under the finish's own, so the wedges stand out), blue metal.
const COLOUR = { ink: hex(COL.print), rayLight: '#5f8dbb', rayDark: '#02101f', rayAlpha: 0.55 };
const SURFACE = { base: 'rgb(128,175,255)', ink: 'rgb(150,255,0)', rayLight: 'rgb(255,255,255)', rayDark: 'rgb(0,255,255)', rayAlpha: 1.6 };

function paintGround(x, pal) {
  if (pal.base) x.fillStyle = pal.base;
  else {
    const g = x.createRadialGradient(0, 0, 0, 0, 0, D.dialR);
    for (const [at, c] of TONE) g.addColorStop(at, deep(c));
    x.fillStyle = g;
  }
  x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  const r = rng(7);
  x.lineCap = 'butt';
  for (let n = 0; n < SUNRAY.rays; n++) {
    const a = r() * TAU, r0 = Math.sqrt(r()) * D.dialR, r1 = Math.min(PLATE_R, r0 + 0.4 + r() * r() * 5);
    x.strokeStyle = (n & 1) ? pal.rayLight : pal.rayDark;
    x.globalAlpha = Math.min(1, (0.03 + 0.09 * r()) * pal.rayAlpha);
    x.lineWidth = 0.008 + 0.012 * r();
    x.beginPath(); x.moveTo(r0 * Math.sin(a), r0 * Math.cos(a)); x.lineTo(r1 * Math.sin(a), r1 * Math.cos(a)); x.stroke();
  }
  x.globalAlpha = 1;
}

function trace(x, loops) {
  x.beginPath();
  for (const l of loops) { l.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); }
}

const pairs = (flat) => flat.reduce((out, v, i) => { if (i % 2) out[out.length - 1].push(v); else out.push([v]); return out; }, []);

/** Small capitals along the foot of the dial, tops toward the centre, spread evenly from one angle to the other. */
function smallWord(x, { text, from, to }) {
  const letters = [...text], r = SMALL_R - SMALL_H / 2;
  const own = letters.reduce((s, c) => s + (c === ' ' ? WORD_SPACE : SMALL[c][0]), 0);
  const gap = ((from - to) * DEG * r - own) / (letters.length - 1);
  let s = 0;
  for (const c of letters) {
    const w = c === ' ' ? WORD_SPACE : SMALL[c][0];
    if (c !== ' ') {
      const a = from * DEG - (s + w / 2) / r;
      x.save();
      x.translate(SMALL_R * Math.sin(a), SMALL_R * Math.cos(a));
      x.rotate(Math.PI - a);
      x.translate(-w / 2, 0);
      x.lineWidth = SMALL_STROKE;
      x.stroke(new Path2D(SMALL[c][1]));
      x.restore();
    }
    s += w + gap;
  }
}

function paintPrint(x, pal) {
  x.fillStyle = x.strokeStyle = pal.ink;
  x.lineCap = 'butt'; x.lineJoin = 'miter';
  let ticks = 0;
  for (let i = 0; i < 60; i++) {
    if (i % 5 === 0) continue;   // a luminous rectangle stands there
    x.save();
    x.rotate(-i * 6 * DEG);
    x.fillRect(-TICK_W / 2, D.trackR0, TICK_W, D.trackR1 - D.trackR0);
    x.restore();
    ticks++;
  }
  trace(x, WORDMARK.map(pairs)); x.fill('evenodd');
  trace(x, ORIGINAL.map(pairs)); x.fill('evenodd');
  x.save();
  x.translate(...ROMAN_AT);
  trace(x, ROMAN.map((l) => expand(l))); x.fill('nonzero');
  x.restore();
  for (const word of SMALL_WORDS) smallWord(x, word);
  // the thin line round the date window: a frame, so that the cut edge of the window lies inside it
  trace(x, [roundPoly(rectAt(D.dateX, 0, D.dateW, D.dateH), 0.1, 5),
    roundPoly(rectAt(D.dateX, 0, D.dateW - 2 * DATE.line - 0.06, D.dateH - 2 * DATE.line - 0.06), 0.05, 5)]);
  x.fill('evenodd');
  return ticks;
}

// ---------------------------------------------------------------- the applied markers
// A rim's section: an upright wall, a rounded shoulder, a crown that is never quite flat, and a drop to the filling.
const surround = (rim) => [
  [0, -0.02], [0, HIGH - 0.09], [0.022, HIGH - 0.035, true], [0.07, HIGH, true],
  [rim - 0.06, HIGH - 0.004, true], [rim - 0.03, HIGH - 0.02, true], [rim, HIGH - 0.08],
];

/** Every applied marker as loops: the outer edge first, then its counters. */
function markers() {
  const bar = (x0, x1, y0, y1) => [[[x0, y0, 0.08], [x1, y0, 0.08], [x1, y1, 0.08], [x0, y1, 0.08]]];
  const move = (loops, dx, dy) => loops.map((l) => l.map(([x, y, ...r]) => [x + dx, y + dy, ...r]));
  const list = [
    bar(-2.10, -1.24, 9.28, 12.97), NUMERALS.two,                 // 12
    move(NUMERALS.two, 9.23, -5.77), NUMERALS.four, NUMERALS.six, NUMERALS.eight,
    bar(-11.23, -10.35, 3.73, 7.37), NUMERALS.zero,               // 10
  ];
  for (const h of [1, 5, 7, 9, 11]) {
    const a = h * 30 * DEG, s = Math.sin(a), c = Math.cos(a);
    list.push(bar(-D.barW / 2, D.barW / 2, D.barR0, D.barR1).map((l) => l.map(([x, y, r]) => [x * c + y * s, -x * s + y * c, r])));
  }
  return list;
}

/** The sloping walls of the date window, from its edge in the dial to the opening just over the disc. */
function wallGeo(a, za, b, zb) {
  const P = [], n = a.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    P.push(a[i][0], a[i][1], za, b[j][0], b[j][1], zb, b[i][0], b[i][1], zb);
    P.push(a[i][0], a[i][1], za, a[j][0], a[j][1], za, b[j][0], b[j][1], zb);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  return planarUV(g, HALF);
}

function plateGeo(window) {
  const shape = new THREE.Shape(Array.from({ length: EDGE }, (_, i) => new THREE.Vector2(PLATE_R * Math.cos(i / EDGE * TAU), PLATE_R * Math.sin(i / EDGE * TAU))));
  shape.holes.push(new THREE.Path(window.map((p) => new THREE.Vector2(p[0], p[1]))));
  return planarUV(new THREE.ShapeGeometry(shape), HALF);
}

// The wall is steep, so its true normals mirror the page's empty foreground and go black from the front. They are
// leaned back toward the viewer, more at the top, which gives the soft grey fall of the real ring.
const LEAN = [74 * DEG, 82 * DEG];
// What the satin wall picks up from the dial: blue at its foot, gone by a third of its height, and a soft upright image
// of each five-minute rectangle and, fainter, of each minute mark. Painted, since the page has no true reflections;
// it is a plain colour map, so nothing of it glows at night.
const MIRROR = { foot: 0x0b1c2f, blue: 0.36, image: 0xa6abb0, tall: 0.66, rect: 0.8, tick: 0.5, soft: 0.06 };
function rehautCanvas(grey) {
  const { c, x } = softCanvas(4096, 128), W = c.width, H = c.height;   // u runs clockwise from 12, the foot is at the bottom
  const base = x.createLinearGradient(0, H, 0, 0);
  base.addColorStop(0, hex(MIRROR.foot)); base.addColorStop(MIRROR.blue * 0.45, hex(new THREE.Color(MIRROR.foot).lerp(grey, 0.45).getHex()));
  base.addColorStop(MIRROR.blue, `#${grey.getHexString()}`); base.addColorStop(1, `#${grey.getHexString()}`);
  x.fillStyle = base; x.fillRect(0, 0, W, H);
  const [r, g, b] = [16, 8, 0].map((n) => (MIRROR.image >> n) & 255);
  const px = W / (TAU * D.dialR);   // pixels to the millimetre along the foot
  for (let i = 0; i < 60; i++) {
    const five = i % 5 === 0, half = (five ? RECT.w * D.dialR / ((D.trackR0 + D.trackR1) / 2) : TICK_W) * px / 2;
    // three widths over one another make a soft edge; the one at 12 is drawn at both ends of the strip
    for (const at of i ? [i / 60 * W] : [0, W]) for (const k of [-1, 0, 1]) {
      const w = half + k * MIRROR.soft * px, a = (five ? MIRROR.rect : MIRROR.tick) / 3;
      const fade = x.createLinearGradient(0, H, 0, H * (1 - MIRROR.tall));
      fade.addColorStop(0, `rgba(${r},${g},${b},${a * 0.8})`); fade.addColorStop(0.55, `rgba(${r},${g},${b},${a})`); fade.addColorStop(1, `rgba(${r},${g},${b},0)`);
      x.fillStyle = fade; x.fillRect(at - w, 0, 2 * w, H);
    }
  }
  return c;
}
function rehautGeo(segs = 240, bands = 4) {
  const pos = [], nor = [], uv = [], idx = [];
  const foot = 0.1, slope = (D.rehautR - D.dialR) / (D.rehautZ - D.dialZ);
  const rows = [[D.dialR - foot * slope, D.dialZ - foot, LEAN[0]]];
  for (let j = 0; j <= bands; j++) {
    const f = j / bands;
    rows.push([D.dialR + (D.rehautR - D.dialR) * f, D.dialZ + (D.rehautZ - D.dialZ) * f, LEAN[0] + (LEAN[1] - LEAN[0]) * f]);
  }
  rows.push([D.rehautR + 0.2, D.rehautZ + 0.004, 90 * DEG]);   // a lip under the crystal's gasket
  for (let i = 0; i <= segs; i++) {
    const a = i / segs * TAU, s = Math.sin(a), c = Math.cos(a);
    rows.forEach(([r, z, e], j) => {
      pos.push(r * s, r * c, z);
      nor.push(-s * Math.cos(e), -c * Math.cos(e), Math.sin(e));
      uv.push(i / segs, Math.max(0, Math.min(1, (z - D.dialZ) / (D.rehautZ - D.dialZ))));
    });
  }
  const n = rows.length;
  for (let i = 0; i < segs; i++) for (let j = 0; j < n - 1; j++) { const p = i * n + j, q = p + n; idx.push(p, q, p + 1, q, q + 1, p + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// ---------------------------------------------------------------- the part
export async function buildDial({ M, F, renderer, report }) {
  const group = new THREE.Group();
  const warn = (text) => report.warnings.push(`dial: ${text}`);
  const started = performance.now();
  const size = Math.min(4096, renderer.capabilities.maxTextureSize);

  const [colourC, surfaceC, rayPic, ringC, ticksPic] = await kept('glashutte-original-seaq', 'dial', [size], () => {
    const paint = (px, pal) => {
      const s = softCanvas(px), k = px / (2 * HALF);
      s.x.setTransform(k, 0, 0, -k, px / 2, px / 2);   // millimetres from the centre, +Y up
      paintGround(s.x, pal);
      return { ...s, ticks: paintPrint(s.x, pal) };
    };
    const col = paint(size, COLOUR), srf = paint(size / 2, SURFACE);
    return [col.c, srf.c, { data: sunrayBytes(2048), width: 2048, height: 2048 }, rehautCanvas(F.rehaut.color), { data: new Uint16Array([col.ticks]), width: 1, height: 1 }];
  });
  const colour = { c: colourC, x: colourC.getContext('2d', { willReadFrequently: true }), k: size / (2 * HALF), ticks: ticksPic.data[0] };
  const map = canvasTexture(colourC, M.maxAniso), surf = canvasTexture(surfaceC, M.maxAniso, false), rayMap = sunrayTex(rayPic.data, M.maxAniso, rayPic.width);
  const painted = performance.now() - started;

  const lacquer = F.dial.clone();   // colour, metalness and roughness stay the finish's own; the maps only shape them
  lacquer.name = 'dial sunray and print';
  lacquer.map = map;
  lacquer.roughnessMap = lacquer.metalnessMap = surf;
  lacquer.bumpMap = surf; lacquer.bumpScale = SUNRAY.bump;
  lacquer.anisotropy = SUNRAY.anisotropy; lacquer.anisotropyMap = rayMap;
  const wallBlue = F.dial.clone();
  wallBlue.name = 'date window walls';
  wallBlue.color.setHex(COL.dialMid);

  const ring = F.rehaut.clone();   // its grey moves into the map, or the pale images could not be lighter than it
  ring.name = 'rehaut with the dial in it';
  const ringMap = canvasTexture(ringC, M.maxAniso);
  ringMap.wrapS = THREE.RepeatWrapping;
  ring.map = ringMap; ring.color.set(0xffffff);

  const add = (geo, mat, name, z = 0, cast = false) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name; m.position.z = z; m.castShadow = cast; m.receiveShadow = true;
    group.add(m);
    return m;
  };

  const winW = D.dateW - 2 * DATE.line, winH = D.dateH - 2 * DATE.line, low = D.dateZ + DATE.clear;
  const top = roundPoly(rectAt(D.dateX, 0, winW, winH), 0.06, 4), foot = roundPoly(rectAt(D.dateX, 0, DATE.lowW, DATE.lowH), 0.12, 4);
  const plate = add(plateGeo(top), lacquer, 'dial plate', D.dialZ);
  add(wallGeo(top, D.dialZ, foot, low), wallBlue, 'date window walls');
  add(rehautGeo(), ring, 'rehaut');

  // --- applied markers and the luminous rectangles: all metal in one mesh, everything that glows in another
  const metal = mesher(), glow = mesher(), list = markers();
  for (const loops of list) {
    const edges = loops.map((l) => outline(expand(l)));
    for (const e of edges) metal.sweep(e, surround(RIM));
    glow.cap(edges, RIM - 0.02, FILL);   // its edge is hidden in the rim's inner slope
    loops.forEach((l, i) => { if ((signedArea(l) > 0) !== (i === 0)) warn('an applied numeral\'s outline runs the wrong way round'); });
  }
  for (let i = 0; i < 12; i++) {
    const a = i * 30 * DEG, s = Math.sin(a), c = Math.cos(a), r = (D.trackR0 + D.trackR1) / 2;
    const pad = outline(rectAt(0, r, RECT.w, RECT.h).map(([x, y]) => [x * c + y * s, -x * s + y * c, 0.05]));
    glow.sweep(pad, [[0, -0.02], [0, RECT.high - 0.02], [0.02, RECT.high]]);
    glow.cap([pad], 0.02, RECT.high);
  }
  add(metal.geometry(), F.applied, 'applied markers', D.dialZ, true);
  add(glow.geometry(), F.lume, 'dial lume', D.dialZ);

  // --- the date, painted again only when the day changes
  const disc = softCanvas(DATE.w * DATE.px, DATE.h * DATE.px), dateMap = canvasTexture(disc.c, M.maxAniso);
  const discMat = F.dateDisc.clone();
  discMat.name = 'date disc'; discMat.map = dateMap;
  const face = new THREE.PlaneGeometry(DATE.w, DATE.h);
  face.translate(D.dateX, 0, 0);
  add(face, discMat, 'date', D.dateZ);
  const numberWidth = (t) => [...t].reduce((s, c) => s + FIGURES[c][0], 0) + (t.length - 1) * FIGURE_GAP;
  let day = 0;
  const show = (d) => {
    day = d;
    const x = disc.x, k = DATE.px, text = String(d);
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.fillStyle = deep(COL.dateDisc); x.fillRect(0, 0, disc.c.width, disc.c.height);
    x.setTransform(k * DATE.cap, 0, 0, -k * DATE.cap, disc.c.width / 2, disc.c.height / 2);
    x.strokeStyle = hex(COL.print); x.lineWidth = FIGURE_STROKE; x.lineJoin = 'miter'; x.lineCap = 'butt';
    x.translate(-numberWidth(text) / 2, -0.5);
    for (const c of text) { x.stroke(new Path2D(FIGURES[c][1])); x.translate(FIGURES[c][0] + FIGURE_GAP, 0); }
    dateMap.needsUpdate = true;
    report.dial.date = d;
  };

  // --- this part's own checks
  /** The ink's extent in a band of the colour canvas, in mm: [x0, x1, y0, y1]. */
  const extent = (x0, y0, x1, y1) => {
    const k = colour.k, w = Math.round((x1 - x0) * k), h = Math.round((y1 - y0) * k);
    const d = colour.x.getImageData(Math.round(size / 2 + x0 * k), Math.round(size / 2 - y1 * k), w, h).data;
    let a = w, b = -1, c = h, e = -1;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (d[(j * w + i) * 4] > 170) { a = Math.min(a, i); b = Math.max(b, i); c = Math.min(c, j); e = Math.max(e, j); }
    return b < 0 ? null : [x0 + a / k, x0 + (b + 1) / k, y1 - (e + 1) / k, y1 - c / k].map((v) => +v.toFixed(2));
  };
  const script = extent(-4.6, 3.9, 4.6, 7.8), roman = extent(-4.6, -6.6, 4.6, -4.9);
  if (!script || !roman) warn('the print did not reach the canvas');
  else {
    if (Math.abs(script[1] - script[0] - 7.9) > 0.2) warn(`the script wordmark is ${(script[1] - script[0]).toFixed(2)} wide, not 7.9`);
    if (Math.abs(roman[1] - roman[0] - 7.65) > 0.2) warn(`GLASHÜTTE I/SA is ${(roman[1] - roman[0]).toFixed(2)} wide, not 7.65`);
  }
  if (colour.ticks !== 48) warn(`${colour.ticks} minute ticks, not 48`);
  if (metal.top - HIGH > 0.001) warn('the applied markers stand higher than markerTop');
  if (!(D.dateZ < low && low < D.dialZ)) warn('the window\'s walls do not stand between the disc and the dial');
  if (numberWidth('28') * DATE.cap > DATE.lowW - 0.3) warn('a two-figure date does not fit the window');
  if (DATE.w < DATE.lowW + 0.4 || DATE.h < DATE.lowH + 0.4) warn('the date disc does not reach past the window');
  const uv = plate.geometry.attributes.uv, pos = plate.geometry.attributes.position;
  let right = 0, up = 0;
  for (let i = 0; i < pos.count; i++) { if (pos.getX(i) > pos.getX(right)) right = i; if (pos.getY(i) > pos.getY(up)) up = i; }
  if (!(uv.getX(right) > 0.9 && uv.getY(up) > 0.9 && map.flipY)) warn('the dial face would show its print mirrored');
  let triangles = 0;
  group.traverse((o) => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  if (triangles > 110000) warn(`${triangles} triangles, over the budget of 110000`);
  report.dial = {
    texture: size, pixelsPerMm: +colour.k.toFixed(0), paintMs: Math.round(painted), triangles, drawCalls: group.children.length,
    script, roman, font: 'none: the lettering is traced or drawn', date: null,
  };

  return {
    group,
    // The date jumps at midnight; nothing here moves by dt.
    tick(now) { const d = now.getDate(); if (d !== day) show(d); },
    dispose() { for (const t of [map, surf, rayMap, dateMap, ringMap, lacquer, wallBlue, discMat, ring]) t.dispose(); },
  };
}
