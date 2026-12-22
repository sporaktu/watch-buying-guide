// Dial: the sunray plate with its rolled edge and printed scale, the slide rule ring climbing round it, three registers
// on two levels, the date below its opening, and the applied markers and wings.
// Print is drawn in millimetres on canvases, after Breitling's front picture of the AB0139241C1A1; everything with
// height is real geometry. The scene's room lights a sunken floor as brightly as the top, so each sheet also carries
// how much of the room its points can see (the red channel of the surface sheet, used as an ambient occlusion map).
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, lathe, flatRing, planarUV, merge, xform, rng, arc } from '../../kit/geo.js';
import { polar, letters, arcLetters, onCircle, mmCanvas } from '../../kit/type.js';
import { D } from './dims.js';
import { figures } from './numerals.js';
import { bars, wings, dialSteel } from './applied.js';

export const INK = {
  blue: '#1b4468', blueEdge: '#133452', blueWall: '#16395a',
  cream: '#efe6d0', creamTrack: '#f3ebd8', creamDeep: '#e6dcc3', creamShade: '#b3a88c',
  ink: '#161a23', print: '#f6f2e8', red: '#c8201c',
};

const HALF = 19.2;        // half-extent of the dial sheets, mm
const CELL = 4.8;         // half-extent of one register on the registers' sheet, mm
const DATE_HALF = 12.8;   // half-extent of the date disc's sheet, mm
const WINDOW = { half: 1.04, y0: -4.15, y1: -1.68 };   // the date opening, from the centre of the 6 o'clock register
const DATE_R = D.subOff - (WINDOW.y0 + WINDOW.y1) / 2;

/** Slide rule position of the number n, in degrees clockwise from 12: one decade a turn, 60 at the top. */
export const slide = (n) => ((360 * Math.log10(n / 60)) % 360 + 360) % 360;

// ---------------------------------------------------------------------------------------------
// drawing helpers (millimetres, +Y up, angles clockwise from 12)

function tick(x, deg, r0, r1, w) {
  const a = polar(r0, deg), b = polar(r1, deg);
  x.lineWidth = w; x.lineCap = 'butt';
  x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke();
}
function disc(x, r, fill) { x.fillStyle = fill; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); }
function circle(x, r, w) { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); }
/** Filled triangle on the radius at `deg`, its point at rApex and its base at rBase. */
function triangle(x, deg, rApex, rBase, half) {
  x.save(); x.rotate(-deg * DEG);
  x.beginPath(); x.moveTo(0, rApex); x.lineTo(-half, rBase); x.lineTo(half, rBase); x.closePath(); x.fill();
  x.restore();
}
function trace(x, pts) { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); }

/**
 * Dim the red channel round a path, darkest on the path and gone `spread` mm from it: what the room loses beside
 * something that stands up. `least` is what is left of it on the path.
 */
function shade(x, spread, least, stroke, steps = 8) {
  x.save();
  x.globalCompositeOperation = 'multiply'; x.lineJoin = 'round';
  const k = Math.round(255 * Math.pow(least, 1 / steps));
  x.strokeStyle = `rgb(${k},255,255)`;
  for (let i = 0; i < steps; i++) { x.lineWidth = 2 * spread * (1 - i / steps); stroke(); }
  x.restore();
}

/** Graduation of both scales, in tenths. draw(angle, kind): 0 numbered, 1 whole, 2 half. */
function graduate(draw) {
  for (let t = 100; t < 1000; t++) {
    const [minor, major] = t < 120 ? [1, 5] : t < 250 ? [2, 10] : t < 600 ? [10, 50] : [10, 50];
    const half = t >= 250 && t < 600 && t % 10 === 5;
    if (t % major === 0) draw(slide(t / 10), 0, t);
    else if (t % minor === 0) draw(slide(t / 10), 1, t);
    else if (half) draw(slide(t / 10), 2, t);
  }
}

const TEENS = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 30, 35, 40, 45, 50, 55];
const RING_NUMERALS = [60, 65, 70, 75, 80, 85, 90, 95, ...TEENS];
const FIXED_NUMERALS = [[70, '7'], [80, '8'], [90, '9'], ...TEENS.map(n => [n, String(n)])];

/**
 * Paint the plate and the rotating ring. `pal` supplies the paints, so the same drawing gives the colour sheet and,
 * with another palette, the surface sheet.
 */
function paintDial(x, pal) {
  x.fillStyle = pal.cream; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);

  // sunray-brushed blue, out to the plate's edge
  disc(x, D.dialR + 0.06, pal.plate(x));
  const rnd = rng(31);
  for (let i = 0; i < 5200; i++) {
    const a = rnd() * 360, da = 0.02 + rnd() * 0.1, u = rnd(), v = rnd(), r0 = rnd() * 6;
    const p = polar(D.dialR, a - da), q = polar(D.dialR, a + da), o = polar(r0, a);
    x.fillStyle = pal.streak(u, v);
    x.beginPath(); x.moveTo(o[0], o[1]); x.lineTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.closePath(); x.fill();
  }

  // quarter-second track inside the white circle, open at the markers and for MPH
  x.strokeStyle = pal.print;
  circle(x, D.fixedR0, 0.12);
  for (let i = 0; i < 240; i++) {
    const a = i * 1.5, top = Math.min(a, 360 - a), near = Math.abs((a + 15) % 30 - 15);
    if (top < 4.2 || near < 2.2) continue;
    const whole = i % 4 === 0 && Math.abs(a - 180) > 17;
    tick(x, a, whole ? 12.8 : 13.3, 13.8, whole ? 0.13 : 0.1);
  }

  // fixed scale, on the blue: graduated along its outer edge
  graduate((a, kind, t) => {
    if (t === 600 || t === 610 || t === 330 || t === 360 || t === 380 || t === 100) return;
    x.strokeStyle = pal.print;
    tick(x, a, [15.18, 15.28, 15.5][kind], D.dialR, kind ? 0.09 : 0.22);
  });
  for (const [n, label] of FIXED_NUMERALS) {
    x.strokeStyle = n === 10 ? pal.red : pal.print;
    onCircle(x, 14.6, slide(n), () => figures(x, label, 0.7, { wide: 1.22, weight: 0.095, gap: 0.12 }));
  }
  x.fillStyle = pal.red;
  for (const n of [61, 10, 33, 36, 38]) triangle(x, slide(n), 15.72, 15.18, 0.23);
  arcLetters(x, 'KM', 14.53, 5.7, 0.62, { weight: 400, fit: 1.3 });
  x.fillStyle = pal.print;
  arcLetters(x, 'NAUT.', 14.6, 264.6, 0.54, { weight: 400, fit: 2.75 });
  arcLetters(x, 'STAT.', 14.6, 286.5, 0.54, { weight: 400, fit: 2.4 });
  // the pointer at 12
  x.beginPath(); x.moveTo(0, 15.8);
  x.quadraticCurveTo(0.09, 14.55, 0.6, 13.82); x.lineTo(-0.6, 13.82); x.quadraticCurveTo(-0.09, 14.55, 0, 15.8);
  x.closePath(); x.fill();

  // rotating scale: graduated along its inner edge
  graduate((a, kind, t) => {
    if (t === 600 || t === 100 || t === 360) return;
    x.strokeStyle = pal.ink;
    tick(x, a, D.ringR0, [16.9, 16.7, 16.5][kind], kind ? 0.095 : 0.24);
  });
  for (const n of RING_NUMERALS) {
    x.strokeStyle = (n === 60 || n === 10) ? pal.red : pal.ink;
    onCircle(x, 17.62, slide(n), () => figures(x, String(n), 0.82, { wide: 1.22, weight: 0.12, gap: 0.12 }));
  }
  x.fillStyle = pal.red;
  for (const n of [60, 10]) triangle(x, slide(n), 16.05, 16.9, 0.32);
  triangle(x, slide(36), 16.05, 16.8, 0.29);

  // dial print
  const wide = (text, cap, y, width, k, weight) => {
    x.save(); x.translate(0, y); x.scale(k, 1); letters(x, text, cap, { weight, fit: width / k }); x.restore();
  };
  x.fillStyle = pal.print;
  arcLetters(x, 'MPH', 13.32, 0, 0.56, { weight: 400, fit: 1.72 });
  wide('BREITLING', 0.78, 5.47, 7.14, 1.16, 500);
  wide('1884', 0.57, 4.42, 1.9, 1.05, 500);
  wide('NAVITIMER', 0.5, -2.17, 5.1, 1.14, 500);
  arcLetters(x, 'SWISS', 12.82, 190.6, 0.36, { weight: 500, inward: true, fit: 2.0 });
  arcLetters(x, 'MADE', 12.82, 169.4, 0.36, { weight: 500, inward: true, fit: 1.8 });
}

const COLOUR = {
  cream: INK.cream, ink: INK.ink, print: INK.print, red: INK.red,
  plate: (x) => {
    const g = x.createRadialGradient(0, 0, 0, 0, 0, D.dialR);
    g.addColorStop(0, INK.blue); g.addColorStop(0.55, INK.blue); g.addColorStop(1, INK.blueEdge);
    return g;
  },
  streak: (u, v) => (u < 0.5 ? `rgba(170,210,255,${0.02 + 0.05 * v})` : `rgba(0,8,30,${0.03 + 0.07 * v})`),
};
// Red is how much of the room a point sees (filled in by occlude), green roughness, blue metalness.
const SURFACE = {
  cream: '#ff8c00', ink: '#ff7a00', print: '#ff8000', red: '#ff7000',
  plate: () => '#ff5ab4',
  streak: (u, v) => (u < 0.5 ? `rgba(255,132,180,${0.1 + 0.2 * v})` : `rgba(255,56,180,${0.1 + 0.2 * v})`),
};

/** What the plate and the ring lose of the room beside everything that stands on them or over them. */
function occlude(x) {
  const ring = (r, spread, least) => shade(x, spread, least, () => { x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); });
  ring(D.dialR + 0.05, 0.4, 0.45);
  ring(D.ringR0, 0.45, 0.45);
  ring(D.ringR1 + 0.1, 0.75, 0.4);
  ring(1.35, 1.5, 0.35);                       // under the hub of the hands
  for (const b of bars.outlines()) shade(x, 0.42, 0.3, () => { trace(x, b); x.stroke(); });
  shade(x, 0.34, 0.35, () => { trace(x, wings.outline()); x.stroke(); });
}

function canvasTexture(canvas, { srgb = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  return t;
}

/** Which way a turned or rayed finish spreads its light: 'round' along the circle, 'out' along the radius. */
function grainMap(way, inside, size = 256) {
  const data = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const a = (i + 0.5) / size * 2 - 1, b = (j + 0.5) / size * 2 - 1, r = Math.hypot(a, b) || 1e-6, k = (j * size + i) * 4;
      const [u, v] = way === 'round' ? [-b / r, a / r] : [a / r, b / r];
      data[k] = Math.round(127.5 + 127.5 * u);
      data[k + 1] = Math.round(127.5 + 127.5 * v);
      data[k + 2] = r < inside ? 255 : 0;
      data[k + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** The turned grooves of a register's middle, as a normal map over one cell. */
function grooveMap(size = 1024) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d', { willReadFrequently: true }), img = x.createImageData(size, size), d = img.data;
  const pitch = 0.115;     // [R] about 26 grooves from the hub to the edge in aBlogtoWatch's macro
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const xm = ((i + 0.5) / size * 2 - 1) * CELL, ym = (1 - (j + 0.5) / size * 2) * CELL;
      const r = Math.hypot(xm, ym) || 1e-6, k = (j * size + i) * 4;
      const slope = 0.62 * Math.sin(TAU * r / pitch);
      const nx = -slope * xm / r, ny = -slope * ym / r, l = Math.hypot(nx, ny, 1);
      d[k] = Math.round(127.5 + 127.5 * nx / l);
      d[k + 1] = Math.round(127.5 + 127.5 * ny / l);
      d[k + 2] = Math.round(127.5 + 127.5 / l);
      d[k + 3] = 255;
    }
  }
  x.putImageData(img, 0, 0);
  return canvasTexture(c, { srgb: false });
}

// ---------------------------------------------------------------------------------------------
// registers: a smooth track sunk below the dial, and a grooved middle sunk below the track

const UPPER = [0, 3.0], LEFT = [-2.12, -1.45], RIGHT = [2.15, -1.45];
const REGISTERS = {
  seconds: { at: [-D.subOff, 0], cell: [0, 0], count: 12, major: 2, labels: [[UPPER, '60'], [RIGHT, '20'], [LEFT, '40']] },
  minutes: { at: [D.subOff, 0], cell: [1, 0], count: 30, major: 5, labels: [[UPPER, '30'], [RIGHT, '10'], [LEFT, '20']] },
  hours: { at: [0, -D.subOff], cell: [0, 1], count: 24, major: 2, labels: [[UPPER, '12'], [[3.08, 0], '3'], [[-3.08, 0], '9']], date: true },
};

function paintRegister(x, spec) {
  x.fillStyle = INK.creamTrack; x.fillRect(-CELL, -CELL, 2 * CELL, 2 * CELL);
  disc(x, D.subInnerR, INK.creamDeep);
  x.strokeStyle = INK.ink;
  for (let i = 0; i < spec.count; i++) {
    const a = i * 360 / spec.count, major = i % spec.major === 0;
    if (spec.date && Math.abs(a - 180) < 16) { tick(x, a, 4.36, 4.6, major ? 0.2 : 0.11); continue; }
    tick(x, a, major ? 3.75 : 4.0, major ? 4.64 : 4.58, major ? 0.19 : 0.1);
  }
  for (const [p, label] of spec.labels) {
    x.save(); x.translate(p[0], p[1]); figures(x, label, 0.88, { wide: 0.92, weight: 0.115, gap: 0.12 }); x.restore();
  }
}

/** Light lost at the foot of the two walls. One cell, the same for all three. */
function paintRegisterShade(x) {
  x.fillStyle = '#ffffff'; x.fillRect(-CELL, -CELL, 2 * CELL, 2 * CELL);
  const within = (r0, r1, fn) => {
    x.save(); x.beginPath(); x.arc(0, 0, r1, 0, TAU); if (r0) x.arc(0, 0, r0, 0, TAU, true); x.clip(); fn(); x.restore();
  };
  const round = (r) => () => { x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); };
  within(D.subInnerR, CELL, () => shade(x, 0.6, 0.28, round(D.subR)));
  within(0, D.subInnerR, () => shade(x, 0.75, 0.25, round(D.subInnerR)));
  within(0, D.subInnerR, () => shade(x, 0.7, 0.5, round(0.4)));
}

const shapeOf = (pts, holes = []) => {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1]))));
  return new THREE.ShapeGeometry(s);
};
const ringOf = (r, n = 144) => Array.from({ length: n }, (_, i) => [r * Math.cos(TAU * i / n), r * Math.sin(TAU * i / n)]);

/** The two floors of a register, about its own centre. The 6 o'clock one is cut for the date. */
function floors(spec) {
  const r = D.subInnerR, { half, y0, y1 } = WINDOW;
  if (!spec.date) return { inner: shapeOf(ringOf(r)), track: shapeOf(ringOf(D.subR), [ringOf(r)]) };
  const meet = -Math.sqrt(r * r - half * half), a = Math.atan2(meet, half);
  const round = arc(0, 0, r, a, a + TAU - 2 * (a + Math.PI / 2), 132);   // from the window's right side round to its left
  return {
    inner: shapeOf([...round, [-half, y1], [half, y1]]),
    track: shapeOf(ringOf(D.subR), [[...round, [-half, y0], [half, y0]]]),
  };
}

/** Walls of the date opening: each stands from the floor it is cut in down to the disc. */
function windowWalls() {
  const { half, y0, y1 } = WINDOW, r = D.subInnerR, meet = -Math.sqrt(r * r - half * half);
  const P = [], z = D.dialZ - D.dateDrop, hi = D.dialZ - D.subDrop, lo = D.dialZ - D.subInnerDrop;
  const wall = (a, b, top) => {
    const A = [a[0], a[1] - D.subOff], B = [b[0], b[1] - D.subOff];
    P.push(...A, top, ...A, z, ...B, z, ...A, top, ...B, z, ...B, top);
  };
  wall([half, y1], [half, meet], lo); wall([half, meet], [half, y0], hi);
  wall([half, y0], [-half, y0], hi);
  wall([-half, y0], [-half, meet], hi); wall([-half, meet], [-half, y1], lo);
  wall([-half, y1], [half, y1], lo);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  return g;
}

function buildRegisters(aniso) {
  const sheet = mmCanvas(2048, 2 * CELL), dim = mmCanvas(512, CELL);
  const at = (cell) => [CELL * (2 * cell[0] - 1), CELL * (1 - 2 * cell[1])];
  const inner = [], track = [], edge = [], step = [];
  for (const spec of Object.values(REGISTERS)) {
    const [u, v] = at(spec.cell), x = sheet.x;
    x.save(); x.translate(u, v);
    x.beginPath(); x.rect(-CELL, -CELL, 2 * CELL, 2 * CELL); x.clip();
    paintRegister(x, spec); x.restore();
    const f = floors(spec);
    const place = (g, z) => xform(planarUV(g, 2 * CELL, -u, -v), { t: [spec.at[0], spec.at[1], z] });
    inner.push(place(f.inner, D.dialZ - D.subInnerDrop));
    track.push(place(f.track, D.dialZ - D.subDrop));
    const R = D.subR, r = D.subInnerR, t = [spec.at[0], spec.at[1], D.dialZ];
    edge.push(xform(lathe([[[R + 0.05, 0], [R, -0.05]], [[R, -0.05], [R - 0.02, -D.subDrop]]], { segs: 144 }), { t }));
    // the step down to the grooves, left open where the date is cut through it
    const open = spec.date ? Math.asin(WINDOW.half / r) : 0;
    step.push(xform(lathe([[[r + 0.03, -D.subDrop], [r - 0.03, -D.subInnerDrop]]], { segs: 132, phi0: -Math.PI / 2 + open, phiLen: TAU - 2 * open }), { t }));
  }
  paintRegisterShade(dim.x);
  const map = canvasTexture(sheet.c, { aniso });
  // the finishes and the shading are the same in every cell, so one cell repeats
  const cell = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return t; };
  const aoMap = cell(canvasTexture(dim.c, { srgb: false, aniso })), grooves = cell(grooveMap());
  grooves.anisotropy = aniso;
  const smooth = new THREE.MeshPhysicalMaterial({ map, aoMap, roughness: 0.5, metalness: 0.0, clearcoat: 0.12, clearcoatRoughness: 0.3 });
  const turned = new THREE.MeshPhysicalMaterial({
    map, aoMap, normalMap: grooves, normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.4, metalness: 0.35, anisotropy: 0.75, anisotropyMap: cell(grainMap('out', 2)),
  });
  const wall = new THREE.MeshPhysicalMaterial({ color: INK.blueWall, metalness: 0.75, roughness: 0.24 });
  const pale = new THREE.MeshStandardMaterial({ color: INK.creamShade, roughness: 0.6, metalness: 0 });
  const part = (list, mat, name, cast = false) => {
    const m = new THREE.Mesh(merge(list), mat);
    m.name = name; m.receiveShadow = true; m.castShadow = cast;
    return m;
  };
  smooth.shadowSide = THREE.DoubleSide;     // the track's edge throws its shadow on the grooves
  return [
    part(inner, turned, 'register floors'), part(track, smooth, 'register tracks', true),
    part(edge, wall, 'register edges'), part(step, pale, 'register steps'),
    part([windowWalls()], pale, 'date window walls'),
  ];
}

// ---------------------------------------------------------------------------------------------
// date

function dateRing(aniso) {
  const { c, x } = mmCanvas(2048, DATE_HALF);
  x.fillStyle = INK.creamTrack; x.fillRect(-DATE_HALF, -DATE_HALF, 2 * DATE_HALF, 2 * DATE_HALF);
  x.strokeStyle = INK.ink;
  for (let i = 1; i <= 31; i++) {
    onCircle(x, DATE_R, 180 + (i - 1) * 360 / 31, () => figures(x, String(i), 1.72, { wide: 0.5, weight: 0.2, gap: 0.14 }), true);
  }
  const ring = planarUV(flatRing(DATE_R - 1.6, DATE_R + 1.6, 0, { segs: 124 }), DATE_HALF);
  const mesh = new THREE.Mesh(ring, new THREE.MeshStandardMaterial({ map: canvasTexture(c, { aniso }), roughness: 0.6, metalness: 0 }));
  mesh.name = 'date ring';
  mesh.receiveShadow = true;
  mesh.position.z = D.dialZ - D.dateDrop;
  return mesh;
}

/** The light the opening's own walls keep off the disc: it stays still while the disc turns. */
function dateShade() {
  const w = WINDOW.half, h = (WINDOW.y1 - WINDOW.y0) / 2, size = 128;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d', { willReadFrequently: true }), img = x.createImageData(size, size);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const px = (i + 0.5) / size * 2 * w, py = (j + 0.5) / size * 2 * h;
      const near = (d, reach) => Math.pow(Math.max(0, 1 - d / reach), 1.6);
      const open = (1 - 0.6 * near(py, 0.85)) * (1 - 0.34 * near(px, 0.6)) * (1 - 0.34 * near(2 * w - px, 0.6)) * (1 - 0.2 * near(2 * h - py, 0.5));
      img.data[(j * size + i) * 4 + 3] = Math.round(255 * (1 - open));
    }
  }
  x.putImageData(img, 0, 0);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * w, 2 * h),
    new THREE.MeshBasicMaterial({ map: canvasTexture(c), transparent: true, depthWrite: false }));
  m.name = 'date window shade';
  m.position.set(0, -D.subOff + (WINDOW.y0 + WINDOW.y1) / 2, D.dialZ - D.dateDrop + 0.03);
  return m;
}

// ---------------------------------------------------------------------------------------------

export function buildDial({ M, renderer, report }) {
  const group = new THREE.Group();
  group.name = 'dial';
  const size = Math.min(4096, renderer.capabilities.maxTextureSize);
  const aniso = M.maxAniso;
  const add = (geo, mat, name, { cast = false } = {}) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name; m.receiveShadow = true; m.castShadow = cast;
    group.add(m);
    return m;
  };

  const colour = mmCanvas(size, HALF);
  paintDial(colour.x, COLOUR);
  const surface = mmCanvas(size / 2, HALF);
  paintDial(surface.x, SURFACE);
  occlude(surface.x);
  const map = canvasTexture(colour.c, { aniso });
  const orm = canvasTexture(surface.c, { srgb: false, aniso });

  // plate, pierced for the registers, its edge rolled over into the gap
  const roll = 0.24, flat = D.dialR - roll;
  const holes = Object.values(REGISTERS).map(s => ringOf(D.subR + 0.05).map(p => [p[0] + s.at[0], p[1] + s.at[1]]));
  const rim = lathe([[[D.dialR, -0.42], ...arc(flat, -roll, roll, 0, Math.PI / 2, 8)]], { segs: 288 });
  const plateGeo = merge([shapeOf(ringOf(flat, 288), holes), rim].map(g => planarUV(g.index ? g.toNonIndexed() : g, HALF)));
  const plateMat = new THREE.MeshPhysicalMaterial({
    map, aoMap: orm, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1,
    anisotropy: 0.8, anisotropyMap: grainMap('round', 2),
    clearcoat: 0.25, clearcoatRoughness: 0.12,
  });
  plateMat.shadowSide = THREE.DoubleSide;    // so the plate shades the registers cut in it
  xform(plateGeo, { t: [0, 0, D.dialZ] });
  add(plateGeo, plateMat, 'dial plate', { cast: true });

  // the slide rule ring, turning with the bezel: a shallow bowl climbing from the dark gap to the glass
  const climb = [];
  for (let i = 0; i <= 10; i++) {
    const u = 1 - i / 10;
    climb.push([D.ringR0 + (D.ringR1 - D.ringR0) * u, D.ringZ0 + (D.ringZ1 - D.ringZ0) * Math.pow(u, 1.15)]);
  }
  // Little sheen: at 4 o'clock the ring climbs toward the main lamp, and at full strength its shine turned the black
  // figures from 13 to 17 grey.
  const ringMat = new THREE.MeshPhysicalMaterial({ map, aoMap: orm, roughness: 0.55, metalness: 0, specularIntensity: 0.25 });
  ringMat.shadowSide = THREE.DoubleSide;
  add(planarUV(lathe([climb], { segs: 288 }), HALF), ringMat, 'rotating scale', { cast: true });
  add(merge([
    lathe([[[D.ringR0, D.ringZ0], [D.ringR0, D.dialZ - 0.5]]], { segs: 200 }),
    flatRing(D.dialR - 0.3, D.ringR0 + 0.2, D.dialZ - 0.4, { segs: 200 }),
  ]), M.dark, 'gap round the dial');

  for (const m of buildRegisters(aniso)) group.add(m);
  const date = dateRing(aniso);
  group.add(date, dateShade());

  // applied parts
  const applied = new THREE.Group();
  applied.name = 'applied markers';
  applied.position.z = D.dialZ;
  const up = (geo, mat, name) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name; m.castShadow = true; m.receiveShadow = true;
    applied.add(m);
  };
  const logo = wings.build(), furniture = bars.build();
  up(merge([furniture.metal, logo.sides]), dialSteel(M), 'markers and wings');
  const face = M.rhodium.clone();
  face.roughness = 0.24;           // the wings' faces are satin, their edges polished
  face.userData = { ...face.userData, sparkle: { room: 'soft', strength: 1 } };
  up(logo.face, face, 'wings\' faces');
  up(furniture.lume, M.lume, 'marker lume');
  group.add(applied);

  report.dial = { texture: size, registers: Object.keys(REGISTERS), scaleTop: slide(60), tenAt: +slide(10).toFixed(2) };

  const tick = (now) => { date.rotation.z = (now.getDate() - 1) * TAU / 31; };
  return { group, tick, centres: Object.fromEntries(Object.entries(REGISTERS).map(([k, s]) => [k, s.at])) };
}
