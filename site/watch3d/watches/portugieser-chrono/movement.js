// Calibre 69355 as it shows through the sapphire back: the perlaged plates, the big automatic bridge with its
// circular Geneva stripes and black engraving, the column wheel and the levers that read it, the gold winding
// wheels, the balance under its black-polished cock, and the skeleton rotor over all of it.
//
// Where things are comes from IWC's own straight-on picture of the back (NOTES.md names it): positions were read
// off that picture in pixels, and P() below turns a pixel into millimetres, so a number like P(625, 171) can be
// checked against the picture. x is to the right and y is up as you look at the back with 12 o'clock at the top
// and the crown on the left. Parts the picture hides under the rotor come from the photographs of a steel watch
// with its rotor elsewhere, and from one with the rotor and bridge taken off; NOTES.md says which are estimates.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, roundPoly, merge } from '../../kit/geo.js';
import { arcLetters, polar } from '../../kit/type.js';
import { makeFinishes, CALIBRE, plate, wheel, jewel, screw, hairspring, beat, rotorSwing, ringPts, gearOutline } from '../../kit/finishes.js';
import { soft } from '../../kit/soft.js';
import { D } from './dims.js';
import { mmCanvas, mmTexture, serifIWC } from './engrave.js';

// The picture: the rotor's bearing is at pixel (405, 357) and the glass is 384 pixels in radius.
const K = D.backGlassR / 384;
const P = (px, py) => [(px - 405) * K, (357 - py) * K];
/** A point at radius r and clock angle deg, as you look at the back. */
const C = (r, deg) => polar(r, deg);

// heights, up from the caseband's underside toward the glass
export const PLATE_Z = 0.25;      // the main plate
const DECK_Z = 0.5;               // the grained deck the operating levers lie on
const UPPER_Z = 0.85;             // the perlaged plates round the edge, and the underside of the automatic bridge
const BRIDGE_Z = 1.2;             // the automatic bridge
const LAND_Z = 1.08;              // its sunk middle, under the rotor's hub
const ROTOR_Z0 = 1.42, ROTOR_Z1 = 1.72;

const EDGE = 12.95;               // how far the plates run under the case ring

// the rotor: a little under half a disc, hung from a hub
const ROTOR_R = 12.3, ROTOR_HUB = 3.05;
const ROTOR_SPAN = 89;            // its rim ends this many degrees either side of the middle of the weight
const ROTOR_LEAN = 82.6;          // and its straight edges run at this angle to it, so they pass beside the hub
const ROTOR_REST = -29.3 * DEG;   // the picture's pose: the weight toward half past seven
const ROTOR_HALF = 12.3, BRIDGE_HALF = 10.2;   // half-extents of the two engraving canvases, mm

// the things the picture places
const COLUMN = P(168, 347);       // column wheel
const BALANCE = P(621, 483);      // balance staff, which the picture hides under the rotor's edge (estimated)
const ESCAPE = P(495, 499);       // escape wheel, under the bridge's edge (estimated)
const RUBIES = [P(405, 123), P(542, 209), P(625, 171), P(648, 357), P(547, 390), ESCAPE];
const WIND_TOP = RUBIES[0], WIND_RIGHT = RUBIES[2], FOURTH = RUBIES[3], THIRD = RUBIES[4];
const BRIDGE_SCREWS = [[P(642, 272), 0.6, 68], [P(513, 92), 0.64, -42]];   // centre, radius, slot angle
const LAND_SCREW = [P(397, 213), 0.56, 62];
const LAND_R = 4.5;               // where the bridge steps down to its sunk middle
const STRIPE = 1.8, STRIPE_R0 = 0.1;   // circular Geneva stripes: their edges fall at 5.5 and 7.3 mm, as pictured

const mesh = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; return m; };
const loose = g => (g.index ? g.toNonIndexed() : g);
const join = list => merge(list.map(loose));
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const along = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const shift = (pts, at) => pts.map(p => [p[0] + at[0], p[1] + at[1]]);

/** Points round a circle about `at` from clock angle c0 to c1 (degrees), whichever way that runs. */
function arcC(r, c0, c1, at = [0, 0], step = 2.5) {
  const n = Math.max(1, Math.ceil(Math.abs(c1 - c0) / step)), out = [];
  for (let i = 0; i <= n; i++) out.push(add(at, polar(r, c0 + (c1 - c0) * i / n)));
  return out;
}

/** The outline of a bar that follows a run of points, `w` wide (one width, or one for each point), with round ends. */
function ribbon(pts, w, cap = 5) {
  const n = pts.length, left = [], right = [], dir = [];
  const half = i => (Array.isArray(w) ? w[i] : w) / 2;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    dir.push(t);
    left.push([pts[i][0] - t[1] * half(i), pts[i][1] + t[0] * half(i)]);
    right.push([pts[i][0] + t[1] * half(i), pts[i][1] - t[0] * half(i)]);
  }
  const out = [...right];
  const round = (c, t, h) => {
    for (let k = 1; k < cap; k++) {
      const f = Math.PI * k / cap;
      out.push([c[0] + h * (Math.cos(f) * t[1] + Math.sin(f) * t[0]), c[1] + h * (-Math.cos(f) * t[0] + Math.sin(f) * t[1])]);
    }
  };
  round(pts[n - 1], dir[n - 1], half(n - 1));
  out.push(...left.reverse());
  round(pts[0], [-dir[0][0], -dir[0][1]], half(0));
  return out;
}

/** A flat disc facing up at height z, with UVs in millimetres as the finishes and the dusk want them. */
function flatDisc(r, n, z, at = [0, 0]) {
  const g = new THREE.CircleGeometry(r, n).toNonIndexed();
  g.translate(at[0], at[1], z);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getY(i));
  return g;
}

/** A round hole in a plate, as its outline. */
const hole = (at, r, n = 24) => ringPts(r, n, at[0], at[1]);

// ------------------------------------------------------------------------------------------ the outlines

/** The automatic bridge: nearly a disc, bitten into for the column wheel and cut square round the winding wheels. */
function bridgeOutline() {
  const d = Math.hypot(COLUMN[0], COLUMN[1]), turn = Math.atan2(COLUMN[0], COLUMN[1]) / DEG;
  const BITE = 2.4, LOW = 8.5, HIGH = 8.9;
  // where a circle of radius r about the centre meets the bite's circle, as an angle either side of the column wheel
  const meet = r => Math.acos((r * r + d * d - BITE * BITE) / (2 * r * d)) / DEG;
  const lower = turn - meet(LOW), upper = turn + meet(HIGH);
  // the clock angle, seen from the column wheel, of a point on the bridge's rim
  const seen = (r, deg) => { const p = C(r, deg); return Math.atan2(p[0] - COLUMN[0], p[1] - COLUMN[1]) / DEG; };
  let b0 = seen(LOW, lower), b1 = seen(HIGH, upper);
  if (b1 > b0) b1 -= 360;         // the bite runs anticlockwise round the column wheel, on the side toward the centre
  while (b0 - b1 > 360) b1 += 360;
  const notch = C(LOW, 234);      // the reset hammer's shouldered screw stands in a notch in the rim
  return [
    // down the right-hand side, from the lobe that carries the right-hand winding wheel's jewel
    ...[[603, 136], [625, 148], [641, 155], [648, 171], [644, 188], [656, 197], [690, 233], [713, 290], [722, 335], [716, 362],
      [700, 378], [660, 388], [610, 400], [563, 412], [535, 418], [526, 440], [523, 480], [522, 520], [516, 565], [497, 600]].map(p => P(p[0], p[1])),
    // round the bottom to the notch, and on to the bite
    ...arcC(LOW, 163, 227.4),
    ...arcC(0.95, 234 - 95, 234 - 265, notch, 12).slice(1, -1),
    ...arcC(LOW, 240.6, lower + 360),
    ...arcC(BITE, b0, b1, COLUMN, 6).slice(1, -1),
    // over the top, where the top winding wheel shows past the rim, and out round the lug with the big screw
    ...arcC(HIGH, upper, 8.5),
    ...[[452, 66], [470, 52], [500, 55], [545, 105]].map(p => P(p[0], p[1])),
  ];
}

/** The bridge's opening over its sunk middle: a circle, let out round the screw that stands on the step. */
function landOpening() {
  const [at, r] = LAND_SCREW, d = Math.hypot(at[0], at[1]), rho = r + 0.17, mid = Math.atan2(at[1], at[0]);
  const out = [], n = 140;
  for (let i = 0; i < n; i++) {
    const a = TAU * i / n;
    let f = ((a - mid + Math.PI * 3) % TAU) - Math.PI, rad = LAND_R;
    const s = d * Math.sin(f);
    if (Math.abs(s) < rho && Math.cos(f) > 0) rad = Math.max(rad, d * Math.cos(f) + Math.sqrt(rho * rho - s * s));
    out.push([rad * Math.cos(a), rad * Math.sin(a)]);
  }
  return out;
}

/** One side of the rotor in its own frame (weight toward -Y): `s` out along its straight edge, `t` in toward the weight. */
function rotorSide(side) {
  const a = (-90 + ROTOR_LEAN) * DEG, u = [Math.cos(a), Math.sin(a)], n = [u[1], -u[0]];
  return (s, t) => [side * (s * u[0] + t * n[0]), s * u[1] + t * n[1]];
}
const ROTOR_OFF = ROTOR_R * Math.sin((ROTOR_SPAN - ROTOR_LEAN) * DEG);   // how far the straight edges pass from the centre

function rotorOutline() {
  const s = Math.sqrt(ROTOR_HUB * ROTOR_HUB - ROTOR_OFF * ROTOR_OFF);
  const foot = rotorSide(1)(s, -ROTOR_OFF), a = Math.atan2(foot[1], foot[0]);
  const out = [];
  // the rim, from the left end round the bottom to the right end; then the hub's far side
  for (let i = 0; i <= 120; i++) { const t = (270 - ROTOR_SPAN + 2 * ROTOR_SPAN * i / 120) * DEG; out.push([ROTOR_R * Math.cos(t), ROTOR_R * Math.sin(t)]); }
  for (let i = 0; i <= 28; i++) { const t = a + (Math.PI - 2 * a) * i / 28; out.push([ROTOR_HUB * Math.cos(t), ROTOR_HUB * Math.sin(t)]); }
  return out;
}

/** The rotor's four openings: a slot beside each straight edge and a window either side of the spoke with the medallion. */
function rotorOpenings() {
  const R0 = 3.95, R1 = 9.05, SPOKE = 21, WALL = 1.15, lean = 90 - ROTOR_LEAN;
  const openings = [];
  for (const side of [1, -1]) {
    const at = rotorSide(side);
    openings.push(roundPoly([at(3.75, -0.7), at(8.9, -0.7), at(8.9, 0.4), at(3.75, 0.4)].map(p => [p[0], p[1], 0.36]), 0.36, 5));
    // the window: between two circles, the spoke's straight side and a line parallel to the rotor's edge
    const a0 = -90 + SPOKE, end = r => -lean - Math.asin(WALL / r) / DEG;
    const pts = [];
    const ring = (r, from, to, n) => {
      for (let i = 0; i <= n; i++) {
        const t = (from + (to - from) * i / n) * DEG;
        pts.push([side * r * Math.cos(t), r * Math.sin(t), i === 0 || i === n ? 0.5 : 0]);
      }
    };
    ring(R0, a0, end(R0), 10);
    ring(R1, end(R1), a0, 22);
    openings.push(roundPoly(pts, 0, 5));
  }
  return openings;
}

/** A column wheel centred on the origin: a ratchet of two teeth to a pillar, the pillars, a cap and its screw. */
function columnWheel(r, pillars, z0, z1) {
  const tops = [], edges = [];
  const ratchet = plate(gearOutline(r, pillars * 2, r * 0.17, { club: true }), { z0, z1: z0 + 0.2, bevel: 0 });
  tops.push(ratchet.top); edges.push(ratchet.edge);
  const rin = r * 0.46, rout = r * 0.97, p = TAU / pillars;
  for (let i = 0; i < pillars; i++) {
    const a = i * p, w0 = p * 0.17, w1 = p * 0.25, pts = [];
    for (let k = 0; k <= 4; k++) { const t = a - w1 + 2 * w1 * k / 4; pts.push([rout * Math.cos(t), rout * Math.sin(t)]); }
    for (let k = 3; k >= 0; k--) { const t = a - w0 + 2 * w0 * k / 3; pts.push([rin * Math.cos(t), rin * Math.sin(t)]); }
    const pil = plate(pts, { z0: z0 + 0.18, z1, bevel: 0.035 });
    tops.push(pil.top); edges.push(pil.edge);
  }
  const cap = plate(ringPts(r * 0.56, 32), { z0: z0 + 0.18, z1: z1 + 0.02, bevel: 0.04 });
  tops.push(cap.top); edges.push(cap.edge);
  const s = screw([0, 0], r * 0.44, z1, z1 + 0.13, 62);
  return { body: join([...tops, ...edges]), head: s.head, slot: s.slot };
}

// ------------------------------------------------------------------------------------------ the engraving

const INK = '#17181b';

/** The bridge's lettering, black-filled, every line with its feet to the rim. */
function paintBridge(x) {
  x.fillStyle = INK; x.strokeStyle = INK;
  const type = { weight: 500, inward: true };
  // the outer line is set either side of the top winding wheel's jewel
  arcLetters(x, 'ADJUSTED', 7.76, 28.7, 0.58, { ...type, fit: 4.45 });
  arcLetters(x, 'TO FIVE (5) POS.', 7.76, -30.7, 0.58, { ...type, fit: 6.1 });
  arcLetters(x, 'TWENTY-SEVEN (27) JEWELS', 6.05, -13, 0.58, { ...type, fit: 10.0 });
  arcLetters(x, 'C. 69355', 6.15, 221, 0.58, { ...type, fit: 2.95 });
  arcLetters(x, 'INTL. WATCH CO.', 7.76, 199, 0.58, { ...type, fit: 6.0 });
  // the small Probus Scafusia stamp near six o'clock
  const at = P(425, 555);
  x.save();
  x.translate(at[0], at[1]);
  x.scale(1.33, 1.33);
  x.lineWidth = 0.035;
  x.beginPath(); x.arc(0, 0, 0.6, 0, TAU); x.stroke();
  x.beginPath();
  x.arc(0, -0.46, 0.74, 39 * DEG, 141 * DEG);
  x.arc(0, 0.46, 0.74, 219 * DEG, 321 * DEG);
  x.closePath(); x.stroke();
  serifIWC(x, 0.2, 0.13);
  arcLetters(x, 'PROBUS', 0.47, 0, 0.1, { weight: 600, tracking: 0.2 });
  arcLetters(x, 'SCAFUSIA', 0.47, 180, 0.1, { weight: 600, tracking: 0.2, inward: true });
  x.restore();
}

/** The rotor's engraving in its own frame (weight downwards). */
function paintRotor(x) {
  x.fillStyle = INK; x.strokeStyle = INK;
  x.lineWidth = 0.085; x.lineJoin = 'round';
  // the two banners along the rim: a line round each. Their ends are cut on the slant: the far ones lie along the
  // rotor's straight edges, the near ones lean away from the medallion between them
  const R0 = 10.25, R1 = 11.68;
  const banner = (in0, out0, in1, out1) => {
    x.beginPath();
    x.arc(0, 0, R1, (90 - out0) * DEG, (90 - out1) * DEG, true);
    x.arc(0, 0, R0, (90 - in1) * DEG, (90 - in0) * DEG, false);
    x.closePath(); x.stroke();
  };
  banner(96.5, 94, 167.5, 173.5); banner(193, 187, 264, 266.5);
  const type = { weight: 600, inward: true };
  arcLetters(x, 'MADE IN SWITZERLAND', 10.96, 132.2, 0.82, { ...type, fit: 13.1 });
  arcLetters(x, 'IWC SCHAFFHAUSEN', 10.96, 227.2, 0.82, { ...type, fit: 12.6 });
  // the medallion on the middle spoke: PROBUS SCAFUSIA round a pointed oval that holds IWC, its top to the hub
  x.save();
  x.translate(0, -8.15);
  x.scale(1.4, 1.4);
  x.lineWidth = 0.062;
  x.beginPath(); x.arc(0, 0, 1.72, 0, TAU); x.stroke();
  x.beginPath(); x.arc(0, 0, 1.17, 27.8 * DEG, 152.2 * DEG); x.stroke();
  x.beginPath(); x.arc(0, 0, 1.17, 207.8 * DEG, 332.2 * DEG); x.stroke();
  x.beginPath();
  x.arc(0, -1.4, 2.2, 39.07 * DEG, 140.93 * DEG);
  x.arc(0, 1.4, 2.2, 219.07 * DEG, 320.93 * DEG);
  x.closePath(); x.stroke();
  serifIWC(x, 0.66, 0.13);
  arcLetters(x, 'PROBUS', 1.45, 0, 0.3, { weight: 600, tracking: 0.2 });
  arcLetters(x, 'SCAFUSIA', 1.45, 180, 0.3, { weight: 600, tracking: 0.2, inward: true });
  x.restore();
}

/** A white canvas with the engraving painted on it: the finish reads anything that is not white as cut and filled. */
function engraving(paint, half, aniso, size = 2048) {
  const { c, x } = mmCanvas(size, half);
  x.fillStyle = '#ffffff'; x.fillRect(-half, -half, 2 * half, 2 * half);
  paint(x);
  return mmTexture(c, true, aniso, half);
}

/**
 * The dusk under the parts: every outline in `shapes` filled dark on a clear canvas and blurred, to lay on the
 * surface below. The lamps cast no shadows inside the movement, and without this the bridges seem to float.
 */
function dusk(shapes, aniso, { half = 13, size = 1024, blur = 0.42, dark = 0.62 } = {}) {
  const { c, x, k } = mmCanvas(size, half);
  soft(x).filter = `blur(${(blur * k).toFixed(1)}px)`;
  x.fillStyle = `rgba(6,7,9,${dark})`;
  for (const s of shapes) {
    x.beginPath();
    s.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
    x.closePath(); x.fill();
  }
  const t = mmTexture(c, true, aniso, half);
  return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false });
}

/** Copies of some flat tops, lifted a hair, to carry a dusk. */
function lifted(tops, by = 0.012) {
  const g = join(tops.map(t => t.clone()));
  g.translate(0, 0, by);
  return g;
}

// ------------------------------------------------------------------------------------------ the movement

/**
 * Build the calibre. Returns the group (still to be turned to face the back), tick(date, dt, camera, frozen) and
 * follow(chrono), which hands it the chronograph the pushers work so that the column wheel and levers answer them.
 */
export function buildMovement({ M, aniso, frozen }) {
  const F = makeFinishes(M);
  const group = new THREE.Group();
  group.name = 'calibre 69355';

  // ---- the materials
  const RHODIUM = 0xbfc1c5;
  const perlage = F.perlage({ pitch: 0.92, spot: 0.76, dish: 0.012, color: 0xaeb0b5, roughness: 0.36, anisotropy: 0.6 });
  const stripes = F.circular({
    width: STRIPE, r0: STRIPE_R0, dish: 0.085, color: RHODIUM, roughness: 0.3,
    map: engraving(paintBridge, BRIDGE_HALF, aniso), engrave: 0.014,
  });
  const deck = F.brushed({ angle: 35 * DEG, color: 0x77797d, roughness: 0.42 });
  const lever = F.brushed({ angle: -20 * DEG, color: 0xc4c6ca, roughness: 0.28 });
  const steelGrain = F.grain({ color: 0xbfc1c5 });
  const gilt = F.grain({ color: CALIBRE.gilt, roughness: 0.24 });
  // black polish: flat steel so true that it shows black or white and nothing between
  const black = new THREE.MeshPhysicalMaterial({ color: 0x9a9da3, metalness: 1, roughness: 0.03, envMapIntensity: 1.15 });
  // IWC's stones are a pinker red than the kit's ruby: the official picture shows them close to magenta
  const ruby = F.ruby.clone();
  ruby.color.set(0xa30a4e); ruby.emissive.set(0x6a0633);
  const sunray = F.sunburst({ rays: 1100, color: 0xbdbfc3, roughness: 0.33, map: engraving(paintRotor, ROTOR_HALF, aniso), engrave: 0.016 });

  // what goes in each of the still meshes
  const still = { perlage: [], stripes: [], deck: [], lever: [], polished: [], black: [], ruby: [], gold: [], shadow: [] };
  const put = (part, top) => { still[top].push(part.top); still.polished.push(part.edge); return part; };
  const fix = (at, r, z0, z1, deg) => { const s = screw(at, r, z0, z1, deg); still.polished.push(s.head); still.shadow.push(s.slot); };
  const stone = (at, r, z, opts) => {
    const j = jewel(at, r, z, opts);
    still.ruby.push(j.stone);
    if (j.pivot) still.polished.push(j.pivot);
    if (j.chaton) still.gold.push(j.chaton);
  };
  // outlines that throw their dusk on the main plate, on the deck, and on the plates round the edge
  const under = [], over = [], upperTops = [], deckTops = [];

  // ---- the main plate, and the plates round its edge
  const floor = flatDisc(EDGE, 96, PLATE_Z);
  still.perlage.push(floor);

  // left: the plate the column wheel is let into
  const leftPlate = [...arcC(EDGE, 222, 300), ...arcC(6.3, 300, 222)];
  upperTops.push(put(plate(leftPlate, { holes: [hole(COLUMN, 2.42, 40)], z0: PLATE_Z, z1: UPPER_Z, bevel: 0.07 }), 'perlage').top);
  // right: beside the bridge's straight side, round to where the balance needs the room
  const rightPlate = [...arcC(EDGE, 64, 108), ...arcC(10.9, 108, 64)];
  upperTops.push(put(plate(rightPlate, { z0: PLATE_Z, z1: UPPER_Z, bevel: 0.07 }), 'perlage').top);
  // bottom: the strip the hammer's spring runs along
  const lowPlate = [...arcC(EDGE, 141, 220), ...arcC(11.0, 220, 141)];
  upperTops.push(put(plate(lowPlate, { z0: PLATE_Z, z1: UPPER_Z, bevel: 0.07 }), 'perlage').top);
  // top left: the dark deck the operating levers lie on, lower than the plates
  const deckPlate = [...arcC(EDGE, -58, 14), ...arcC(8.3, 14, -58)];
  deckTops.push(put(plate(deckPlate, { z0: PLATE_Z, z1: DECK_Z, bevel: 0.05 }), 'deck').top);
  // top right: a plate at the bridge's own level, bitten out round the right-hand winding wheel
  const bite = Math.hypot(WIND_RIGHT[0], WIND_RIGHT[1]), biteAt = Math.atan2(WIND_RIGHT[0], WIND_RIGHT[1]) / DEG, BITE_R = 2.3;
  const topPlate = [...arcC(EDGE, 14, 64)];
  for (let c = 64; c >= 14; c -= 1) {
    const off = bite * Math.sin((c - biteAt) * DEG);
    const r = Math.abs(off) < BITE_R ? bite * Math.cos((c - biteAt) * DEG) + Math.sqrt(BITE_R * BITE_R - off * off) : 0;
    topPlate.push(C(Math.max(8.3, r), c));
  }
  upperTops.push(put(plate(topPlate, { z0: PLATE_Z, z1: UPPER_Z, bevel: 0.07 }), 'perlage').top);
  under.push(leftPlate, rightPlate, lowPlate, deckPlate, topPlate);

  // the column wheel's seat, a turned floor at the bottom of its well
  const seat = flatDisc(2.45, 40, PLATE_Z + 0.03, COLUMN);
  still.deck.push(seat);

  // ---- the automatic bridge
  const outline = bridgeOutline();
  const sinks = RUBIES.map(at => hole(at, 0.5));
  const bores = BRIDGE_SCREWS.map(([at, r]) => hole(at, r + 0.07));
  const pin = P(455, 107);
  put(plate(outline, { holes: [landOpening(), ...sinks, ...bores], z0: UPPER_Z, z1: BRIDGE_Z, bevel: 0.1, holeBevel: 0.075 }), 'stripes');
  put(plate(ringPts(LAND_R + 0.9, 96), { holes: [ringPts(2.3, 48)], z0: UPPER_Z, z1: LAND_Z, bevel: 0 }), 'stripes');
  for (const at of RUBIES) stone(at, 0.5, BRIDGE_Z - 0.07);
  for (const [at, r, deg] of BRIDGE_SCREWS) fix(at, r, BRIDGE_Z - 0.4, BRIDGE_Z - 0.03, deg);
  fix(LAND_SCREW[0], LAND_SCREW[1], LAND_Z - 0.2, LAND_Z + 0.1, LAND_SCREW[2]);
  // the polished pin beside ADJUSTED
  put(plate(hole(pin, 0.36, 20), { z0: BRIDGE_Z - 0.1, z1: BRIDGE_Z + 0.03, bevel: 0.05 }), 'polished');
  under.push(outline); over.push(outline);
  // the dark of the gap round the rotor's bearing
  still.shadow.push(flatDisc(2.35, 48, UPPER_Z + 0.02));

  // ---- the levers at the top: the operating lever that follows the rim, and the two that lie inside it
  const leverZ = [DECK_Z + 0.12, DECK_Z + 0.34];
  const flat = (pts, w, z = leverZ, top = 'lever', bevel = 0.045) => {
    const o = ribbon(pts, w);
    put(plate(o, { z0: z[0], z1: z[1], bevel }), top);
    (z[0] < UPPER_Z ? under : over).push(o);
    return o;
  };
  const boss = (at, r, z = leverZ, deg = 30, screwR = r * 0.62) => {
    put(plate(hole(at, r, 28), { z0: z[0], z1: z[1] + 0.03, bevel: 0.05 }), 'lever');
    if (screwR) fix(at, screwR, z[1], z[1] + 0.14, deg);
  };
  // inner lever: from its pivot beside the bridge up toward twelve
  flat([P(230, 116), P(258, 80), P(290, 52), P(320, 32)], [0.95, 0.9, 0.9, 1.0]);
  flat([P(274, 66), P(312, 72), P(340, 85)], [0.8, 0.7, 0.5]);
  boss(P(230, 116), 0.6, leverZ, 0, 0);
  boss(P(320, 32), 0.62, leverZ, -25);
  // the pointed finger with the big screw, at the bridge's shoulder
  const fingerAt = P(158, 180), fingerTip = P(192, 128);
  flat([fingerAt, along(fingerAt, fingerTip, 0.55), fingerTip], [1.9, 0.9, 0.14]);
  fix(fingerAt, 0.8, leverZ[1], leverZ[1] + 0.15, 28);
  // the detent spring: a thin blade across the right-hand plate
  flat([P(764, 246), P(748, 300), P(727, 347)], [0.2, 0.17, 0.12], [UPPER_Z + 0.02, UPPER_Z + 0.16], 'polished', 0.03);
  boss(P(766, 240), 0.34, [UPPER_Z, UPPER_Z + 0.2], 70);
  // the hammer's spring: a long blade round the rim at the bottom left
  flat(arcC(11.75, 204, 229, [0, 0], 4), 0.2, [UPPER_Z + 0.02, UPPER_Z + 0.16], 'polished', 0.03);
  boss(C(11.75, 204), 0.36, [UPPER_Z, UPPER_Z + 0.2], 15);

  // ---- the balance cock, black-polished: a ring over the staff, an arm out to two feet, and the regulator's prongs
  const cockZ = [1.03, 1.23];
  const node = P(657, 480), feet = [P(757, 449), P(771, 487), P(717, 522)];
  const dark = (o, z = cockZ, bevel = 0.045) => { const p = plate(o, { z0: z[0], z1: z[1], bevel }); still.black.push(p.top, p.edge); };
  const ringOut = hole(BALANCE, 1.42, 40);
  { const p = plate(ringOut, { holes: [hole(BALANCE, 0.66, 28)], z0: cockZ[0], z1: cockZ[1], bevel: 0.05 }); still.black.push(p.top, p.edge); }
  dark(ribbon([along(BALANCE, node, 0.42), node], [0.95, 0.5]));
  for (const f of feet) { dark(ribbon([node, f], [0.6, 0.42])); dark(hole(f, 0.4, 20), [PLATE_Z, cockZ[1] + 0.02]); }
  fix(feet[1], 0.27, cockZ[1], cockZ[1] + 0.1, 40);
  // the index, with its two pins in gilt, and the stud's arm
  const prong = (deg, len) => add(BALANCE, [len * Math.cos(deg * DEG), len * Math.sin(deg * DEG)]);
  const INDEX = 37, STUD = 78;
  dark(ribbon([prong(INDEX, 1.2), prong(INDEX, 2.55)], [0.5, 0.3]), [cockZ[0] + 0.03, cockZ[1] - 0.02]);
  dark(ribbon([prong(STUD, 1.2), prong(STUD, 2.45)], [0.5, 0.34]), [cockZ[0] + 0.03, cockZ[1] - 0.02]);
  dark(hole(prong(STUD, 2.45), 0.3, 6), [0.82, cockZ[1] + 0.02], 0.03);
  { const p = plate(hole(prong(INDEX, 2.55), 0.26, 6), { z0: 0.82, z1: cockZ[1] + 0.04, bevel: 0.03 }); still.gold.push(p.top, p.edge); }
  // the shock setting: the cap jewel in its gilt seat, under the gilt lyre spring
  stone(BALANCE, 0.44, cockZ[1] + 0.05, { chaton: 0.2, pivot: false });
  const lyre = [];
  for (let i = 0; i <= 16; i++) { const a = (125 + 290 * i / 16) * DEG; lyre.push([0.6 * Math.cos(a), 0.6 * Math.sin(a)]); }
  for (let i = 16; i >= 0; i--) { const a = (125 + 290 * i / 16) * DEG; lyre.push([0.47 * Math.cos(a), 0.47 * Math.sin(a)]); }
  { const p = plate(shift(lyre, BALANCE), { z0: cockZ[1], z1: cockZ[1] + 0.08, bevel: 0.02 }); still.gold.push(p.top, p.edge); }
  over.push(ringOut);

  // ---- the pallet cock, low down beside the escape wheel
  const pallet = along(ESCAPE, BALANCE, 0.5);
  const palletFoot = add(pallet, [-0.55, -1.75]);
  dark(ribbon([pallet, palletFoot], [0.8, 0.9]), [0.47, 0.54], 0.03);
  stone(pallet, 0.27, 0.555, { pivot: true });
  fix(palletFoot, 0.26, 0.5, 0.57, -30);

  // ---- the wheels that turn
  const turning = (at, name) => { const g = new THREE.Group(); g.position.set(at[0], at[1], 0); g.name = name; group.add(g); return g; };
  const gear = (opts, mat = gilt) => { const w = wheel(opts); return mesh(join([w.top, w.edge]), mat, 'wheel'); };
  // the two gilt winding wheels that show past the bridge, turned by the rotor
  const windTop = turning(WIND_TOP, 'winding wheel, top');
  windTop.add(gear({ r: 2.6, teeth: 42, depth: 0.3, rim: 0.75, hub: 0.7, spokes: 5, spokeW: 0.5, z0: 0.6, z1: 0.75 }));
  const windRight = turning(WIND_RIGHT, 'winding wheel, right');
  windRight.add(gear({ r: 1.95, teeth: 32, depth: 0.28, rim: 0.6, hub: 0.55, spokes: 5, spokeW: 0.4, z0: 0.6, z1: 0.75 }));
  // the going train's last two wheels, under the bridge's lower edge
  const fourth = turning(FOURTH, 'fourth wheel');
  fourth.add(gear({ r: 2.3, teeth: 72, depth: 0.085, spokes: 5, z0: 0.29, z1: 0.37 }));
  const third = turning(THIRD, 'third wheel');
  third.add(gear({ r: 1.55, teeth: 48, depth: 0.08, spokes: 4, z0: 0.42, z1: 0.5 }));
  // the escape wheel and the pallet fork that lets it through, a tooth at a time
  const ESCAPE_TEETH = 20;
  const escape = turning(ESCAPE, 'escape wheel');
  escape.add(gear({ r: 1.2, teeth: ESCAPE_TEETH, depth: 0.24, club: true, spokes: 4, rim: 0.12, hub: 0.3, spokeW: 0.13, z0: 0.3, z1: 0.38 }, steelGrain));
  const fork = turning(pallet, 'pallet fork');
  {
    const toward = Math.atan2(BALANCE[1] - ESCAPE[1], BALANCE[0] - ESCAPE[0]);
    const body = plate(ribbon([[-0.72, 0.42], [-0.5, 0], [-0.72, -0.42]], [0.16, 0.24, 0.16], 3), { z0: 0.39, z1: 0.45, bevel: 0.02 });
    const tail = plate(ribbon([[-0.5, 0], [0.95, 0]], [0.24, 0.13], 3), { z0: 0.39, z1: 0.45, bevel: 0.02 });
    const horns = plate(ribbon([[1.02, 0.17], [0.88, 0], [1.02, -0.17]], 0.07, 2), { z0: 0.39, z1: 0.45, bevel: 0 });
    const m = mesh(join([body.top, body.edge, tail.top, tail.edge, horns.top, horns.edge]), black, 'pallet fork');
    m.rotation.z = toward;
    fork.add(m);
  }

  // ---- the balance: a gilt wheel of three arms, its staff, and the spring that breathes with it
  const balance = turning(BALANCE, 'balance');
  balance.add(gear({ r: 3.7, rim: 0.52, hub: 0.62, spokes: 3, spokeW: 0.44, z0: 0.6, z1: 0.84, bevel: 0.05, round: 96 }));
  {
    const staff = plate(ringPts(0.3, 20), { z0: 0.56, z1: 1.0, bevel: 0.04 });
    const roller = plate(ringPts(0.46, 24), { z0: 0.84, z1: 0.9, bevel: 0.02 });
    balance.add(mesh(join([staff.top, staff.edge, roller.top, roller.edge]), F.polished, 'balance staff'));
  }
  const spring = hairspring({ r0: 0.48, r1: 2.45, turns: 11, width: 0.03, height: 0.11, z: 0.9 });
  spring.position.set(BALANCE[0], BALANCE[1], 0);
  spring.rotation.z = STUD * DEG;   // its outer end is pinned at the stud
  group.add(spring);

  // ---- the column wheel in its well, and the two levers the pushers move
  const PILLARS = 7, COLUMN_STEP = TAU / (PILLARS * 2);
  const column = turning(COLUMN, 'column wheel');
  {
    const c = columnWheel(1.95, PILLARS, PLATE_Z + 0.08, 0.98);
    column.add(mesh(c.body, steelGrain, 'column wheel'), mesh(c.head, F.polished, 'column wheel screw'), mesh(c.slot, F.shadow, 'column wheel slot'));
  }
  // the operating lever: a bar that follows the rim from eleven o'clock down to a beak beside the column wheel
  const opPivot = C(11.2, 312);
  const operating = turning(opPivot, 'operating lever');
  {
    const run = [...arcC(11.2, 338, 300, [0, 0], 4.75), [-9.95, 3.2], [-9.0, 2.05]];
    const z = [UPPER_Z + 0.06, UPPER_Z + 0.27];
    const bar = plate(shift(ribbon(run, [0.95, ...Array(run.length - 3).fill(0.78), 0.7, 0.34]), [-opPivot[0], -opPivot[1]]), { z0: z[0], z1: z[1], bevel: 0.05 });
    const parts = [bar.top, bar.edge];
    for (const at of [C(11.2, 338), opPivot]) {
      const b = plate(hole([at[0] - opPivot[0], at[1] - opPivot[1]], 0.56, 24), { z0: z[0], z1: z[1] + 0.03, bevel: 0.05 });
      parts.push(b.top, b.edge);
    }
    operating.add(mesh(join(parts), lever, 'operating lever'));
  }
  fix(opPivot, 0.34, UPPER_Z + 0.3, UPPER_Z + 0.44, 50);
  // the reset hammer: a plate between its shouldered screw in the bridge's notch and a second screw near the rim
  const hamPivot = C(8.5, 234);
  const hammer = turning(hamPivot, 'reset hammer');
  {
    const z = [UPPER_Z + 0.05, UPPER_Z + 0.27];
    const local = p => [p[0] - hamPivot[0], p[1] - hamPivot[1]];
    const body = roundPoly([C(8.3, 239), C(11.3, 236), C(11.2, 229), C(10.2, 219), C(9.3, 222), C(8.25, 229)].map(p => [...local(p), 0.4]), 0.4, 5);
    const b = plate(body, { holes: [hole(local(C(10.75, 231)), 0.42, 20)], z0: z[0], z1: z[1], bevel: 0.05 });
    hammer.add(mesh(join([b.top, b.edge]), lever, 'reset hammer'));
  }
  fix(hamPivot, 0.62, UPPER_Z + 0.1, BRIDGE_Z - 0.02, -35);
  fix(C(10.75, 231), 0.34, UPPER_Z + 0.2, UPPER_Z + 0.36, 20);

  // ---- the still meshes
  const fixed = new THREE.Group();
  fixed.name = 'plates and bridges';
  const mats = { perlage, stripes, deck, lever, polished: F.polished, black, ruby, gold: F.gold, shadow: F.shadow };
  for (const [key, list] of Object.entries(still)) if (list.length) fixed.add(mesh(join(list), mats[key], `movement-${key}`));
  group.add(fixed);


  // ---- the dusk under the parts
  const wheels = [hole(WIND_TOP, 2.6, 28), hole(WIND_RIGHT, 1.95, 28)];
  const opOutline = ribbon([...arcC(11.2, 338, 300, [0, 0], 4.75), [-9.95, 3.2], [-9.0, 2.05]], 0.8);
  const lay = (tops, shapes, name) => {
    const m = mesh(lifted(tops), dusk(shapes, aniso), name);
    m.renderOrder = 2;
    group.add(m);
  };
  lay([floor], [...under, ...wheels, hole(BALANCE, 3.7, 40), hole(FOURTH, 2.3, 32)], 'dusk on the main plate');
  lay(deckTops, [outline, ...wheels, ...under.slice(4), opOutline], 'dusk on the deck');
  lay(upperTops, [...over, opOutline, hole(BALANCE, 3.7, 40)], 'dusk on the plates');

  // ---- the rotor
  const rotor = new THREE.Group();
  rotor.name = 'rotor';
  {
    const body = plate(rotorOutline(), { holes: [ringPts(2.1, 56), ...rotorOpenings()], z0: ROTOR_Z0, z1: ROTOR_Z1, bevel: 0.09, holeBevel: 0.08 });
    rotor.add(mesh(body.top, sunray, 'rotor'));
    const polished = [body.edge], shadow = [];
    // the bearing: a turned disc held by three screws, with the rotor's own jewel in the middle
    const disc = plate(ringPts(1.86, 56), { holes: [ringPts(0.46, 20), ...[0, 1, 2].map(k => hole(polar(1.08, 35 + 120 * k), 0.47, 18))], z0: ROTOR_Z0, z1: ROTOR_Z1 + 0.06, bevel: 0.07, holeBevel: 0.05 });
    rotor.add(mesh(disc.top, steelGrain, 'rotor bearing'));
    polished.push(disc.edge);
    [0, 1, 2].forEach(k => { const s = screw(polar(1.08, 35 + 120 * k), 0.42, ROTOR_Z1 - 0.2, ROTOR_Z1 + 0.04, 20 + 55 * k); polished.push(s.head); shadow.push(s.slot); });
    shadow.push(flatDisc(2.16, 56, ROTOR_Z1 - 0.16));
    const j = jewel([0, 0], 0.46, ROTOR_Z1);
    polished.push(j.pivot);
    rotor.add(mesh(join(polished), F.polished, 'rotor-polished'), mesh(join(shadow), F.shadow, 'rotor-recesses'), mesh(loose(j.stone), ruby, 'rotor-jewel'));
  }
  rotor.rotation.z = ROTOR_REST;
  group.add(rotor);

  // ---- the motion
  const hang = rotorSwing({ heavy: -Math.PI / 2, rest: ROTOR_REST, pull: 34, drag: 1.5, rotor, clear: 230 });
  const AMPLITUDE = 2.3;          // the balance swings about 130 degrees either side of rest
  const FORK = 11 * DEG;
  let chrono = null;
  const seen = { running: false, elapsed: 0 };
  const act = { steps: 0, turned: 0, engaged: 0, strike: 0 };

  const tick = (date, dt, camera, parent) => {
    // the escapement keeps the clock's time: a frozen clock gives a still movement
    const b = beat(date, 4), ms = date.getTime();
    balance.rotation.z = AMPLITUDE * b.swing;
    spring.userData.wind(AMPLITUDE * b.swing);
    escape.rotation.z = -((b.beats % (ESCAPE_TEETH * 2)) - 1 + b.step) * (TAU / (ESCAPE_TEETH * 2));
    fork.rotation.z = FORK * (b.beats % 2 ? 1 : -1) * (2 * b.step - 1);
    const turn = period => TAU * (((ms % period) + period) % period) / period;
    fourth.rotation.z = -turn(60000);        // the fourth wheel goes round once a minute
    third.rotation.z = turn(450000);

    // the rotor hangs toward whatever is down on the screen, and winds through its two wheels as it goes
    const a = hang.step(dt, camera, parent, frozen);
    rotor.rotation.z = a;
    windTop.rotation.z = 2.6 * (a - ROTOR_REST);
    windRight.rotation.z = -3.1 * (a - ROTOR_REST);

    // the chronograph: each start and stop indexes the column wheel by a tooth and rocks the operating lever;
    // a reset swings the hammer in and lets it go
    if (chrono) {
      if (chrono.running !== seen.running) act.steps++;
      if (!chrono.running && seen.elapsed > 0 && chrono.elapsed === 0) act.strike = 1;
      seen.running = chrono.running; seen.elapsed = chrono.elapsed;
    }
    const ease = frozen ? 1 : Math.min(1, dt * 16);
    act.turned += (act.steps - act.turned) * ease;
    act.engaged += ((seen.running ? 1 : 0) - act.engaged) * ease;
    act.strike = frozen ? 0 : Math.max(0, act.strike - dt * 3.2);
    column.rotation.z = 0.19 - act.turned * COLUMN_STEP;
    // the lever dips as the wheel passes under its beak, and rests a little lower while the chronograph runs
    const pass = Math.sin(Math.PI * Math.min(1, Math.abs(act.steps - act.turned)));
    operating.rotation.z = -(1.1 * act.engaged + 1.6 * pass) * DEG;
    hammer.rotation.z = 5.5 * DEG * Math.sin(Math.PI * act.strike);
  };

  // the parts that move, by name, for whoever wants to check that they do
  const moving = { balance, hairspring: spring, escape, fork, fourth, third, rotor, windTop, windRight, column, operating, hammer };
  return { group, tick, follow(c) { chrono = c; }, moving };
}
