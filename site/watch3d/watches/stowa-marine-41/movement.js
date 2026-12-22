// The Unitas 6498-1 in its "top finish" as the back of the Marine Original shows it: main plate, barrel bridge with the crown and
// ratchet wheels and the click, train bridge with the script Stowa, balance cock with a swan-neck regulator, the screw balance
// with its spring, the pallet bridge, and the wheels that show between them.
//
// Built facing +Z in a group turned half a turn about Y: x is to the right and y up AS THE BACK IS SEEN with 12 up (the crown is on
// the left). Heights here are counted from the bridges' faces (D.moveBottom), positive towards the back's glass.
//
// Places and outlines are [P], read off press-monochrome-review-6.jpg at 37.35 px a mm about the centre jewel, good to about 0.05 mm.
// The maker's own picture shows the same parts sheared by some 5 degrees and is used for wording only. Heights are [E]: no picture
// gives them; what covers what is as in that photograph and flieger6498-p80-7.jpg.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, roundPoly, merge, lathe } from '../../kit/geo.js';
import { plate, crossings, jewel, screw, hairspring, beat, centred } from '../../kit/finishes.js';
import { D } from './dims.js';
import { SCRIPT } from './script-mark.js';
import { movementFinish } from './movement-finish.js';
import { polar, from, move, circle, arcOf, sector, tidy, smooth, chain, bar, teeth, clubs, sink, engraved, groove, placeMark } from './movement-parts.js';

const O = [0, 0];
// NOT IN DIMS: where things stand, [P]
const AT = {
  ratchet: [-4.68, 8.41], crown: [-11.22, -0.05], click: [2.58, 12.48], balance: [10.12, -4.1],
  third: [-2.35, -6.2], fourth: [0, D.subY], escape: [4.5, -10.55], pallet: [6.9, -7.85], curb: 231.7, stud: 296.6,
};
const EDGE = D.moveR - 0.05;                          // the bridges' outer edge, hidden by the back's ring
const RECESS = [[AT.click, 2.67], [AT.ratchet, 7.1], [AT.crown, 4.62]];     // the bays the winding wheels and the click lie in
// heights from the bridges' faces, all [E] except the movement's own 4.5
const H = { bridge: -0.9, bay: -0.42, wheel: -0.95, plate: -1.15, third: -1.3, rim: -1.35, spring: -1.17, pallet: -2.0, escape: -2.42, well: -2.85, foot: -3.3 };
const ROOM = 0.75;                                    // how far anything may stand above the bridges
const AMPLITUDE = 2.4;                                // [E] the balance swings about 137 degrees either side of rest
const B = AT.balance, LEAVES = 60, COIL_R = 3.55;     // [E] where the spring's last coil leaves the spiral (degrees), and its radius there
const ARM = 249;                                      // [P] where the balance's visible arm points at rest

// blued screws in the bridges: place, radius of the head and of the cone round it, angle of the slot [P]
const SCREWS = {
  barrel: [[[7.77, 11.72], 0.98, 1.24, -45], [[-14.68, 6.78], 0.97, 1.22, -30], [[-11.67, -7.84], 1.03, 1.24, 80], [[-17.0, 2.03], 0.62, 0.73, 35]],
  train: [[[-8.09, -12.87], 1.03, 1.25, -17], [[7.36, -14.35], 1.0, 1.22, 75]],
  cock: [[[15.2, 3.7], 0.95, 1.16, -23]],
};
// jewels: place, radius of the stone and of the cone [P]
const JEWELS = { barrel: [[O, 1.2, 1.42]], train: [[AT.third, 1.03, 1.31], [AT.fourth, 1.03, 1.31], [AT.escape, 0.9, 1.21]] };
// engraved capitals, their middles [P]
const NUMBER = [['S', 4.17, 5.57], ['E', 4.69, 6.04], ['V', 5.2, 6.52], ['E', 5.72, 6.99], ['N', 6.23, 7.47], ['T', 6.75, 7.94], ['E', 7.27, 8.42], ['E', 7.78, 8.89], ['N', 8.3, 9.37],
  ['1', 5.02, 4.54], ['7', 5.36, 4.86], ['J', 6.49, 5.89], ['E', 6.98, 6.33], ['W', 7.58, 6.88], ['E', 8.21, 7.45], ['L', 8.62, 7.82], ['S', 9.13, 8.29]];
const SWISS = [['S', -9.7, -7.1], ['W', -9.19, -6.52], ['I', -8.7, -5.97], ['S', -8.32, -5.53], ['S', -7.83, -4.98]];

const rim = (d0, d1) => arcOf(O, EDGE, d0, d1, 3);
/** Points that lie past radius r from the middle, brought back to it. */
const within = (pts, r) => pts.map((p) => { const l = Math.hypot(p[0], p[1]); return l > r ? [p[0] * r / l, p[1] * r / l] : p; });
const barrelBridge = () => roundPoly([
  ...rim(212.85, 55.95), [10.36, 5.88, 0.25], [1.2, -2.54, 0.6], [-4.12, -2.62, 0.5], [-10.02, -9.52, 0.7], [-10.5, -9.89, 0.6],
].map((p) => [p[0], p[1], p[2] || 0]), 0, 6);
const trainBridge = () => roundPoly([
  ...rim(228, 313.9), [5.8, -9.45, 0.2], [0.2, -3.56, 0.4], [-3.9, -3.58, 0.35],
].map((p) => [p[0], p[1], p[2] || 0]), 0, 6);
const cock = () => roundPoly([
  ...rim(0.5, 43.2), [11.25, 9.25, 0.15], [11.31, 5.05, 0.2], ...arcOf(AT.balance, 2.35, 157.5, 393, 4),
  [12.5, -2.75, 0.12], [12.84, -3.85, 0.15], [13.13, -4.14, 0.12], [13.42, -3.88, 0.1], [15.8, -0.92, 0.2], [16.4, -0.52, 0.5],
].map((p) => [p[0], p[1], p[2] || 0]), 0, 5);

/** The swan-neck spring and the foot it grows from, one piece [P]. */
const swanNeck = () => [
  [13.06, -3.58], [13.38, -3.58], [14.9, -1.8], [15.81, -0.72],
  ...smooth([[15.76, -0.25], [15.5, 0.2], [15.46, 0.5], [15.64, 0.85], [16.2, 1.48], [16.75, 2.15], [17.05, 2.9], [17.1, 3.6], [16.9, 4.35], [16.4, 5], [15.7, 5.42], [14.9, 5.55], [14.1, 5.42], [13.4, 5], [12.93, 4.35], [12.75, 3.6], [12.68, 2.6], [12.6, 1.6], [12.44, 0.6], [12.12, -0.1], [11.72, -0.65], [11.34, -0.97]]),
  ...smooth([[11.42, -1.08], [11.95, -0.88], [12.4, -0.48], [12.72, 0.1], [12.9, 0.75], [12.99, 1.6], [13.06, 2.6], [13.12, 3.5], [13.3, 4.2], [13.72, 4.79], [14.3, 5.13], [14.95, 5.23], [15.6, 5.09], [16.15, 4.71], [16.55, 4.15], [16.71, 3.5], [16.65, 2.9], [16.35, 2.3], [15.8, 1.6], [15.33, 1.02]]),
  [14.69, 0.08], [12.8, -2.2], [12.8, -2.5],
];
/** The regulator's pointer, out of its ring [P]. */
const pointer = () => [
  ...arcOf(AT.balance, 2.2, 28, 80, 6), from(AT.balance, 2.4, 75), from(AT.balance, 2.46, 69), [11.32, -1.75], [11.62, -1.62], [13.56, 0.8], [14.29, 1.31], [13.96, 0.33],
  [12.22, -1.98], [12.14, -2.26], [12.2, -2.6], from(AT.balance, 2.46, 34), from(AT.balance, 2.4, 30),
];
/** The pallet bridge under the balance: how far its edge lies from the balance's middle, by angle [P]. */
const PALLET_EDGE = [[0, 5.3], [40, 5.4], [90, 5.42], [150, 5.4], [182, 5.45], [196, 5.0], [207, 5.05], [216, 5.5], [226, 5.92], [236, 5.88], [245, 5.2], [254, 4.83], [262, 5.0], [271, 5.27], [284, 5.42], [306, 5.35], [330, 5.3], [360, 5.3]];
const palletBridge = () => {
  const round = (k) => PALLET_EDGE.slice(0, -1).map(([a, r]) => [a + k * 360, r]);
  return smooth([...round(-1), ...round(0), ...round(1)], 8).filter(([a]) => a >= 0 && a < 360).map(([a, r]) => from(AT.balance, r, a));
};

/** A turned piece whose axis lies flat at height z, starting at `at` and running along `deg`. run: [radius, way along]. */
const along = (run, at, deg, z, segs = 18) => lathe(run, { segs }).rotateY(Math.PI / 2).rotateZ(deg * DEG).translate(at[0], at[1], z);
const flat = (outline, h) => plate(tidy(outline), { z0: h - 0.02, z1: h, bevel: 0 }).top;

/** Collects geometry by finish; done() makes one mesh of each. */
const trays = (finish) => (name, into) => {
  const lists = {};
  const lay = (g, key, c = O) => {
    const h = g.index ? g.toNonIndexed() : g;
    for (const k of Object.keys(h.attributes)) if (!['position', 'normal', 'uv'].includes(k)) h.deleteAttribute(k);
    (lists[key] ||= []).push(finish.centred.has(key) ? centred(h, c) : h);
  };
  /** A flat part: its face in one finish, its walls and bevels polished. */
  const put = (outline, z0, z1, key, { holes = [], bevel = 0.05, holeBevel = bevel, edge = 'edge', c } = {}) => {
    const p = plate(tidy(outline), { holes, z0, z1, bevel, holeBevel });
    lay(p.top, key, c); lay(p.edge, edge);
  };
  const done = () => {
    for (const [key, list] of Object.entries(lists)) {
      if (!finish.mats[key]) throw new Error(`no finish called ${key}`);      // three.js would draw it plain white
      const o = new THREE.Mesh(merge(list), finish.mats[key]);
      o.name = `${name}, ${key}`; o.receiveShadow = true;
      into.add(o);
    }
  };
  return { lay, put, done };
};

/** What the plates and bridges share: lay and put of their tray, and screws, settings and engraving made with them. */
function toolsOf({ lay, put }) {
  /** A slotted screw: its head in one finish, the floor of its slot bright. */
  const fix = (c, r, z1, deg, key = 'blue', deep = 0.5) => {
    const s = screw(c, r, z1 - deep, z1, deg, { slot: 0.125 });
    for (const g of [s.head, s.slot]) {      // the big casing screws run over the movement's edge, under the back's ring: cut off there
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const l = Math.hypot(p.getX(i), p.getY(i)), k = Math.min(1, D.moveR / l); if (k < 1) p.setXY(i, p.getX(i) * k, p.getY(i) * k); }
    }
    lay(s.head, key); lay(s.slot, 'fine');
  };
  /** What sits in a bridge's holes: the polished cones, screws and stones. Returns the holes. */
  const settings = (screws = [], jewels = []) => {
    for (const [c, r, wide, deg] of screws) {
      lay(sink(c, wide, r + 0.05), 'edge'); fix(c, r, -0.07, deg);
      lay(flat(circle(c, r + 0.07, 32), -0.5), 'shade');
    }
    for (const [c, r, wide] of jewels) {
      const j = jewel(c, r + 0.02, -0.15, { segs: 48 });
      lay(sink(c, wide, r), 'edge'); lay(j.stone, 'ruby'); lay(j.pivot, 'pinion');
    }
    return [...screws, ...jewels].map(([c, , wide]) => circle(c, wide, 48));
  };
  /** Letters cut into a bridge: their bright floors. Returns the holes. */
  const cut = (outlines, floor, key) => { for (const l of outlines) lay(flat(l, floor), key); return outlines; };
  return { lay, put, fix, settings, cut };
}

/** The closed body and the main plate with its hollows. */
function mainPlate({ lay, put, fix }) {
  lay(new THREE.CylinderGeometry(D.moveR - 0.06, D.moveR - 0.06, D.moveT + H.foot + 0.1, 128).rotateX(Math.PI / 2).translate(0, 0, (H.foot + 0.1 - D.moveT) / 2), 'dark');
  const well = (more) => within(chain([[AT.balance, 7.6 + more], [AT.escape, 3.35 + more]]), 17.85 + more);
  const barrelWell = circle(AT.ratchet, 7.75, 96), stemWell = [[-15.95, -1.35], [-14.5, -1.35], [-14.5, 1.35], [-15.95, 1.35]];
  put(circle(O, D.moveR, 120), H.foot, H.plate, 'frost', { holes: [well(0), circle(AT.third, 4.65, 90), barrelWell, stemWell], bevel: 0.05 });
  put(well(0.1), H.foot, H.well, 'well', { bevel: 0 });
  put(circle(AT.third, 4.75, 60), H.third - 0.6, H.third - 0.45, 'frost', { bevel: 0 });
  // the casing screws and their clamps, in the two corners the bridges leave open
  for (const [big, turn, small, slot, pin] of [[[11.9, 12.65], -12, [10.95, 10.6], 50, [11.78, 9.98]], [[-13.15, -11.16], 40, [-11.05, -10.9], 40, [-10.32, -11.85]]]) {
    put(circle(small, 1.32, 48), H.plate - 0.1, H.plate + 0.22, 'frost');
    fix(big, 1.22, -0.35, turn, 'blue', 0.9);
    fix(small, 0.6, H.plate + 0.42, slot, 'satin', 0.3);
    lay(flat(circle(small, 0.7, 28), H.plate + 0.24), 'shade');
    put(circle(pin, 0.4, 24), H.plate, H.plate + 0.3, 'satin');
  }
  put([[10.0, 8.52], [11.6, 8.3], [11.6, 8.62], [10.0, 8.9]], H.plate - 0.1, H.plate + 0.02, 'shade', { bevel: 0 });   // the step milled across the plate there
}

/** Barrel bridge, with the bays for the wheels. */
function barrelBridgeAndBays({ lay, put, settings }) {
  const barrelLetters = [...engraved(NUMBER, 0.8, 0.115, 42.5), ...engraved(SWISS, 0.77, 0.13, 48.6)].map((l) => tidy(l));
  for (const l of barrelLetters) { const g = groove(l, -0.02, 0.04, 0.05); lay(g.walls, 'edge'); lay(flat(g.foot, -0.07), 'bay'); }
  put(barrelBridge(), H.bridge, 0, 'rhodium', { holes: [chain(RECESS), ...settings(SCREWS.barrel, JEWELS.barrel), ...barrelLetters], bevel: 0.09, holeBevel: 0.028 });
  // the bays' floor; two windows in it show the barrel and the winding pinion
  put(chain(RECESS.map(([c, r]) => [c, r + 0.12])), H.bay - 0.12, H.bay, 'bay', { holes: [sector(AT.ratchet, 5.4, 7.04, -103, -19), sector(AT.crown, 3.2, 4.56, 152, 208)], bevel: 0, holeBevel: 0.03, c: AT.ratchet });
  put(circle(AT.ratchet, 7.2, 72), -1.1, -0.74, 'barrel', { bevel: 0, edge: 'barrel' });
  {
    const p = plate(teeth(1.22, 14, 0.42), { z0: 0, z1: 1.05, bevel: 0.03 });
    const stem = D.moveBottom - D.crownZ;       // the stem's height here
    for (const g of [p.top, p.edge]) lay(g.rotateY(-Math.PI / 2).translate(-14.68, 0, stem), 'pinion');
  }
}

/** Crown and ratchet wheels: a toothed plate, a rounded outer band, a cone down to a hollow middle. */
function windingWheels({ lay, put, fix }) {
  const facing = Math.atan2(AT.crown[1] - AT.ratchet[1], AT.crown[0] - AT.ratchet[0]);
  const winder = (name, c, n, { tip, depth, band, step, head }, phase, slot) => {
    const up = 0.1;
    put(move(teeth(tip, n, depth, { phase, winding: true }), c), -0.32, up, 'turned', { holes: [circle(c, band - 0.12, 72)], bevel: 0.03, holeBevel: 0, c });
    const turn = (run, key) => lay(lathe([run], { segs: 120 }).translate(c[0], c[1], 0), key, c);
    turn([[band, up - 0.04], [band, up + 0.02]], 'edge');
    const wide = band - step - 0.32;
    turn([0, 0.06, 0.15, 0.3, 0.45, 0.6, 0.75, 0.88, 1].map((t) => [band - wide * t, up + 0.02 + 0.09 * Math.sqrt(Math.min(1, 2.4 * t)) - 0.05 * t * t]), `${name}Out`);
    turn([[step + 0.32, up + 0.06], [step + 0.2, up + 0.03], [step + 0.08, up - 0.04], [step, up - 0.09]], `${name}Out`);
    turn([1, 0.8, 0.6, 0.4, 0.2, 0].map((t) => [head - 0.1 + (step - head + 0.1) * t, up - 0.14 + 0.05 * t * t]), `${name}In`);
    fix(c, head, 0.3, slot, 'blue', 0.5);
  };
  winder('ratchet', AT.ratchet, 57, { tip: 6.83, depth: 0.62, band: 5.93, step: 4.18, head: 1.7 }, facing, -72);               // [P] 57 teeth; the crown wheel's 36 may be one out
  winder('crown', AT.crown, 36, { tip: 4.32, depth: 0.6, band: 3.46, step: 2.61, head: 1.7 }, facing + Math.PI + Math.PI / 36, 37);
}

/** The click with its beak in the ratchet's teeth, its spring and its screw. */
function click({ put, fix }) {
  put([
    ...arcOf(AT.click, 2.5, -101, -39, 4), [3.95, 11.42], ...arcOf([4.03, 11.5], 0.12, 250, 150, 25), [3.98, 11.66], ...arcOf(AT.click, 2.5, -10, 95, 4),
    [2.1, 14.45], [1.92, 13.9], [1.66, 13.1], [1.5, 12.45], [1.1, 12.3], [0.72, 12.14], [0.74, 12.02], [1.1, 12.0], [1.5, 11.75], [1.62, 11.2], [1.78, 10.6],
  ], H.bay + 0.05, -0.02, 'satin', { bevel: 0.045 });
  put(bar(smooth([[1.75, 14.5], [1.2, 14.1], [0.75, 13.5], [0.45, 12.85], [0.32, 12.3]], 4), 0.09), H.bay + 0.02, -0.16, 'fine', { bevel: 0.025 });
  put(bar(smooth([[1.95, 13.9], [1.45, 13.45], [1.12, 12.9], [1.02, 12.45]], 4), 0.07), H.bay + 0.02, -0.2, 'fine', { bevel: 0.02 });
  put(circle([4.12, 11.32], 0.16, 16), H.bay, -0.1, 'fine', { bevel: 0.04 });
  fix([2.64, 12.44], 1.1, 0.2, 17, 'blue', 0.4);
}

/** Train bridge with the script, engraved and filled with gold. */
function trainBridgeAndScript({ put, settings, cut }) {
  const mark = placeMark(SCRIPT, [-0.35, -12.66], 2.07, 0.9);      // [P] fitted to the photograph's letters
  const script = mark.filter((l) => !l.hole).map((l) => l.pts);
  put(trainBridge(), H.bridge, 0, 'rhodium', { holes: [...settings(SCREWS.train, JEWELS.train), ...cut(script, -0.05, 'script')], bevel: 0.09, holeBevel: 0.02 });
  for (const l of mark) if (l.hole) put(l.pts, -0.12, 0, 'rhodium', { bevel: 0.02 });
}

/** The going train where it shows: centre, third and fourth wheel. */
function goingTrain({ put }) {
  const wheel = (c, r, n, depth, inner, z, phase, spokes, bevel = 0) => put(move(teeth(r, n, depth), c), z - 0.16, z, 'brass', {
    holes: crossings(1.3, inner, spokes, 0.62, { phase, steps: 14 }).map((h) => move(h, c)), bevel, edge: 'gold', c });
  wheel(O, 5.95, 80, 0.32, 4.72, H.wheel, -18 * DEG, 5, 0.02);           // [P] about 80 teeth, an arm at -18 degrees
  wheel(AT.third, 4.2, 75, 0.24, 3.45, H.third, 10 * DEG, 5);      // [P] its radius; [E] the rest
  wheel(AT.fourth, 4.1, 80, 0.22, 3.4, H.wheel, 0, 5);             // [E] hidden but for a slanted look
}

/** The pallet bridge under the balance. */
function underBalance({ lay, put, fix }) {
  const under = [[[6.75, -1.8], 0.95, -45], [[12.85, -7.1], 0.95, -80]], pins = [[6.05, -3.95], [10.7, -8.05]];
  const window = roundPoly([[6.75, -5.35, 0.5], [7.7, -5.05, 0.5], [8.6, -5.9, 0.4], [8.75, -7.3, 0.4], [8.2, -7.9, 0.3], [7.5, -7.1, 0.3], [6.85, -6.75, 0.3]], 0.3, 5);
  put(palletBridge(), H.pallet - 0.35, H.pallet, 'pallet', {
    holes: [...under.map(([c]) => circle(c, 1.1, 36)), ...pins.map((c) => circle(c, 0.54, 24)), circle(AT.pallet, 0.46, 24), window], bevel: 0.05 });
  for (const [c, r, deg] of under) { fix(c, r, H.pallet + 0.02, deg); lay(flat(circle(c, 1.14, 28), H.pallet - 0.3), 'shade'); }
  for (const c of pins) { put(circle(c, 0.44, 24), H.pallet - 0.4, H.pallet + 0.03, 'satin'); lay(flat(circle(c, 0.58, 24), H.pallet - 0.2), 'shade'); }
  { const j = jewel(AT.pallet, 0.46, H.pallet - 0.02, { segs: 24 }); lay(j.stone, 'ruby'); lay(j.pivot, 'edge'); }
}

/** Balance cock. */
function balanceCock({ lay, put, settings }) {
  put(cock(), H.bridge, 0, 'rhodium', { holes: [...settings(SCREWS.cock), circle(B, 1.02, 40)], bevel: 0.09, holeBevel: 0.028 });
  put(circle([10.9, -1.34], 0.5, 36), -0.05, 0.02, 'satin', { bevel: 0.015 });           // the rounded ends of the bed milled for the regulator
  put(circle([12.33, -2.17], 0.38, 32), -0.05, 0.02, 'satin', { bevel: 0.015 });
  // the setting: a turned plate in two pieces round the slots, the gilt spring that holds the cap stone, the stone
  const piece = (a, b, [ha, hb]) => put([...arcOf(B, 1.9, a + ha / 2, b - hb / 2, 4), ...arcOf(B, 1.04, b - hb, a + ha, 6)], 0.015, 0.13, 'bay', { bevel: 0.03, c: B });
  piece(74, 238.5, [0, 12]); piece(238.5, 377, [12, 0]);
  lay(flat(sector(B, 1.86, 2.12, 72, 380), 0.03), 'shade');
  lay(flat(circle(B, 1.06, 40), -0.16), 'bay', B);
  const gold = (deg) => { const off = ((deg - 62) % 180 + 180) % 180 - 90; return 0.92 - 0.34 * Math.exp(-((off / 24) ** 2)); };   // drawn in at two sides, over the stone
  put(Array.from({ length: 120 }, (_, i) => from(B, gold(3 * i), 3 * i)), 0.03, 0.15, 'gold', { holes: [Array.from({ length: 120 }, (_, i) => from(B, gold(3 * i) - 0.13, 3 * i))], bevel: 0.03, edge: 'gold' });
  put(bar([from(B, 0.84, 62), from(B, 1.34, 62)], 0.5, false), 0.03, 0.17, 'gold', { bevel: 0.03, edge: 'gold' });
  for (const d of [-1, 1]) put(bar([from(B, 0.84, 240 + d * 19), from(B, 1.3, 240 + d * 14)], 0.14, false), 0.03, 0.17, 'gold', { bevel: 0.03, edge: 'gold' });
  lay(lathe([[0, 1, 2, 3, 4, 5, 6].map((k) => [0.76 * Math.cos(k * 15 * DEG), -0.1 + 0.18 * Math.sin(k * 15 * DEG)])], { segs: 40 }).translate(B[0], B[1], 0), 'ruby');
}

/** The regulator: its ring and pointer, the arm with the curb pins, the arm with the stud. */
function regulator({ lay, put }) {
  const ring = (run, key) => lay(lathe([run], { segs: 96 }).translate(B[0], B[1], 0), key);
  ring([[2.47, -0.2], [2.47, 0.08], [2.455, 0.13], [2.42, 0.17], [2.37, 0.195], [2.3, 0.2], [2.2, 0.195], [2.14, 0.17], [2.1, 0.13], [2.085, 0.08], [2.085, 0]], 'edge');
  ring([[2.62, -0.35], [2.62, -0.08], [2.6, -0.02], [2.55, 0.02], [2.45, 0.03]], 'fine');
  put(pointer(), 0.05, 0.23, 'satin', { bevel: 0.06 });
  const arm = (deg, pts) => pts.map(([s, w]) => { const p = from(B, s, deg); return [p[0] - w * Math.sin(deg * DEG), p[1] + w * Math.cos(deg * DEG)]; });
  put(roundPoly(arm(AT.curb, [[2.3, -0.72], [2.75, -0.52], [3.3, -0.4], [4.98, -0.38], [4.98, -0.11], [3.95, -0.1], [3.95, 0.1], [4.98, 0.11], [4.98, 0.38], [3.3, 0.4], [2.75, 0.52], [2.3, 0.72]]), 0.09, 4), -0.3, -0.12, 'pallet', { bevel: 0.04 });
  put(roundPoly(arm(AT.curb, [[3.95, -0.32], [4.12, -0.47], [4.6, -0.47], [4.77, -0.32], [4.77, 0.32], [4.6, 0.47], [4.12, 0.47], [3.95, 0.32]]), 0.05, 3), -0.13, 0.03, 'gold', { bevel: 0.05, edge: 'gold' });
  put(circle(from(B, 4.36, AT.curb), 0.12, 16), 0.0, 0.09, 'gold', { bevel: 0.05, edge: 'gold' });
  for (const s of [-0.09, 0.09]) put(circle(from(B, 4.3 + s, AT.curb), 0.045, 10), H.spring - 0.15, -0.2, 'gold', { bevel: 0, edge: 'gold' });
  put(roundPoly(arm(AT.stud, [[2.3, -0.62], [2.8, -0.5], [4.75, -0.46], [4.75, 0.46], [2.8, 0.5], [2.3, 0.62]]), 0.1, 4), -0.3, -0.12, 'pallet', { holes: [roundPoly(arm(AT.stud, [[3.4, -0.2], [3.85, -0.2], [3.85, 0.2], [3.4, 0.2]]), 0.05, 3)], bevel: 0.04 });
  put(roundPoly(arm(AT.stud, [[3.92, -0.36], [4.68, -0.36], [4.68, 0.36], [3.92, 0.36]]), 0.14, 4), H.spring - 0.2, 0.05, 'pallet', { holes: [circle(from(B, 4.3, AT.stud), 0.12, 16)], bevel: 0.06, holeBevel: 0.04 });
  lay(flat(circle(from(B, 4.3, AT.stud), 0.15, 16), -0.1), 'shade');
}

/** The swan-neck spring, its foot's two screws, and the screw that moves the pointer against it. */
function swan({ lay, put }) {
  put(swanNeck(), 0.03, 0.32, 'satin', { bevel: 0.06 });
  for (const [c, deg] of [[[14.9, -0.68], 98], [[13.63, -2.28], -45]]) {
    const s = screw(c, 0.42, 0.28, 0.48, deg, { slot: 0.17, bevel: 0.09 });
    lay(s.head, 'edge'); lay(s.slot, 'pinion');
  }
  lay(flat(bar([[14.66, -0.98], [13.98, -1.84]], 0.09), 0.345), 'shade');
  const thread = (from0, to) => { const run = [], n = Math.round((to - from0) / 0.035); for (let i = 0; i <= n; i++) run.push([i % 2 ? 0.15 : 0.11, from0 + (to - from0) * i / n]); return run; };
  const TURN = -37.2, start = [13.12, -0.44];                      // [P] the way the screw runs
  lay(along([thread(0, 1.0)], start, TURN, 0.17), 'fine');
  lay(along([thread(2.2, 2.75)], start, TURN, 0.17), 'fine');
  lay(along([[[0, 2.68], [0.3, 2.68]], [[0.3, 2.68], [0.36, 2.74]], [[0.36, 2.74], [0.36, 3.56]], [[0.36, 3.56], [0.3, 3.63]], [[0.3, 3.63], [0, 3.64]]], start, TURN, 0.17, 32), 'edge');
  lay(new THREE.BoxGeometry(0.02, 0.09, 0.7).translate(3.64, 0, 0).rotateZ(TURN * DEG).translate(start[0], start[1], 0.17), 'shade');
}

/** The spring's outer turn, which stands still: from the last coil out to the curb pins and on to the stud. */
function outerCoil({ put }) {
  put(bar(Array.from({ length: 80 }, (_, i) => { const a = LEAVES + (AT.stud - LEAVES) * i / 79, t = Math.min(1, (a - LEAVES) / (AT.curb - 12 - LEAVES)); return from(B, COIL_R + (4.3 - COIL_R) * t * t * (3 - 2 * t), a); }), 0.04), H.spring - 0.12, H.spring, 'fine', { bevel: 0 });
}

/** A group that turns about its own middle. */
const turning = (mv, name, at) => { const g = new THREE.Group(); g.name = name; g.position.set(at[0], at[1], 0); mv.add(g); return g; };

/** The screw balance: rim, two arms, sixteen timing screws, staff. */
function screwBalance(mv, tray) {
  const balance = turning(mv, 'balance', B);
  const t = tray('balance', balance), z = H.rim;
  t.put(circle(O, 6.12, 160), z - 0.45, z, 'gold', { holes: [circle(O, 5.78, 150)], bevel: 0.06, edge: 'gold' });
  for (const turn of [ARM, ARM + 180]) {
    const side = smooth([[0.4, 0.34], [2.4, 0.36], [3.6, 0.45], [4.7, 0.66], [5.4, 0.86], [5.86, 0.98]], 4), q = ([r, w]) => { const c = polar(r, turn * DEG); return [c[0] - w * Math.sin(turn * DEG), c[1] + w * Math.cos(turn * DEG)]; };
    t.put([...side.map(([r, w]) => [r, -w]), ...side.slice().reverse()].map(q), z - 0.26, z - 0.08, 'brass', { bevel: 0.03, edge: 'gold' });
    // the timing screws, eight to each half of the rim [P]
    for (const k of [18.8, 46, 61, 90, 103.6, 117.5, 144.4, 159.5]) t.lay(along([[[0, 5.36], [0.1, 5.5]], [[0.1, 5.5], [0.12, 5.6], [0.12, 6.2]], [[0.12, 6.16], [0.24, 6.16]], [[0.24, 6.16], [0.27, 6.2]], [[0.27, 6.2], [0.27, 6.78]], [[0.27, 6.78], [0.23, 6.83]], [[0.23, 6.83], [0, 6.84]]], O, turn + k, z - 0.23, 12), 'gold');
  }
  t.put(circle(O, 0.95, 40), z - 0.3, z - 0.02, 'brass', { bevel: 0.05, edge: 'gold' });
  t.lay(lathe([[[0.3, -1.9], [0.3, -0.2]]], { segs: 20 }), 'fine');
  t.done();
  return balance;
}

/** The balance's spring, which breathes with it. */
function balanceSpring(mv) {
  const spring = hairspring({ r0: 0.72, r1: COIL_R, turns: 14, width: 0.04, height: 0.12, z: H.spring - 0.12, color: 0xb9bcc2, segs: 60 });
  spring.position.set(B[0], B[1], 0);
  spring.rotation.z = LEAVES * DEG;
  mv.add(spring);
  return spring;
}

/** The escape wheel. */
function escapeWheel(mv, tray) {
  const escape = turning(mv, 'escape wheel', AT.escape);
  const t = tray('escape wheel', escape);
  t.put(clubs(3.05, 15, 0.55), H.escape - 0.14, H.escape, 'fine', { holes: crossings(0.6, 2.1, 4, 0.3), bevel: 0.015, edge: 'fine' });
  t.done();
  return escape;
}

/** The pallet fork with its two stones. */
function palletFork(mv, tray) {
  const fork = turning(mv, 'pallet fork', AT.pallet);
  const t = tray('pallet fork', fork), way = Math.atan2(B[1] - AT.pallet[1], B[0] - AT.pallet[0]) / DEG, q = (r, w) => [r * Math.cos(way * DEG) - w * Math.sin(way * DEG), r * Math.sin(way * DEG) + w * Math.cos(way * DEG)];
  t.put([q(-0.35, -1.9), q(0.1, -1.8), q(0.35, -0.5), q(3.2, -0.14), q(3.7, -0.34), q(4.05, -0.3), q(3.85, 0), q(4.05, 0.3), q(3.7, 0.34), q(3.2, 0.14), q(0.35, 0.5), q(0.1, 1.8), q(-0.35, 1.9), q(-0.3, 0.45), q(-0.3, -0.45)], H.escape - 0.02, H.escape + 0.05, 'fine', { bevel: 0.02, edge: 'fine' });
  for (const s of [-1, 1]) t.put([q(-0.95, 1.62 * s), q(-0.1, 1.5 * s), q(-0.1, 1.76 * s), q(-0.95, 1.88 * s)], H.escape - 0.13, H.escape - 0.03, 'ruby', { bevel: 0.01, edge: 'ruby' });
  t.done();
  return fork;
}

export function buildMovement({ M, F, report }) {
  const warn = (line) => report.warnings.push(`movement: ${line}`);
  const finish = movementFinish(M, F), tray = trays(finish), group = new THREE.Group(), mv = new THREE.Group(), still = new THREE.Group();
  mv.name = 'Unitas 6498-1, as seen from behind';
  mv.rotation.y = Math.PI;
  mv.position.z = D.moveBottom;
  still.name = 'plates and bridges';
  group.add(mv); mv.add(still);

  const fixed = tray('movement', still), tools = toolsOf(fixed);
  for (const part of [mainPlate, barrelBridgeAndBays, windingWheels, click, trainBridgeAndScript, goingTrain, underBalance, balanceCock, regulator, swan, outerCoil]) part(tools);
  fixed.done();
  const moving = { balance: screwBalance(mv, tray), spring: balanceSpring(mv), escape: escapeWheel(mv, tray), fork: palletFork(mv, tray) };

  check(group, mv, warn, report);
  return { group, tick: motion(moving), dispose: finish.dispose };
}

/** 18,000 beats an hour. All of it comes from the date, so a frozen clock gives a still movement in the right place. */
function motion({ balance, spring, escape, fork }) {
  return (date) => {
    const { swing, beats, step } = beat(date, 2.5), a = AMPLITUDE * swing;
    balance.rotation.z = a;
    spring.userData.wind(a);
    escape.rotation.z = -TAU * (beats % 30 + step) / 30;      // one half-tooth of fifteen a beat, clockwise as the back is seen
    fork.rotation.z = (beats % 2 ? 1 : -1) * 5 * DEG * (2 * step - 1);
  };
}

/** Sound numbers, nothing past the plate's edge, nothing nearer the glass or deeper than there is room for. */
function check(group, mv, warn, report) {
  group.updateWorldMatrix(true, true);
  const inv = mv.matrixWorld.clone().invert(), m = new THREE.Matrix4(), v = new THREE.Vector3(), s = { triangles: 0, reach: 0, top: -Infinity, foot: Infinity, meshes: 0 };
  mv.traverse((o) => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position;
    s.meshes++; s.triangles += p.count / 3;
    m.multiplyMatrices(inv, o.matrixWorld);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m);
      if (!Number.isFinite(v.x + v.y + v.z)) { warn(`${o.name} has a point that is not a number`); break; }
      s.reach = Math.max(s.reach, Math.hypot(v.x, v.y)); s.top = Math.max(s.top, v.z); s.foot = Math.min(s.foot, v.z);
    }
  });
  if (s.reach > D.moveR + 1e-3) warn(`reaches ${s.reach.toFixed(2)} mm from the middle, past ${D.moveR}`);
  if (s.top > ROOM) warn(`stands ${s.top.toFixed(2)} mm above the bridges, more than ${ROOM}`);
  if (s.foot < -D.moveT - 1e-3) warn(`reaches ${(-s.foot).toFixed(2)} mm under the bridges, more than ${D.moveT}`);
  report.movement = { triangles: Math.round(s.triangles), meshes: s.meshes, reach: +s.reach.toFixed(2), top: +s.top.toFixed(3) };
}
