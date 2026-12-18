// Farer Resolute III: the dial plate and everything printed on it. A flat disc of gloss white lacquer with the print
// in black: Farer's arrow, FARER, UNIVERSAL, the minute track and SWISS MADE along it at the bottom. The twelve
// numerals are applied blocks (numerals.js), not print.
//
// The print is painted in millimetres by one painter that runs twice, once for colour and once for the gloss, so
// the ink can never drift from its own surface. No font is used: Farer's capitals are wider in E, F, L and U than
// the page's Jost and have an upright M and an arched bar in the A, so every letter here is drawn.
//
// Every figure in PRINT was measured on Farer's straight-on front picture about the centre of the minute track
// itself, (1022.15, 1009.8) px at 25.77 px/mm: a circle fitted to the 54 plain dashes and to the 12 pips, which is
// also where the hands' pinion sits. The picture's frame centre (1022, 1022) is 0.47 mm lower and is not the dial's.

import * as THREE from '../../vendor/three.module.js';
import { lathe, flatRing, planarUV, merge, insetPoly } from '../../kit/geo.js';
import { DEG, onCircle } from '../../kit/type.js';
import { D } from './dims.js';
import { COL } from './finish.js';

const HALF = D.dialR + 0.15; // the canvas covers the dial from -HALF to +HALF mm
const RIM = 240; // points round the edge
const DIAL_THICK = 0.2; // an estimate: the plate's own thickness. case.js lays its dark floor 0.3 under the face: stay above it
const INK_GLOSS = 0.3; // how much of the lacquer's clear coat the pad-printed ink keeps (it sits on top, satin):
// shot at 0, 0.3 and 1, the ink read 18, 21 and 29 of 255 straight on; Farer's picture has it at about 19
const INK = 0.03; // the corner radius printing leaves on a sharp form, mm

// Measured (see the header). r is millimetres from the centre, angles are clock degrees. The arrow's apex and
// half width were then opened by 0.02 by eye against the picture, where it reads a little fuller than its outline.
const PRINT = {
  logo: { apexY: 8.98, footY: 7.53, notchY: 7.93, halfW: 0.76 },
  farer: { baseY: 5.955, cap: 0.985 },
  universal: { y: -6.705, cap: 0.5, gap: 0.51 },
  small: { stroke: 0.23 }, // the small face's stroke, in cap heights (0.115 mm)
  dash: { r0: 15.3, r1: 16.12, w: 0.2 }, // dims.js has 15.55 to 16.15: read about the frame centre, see the header
  pip: { tip: 15.12, shoulder: 15.66, r1: 16.12, w: 0.61 },
  stub: { r0: 15.9 }, // what is left of the dashes at minutes 29 and 31, outside the lettering
  swissMade: { r: 15.57, cap: 0.52, gap: 0.092, swiss: 186.36, made: 173.77 },
};

const hex = (c) => `#${c.toString(16).padStart(6, '0')}`;
// The colour multiplies the lacquer's own white, so the plate is painted pure white. The surface map's red channel
// is the clear coat: full on the lacquer, most of it gone on the ink.
const COLOUR = { ground: '#ffffff', ink: hex(COL.ink) };
const SURFACE = { ground: 'rgb(255,255,255)', ink: `rgb(${Math.round(255 * INK_GLOSS)},255,255)` };

// A 4096 canvas on the GPU can come out blank after one large fill, with no message: paint in software.
function softCanvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return { c, x: c.getContext('2d', { willReadFrequently: true }) };
}
function mmSoftCanvas(size, half) {
  const s = softCanvas(size), k = size / (2 * half);
  s.x.setTransform(k, 0, 0, -k, size / 2, size / 2); // millimetres from the centre, +Y up
  return { ...s, k };
}
function canvasTexture(canvas, aniso, srgb = true) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  return t;
}

/** A sharp form as it prints: its corners rounded by `s`. `pts` run anticlockwise and need not be convex. */
function inkPoly(x, pts, s = INK) {
  const p = insetPoly(pts, s);
  x.beginPath();
  p.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py)));
  x.closePath();
  x.fill();
  x.lineWidth = 2 * s; x.lineJoin = 'round';
  x.stroke();
}
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

// ---------------------------------------------------------------- FARER: four forms, in mm, baseline 0
// Stems 0.172 wide, arms 0.163; the A's sides slope 0.503 across to 1 up, and its bar has a shallow peak on top and
// an arch beneath, an echo of the arrow above it. The A's leg width, bar and arch were settled by eye on the enlarged
// picture. Each is { w, draw(x) } with the origin at its left foot (the A: at the middle of its foot).
const FA = { cap: PRINT.farer.cap, stem: 0.172, arm: 0.163 };
const A_SLOPE = 0.503, A_TIP = 1.065, A_TOP = 1.03, A_LEG = 0.185; // the sides meet at A_TIP; the tip is cut at A_TOP
const A_ARCH = [0.1, 0.28]; // the arch under the A's bar: where it leaves the leg, and its height at the centre
const aHalf = (y) => (A_TIP - y) * A_SLOPE; // half the A's outer width at height y
const FARER = {
  F: { w: 0.705, draw(x) {
    inkPoly(x, rect(0, 0, FA.stem, FA.cap));
    inkPoly(x, rect(0, FA.cap - FA.arm, 0.705, FA.cap));
    inkPoly(x, rect(0, 0.459 - FA.arm / 2, 0.66, 0.459 + FA.arm / 2));
  } },
  A: { w: 2 * aHalf(0), draw(x) {
    const foot = aHalf(0), top = aHalf(A_TOP);
    // where a leg's inner edge meets the other leg's outer edge
    const my = (foot - A_LEG + foot) / (2 * A_SLOPE), mx = foot - A_SLOPE * my;
    for (const s of [1, -1]) {
      const leg = [[-foot, 0], [-foot + A_LEG, 0], [mx, my], [top, A_TOP], [-top, A_TOP]].map(([px, py]) => [s * px, py]);
      inkPoly(x, s > 0 ? leg : leg.reverse());
      // half of the bar, from inside the leg to just past the centre line: its top is a shallow chevron, its
      // underside an arch that leaves the leg's inner edge at A_ARCH[0] and lies level at the centre, A_ARCH[1] up
      const [y0, y1] = A_ARCH, x0 = -foot + A_LEG + A_SLOPE * y0, cx = x0 + A_SLOPE * (y1 - y0);
      const arch = Array.from({ length: 9 }, (_, i) => {
        const t = i / 8, u = 1 - t;
        return [u * u * x0 + 2 * u * t * cx, u * u * y0 + (1 - u * u) * y1];
      });
      const bar = [[x0 - 0.08, y0], ...arch, [0.02, y1], [0.02, 0.46], [-0.2369, 0.385]].map(([px, py]) => [s * px, py]);
      inkPoly(x, s > 0 ? bar : bar.reverse(), 0.01);
    }
  } },
  R: { w: 0.87, draw(x) {
    const top = FA.cap - FA.stem / 2, low = 0.42, r = (top - low) / 2, cx = 0.815 - FA.stem / 2 - r;
    inkPoly(x, rect(0, 0, FA.stem, FA.cap));
    inkPoly(x, [[0.66, 0], [0.87, 0], [0.532, low], [0.322, low]]); // the leg, cut level at the foot
    x.beginPath(); // the bowl: one stroke out from the stem, round and back
    x.moveTo(FA.stem / 2, top); x.lineTo(cx, top);
    x.arc(cx, top - r, r, Math.PI / 2, -Math.PI / 2, true);
    x.lineTo(FA.stem / 2, low);
    x.lineWidth = FA.stem; x.lineCap = 'butt'; x.lineJoin = 'round';
    x.stroke();
  } },
  E: { w: 0.705, draw(x) {
    inkPoly(x, rect(0, 0, FA.stem, FA.cap));
    inkPoly(x, rect(0, FA.cap - FA.arm, 0.705, FA.cap));
    inkPoly(x, rect(0, 0.502 - FA.arm / 2, 0.655, 0.502 + FA.arm / 2));
    inkPoly(x, rect(0, 0, 0.705, FA.arm));
  } },
};
// Where each letter's origin sits across the dial, as measured (the wordmark is 7.36 wide, centred).
const FARER_AT = [['F', -3.681], ['A', -1.772], ['R', -0.447], ['E', 1.259], ['R', 2.821]];

// ---------------------------------------------------------------- the small face: UNIVERSAL and SWISS MADE
// The same capitals 0.5 mm tall, heavier and with round ends: centre lines for one round-ended stroke. Units are cap
// heights, baseline 0, origin at the letter's left edge; `h` is half the stroke, so the ink just reaches 0, 1 and w.
function smallFace(t) {
  const h = t / 2, top = 1 - h;
  const g = (w, d) => ({ w, d });
  const bowl = (x, w, low) => { // a bowl out from a stem at x = h, from the top line down to `low`
    const r = (top - low) / 2, cx = w - h - r;
    x.moveTo(h, h); x.lineTo(h, top); x.lineTo(cx, top);
    x.arc(cx, top - r, r, Math.PI / 2, -Math.PI / 2, true);
    x.lineTo(h, low);
    return cx;
  };
  return {
    A: g(0.98, (x) => {
      const w = 0.98, bar = 0.34, at = h + (w / 2 - h) * (bar - h) / (1 - 2 * h);
      x.moveTo(h, h); x.lineTo(w / 2, top); x.lineTo(w - h, h);
      x.moveTo(at, bar); x.lineTo(w - at, bar);
    }),
    D: g(1.0, (x) => { bowl(x, 1.0, h); x.closePath(); }),
    E: g(0.77, (x) => {
      x.moveTo(0.77 - h, top); x.lineTo(h, top); x.lineTo(h, h); x.lineTo(0.77 - h, h);
      x.moveTo(h, 0.49); x.lineTo(0.77 - h - 0.06, 0.49);
    }),
    I: g(t, (x) => { x.moveTo(h, h); x.lineTo(h, top); }),
    L: g(0.73, (x) => { x.moveTo(h, top); x.lineTo(h, h); x.lineTo(0.73 - h, h); }),
    M: g(1.12, (x) => { x.moveTo(h, h); x.lineTo(h, top); x.lineTo(0.56, 0.36); x.lineTo(1.12 - h, top); x.lineTo(1.12 - h, h); }),
    N: g(0.9, (x) => { x.moveTo(h, h); x.lineTo(h, top); x.lineTo(0.9 - h, h); x.lineTo(0.9 - h, top); }),
    R: g(0.83, (x) => { const cx = bowl(x, 0.83, 0.4); x.moveTo(cx - 0.06, 0.4); x.lineTo(0.83 - h, h); }),
    S: g(0.75, (x) => { // two half ovals, the upper one open to the right, the lower to the left
      const a = 0.75 / 2 - h, b = (1 - 2 * h) / 4, open = 28 * DEG;
      x.ellipse(0.375, top - b, a, b, 0, open, 1.5 * Math.PI, false);
      x.ellipse(0.375, h + b, a, b, 0, Math.PI / 2, -Math.PI + open, true);
    }),
    U: g(0.88, (x) => {
      const r = 0.44 - h;
      x.moveTo(h, top); x.lineTo(h, h + r); x.arc(0.44, h + r, r, Math.PI, 2 * Math.PI, false); x.lineTo(0.88 - h, top);
    }),
    V: g(0.93, (x) => { x.moveTo(h, top); x.lineTo(0.465, h); x.lineTo(0.93 - h, top); }),
    W: g(1.48, (x) => { x.moveTo(h, top); x.lineTo(0.4, h); x.lineTo(0.74, top); x.lineTo(1.08, h); x.lineTo(1.48 - h, top); }),
  };
}
const SMALL = smallFace(PRINT.small.stroke);

/** One small letter `cap` tall, its left foot at the origin. */
function smallLetter(x, glyph, cap) {
  x.save();
  x.scale(cap, cap);
  x.lineWidth = PRINT.small.stroke; x.lineCap = 'round'; x.lineJoin = 'round';
  x.beginPath();
  glyph.d(x);
  x.stroke();
  x.restore();
}
const wordWidth = (str, cap, gap) => [...str].reduce((s, ch) => s + SMALL[ch].w * cap, 0) + gap * (str.length - 1);

/** A straight word centred on (cx, cy), `gap` mm of clear dial between its letters. Returns its width. */
function word(x, str, cx, cy, cap, gap) {
  const total = wordWidth(str, cap, gap);
  let px = cx - total / 2;
  for (const ch of str) {
    x.save(); x.translate(px, cy - cap / 2); smallLetter(x, SMALL[ch], cap); x.restore();
    px += SMALL[ch].w * cap + gap;
  }
  return total;
}

/**
 * A word along the circle of radius r, centred on clock angle `mid`, its tops towards the centre, so that at the
 * bottom of the dial it reads left to right. Returns the clock angles it runs between, [from, to].
 */
function arcWord(x, str, r, mid, cap, gap) {
  const total = wordWidth(str, cap, gap);
  let c = -total / 2;
  for (const ch of str) {
    const w = SMALL[ch].w * cap;
    onCircle(x, r, mid - ((c + w / 2) / r) / DEG, () => { x.translate(-w / 2, -cap / 2); smallLetter(x, SMALL[ch], cap); }, true);
    c += w + gap;
  }
  const halfDeg = (total / 2 / r) / DEG;
  return [mid + halfDeg, mid - halfDeg];
}

// ---------------------------------------------------------------- the minute track
/** Draw with +Y running outward along the radius at clock angle deg. */
function radial(x, deg, fn) { x.save(); x.rotate(-deg * DEG); fn(); x.restore(); }

function paintTrack(x) {
  const { dash, pip, stub } = PRINT, count = { dashes: 0, stubs: 0, pips: 0 };
  const hw = pip.w / 2;
  for (let m = 0; m < 60; m++) {
    radial(x, m * 6, () => {
      if (m % 5 === 0) { // a bullet: flat outer end, straight sides, a point towards the centre
        inkPoly(x, [[0, pip.tip], [0.235, 15.45], [0.283, 15.55], [hw, pip.shoulder], [hw, pip.r1],
          [-hw, pip.r1], [-hw, pip.shoulder], [-0.283, 15.55], [-0.235, 15.45]], 0.035);
        count.pips++;
      } else {
        const short = m === 29 || m === 31; // SWISS and MADE take the inner part of these two
        inkPoly(x, rect(-dash.w / 2, short ? stub.r0 : dash.r0, dash.w / 2, dash.r1), 0.07);
        count[short ? 'stubs' : 'dashes']++;
      }
    });
  }
  return count;
}

// ---------------------------------------------------------------- the one painter
function paintDial(x, pal) {
  x.fillStyle = pal.ground;
  x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  x.fillStyle = x.strokeStyle = pal.ink;

  // Farer's arrow: a solid head pointing to 12, a notch cut up into its foot
  const { apexY, footY, notchY, halfW } = PRINT.logo;
  inkPoly(x, [[0, apexY], [-halfW, footY], [0, notchY], [halfW, footY]], 0.012);

  for (const [ch, at] of FARER_AT) { x.save(); x.translate(at, PRINT.farer.baseY); FARER[ch].draw(x); x.restore(); }

  const u = PRINT.universal, sm = PRINT.swissMade;
  const universal = word(x, 'UNIVERSAL', 0, u.y, u.cap, u.gap);
  const marks = paintTrack(x);
  const swiss = arcWord(x, 'SWISS', sm.r, sm.swiss, sm.cap, sm.gap);
  const made = arcWord(x, 'MADE', sm.r, sm.made, sm.cap, sm.gap);
  return { universal, marks, swiss, made };
}

function triangles(object) {
  let n = 0;
  object.traverse((o) => { if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  return Math.round(n);
}

export async function buildDial({ M, F, renderer, report }) {
  const group = new THREE.Group();
  const warn = (text) => report.warnings.push(`dial: ${text}`);
  const size = Math.min(4096, renderer.capabilities.maxTextureSize);

  const colour = mmSoftCanvas(size, HALF), surface = mmSoftCanvas(size / 2, HALF);
  const laid = paintDial(colour.x, COLOUR);
  paintDial(surface.x, SURFACE);

  const map = canvasTexture(colour.c, M.maxAniso);
  const gloss = canvasTexture(surface.c, M.maxAniso, false);
  const lacquer = F.lacquer.clone(); // colour and gloss stay the finish's own; the maps only add the print
  lacquer.name = 'dial lacquer and print';
  lacquer.map = map;
  lacquer.clearcoatMap = gloss;
  lacquer.specularColorMap = map; // the ink mirrors as little as it scatters; the white is 1 and leaves the lacquer alone

  const face = new THREE.Mesh(planarUV(flatRing(0, D.dialR, 0, { segs: RIM }), HALF), lacquer);
  face.name = 'dial face';
  face.position.z = D.dialZ;
  face.receiveShadow = true;

  // the plate's edge and its underside, so nothing shows through from the movement side
  const baseZ = D.dialZ - DIAL_THICK;
  const under = new THREE.Mesh(merge([
    lathe([[[D.dialR, baseZ], [D.dialR, D.dialZ]]], { segs: RIM }),
    flatRing(0, D.dialR, baseZ, { segs: RIM, down: true }),
  ]), M.gasket);
  under.name = 'dial underside';
  group.add(face, under);

  // --- this part's own checks
  const px = (mmX, mmY) => { // the colour canvas's red at a point given in mm
    const cx = Math.round(size / 2 + mmX * colour.k), cy = Math.round(size / 2 - mmY * colour.k);
    return colour.x.getImageData(cx, cy, 1, 1).data[0];
  };
  const dark = (mmX, mmY) => px(mmX, mmY) < 90, light = (mmX, mmY) => px(mmX, mmY) > 200;
  const apexX = FARER_AT[1][1], apexY = PRINT.farer.baseY + 0.76; // inside the solid tip of the A of FARER
  if (!dark(0, PRINT.dash.r1 - 0.3) || !dark(apexX, apexY)) warn('the print did not reach the canvas');
  else {
    // FARER's A is solid at its tip; across the dial's centre line the same spot is the gap inside the E
    if (!light(-apexX, apexY)) warn('the print is mirrored left to right on the canvas');
    if (!dark(0, 8.4) || !light(0, -8.4)) warn('the print is upside down on the canvas');
  }
  const uv = face.geometry.attributes.uv, pos = face.geometry.attributes.position;
  let right = 0, up = 0;
  for (let i = 0; i < pos.count; i++) { if (pos.getX(i) > pos.getX(right)) right = i; if (pos.getY(i) > pos.getY(up)) up = i; }
  if (!(uv.getX(right) > 0.9 && uv.getY(up) > 0.9 && map.flipY)) warn('the dial face would show its print mirrored');

  const total = laid.marks.dashes + laid.marks.stubs + laid.marks.pips;
  if (total !== 60 || laid.marks.pips !== 12 || laid.marks.stubs !== 2) warn(`the minute track has ${total} marks, not 60`);
  const numeralEdge = D.numeralR + D.numeralH / 2;
  if (PRINT.pip.tip < numeralEdge + 0.1) warn(`the hour pips (from r ${PRINT.pip.tip}) reach the numerals (to r ${numeralEdge.toFixed(2)})`);
  if (PRINT.dash.r1 > D.glassInnerR - 0.5) warn('the minute track runs under the foot of the rehaut');
  if (D.minuteLen > PRINT.dash.r1) warn('the minute hand overshoots the minute track');
  // SWISS and MADE must sit clear of the 6 o'clock pip and inside the dashes at minutes 32 and 28
  const clear = (PRINT.pip.w / 2 + 0.1) / PRINT.swissMade.r / DEG, edge = (PRINT.dash.w / 2 + 0.1) / PRINT.swissMade.r / DEG;
  if (laid.swiss[1] < 180 + clear || laid.swiss[0] > 192 - edge) warn('SWISS does not fit between the 6 o\'clock pip and minute 32');
  if (laid.made[0] > 180 - clear || laid.made[1] < 168 + edge) warn('MADE does not fit between minute 28 and the 6 o\'clock pip');
  const pixelsPerMm = size / (2 * HALF);
  if (pixelsPerMm < 100) warn(`the print has only ${pixelsPerMm.toFixed(0)} pixels to the millimetre`);
  if (baseZ <= D.caseTop) warn('the underside of the dial is level with the top of the mid-case');
  const count = triangles(group);
  if (count > 4000) warn(`${count} triangles for a flat plate`);

  report.dial = {
    texture: size, pixelsPerMm: +pixelsPerMm.toFixed(0), triangles: count, thickness: DIAL_THICK,
    marks: laid.marks, track: { dash: PRINT.dash, pip: PRINT.pip, stub: PRINT.stub },
    words: {
      farer: { cap: PRINT.farer.cap, width: +(FARER_AT[4][1] + FARER.R.w - FARER_AT[0][1]).toFixed(2), baseY: PRINT.farer.baseY },
      universal: { cap: PRINT.universal.cap, width: +laid.universal.toFixed(2), y: PRINT.universal.y },
      swiss: laid.swiss.map((a) => +a.toFixed(2)), made: laid.made.map((a) => +a.toFixed(2)),
    },
    font: 'none: every letter is drawn',
  };

  return { group, dispose() { map.dispose(); gloss.dispose(); lacquer.dispose(); } };
}
