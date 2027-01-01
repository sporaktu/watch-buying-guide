// The Breitling Manufacture Calibre B01 as it shows through the Navitimer's sapphire back: the striped bridge with
// its ten rubies and gilt lettering, the column wheel and chronograph levers, the gilt train wheels, the balance
// under its cock, and the skeleton rotor with its heavy rim.
//
// The layout is measured from Breitling's own straight-on picture of the AB0139's back (see NOTES.md). Positions
// read off that picture are written in its pixels and turned into millimetres by px(), so a figure here can be
// checked against the picture directly. Everything is built facing +Z with 12 o'clock at +Y, as the back group
// expects; seen from behind the watch, +X is to the right.
//
// Heights, in mm above the back group's floor: main plate 0.10, escapement 0.12 to 0.20, train wheels 0.20 to
// 0.42, balance 0.32 to 0.50, bridges up to 0.72, balance cock up to 0.92, and nothing that stands still rises
// past 1.0, because the rotor sweeps over all of it from 0.98 up. The glass is at 1.66.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, lathe, merge, rng } from '../../kit/geo.js';
import { arcLetters } from '../../kit/type.js';
import {
  makeFinishes, CALIBRE, plate, wheel, jewel, screw, columnWheel, hairspring, ringPts, centred, beat, rotorSwing,
} from '../../kit/finishes.js';
import { D } from './dims.js';

// ------------------------------------------------------------------------------------------------ measuring

// The reference picture's window is 495 px in radius about (523, 519); ours is D.windowR.
const K = D.windowR / 495;
const px = (x, y) => [(x - 523) * K, (519 - y) * K];
const pxs = (...xy) => { const out = []; for (let i = 0; i < xy.length; i += 2) out.push(px(xy[i], xy[i + 1])); return out; };
/** A point at radius r and angle deg (anticlockwise from +X) about c. */
const pol = (r, deg, c = [0, 0]) => [c[0] + r * Math.cos(deg * DEG), c[1] + r * Math.sin(deg * DEG)];
const arcP = (r, a0, a1, n = 24, c = [0, 0]) => Array.from({ length: n + 1 }, (_, i) => pol(r, a0 + (a1 - a0) * i / n, c));
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** A smooth curve through the points (Catmull-Rom), `sub` steps between each pair. */
function spline(pts, sub = 5, closed = false) {
  const n = pts.length, out = [];
  const at = i => (closed ? pts[((i % n) + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    for (let s = 0; s < sub; s++) {
      const t = s / sub, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(k => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t
        + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3)));
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}

/** The outline of a lever or spring: a smooth path given a width (w at the start, w1 at the end), ends rounded. */
function ribbon(path, w, { w1 = w, cap = 5, sub = 6 } = {}) {
  const p = path.length > 2 ? spline(path, sub) : path, n = p.length, L = [], R = [], dir = [];
  for (let i = 0; i < n; i++) {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)];
    const th = Math.atan2(b[1] - a[1], b[0] - a[0]), h = (w + (w1 - w) * i / (n - 1)) / 2;
    dir.push(th);
    L.push([p[i][0] - Math.sin(th) * h, p[i][1] + Math.cos(th) * h]);
    R.push([p[i][0] + Math.sin(th) * h, p[i][1] - Math.cos(th) * h]);
  }
  const round = (c, th, h) => {
    const out = [];
    for (let k = 1; k < cap; k++) { const a = th + Math.PI / 2 - Math.PI * k / cap; out.push([c[0] + h * Math.cos(a), c[1] + h * Math.sin(a)]); }
    return out;
  };
  return [...L, ...round(p[n - 1], dir[n - 1], w1 / 2), ...R.reverse(), ...round(p[0], dir[0] + Math.PI, w / 2)];
}

// --------------------------------------------------------------------------------------------- the lettering

/**
 * A canvas drawn in millimetres over the rectangle from (x0, y0), `wmm` wide, with +Y up, and the texture that
 * lays it over parts whose UVs are their own (x, y) in mm.
 */
function sheet(w, h, x0, y0, wmm, base = '#ffffff') {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  // drawn by the processor (willReadFrequently): a canvas kept on the graphics card can come back blank when the
  // card is short of memory, and a blank sheet reads as one large engraving, which turns the whole part black
  const x = c.getContext('2d', { willReadFrequently: true }), k = w / wmm, hmm = h / k;
  x.fillStyle = base; x.fillRect(0, 0, w, h);
  x.setTransform(k, 0, 0, -k, -x0 * k, h + y0 * k);
  const texture = aniso => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = aniso;
    t.repeat.set(1 / wmm, 1 / hmm);
    t.offset.set(-x0 / wmm, -y0 / hmm);
    return t;
  };
  return { x, texture };
}

const GILT_INK = '#c99b45';       // the gold filling of the engraving
const TEXT = {
  bridge: ['SWISS', 'MADE', 'FORTY SEVEN 47', 'JEWELS'],
  cock: 'BREITLING',
  rotor: 'BREITLING',
  rim: 'CHRONOMETRE OFFICIELLEMENT CERTIFIE',
};

// ------------------------------------------------------------------------------------------------- the calibre

const BRIDGE_TOP = 0.72;
const STRIPE = { width: 1.37, angle: 42 * DEG };      // the bridge's Geneva stripes: 1.37 mm wide, leaning 42 degrees
const BALANCE = [4.94, -6.04];                        // the balance staff: 7.8 mm from the centre, toward 4 o'clock
const ESCAPE = [7.99, -2.43];
const PALLET = [6.5, -4.2];
const COLUMN = px(345, 318);
const HZ = 4;                                         // 28,800 beats an hour
const AMPLITUDE = 270 * DEG;
const ESCAPE_TEETH = 20;
const COLUMN_PILLARS = 6;

export function buildMovement({ M, frozen = false }) {
  const F = makeFinishes(M);
  const aniso = M.maxAniso;
  const group = new THREE.Group();
  group.name = 'movement';
  const rnd = rng(47);
  const mesh = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; return m; };

  // ---- lettering
  const bridgeSheet = sheet(2048, 1414, -9.2, -12.6, 19.4);
  {
    const x = bridgeSheet.x, o = { weight: 600, inward: true };
    x.fillStyle = GILT_INK;
    arcLetters(x, TEXT.bridge[0], 5.6, 258, 0.5, { ...o, fit: 2.2 });
    arcLetters(x, TEXT.bridge[1], 5.55, 214, 0.5, { ...o, fit: 1.95 });
    arcLetters(x, TEXT.bridge[2], 6.92, 239.5, 0.5, { ...o, fit: 5.2 });
    arcLetters(x, TEXT.bridge[3], 7.12, 197, 0.5, { ...o, fit: 2.45 });
    // the maker's name on the foot of the balance cock is cut and left unfilled
    x.fillStyle = '#7d8086';
    arcLetters(x, TEXT.cock, 11.42, 146.5, 0.4, { weight: 500, inward: true, fit: 3.2 });
  }
  const rotorSheet = sheet(2048, 588, -8, -10.9, 16);
  {
    const x = rotorSheet.x;
    x.fillStyle = GILT_INK;
    arcLetters(x, TEXT.rotor, 9.5, 180, 1.25, { weight: 500, inward: true, fit: 11.4 });
    // the cartouche round it: its top follows the inner edge of the crescent and its foot the rim
    x.strokeStyle = GILT_INK; x.lineWidth = 0.085; x.lineJoin = 'round';
    x.beginPath();
    const top = arcP(18.18, -112.3, -67.7, 40, [0, 9.8]), foot = arcP(10.42, -45.2, -134.8, 40);
    [...top, [7.52, -7.08], ...foot, [-7.52, -7.08]].forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
    x.closePath(); x.stroke();
  }
  // the rim is dark and its lettering pale, so this sheet tints the metal and is not an engraving
  const rimSheet = sheet(2048, 790, -12.7, -12.7, 25.4, '#3f4146');
  rimSheet.x.fillStyle = '#eeeeee';
  arcLetters(rimSheet.x, TEXT.rim, 11.68, 180, 0.62, { weight: 500, inward: true, fit: 128 * DEG * 11.68 });

  // ---- metals
  const mats = {
    plate: F.perlage({ pitch: 0.5, spot: 0.5, dish: 0.04, color: 0xa9abb0, roughness: 0.38, anisotropy: 0.55 }),
    bridge: F.stripes({ ...STRIPE, color: 0xc9cbcf, map: bridgeSheet.texture(aniso) }),
    grain: F.grain({ color: 0xb3b5ba, roughness: 0.32 }),
    grainDark: F.grain({ color: 0x84868b, roughness: 0.36 }),
    steel: F.brushed({ color: 0xaeb0b5, angle: 28 * DEG, roughness: 0.3 }),
    polish: F.polished,
    dark: new THREE.MeshPhysicalMaterial({ color: 0x4d5056, metalness: 1, roughness: 0.2 }),
    gold: F.gold,
    gilt: F.grain({ color: CALIBRE.gilt, ownCentre: true, fine: 0.03 }),
    ruby: F.ruby,
    shadow: F.shadow,
  };
  const giltTurning = F.grain({ color: CALIBRE.gilt, fine: 0.03 });     // wheels that turn carry their own centre
  const steelTurning = F.grain({ color: CALIBRE.steel, fine: 0.03 });

  // Everything that stands still is gathered by metal and drawn as one mesh each.
  const bins = {};
  const plain = g => {
    const out = g.index ? g.toNonIndexed() : g;
    for (const name of Object.keys(out.attributes)) if (!['position', 'normal', 'uv', 'finCentre'].includes(name)) out.deleteAttribute(name);
    return out;
  };
  const put = (bin, ...geos) => { for (const g of geos) if (g) (bins[bin] ||= []).push(plain(g)); };

  const setJewel = (at, r, z, chaton = 0) => {
    const j = jewel(at, r, z, { chaton });
    put('ruby', j.stone); put('polish', j.pivot); put('gold', j.chaton);
  };
  const setScrew = (at, r, z0, z1, dark = false) => {
    const s = screw(at, r, z0, z1, rnd() * 180);
    put(dark ? 'dark' : 'polish', s.head); put('shadow', s.slot);
  };
  const hole = (at, r, z) => {
    const g = new THREE.CircleGeometry(r, 16); g.translate(at[0], at[1], z + 0.004); put('shadow', g);
  };
  /**
   * A bridge or plate with what is set into it. jewels: [x, y, radius, chaton]; screws: [x, y, radius, dark].
   * Stones sit a little below the surface in a polished sink, as pressed jewels do, and screws in a countersink.
   */
  const slab = (bin, outline, z0, z1, { jewels = [], screws = [], holes = [], bevel = 0.07, sink = 0.05 } = {}) => {
    const cut = [...holes];
    for (const j of jewels) cut.push(ringPts((j[2] || 0.5) + (j[3] || 0), 24, j[0], j[1]));
    for (const s of screws) cut.push(ringPts((s[2] || 0.5) + 0.04, 24, s[0], s[1]));
    const p = plate(outline, { holes: cut, z0, z1, bevel, holeBevel: sink });
    put(bin, p.top); put('polish', p.edge);
    for (const j of jewels) setJewel(j, j[2] || 0.5, z1 - (j[3] ? -0.01 : 0.035), j[3] || 0);
    for (const s of screws) setScrew(s, s[2] || 0.5, z0, z1 - 0.015, s[3]);
  };
  /** A gilt wheel that stands still. */
  const stillWheel = (at, o) => {
    const w = wheel(o);
    for (const g of [w.top, w.edge]) g.translate(at[0], at[1], 0);
    put('gilt', centred(w.top, at)); put('gold', w.edge);
  };
  /** A wheel that turns: its own little group on its arbor. */
  const turning = (name, at, o, top, edge = F.gold) => {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(at[0], at[1], 0);
    const w = wheel(o);
    g.add(mesh(w.top, top, `${name} face`), mesh(w.edge, edge, `${name} edge`));
    group.add(g);
    return g;
  };

  // ---- main plate, pearled, and the dark wall of the case round it
  const R = D.windowR + 0.6;
  const floor = lathe([[[R, 0.1], [0, 0.1]]], { segs: 96 });
  for (let i = 0, p = floor.attributes.position; i < p.count; i++) floor.attributes.uv.setXY(i, p.getX(i), p.getY(i));
  put('plate', floor);
  group.add(mesh(lathe([[[R, 0.1], [R, 1.2]]], { segs: 96 }), M.dark, 'movement ring'));

  // ---- the chronograph's own floor, a darker grained plate under the levers from 12 round to 8 o'clock
  slab('grainDark', [...arcP(12.3, 96, 212, 40), ...arcP(7.0, 212, 96, 30)], 0.1, 0.24, { bevel: 0.04 });

  // ---- the plates to the right of the bridge: two grained crescents and a darker one above them
  slab('grain', [...arcP(9.83, -8, 70, 30), ...arcP(7.9, 70, -8, 30)], 0.1, 0.58, {
    screws: [[...px(807, 210), 0.4]], bevel: 0.05,
  });
  slab('grain', [...arcP(11.48, -22, 58, 30), ...arcP(9.83, 58, -22, 30)], 0.1, 0.5, {
    screws: [[...px(920, 582), 0.56], [...px(839, 148), 0.44, true]], bevel: 0.05,
  });
  slab('grainDark', [...arcP(12.05, 56, 82, 14), ...arcP(10.0, 82, 56, 14)], 0.1, 0.64, {
    screws: [[...px(714, 72), 0.44, true], [...px(777, 107), 0.44, true]], bevel: 0.05,
  });
  for (const [x, y, r] of [[859, 190, 0.17], [841, 259, 0.17], [896, 331, 0.2], [837, 351, 0.15], [885, 355, 0.26]]) hole(px(x, y), r, x < 850 ? 0.58 : 0.5);
  // a steel-ringed post through the inner crescent
  {
    const at = px(839, 421), ring = plate(ringPts(0.4, 20, at[0], at[1]), { holes: [ringPts(0.2, 14, at[0], at[1])], z0: 0.5, z1: 0.63, bevel: 0.04 });
    put('polish', ring.top, ring.edge); hole(at, 0.2, 0.56);
  }

  // ---- gilt wheels of the going train and the winding, deep under the bridges
  stillWheel(px(770, 615), { r: 1.75, teeth: 60, depth: 0.1, spokes: 5, z0: 0.2, z1: 0.28 });
  stillWheel(px(232, 655), { r: 2.1, teeth: 70, depth: 0.1, spokes: 5, z0: 0.24, z1: 0.36 });
  // the wheel under the bridge's nose turns with the chronograph, and the one by its foot once a minute
  const chronoWheel = turning('chronograph wheel', px(590, 282), { r: 2.58, teeth: 84, depth: 0.1, rim: 0.3, hub: 0.5, spokes: 4, spokeW: 0.2, z0: 0.3, z1: 0.42 }, giltTurning);
  const fourthWheel = turning('fourth wheel', px(527, 790), { r: 2.2, teeth: 72, depth: 0.1, rim: 0.3, hub: 0.48, spokes: 5, spokeW: 0.24, z0: 0.3, z1: 0.42 }, giltTurning);

  // ---- the bridge: one rhodium piece from the upper right round the centre to the lower left, striped, its
  // edges bevelled and polished, ten rubies pressed straight into it
  {
    const finger = px(526, 789);
    const outline = [
      ...spline(pxs(548, 362, 552, 330, 556, 300, 568, 250, 608, 230, 640, 214), 4),
      ...arcP(327 * K, 69, -3, 36).slice(1),
      ...spline(pxs(850, 536, 815, 578, 770, 602, 712, 607, 660, 642, 604, 700, 574, 740, 562, 776), 4).slice(1),
      ...arcP(38 * K, 20, -110, 10, finger).slice(1),
      // the lower left edge runs round the centre just outside the lettering (the photographs with the rotor
      // turned away show about one letter's height of metal below FORTY SEVEN 47 and JEWELS)
      ...spline(pxs(513, 825, 459, 819, 393, 797, 326, 754, 272, 695, 238, 628, 226, 565, 232, 500, 245, 420, 270, 395), 4).slice(1),
      ...spline(pxs(270, 395, 330, 392, 400, 378, 455, 392, 500, 372, 548, 362), 4).slice(1, -1),
    ];
    slab('bridge', outline, 0.52, BRIDGE_TOP, {
      jewels: pxs(590, 282, 704, 324, 708, 446, 797, 520, 259, 521, 409, 669, 467, 708, 526, 789),
      screws: [[...px(341, 644), 0.55], [...px(737, 565), 0.55]],
    });
  }

  // ---- the chronograph: a steel plate carrying the column wheel, and the levers that read it
  {
    const outline = spline(pxs(297, 213, 493, 200, 503, 255, 482, 330, 440, 372, 380, 392, 310, 400, 262, 478, 236, 478, 236, 395, 262, 300), 3, true);
    slab('steel', outline, 0.1, 0.6, { holes: [ringPts(1.82, 36, COLUMN[0], COLUMN[1])], screws: [[...px(467, 340), 0.42]], bevel: 0.06 });
    // the stone beside the column wheel stands in a boss of its own
    slab('steel', ringPts(0.82, 24, ...px(454, 280)), 0.58, 0.7, { jewels: [[...px(454, 280), 0.45]], bevel: 0.05 });
  }
  const column = new THREE.Group();
  column.name = 'column wheel';
  column.position.set(COLUMN[0], COLUMN[1], 0);
  {
    // six pillars, as the stripped-down movement shows (Breitling's own drawing of the back shows more)
    const c = columnWheel({ r: 1.55, pillars: COLUMN_PILLARS, z0: 0.3, base: 0.18, z1: 0.8 });
    column.add(mesh(c.top, steelTurning, 'column wheel faces'), mesh(merge([c.edge, c.screwHead].map(plain)), F.polished, 'column wheel sides'), mesh(c.screwSlot, F.shadow, 'column wheel slot'));
  }
  group.add(column);

  /** A lever or spring that stands still. */
  const lever = (path, w, z0, z1, o = {}) => {
    const p = plate(ribbon(path, w, o), { z0, z1, bevel: Math.min(0.06, w * 0.18) });
    put('steel', p.top); put('polish', p.edge);
  };
  lever(pxs(95, 470, 118, 380, 150, 300, 190, 235, 230, 180, 280, 140, 330, 112, 380, 92, 430, 77, 500, 62), 0.7, 0.3, 0.6, { w1: 0.46 });
  lever(pxs(236, 150, 285, 112, 335, 84, 392, 62, 455, 46), 0.34, 0.3, 0.72);
  lever(pxs(540, 108, 600, 96, 662, 136), 1.0, 0.3, 0.66, { w1: 0.86 });
  setScrew(px(583, 100), 0.34, 0.6, 0.72);
  setScrew(px(650, 128), 0.3, 0.6, 0.72);
  setScrew(px(111, 377), 0.46, 0.4, 0.66, true);
  // the blocks at 9 o'clock
  slab('steel', spline(pxs(70, 480, 130, 470, 180, 500, 200, 560, 175, 630, 120, 640, 75, 600, 60, 540), 3, true), 0.1, 0.56, { screws: [[...px(130, 556), 0.42]], bevel: 0.06 });
  // a stone in a gold setting with a steel collar, above them
  {
    const at = px(161, 418), collar = plate(ringPts(0.74, 24, at[0], at[1]), { holes: [ringPts(0.56, 20, at[0], at[1])], z0: 0.1, z1: 0.5, bevel: 0.04 });
    put('polish', collar.top, collar.edge);
    setJewel(at, 0.3, 0.5, 0.26);
  }

  /** A lever that rocks about a screw: the group sits on its pivot and the path is given from there. */
  const rocker = (name, pivot, path, w, z0, z1, o = {}) => {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(pivot[0], pivot[1], 0);
    const p = plate(ribbon(path.map(q => [q[0] - pivot[0], q[1] - pivot[1]]), w, o), { z0, z1, bevel: 0.05 });
    const s = screw([0, 0], 0.36, z1 - 0.05, z1 + 0.1, rnd() * 180);
    g.add(mesh(p.top, mats.steel, `${name} face`), mesh(merge([p.edge, s.head].map(plain)), F.polished, `${name} edge`), mesh(s.slot, F.shadow, `${name} slot`));
    group.add(g);
    return g;
  };
  // The coupling lever drops between two pillars to run the chronograph; the hammer falls on a reset.
  const coupling = rocker('coupling lever', px(352, 154), [px(352, 154), px(334, 205), pol(1.72, 96, COLUMN)], 0.62, 0.62, 0.8, { w1: 0.4 });
  const hammer = rocker('hammer', px(470, 225), [px(470, 225), px(442, 262), pol(1.74, 20, COLUMN)], 0.7, 0.62, 0.8, { w1: 0.42 });

  // ---- the escapement, under the balance: escape wheel, pallet fork with its two ruby pallets
  const escape = turning('escape wheel', ESCAPE, { r: 1.5, teeth: ESCAPE_TEETH, depth: 0.36, club: true, rim: 0.13, hub: 0.3, spokes: 4, spokeW: 0.16, z0: 0.12, z1: 0.19, bevel: 0.015 }, steelTurning, F.polished);
  const fork = new THREE.Group();
  fork.name = 'pallet fork';
  fork.position.set(PALLET[0], PALLET[1], 0);
  fork.rotation.z = Math.atan2(BALANCE[1] - PALLET[1], BALANCE[0] - PALLET[0]);     // its lever points at the balance
  {
    const body = plate([
      [-0.2, -0.22], [-1.2, -1.02], [-1.38, -0.86], [-0.52, 0], [-1.38, 0.86], [-1.2, 1.02], [-0.2, 0.22],
      [1.7, 0.1], [1.78, 0.34], [2.02, 0.34], [2.02, 0.16], [1.9, 0.1], [1.9, -0.1], [2.02, -0.16], [2.02, -0.34], [1.78, -0.34], [1.7, -0.1],
    ], { z0: 0.12, z1: 0.2, bevel: 0.02 });
    const stones = [1, -1].map(s => { const g = new THREE.BoxGeometry(0.36, 0.15, 0.13).toNonIndexed(); g.rotateZ(s * 0.5); g.translate(-1.22, s * 0.92, 0.17); return g; });
    fork.add(mesh(merge([body.top, body.edge].map(plain)), F.polished, 'pallet fork body'), mesh(merge(stones), F.ruby, 'pallets'));
  }
  const forkRest = fork.rotation.z;
  group.add(fork);
  // the little bridge that holds the escape wheel, with its gold setting
  {
    const anchor = px(920, 582);
    slab('grain', ribbon([ESCAPE, lerp(ESCAPE, anchor, 0.55)], 1.5, { w1: 1.3 }), 0.52, 0.66, { jewels: [[...ESCAPE, 0.34, 0.3]], bevel: 0.05 });
  }

  // ---- the balance: gilt wheel, spring, and the cock that carries it from a foot by the rim
  const balance = new THREE.Group();
  balance.name = 'balance wheel';
  balance.position.set(BALANCE[0], BALANCE[1], 0);
  {
    const w = wheel({ r: 3.85, rim: 0.42, hub: 0.56, spokes: 4, spokeW: 0.4, z0: 0.32, z1: 0.5, bevel: 0.05, round: 80, phase: 20 * DEG });
    const collet = plate(ringPts(0.4, 20), { z0: 0.5, z1: 0.7, bevel: 0.03 });
    balance.add(mesh(w.top, giltTurning, 'balance face'), mesh(merge([w.edge, collet.top, collet.edge].map(plain)), F.gold, 'balance edge'));
  }
  group.add(balance);
  const spring = hairspring({ r0: 0.42, r1: 1.95, turns: 9, width: 0.032, z: 0.54, height: 0.1 });
  spring.position.set(BALANCE[0], BALANCE[1], 0);
  group.add(spring);
  {
    // the cock: a foot along the rim and an arm reaching over the balance to a boss round the staff
    const from = pol(10.5, -51), th = Math.atan2(BALANCE[1] - from[1], BALANCE[0] - from[0]) / DEG;
    const side = (r, s, c) => pol(r, th + s * 90, c);
    const outline = [
      ...arcP(12.25, -74, -46, 14),
      side(1.0, -1, from), side(0.78, -1, BALANCE),
      ...arcP(1.12, th - 90, th + 90, 14, BALANCE).slice(1, -1),
      side(0.78, 1, BALANCE), side(1.0, 1, from),
      ...arcP(10.5, -56.6, -74, 8),
    ];
    // the foot's screw sits at its far end, clear of the maker's name
    const footScrew = pol(11.36, -70.4);
    slab('bridge', outline, 0.72, 0.92, { jewels: [[...BALANCE, 0.4, 0.46]], screws: [[...footScrew, 0.42]], bevel: 0.06 });
    const foot = plate([...arcP(12.25, -74, -46, 10), ...arcP(10.55, -46, -74, 10)], { z0: 0.1, z1: 0.72, bevel: 0 });
    put('polish', foot.edge);
    // the regulator: a steel collar round the setting with a pointer to its scale, and the stud that holds the spring
    const collar = plate(ringPts(1.24, 28, ...BALANCE), { holes: [ringPts(0.9, 24, ...BALANCE)], z0: 0.9, z1: 0.965, bevel: 0.03 });
    const index = plate(ribbon([pol(1.0, th + 140, BALANCE), pol(2.5, th + 152, BALANCE)], 0.5, { w1: 0.2 }), { z0: 0.9, z1: 0.96, bevel: 0.03 });
    put('polish', collar.top, collar.edge, index.top, index.edge);
    const stud = plate(ringPts(0.3, 4, BALANCE[0] + 1.95, BALANCE[1], 45 * DEG), { z0: 0.52, z1: 0.72, bevel: 0.03 });
    put('gold', stud.top, stud.edge);
  }

  // ---- what stands still, one mesh a metal
  for (const [name, list] of Object.entries(bins)) {
    for (const g of list) if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (name !== 'gilt') for (const g of list) g.deleteAttribute('finCentre');
    group.add(mesh(merge(list), mats[name], `movement ${name}`));
  }

  // ---- the rotor: a rhodium skeleton with straight stripes (collar, two slotted spokes, a crescent carrying the
  // name) and a heavy dark rim, turning on a ball bearing whose three screws stay with the bridge
  const rotor = new THREE.Group();
  rotor.name = 'rotor';
  {
    const A = pol(3.76, -14), B = pol(11.0, -18.5), C = pol(3.76, -46), E = [8.34, -5.66];
    const mirror = p => [-p[0], p[1]];
    const outline = [...arcP(3.76, -14, 194, 44), ...arcP(11.0, -161.5, -18.5, 56)];
    const opening = [...arcP(3.76, -46, -134, 18), mirror(E), ...arcP(17.6, -118.28, -61.72, 28, [0, 9.8]).slice(1, -1), E];
    const slot = (s0, s1, t0, t1, flip) => {
      const P = (t, s) => { const p = lerp(lerp(A, B, t), lerp(C, E, t), s); return flip ? mirror(p) : p; };
      const sm = (s0 + s1) / 2, q = (s1 - s0) * 0.22, d = 0.014;
      return [
        P(t0, s0), P(t1, s0), P(t1 + d * 0.75, s0 + q), P(t1 + d, sm), P(t1 + d * 0.75, s1 - q),
        P(t1, s1), P(t0, s1), P(t0 - d * 0.75, s1 - q), P(t0 - d, sm), P(t0 - d * 0.75, s0 + q),
      ];
    };
    const holes = [ringPts(2.66, 56), opening];
    for (const flip of [false, true]) holes.push(slot(0.4, 0.56, 0.14, 0.9, flip), slot(0.7, 0.84, 0.2, 0.9, flip));
    const body = plate(outline, { holes, z0: 1.04, z1: 1.28, bevel: 0.09, holeBevel: 0.07 });
    const rim = plate([...arcP(12.36, -161.5, -18.5, 56), ...arcP(10.98, -18.5, -161.5, 56)], { z0: 0.98, z1: 1.33, bevel: 0.06 });
    // the bearing's outer race, knurled, turns with the rotor
    const race = plate(ringPts(2.7, 144).map((p, i) => (i % 2 ? [p[0] * 0.972, p[1] * 0.972] : p)), { holes: [ringPts(1.93, 48)], z0: 1.04, z1: 1.4, bevel: 0, holeBevel: 0.05 });
    rotor.add(
      mesh(body.top, F.stripes({ width: 1.88, angle: 90 * DEG, centre: [0.94, 0], dish: 0.055, color: 0xcdcfd3, map: rotorSheet.texture(aniso), engrave: 0.04 }), 'rotor plate'),
      mesh(rim.top, F.grain({ color: 0xe4e4e6, roughness: 0.36, tint: true, map: rimSheet.texture(aniso) }), 'rotor rim'),
      mesh(race.top, steelTurning, 'rotor bearing'),
      mesh(merge([body.edge, rim.edge, race.edge].map(plain)), F.polished, 'rotor edges'),
    );
  }
  group.add(rotor);
  // the hub that stays with the bridge: a dark steel disc, three screws and the stone of the rotor's arbor
  {
    const at = [150, 30, -90].map(a => pol(0.94, a));
    const disc = plate(ringPts(1.88, 48), { holes: [...at.map(p => ringPts(0.46, 20, p[0], p[1])), ringPts(0.26, 16)], z0: 1.0, z1: 1.36, bevel: 0.05, holeBevel: 0.03 });
    const parts = { polish: [disc.edge], shadow: [], ruby: [] };
    at.forEach(p => { const s = screw(p, 0.42, 1.2, 1.43, rnd() * 180); parts.polish.push(s.head); parts.shadow.push(s.slot); });
    const j = jewel([0, 0], 0.26, 1.35);
    parts.ruby.push(j.stone); parts.polish.push(j.pivot);
    group.add(
      mesh(disc.top, F.sunburst({ color: 0x8e9197, rays: 420, roughness: 0.3 }), 'rotor hub'),
      mesh(merge(parts.polish.map(plain)), F.polished, 'rotor hub screws'),
      mesh(merge(parts.shadow.map(plain)), F.shadow, 'rotor hub slots'),
      mesh(merge(parts.ruby.map(plain)), F.ruby, 'rotor hub jewel'),
    );
  }

  // ------------------------------------------------------------------------------------------------ the motion
  //
  // The escapement runs off the clock, so a frozen clock gives a still movement and two screenshots match. The
  // rotor hangs toward the bottom of the screen. The chronograph parts follow the stopwatch the pushers drive.
  const swing = rotorSwing({ heavy: -Math.PI / 2, rest: 0, rotor, clear: 203 });
  const chronoState = { presses: 0, running: null, back: null, column: 0, coupling: 0, hammer: 0 };
  const ease = (from, to, dt, rate) => (frozen ? to : from + (to - from) * Math.min(1, dt * rate));

  function tick(date, dt, camera, chrono) {
    const b = beat(date, HZ);
    balance.rotation.z = b.swing * AMPLITUDE;
    spring.userData.wind(balance.rotation.z);
    // one tooth passes every two beats: the wheel jumps half a tooth as each pallet lets go
    escape.rotation.z = -((b.beats % (2 * ESCAPE_TEETH)) - 1 + b.step) * (TAU / (2 * ESCAPE_TEETH));
    fork.rotation.z = forkRest + (b.beats % 2 ? 1 : -1) * (2 * b.step - 1) * 6.5 * DEG;
    // the fourth wheel goes round once a minute, in the same jumps
    fourthWheel.rotation.z = ((b.beats % (120 * HZ)) - 1 + b.step) / (120 * HZ) * TAU;

    rotor.rotation.z = swing.step(dt, camera, group, frozen);

    if (!chrono) return;
    // every press of a pusher that takes effect turns the column wheel one ratchet tooth: start, stop and reset
    // together carry it from one pillar to the next
    const s = chronoState;
    if (s.running === null) s.running = chrono.running;
    if (chrono.running !== s.running) { s.running = chrono.running; s.presses++; }
    if (chrono.back && chrono.back !== s.back) s.presses++;
    s.back = chrono.back;
    s.column = ease(s.column, s.presses * (TAU / (3 * COLUMN_PILLARS)), dt, 16);
    column.rotation.z = -s.column;
    const zeroed = !chrono.running && chrono.elapsed === 0;
    s.coupling = ease(s.coupling, chrono.running ? 0 : 1, dt, 18);
    s.hammer = ease(s.hammer, zeroed ? 0 : 1, dt, 18);
    coupling.rotation.z = s.coupling * 2.6 * DEG;
    hammer.rotation.z = -s.hammer * 3 * DEG;
    // the chronograph wheel goes round with the seconds hand and flies back with it, the short way home as the
    // hand does (hands.js), however many minutes had run
    let shown = chrono.elapsed;
    if (chrono.back) {
      const f = chrono.back.from % 60;
      shown = (f > 30 ? f - 60 : f) * Math.pow(1 - chrono.back.t, 3);
    }
    chronoWheel.rotation.z = -(shown / 60) * TAU;
  }

  // `moving` names what turns, for checks of the motion from outside
  const moving = { balance, escape, fork, fourthWheel, rotor, column, coupling, hammer, chronoWheel };
  return { group, tick, rotor, moving, text: TEXT };
}
