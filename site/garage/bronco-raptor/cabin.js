// The cabin, put together. It is drawn in full while the eye is inside, or near it with the sides open; from outside through the glass a plain cut is
// enough, and of that only what stands above the window sills while the eye is lower than they are.
import * as THREE from '../../watch3d/vendor/three.module.js';
import { Bag } from '../bag.js';
import { coarser, from } from '../cuts.js';
import { detail } from '../detail.js';
import { within, sky, looksIn, opened } from './room.js';
import { frontSeat, rearSeat } from './seats.js';
import { buildDash } from './dash.js';
import { buildWheel, buildConsole } from './cockpit.js';
import { buildCards, buildPillars, buildLining, buildHeader, buildFloor, buildCargo } from './cabin-shell.js';

const SILL = 865;
const PARTS = { cabin: (B) => { for (const make of [(b) => frontSeat(b, 380, 1), (b) => frontSeat(b, -380, -1), rearSeat, buildDash, buildWheel, buildConsole, buildPillars, buildHeader, buildFloor, buildCargo]) make(B); }, 'door-cards': buildCards, 'top-lining': (B) => buildLining(B, false), 'top-lining-front': (B) => buildLining(B, true) };
/** What the plain cut leaves out (null), and what it draws in another's material, so that it takes few drawings. */
const AS = { stitch: null, stitchorange: null, seam: 'seathide', signs: null, zincbolt: null, glasspane: null, whiteline: null, press: null, paper: null, web: 'cabin', weave: null, net: 'cabin', piano: 'cabin', deck: 'cabin', grip: 'cabin', rubber: 'cabin', bright: 'cabin', chromed: 'cabin', iron2: 'cabin', gloss: 'cabin', coarse: 'cabin', mirrorglass: 'cabin', seatmark: null, seatsuede: 'seathide', carpet: 'cabin', floor: 'cabin', dark: 'cabin', headliner: 'cabin', graphite: 'cabin', ochre: null, seatcloth: 'seatcloth' };
const size = new THREE.Vector3();
class Plain extends Bag { add(g, mat, two) { const as = mat in AS ? AS[mat] : mat; if (!as) return this; for (const q of Array.isArray(g) ? g : [g]) { if (!q?.attributes) continue; q.computeBoundingBox(); if (q.boundingBox.getSize(size).length() < this.small) continue; super.add(q, as, two); } return this; } }

export function buildCabin(M, { note = () => {}, near = true } = {}) {
  const G = new THREE.Group(); G.name = 'cabin'; void near;
  for (const [name, make] of Object.entries(PARTS)) {
    const low = { name: name + '-low', holds: (b) => b.max.y < SILL, seen: () => true };
    const once = (kind, tail) => { const B = new kind(M, name, low); B.small = detail.k < 0.12 ? 260 : detail.k < 0.2 ? 90 : 60; B.note = (s) => note(`${name}: ${s}`); try { make(B); } catch (e) { note(`${name} failed: ${e.stack || e}`); } const g = B.done(); g.traverse((o) => { if (o.isMesh) o.name += tail; }); return g; };
    const full = once(Bag, ''), plain = coarser(detail.k > 0.9 ? 0.22 : detail.k > 0.5 ? 0.24 : 0.22, () => once(Plain, ' far')), P = new THREE.Group(); P.name = name; const lows = [], highs = [], fulls = [], deep = [];
    for (const [g, isFull] of [[full, true], [plain, false]]) for (const o of [...g.children]) { if (o.isMesh) { P.add(o); (isFull ? fulls : highs).push(o); } else { let L = P.children.find(q => q.name === o.name); if (!L) { L = new THREE.Group(); L.name = o.name; P.add(L); } for (const m of [...o.children]) { L.add(m); (isFull ? deep : lows).push(m); } } }
    let was = ''; P.userData.eye = (eye, reach) => {
      const p = from(P, eye),  open = sky.doors || (sky.top && p.y > 1250), all = within(p) || (reach > 0 && opened(p)), high = !all, far = Math.max(1, Math.hypot(Math.max(0, Math.abs(p.z) - 800), Math.max(0, 660 - p.x, p.x - 3620))), flat = all && !within(p) && !looksIn(p) && p.y - 900 < 0.45 * Math.hypot(p.x - 1900, p.z), down = flat || !all && (open || (p.y - SILL) * 1500 > 110 * far && (reach > 0 || far < 4500)), key = [all, high, down, flat].join(); if (key === was) return; was = key;
      for (const o of fulls) o.visible = all; for (const o of deep) o.visible = all && !flat;      // over the edge of the open top the floor is seen too flat for its fine shape
      for (const o of highs) o.visible = high; for (const o of lows) o.visible = down;
    };
    P.userData.whole = () => { was = ''; for (const o of [...fulls, ...deep, ...highs, ...lows]) o.visible = true; };
    P.userData.count = { full: [...fulls, ...deep], high: highs, low: lows }; G.add(P);
  }
  return G;
}
