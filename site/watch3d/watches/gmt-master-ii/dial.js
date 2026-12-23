// Dial: the gloss black plate and its white print, the applied markers and coronet, the date seen in its window,
// and the engraved ring between dial and crystal (the rehaut).
// All print is drawn in millimetres on canvases; everything with height is real geometry.
import * as THREE from '../../vendor/three.module.js';
import { TAU, lathe, bevelPlate, roundPoly, insetPoly, merge, xform } from '../../kit/geo.js';
import { DEG, polar, letters, arcLetters, onCircle } from '../../kit/type.js';
import { D } from './dims.js';
import { coronetShapes, drawCoronet } from './coronet.js';
import { twin } from '../../families/datejust/finish.js';
import { METALS, crownSide } from './models.js';
import { DATE_SEEN, GREEN, dateBevel, dateBevelHole, dateFrame, dateFrameHole, paintTigerIron, tigerIronMaterial, tigerIronSurface } from './stone.js';

// One canvas carries the dial and, outside it, the rehaut's engraving as seen from the front. The rehaut reads the
// canvas GUARD further out than it stands, so the black of the dial and the white of the steel never bleed together.
const HALF = 14.9;
const GUARD = 0.25;
const BLACK_R = D.dialR + 0.1;

// The date as it is SEEN through the lens (the kit's glass does not bend light): a stated trick.
// LOCAL: differs from dims.js (dateX 9.5) because the white window in the front picture is centred at x 9.1.
const DATE = { x: 9.1, w: 4.85, h: 2.9, numeral: 2.3, stretch: 0.88, drop: 0.3, lip: 0.03, lipDrop: 0.03, round: 0.16 };
// Near white, as the markers are in daylight; the kit's lume is cream. hands.js uses the same.
const LUME = 0xd4d6d2;

const MARKER = {
  top: D.markerTop - D.dialZ,   // the lume's top, above the dial
  metal: D.markerTop - D.dialZ - 0.03,
  dotR: 1.2, dotAt: 10.3, dotLume: 1.03,
  bar: { half: 0.75, r0: 8.2, r1: 12.3, rim: 0.16 },
  tri: { half: 1.58, top: 11.1, apex: 7.35, rim: 0.22 },
};

// ---------------------------------------------------------------------------------------------
// the serif wordmark: five letters drawn as outlines, 1 tall, thick stems, thin arms and slab serifs.
// Each takes its stem thickness `t`: 0.25 for the printed wordmark, less for the rehaut's engraving.

const S = 0.085;          // slab serifs and thin strokes
const X0 = 0.17;          // where a stem's left edge stands, leaving room for its serif
const box = (x, x0, y0, x1, y1) => { x.beginPath(); x.rect(x0, y0, x1 - x0, y1 - y0); x.fill(); };
const poly = (x, pts) => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.fill(); };
/** The small curve that eases a stem into its serif, in the corner (cx, cy) opening towards (sx, sy). */
function bracket(x, cx, cy, sx, sy, r = 0.07) {
  x.beginPath();
  x.moveTo(cx - sx * 0.01, cy - sy * 0.01); x.lineTo(cx + sx * r, cy - sy * 0.01);
  x.quadraticCurveTo(cx, cy, cx - sx * 0.01, cy + sy * r);
  x.closePath(); x.fill();
}
function stem(x, t) {
  box(x, X0, 0, X0 + t, 1);
  bracket(x, X0, S, -1, 1); bracket(x, X0 + t, S, 1, 1); bracket(x, X0, 1 - S, -1, -1);
}
/** An arm ending in an upright serif `rise` tall: along the foot (dir 1) or the head (dir -1) of the letter. */
function arm(x, x1, rise, dir) {
  const y = dir > 0 ? 0 : 1;
  x.beginPath();
  x.moveTo(0, y); x.lineTo(x1, y); x.lineTo(x1, y + dir * rise); x.lineTo(x1 - 0.07, y + dir * rise);
  x.bezierCurveTo(x1 - 0.085, y + dir * rise * 0.5, x1 - 0.15, y + dir * S, x1 - 0.27, y + dir * S);
  x.lineTo(0, y + dir * S);
  x.closePath(); x.fill();
}
const GLYPH = {
  R: { w: 1.36, draw(x, t) {
    const i = X0 + t - 0.02, c = 1.17 - t - 0.01;   // the bowl's inside starts at i and turns at c
    stem(x, t);
    box(x, 0, 0, X0 + t + 0.18, S); box(x, 0, 1 - S, 0.5, 1);
    x.beginPath();
    x.moveTo(i, 1); x.lineTo(0.76, 1);
    x.bezierCurveTo(1.02, 1, 1.17, 0.9, 1.17, 0.735); x.bezierCurveTo(1.17, 0.57, 1.02, 0.47, 0.76, 0.47);
    x.lineTo(i, 0.47); x.closePath();
    x.moveTo(i, 1 - S); x.lineTo(c - 0.19, 1 - S);
    x.bezierCurveTo(c - 0.05, 1 - S, c, 0.84, c, 0.735); x.bezierCurveTo(c, 0.63, c - 0.05, 0.47 + S, c - 0.19, 0.47 + S);
    x.lineTo(i, 0.47 + S); x.closePath();
    x.fill('evenodd');
    x.beginPath();        // the leg, curving down to a foot that runs out to the right
    x.moveTo(0.58, 0.53); x.lineTo(0.8, 0.53);
    x.bezierCurveTo(1.0, 0.48, 1.09, 0.36, 1.12, 0.2); x.bezierCurveTo(1.135, 0.115, 1.19, S, 1.36, S);
    x.lineTo(1.36, 0); x.lineTo(1.05, 0);
    x.bezierCurveTo(0.93, 0, 1.13 - t, 0.06, 1.115 - t, 0.17); x.bezierCurveTo(1.09 - t, 0.34, 0.76, 0.44, 0.58, 0.47);
    x.closePath(); x.fill();
  } },
  O: { w: 1.38, draw(x, t) {
    x.beginPath();
    x.ellipse(0.69, 0.5, 0.69, 0.515, 0, 0, TAU);
    x.moveTo(0.68 - t + 0.69, 0.5); x.ellipse(0.69, 0.5, 0.68 - t, 0.515 - S, 0, 0, TAU);
    x.fill('evenodd');
  } },
  L: { w: 1.18, draw(x, t) {
    stem(x, t);
    box(x, 0, 1 - S, X0 + t + 0.18, 1); bracket(x, X0 + t, 1 - S, 1, -1);
    arm(x, 1.18, 0.4, 1);
  } },
  E: { w: 1.2, draw(x, t) {
    stem(x, t);
    arm(x, 1.12, 0.34, -1); arm(x, 1.2, 0.38, 1);
    box(x, X0 + t - 0.02, 0.47, 0.8, 0.47 + S); box(x, 0.73, 0.35, 0.815, 0.675);
  } },
  X: { w: 1.38, draw(x, t) {
    const d = t + 0.05;
    poly(x, [[0.22, 1], [0.22 + d, 1], [0.9 + d, 0], [0.9, 0]]);
    poly(x, [[0.2, 0], [0.3, 0], [1.16, 1], [1.06, 1]]);
    box(x, 0.05, 1 - S, 0.39 + d, 1); box(x, 0.86, 1 - S, 1.34, 1); box(x, 0.02, 0, 0.5, S); box(x, 0.72, 0, 1.08 + d, S);
  } },
};
const PRINT_STEM = 0.25, ENGRAVE_STEM = 0.16;

/** The wordmark `h` tall and `width` wide in all, centred on (cx, cy). Uses fillStyle. */
function wordmark(x, cx, cy, h, width) {
  const word = [...'ROLEX'].map(ch => GLYPH[ch]);
  const gap = (width / h - word.reduce((s, g) => s + g.w, 0)) / (word.length - 1);
  x.save();
  x.translate(cx - width / 2, cy - h / 2); x.scale(h, h);
  for (const g of word) { g.draw(x, PRINT_STEM); x.translate(g.w + gap, 0); }
  x.restore();
}

// ---------------------------------------------------------------------------------------------
// drawing helpers (millimetres, +Y up, angles clockwise from 12)

function tick(x, deg, r0, r1, w) {
  const a = polar(r0, deg), b = polar(r1, deg);
  x.lineWidth = w; x.lineCap = 'butt';
  x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke();
}
function disc(x, r, fill) { x.fillStyle = fill; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); }

/** A line of Jost capitals `width` wide, centred on (cx, y). Letters too wide for it are narrowed, never overlapped. */
function line(x, str, cx, y, cap, width, weight = 500) {
  x.font = `${weight} ${(cap / 0.7) * 100}px Jost`;
  const natural = [...str].reduce((s, ch) => s + x.measureText(ch).width / 100, 0);
  const squeeze = Math.min(1, (width * 0.94) / natural);
  x.save();
  x.translate(cx, y); x.scale(squeeze, 1);
  letters(x, str, cap, { weight, fit: width / squeeze });
  x.restore();
}

const SWISS_R = 13.03, SWISS_CAP = 0.29;
const ENGRAVE_R = (D.dialR + D.rehautR) / 2 + GUARD;

/**
 * Paint the dial and the rehaut's engraving. `pal` supplies the paints, so the same drawing gives the colour
 * texture and, with another palette, the surface texture (print can then never drift from its finish).
 * pal.master: another paint for GMT-MASTER II. pal.crest: the coronet is printed, not applied. pal.stone(x): paints a stone instead of lacquer.
 */
function paintDial(x, pal) {
  x.fillStyle = pal.steel; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  if (pal.stone) pal.stone(x); else disc(x, BLACK_R, pal.lacquer);

  // minute track: 60 marks, bolder at the hours; those beside SWISS MADE stop short, and 30 gives way to the coronet
  x.strokeStyle = pal.print;
  for (let i = 0; i < 60; i++) {
    if (i === 30) continue;
    const short = Math.abs(i - 30) <= 2;
    tick(x, i * 6, D.trackR0, short ? SWISS_R - SWISS_CAP / 2 - 0.07 : D.trackR1, i % 5 === 0 ? 0.19 : 0.09);
  }

  x.fillStyle = pal.print;
  wordmark(x, 0, 3.7, 0.9, 6.6);
  line(x, 'OYSTER PERPETUAL DATE', 0, 2.55, 0.55, 8.6);
  if (pal.crest) drawCoronet(x, 0, 5.6, 1.75);
  // GMT-MASTER II, 6.9 wide in all: the numeral is two stems between a head and a foot bar
  if (pal.master) x.fillStyle = pal.master;
  line(x, 'GMT-MASTER', -0.52, -4.6, 0.62, 5.86);
  box(x, 2.8, -4.6 - 0.31, 3.45, -4.6 - 0.31 + 0.075); box(x, 2.8, -4.6 + 0.31 - 0.075, 3.45, -4.6 + 0.31);
  box(x, 2.93, -4.6 - 0.31, 3.04, -4.6 + 0.31); box(x, 3.21, -4.6 - 0.31, 3.32, -4.6 + 0.31);
  if (pal.master) x.fillStyle = pal.print;
  line(x, 'SUPERLATIVE CHRONOMETER', 0, -5.65, 0.5, 8.6);
  line(x, 'OFFICIALLY CERTIFIED', 0, -6.45, 0.5, 6.5);
  arcLetters(x, 'SWISS', SWISS_R, 187.4, SWISS_CAP, { weight: 500, inward: true, fit: 1.72 });
  arcLetters(x, 'MADE', SWISS_R, 172.7, SWISS_CAP, { weight: 500, inward: true, fit: 1.78 });
  drawCoronet(x, 0, -SWISS_R + 0.02, 0.56);

  // rehaut: one letter over each minute mark, tops outward, reading clockwise; a coronet at 12; the gap at 6 is
  // where the real ring carries a serial, and stays plain. On the right X stands at the hours, on the left R.
  x.fillStyle = pal.engrave;
  onCircle(x, ENGRAVE_R, 0, () => { x.scale(1.05, 0.86); drawCoronet(x, 0, 0, 1); });
  for (let i = 1; i < 60; i++) {
    if (i > 25 && i < 35) continue;
    const g = GLYPH['ROLEX'[i <= 25 ? (i - 1) % 5 : i % 5]];
    onCircle(x, ENGRAVE_R, i * 6, () => { x.scale(0.84, 0.68); x.translate(-g.w / 2, -0.5); g.draw(x, ENGRAVE_STEM); });
  }
}

const COLOUR = { lacquer: '#040405', print: '#f3f3ee', steel: '#ffffff', engrave: '#7c7e83' };
// GMT-MASTER II in the colour of the 24-hour hand: green with the grey bezel in steel, in the gold's colour on the two-tone and gold
// watches with a black dial. [R] Rolex's bare dials.
const MASTER = { 'steel grnr': '#0f7a3d', everose: '#e5b39c', yellow: '#dcbd79' };
function paletteOf(model) {
  const master = model.dial !== 'black' ? null : model.material === 'steel' ? MASTER[`steel ${model.bezel}`] : MASTER[METALS[model.material].gold];
  // Rolex prints the coronet. The first version built has it applied in metal, and stays as it was built.
  return { ...COLOUR, ...(model.dial === 'green' && { lacquer: GREEN.lacquer }), master: master || null, crest: model.bezel !== 'blro' };
}
// Red is height (the engraving is sunk), green is roughness.
const SURFACE = { lacquer: 'rgb(255,20,0)', print: 'rgb(255,140,0)', steel: 'rgb(255,14,0)', engrave: 'rgb(0,135,0)' };

/**
 * The kit's mmCanvas, but drawn in software. On the graphics card a 4096 canvas came out wholly blank after one
 * large even-odd fill with curves (the O of the wordmark), with no message; a software canvas cannot fail that way.
 */
function softCanvas(size, half) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d', { willReadFrequently: true });
  const k = size / (2 * half);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  return { c, x, k };
}

function canvasTexture(canvas, { srgb = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  return t;
}

/**
 * A STATED TRICK, for the rehaut alone: what it mirrors. The real ring stands inside the watch and mirrors the lit
 * dial, the crystal and its own far wall, so it reads bright from every side; the studio's map knows only a dark room
 * and a few lamps, and left it grey or black. This is a pale tent in front of the dial (+Z), with a brighter patch
 * up and to the left, where the key lamp is, some dim patches and a few hard edges, so the polish has something to show.
 */
function tentMap(renderer) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#3c3e42'; x.fillRect(0, 0, 512, 256);
  const glow = (cx, cy, r0, r1, rgb, a = 1) => {
    const g = x.createRadialGradient(cx, cy, r0, cx, cy, r1);
    g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
    x.fillStyle = g; x.fillRect(0, 0, 512, 256);
  };
  glow(384, 128, 60, 150, '226,228,231');     // +Z is at three quarters of the way along, on the horizon
  glow(440, 78, 8, 52, '255,255,255');
  glow(322, 142, 4, 40, '70,74,80', 0.8);
  glow(404, 186, 4, 36, '84,88,94', 0.7);
  glow(372, 84, 2, 26, '96,100,106', 0.5);
  // hard edges, as the studio's lamps have: a mirror shows them crisp, and that is what says "polished"
  x.fillStyle = '#ffffff'; x.fillRect(346, 60, 64, 16);
  x.fillStyle = 'rgba(58,62,68,0.85)'; x.fillRect(352, 96, 7, 84); x.fillRect(428, 110, 5, 70);
  const flat = new THREE.CanvasTexture(c);
  flat.mapping = THREE.EquirectangularReflectionMapping;
  flat.colorSpace = THREE.SRGBColorSpace;
  // Blurred for every roughness here and now, at build time. Left to the renderer, that work runs inside the first
  // frame and the frame's triangle count (the report's) comes out short.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromEquirectangular(flat);
  pmrem.dispose(); flat.dispose();
  target.texture.addEventListener('dispose', () => target.dispose());   // the stage frees the texture; this frees the rest
  return target.texture;
}

/** Texture coordinates on the dial canvas for geometry in plan, read `push` further from the centre than it stands. */
function dialUV(g, push = 0) {
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), py = p.getY(i), r = Math.hypot(px, py) || 1, k = (r + push) / r;
    uv[i * 2] = 0.5 + px * k / (2 * HALF);
    uv[i * 2 + 1] = 0.5 + py * k / (2 * HALF);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

// ---------------------------------------------------------------------------------------------
// date

const rectAt = (cx, cy, w, h) => [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]];

/** A strip of flat faces between two outlines of the same count, facing into the opening. */
function collar(a, za, b, zb) {
  const P = [], n = a.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    P.push(a[i][0], a[i][1], za, a[j][0], a[j][1], za, b[i][0], b[i][1], zb);
    P.push(a[j][0], a[j][1], za, b[j][0], b[j][1], zb, b[i][0], b[i][1], zb);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  return g;
}

/** seen: the opening { x, w, h }, as it is seen through the lens. */
function dateWindow(aniso, seen) {
  const g = new THREE.Group();
  g.name = 'date';
  const pad = 0.3, w = seen.w + 2 * pad, h = seen.h + 2 * pad;
  const c = document.createElement('canvas');
  c.width = 512; c.height = Math.round(512 * h / w);
  const x = c.getContext('2d', { willReadFrequently: true }), k = c.width / w;
  const map = canvasTexture(c, { aniso });
  const draw = (day) => {
    x.setTransform(k, 0, 0, -k, c.width / 2, c.height / 2);
    x.fillStyle = '#f2f1ec'; x.fillRect(-w / 2, -h / 2, w, h);
    // the dial's thickness shades the disc along the window's edges, most under the top and left (the key lamp's side)
    const shade = (x0, y0, x1, y1, a) => {
      const gr = x.createLinearGradient(x0, y0, x1, y1);
      gr.addColorStop(0, `rgba(20,22,28,${a})`); gr.addColorStop(1, 'rgba(20,22,28,0)');
      x.fillStyle = gr; x.fillRect(-w / 2, -h / 2, w, h);
    };
    shade(0, seen.h / 2 + 0.05, 0, seen.h / 2 - 0.4, 0.3);
    shade(-seen.w / 2 - 0.05, 0, -seen.w / 2 + 0.3, 0, 0.16);
    // bold round black figures: Jost, semi-bold, a little narrowed to the real ones' width
    x.fillStyle = '#0b0c0e';
    x.save();
    x.scale(DATE.stretch, 1);
    letters(x, String(day), DATE.numeral, { weight: 600 });
    x.restore();
    map.needsUpdate = true;
  };
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0 }));
  disc.name = 'date disc';
  disc.position.set(seen.x, 0, D.dialZ - DATE.drop);
  disc.receiveShadow = true;
  g.add(disc);
  return { group: g, draw };
}

// ---------------------------------------------------------------------------------------------
// applied furniture

/** A round marker: a turned surround with a rounded shoulder, and its lume, slightly domed. */
function dotMarker() {
  const { dotR: R, dotLume: L, metal: H, top: T } = MARKER;
  const metal = lathe([
    [[R, -0.05], [R, H - 0.09]],
    [[R, H - 0.09], [R - 0.012, H - 0.045], [R - 0.045, H - 0.014], [R - 0.1, H]],
    [[R - 0.1, H], [L - 0.06, H]],
  ], { segs: 56 });
  const lume = lathe([
    [[L, H - 0.02], [L, T - 0.022]],
    [[L, T - 0.022], [L - 0.025, T - 0.008], [L - 0.1, T - 0.002], [0, T]],
  ], { segs: 56 });
  return { metal, lume };
}

/** side: the bar that is not at 6 stands across from the date. applied: the coronet is one of them, in metal. */
function furniture(M, side, applied) {
  const metal = [], lume = [];
  const { metal: H, top: T } = MARKER;
  const plate = (outline, rim, round) => {
    metal.push(bevelPlate(roundPoly(outline, round, 5), -0.05, H, 0.07, { drop: 0.055 }));
    return bevelPlate(roundPoly(insetPoly(outline, rim), round * 0.6, 4), H - 0.02, T, 0.02, { drop: 0.012 });
  };
  const flat = (g) => (g.index ? g.toNonIndexed() : g);
  // triangle at 12, its point towards the centre
  const t = MARKER.tri;
  // (rounding the point shortens it, so the outline is drawn that much longer)
  const sharp = 0.12 * (Math.hypot(t.half, t.top - t.apex) / t.half - 1);
  lume.push(plate([[-t.half, t.top], [0, t.apex - sharp], [t.half, t.top]], t.rim, 0.12));
  // bars at 6 and at 9, or at 3 where the date is at 9
  const b = MARKER.bar;
  for (const hour of [6, side > 0 ? 9 : 3]) {
    const before = metal.length;
    const l = plate([[-b.half, b.r0], [b.half, b.r0], [b.half, b.r1], [-b.half, b.r1]], b.rim, 0.12);
    lume.push(xform(l, { rz: -hour * 30 * DEG }));
    xform(metal[before], { rz: -hour * 30 * DEG });
  }
  // dots at the other hours; nothing where the date is
  for (const hour of [1, 2, 4, 5, 7, 8, 10, 11]) {
    const d = dotMarker(), at = polar(MARKER.dotAt, hour * 30);
    metal.push(flat(xform(d.metal, { t: [at[0], at[1], 0] })));
    lume.push(flat(xform(d.lume, { t: [at[0], at[1], 0] })));
  }
  // the coronet above the wordmark, applied metal
  if (applied) for (const shape of coronetShapes(1.75, 0, 5.6, 18)) metal.push(bevelPlate(shape, -0.02, 0.2, 0.018, { drop: 0.03 }));

  const g = new THREE.Group();
  g.name = 'applied markers';
  g.position.z = D.dialZ;
  const white = M.lume.clone();
  white.color.set(LUME);
  const a = new THREE.Mesh(merge(metal), M.rhodium), l = new THREE.Mesh(merge(lume), white);
  a.name = applied ? 'marker surrounds and coronet' : 'marker surrounds'; l.name = 'marker lume';
  a.castShadow = true; a.receiveShadow = true; l.receiveShadow = true;
  g.add(a, l);
  return g;
}

// ---------------------------------------------------------------------------------------------

/** The case's metal (M) is the rehaut's; the markers are in the second one (G), white gold on a steel watch. */
export function buildDial({ M, G = M, renderer, report, model }) {
  const side = crownSide(model), pal = paletteOf(model);
  const group = new THREE.Group();
  group.name = 'dial';
  const size = Math.min(4096, renderer.capabilities.maxTextureSize);
  const aniso = M.maxAniso;
  if (document.fonts && !document.fonts.check('500 40px Jost')) report.warnings.push('dial: Jost is not loaded, the lettering fell back to another face');

  const colour = softCanvas(size, HALF);
  const slab = METALS[model.material].gold, stone = model.dial === 'tiger';   // each gold has its own slab of tiger iron
  paintDial(colour.x, stone ? { ...pal, stone: (x) => paintTigerIron(x, BLACK_R, slab) } : pal);
  const surface = softCanvas(size / 2, HALF);
  paintDial(surface.x, { ...SURFACE, crest: pal.crest, ...(stone && { stone: (x) => tigerIronSurface(x, BLACK_R, slab) }) });
  const map = canvasTexture(colour.c, { aniso });
  const probe = colour.x.getImageData(size / 2, Math.round(size / 2 - 3.7 * colour.k), Math.round(3.3 * colour.k), 1).data;
  let lit = 0;
  for (let i = 0; i < probe.length; i += 4) lit = Math.max(lit, probe[i]);
  if (lit < 200) report.warnings.push('dial: the print did not reach the canvas (the wordmark reads black)');
  const surf = canvasTexture(surface.c, { srgb: false, aniso });

  // plate: gloss lacquer or stone, cut away for the date, whose window has a gold frame on the stone and a broad bevel on the green
  const green = model.dial === 'green', seen = stone ? DATE_SEEN.gold : green ? DATE_SEEN.green : { x: side * DATE.x, w: DATE.w, h: DATE.h };
  const outer = stone ? dateFrameHole(seen) : green ? dateBevelHole(seen) : roundPoly(rectAt(seen.x, 0, seen.w + 2 * DATE.lip, seen.h + 2 * DATE.lip), DATE.round + DATE.lip, 5);
  const shape = new THREE.Shape();
  shape.absarc(0, 0, D.dialR + 0.15, 0, TAU, false);
  const hole = new THREE.Path();
  outer.forEach((p, i) => (i ? hole.lineTo(p[0], p[1]) : hole.moveTo(p[0], p[1])));
  hole.closePath();
  shape.holes.push(hole);
  // Two figures set on purpose, not real lacquer's. Face on it mirrors under 2% of the room (0.15 of what an index of
  // 2.0 gives) and reads black, where the true 4% read slate grey. At a glancing angle it stops at 15%, not a full
  // mirror: under a flat crystal the studio's overhead bank otherwise whites the whole dial out from 60 degrees down.
  const lacquer = stone ? tigerIronMaterial(map, surf) : new THREE.MeshPhysicalMaterial({ map, roughnessMap: surf, roughness: 1, metalness: 0, ior: 2.0, specularIntensity: 0.15 });
  if (!stone) lacquer.name = green ? 'green ceramic and print' : 'black lacquer and print';
  const plate = new THREE.Mesh(dialUV(new THREE.ShapeGeometry(shape, 200)), lacquer);
  plate.name = 'dial plate';
  plate.position.z = D.dialZ;
  plate.receiveShadow = true;
  group.add(plate);

  // date: a bevelled opening, its walls, and the white disc below
  if (stone || green) {
    const metal = stone ? G.polished : new THREE.MeshPhysicalMaterial({ color: GREEN.bevel, roughness: 0.18, metalness: 0 });
    if (green) metal.name = 'date window bevel, green';
    const rim = new THREE.Mesh(stone ? dateFrame(seen) : dateBevel(seen), metal);
    rim.name = stone ? 'date window frame' : 'date window bevel and walls';
    rim.position.z = D.dialZ;
    rim.receiveShadow = true;
    group.add(rim);
  } else {
    const inner = roundPoly(rectAt(seen.x, 0, seen.w, seen.h), DATE.round, 5);
    const edge = new THREE.MeshPhysicalMaterial({ color: 0x050506, roughness: 0.2, metalness: 0 });
    edge.name = 'date window edge';
    const lip = new THREE.Mesh(merge([
      collar(outer, D.dialZ + 0.001, inner, D.dialZ - DATE.lipDrop),
      collar(inner, D.dialZ - DATE.lipDrop, inner, D.dialZ - DATE.drop - 0.02),
    ]), edge);
    lip.name = 'date window bevel and walls';
    lip.receiveShadow = true;
    group.add(lip);
  }
  const date = dateWindow(aniso, seen);
  group.add(date.group);

  // rehaut: a bright polished cone, a touch bowed so its reflection turns across the width, engraved all round
  const steel = twin(M.polished);
  steel.name = 'rehaut';
  steel.map = map; steel.roughnessMap = surf; steel.roughness = 1; steel.bumpMap = surf; steel.bumpScale = 0.05;
  const tent = tentMap(renderer);
  steel.envMap = tent; steel.envMapIntensity = 1.25;
  const r1 = D.rehautR, z1 = D.rehautZ, r0 = D.dialR, z0 = D.dialZ + 0.02;
  const len = Math.hypot(r1 - r0, z1 - z0), nr = -(z1 - z0) / len, nz = (r1 - r0) / len;
  const cone = [];
  for (let i = 0; i <= 10; i++) {
    const u = i / 10, bow = 0.03 * 4 * u * (1 - u);
    cone.push([r1 + (r0 - r1) * u + nr * bow, z1 + (z0 - z1) * u + nz * bow]);
  }
  // listed from the top outer edge down to the dial, so it faces inward and up
  const ring = lathe([[[r1 + 0.1, z1], [r1 + 0.03, z1], [r1, z1]], cone], { segs: 240 });
  // A STATED TRICK: the kit's metal mirrors only the room. The real ring, seen from the front, mirrors the gloss dial
  // and by it the light above, and reads bright (P2, P5). So its shading normals are leaned back from the true
  // 51 degrees to between 25 (at the dial) and 10 (at the top), and it mirrors the wall and lamps in front instead.
  // And it mirrors a light tent of its own (tentMap), not the dark room: see there.
  {
    const p = ring.attributes.position, n = ring.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      if (n.getZ(i) > 0.99) continue;   // the flat lip at the top
      const px = p.getX(i), py = p.getY(i), r = Math.hypot(px, py);
      const u = Math.min(1, Math.max(0, (p.getZ(i) - z0) / (z1 - z0))), lean = (25 - 15 * u) * DEG;
      n.setXYZ(i, -px / r * Math.sin(lean), -py / r * Math.sin(lean), Math.cos(lean));
    }
  }
  const rehaut = new THREE.Mesh(dialUV(ring, GUARD), steel);
  rehaut.name = 'rehaut';
  rehaut.receiveShadow = true;
  group.add(rehaut);

  group.add(furniture(G, side, !pal.crest));

  const pxPerMm = size / (2 * HALF);
  if (0.5 * pxPerMm < 20) report.warnings.push(`dial: 0.5 mm capitals get only ${(0.5 * pxPerMm).toFixed(0)} pixels`);
  report.dial = { texture: size, pixelsPerMm: +pxPerMm.toFixed(1), smallCapsPixels: +(0.5 * pxPerMm).toFixed(0), date: null, dateSeenAt: seen.x };

  let day = 0;
  const tick = (now) => {
    const d = now.getDate();
    if (d !== day) { day = d; date.draw(d); report.dial.date = d; }
  };
  return { group, tick, dispose: () => tent.dispose() };
}
