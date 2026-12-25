// The Happy Sport's bezel: one smooth domed ring, its narrow lip, the dark seam under it, the bright wall round the dial, the ring the
// crystal rests on; and the two sapphires, one over all and one under the loose stones. Heights and radii are D's unless marked.
// Tricks: the wall mirrors the dial by finish.js (F.overDial). The sapphires are reflections only, added over what lies under them, so the
// stones between them (solid, drawn first) are never hidden; the lower one gives back least, or it would veil the dial.
import * as THREE from '../../vendor/three.module.js';
import { arc, lathe } from '../../kit/geo.js';
import { D } from './dims.js';

const SEGS = 256, DEG = Math.PI / 180;
// NOT IN DIMS: the dome, [R] side outline of 278608-3002_05 every 5 px: it turns from 47 degrees at its outer edge to 30 at the lip, a true dome
const ROLL = 0.35, STEEP = 47, SOFT = 30, FOOT = 5.42;          // the round of the outer edge; the dome's slopes; the bezel's foot, over a seam 0.07 high
// NOT IN DIMS: [R] the same outline: the crystal's edge is a slope from (13.25, 7.58) to (12.5, 7.82), and the dome begins there
const GLASS_EDGE = [[13.25, 7.2], [13.25, 7.55], [13.05, 7.66], [12.5, 7.82]];
// how much of the room each face gives back
const GLASS = { top: 0.05, edge: 0.12, under: 0.015, floor: 0.012, floorUnder: 0.008 };

function add(group, geo, mat, name, order = 0) {
  const m = new THREE.Mesh(geo, mat); m.name = name; m.renderOrder = order; m.castShadow = false; m.receiveShadow = !order; group.add(m); return m;       // the ring's own shadow drew a hard crescent on the dial, which no picture shows
}
const spans = (list) => list.slice(1).map((b, i) => [list[i], b]);      // every stretch its own run: sharp edges

function buildBezel({ F, metals, model }) {
  const group = new THREE.Group(), { trim } = metals(model), R = D.bezelR, turn = (90 - STEEP) * DEG; group.name = 'bezel';
  const roll = arc(R - ROLL, 5.92, ROLL, 0, turn, 8), [r0, z0] = roll[roll.length - 1], lipR = D.bezelIn + 0.12;
  const wide = (r0 - lipR) / (Math.sin(STEEP * DEG) - Math.sin(SOFT * DEG));     // the dome's radius
  const dome = Array.from({ length: 29 }, (_, i) => { const a = (STEEP + (SOFT - STEEP) * i / 28) * DEG; return [r0 - wide * (Math.sin(STEEP * DEG) - Math.sin(a)), z0 + wide * (Math.cos(a) - Math.cos(STEEP * DEG))]; });
  const [lr, lz] = dome[28], lip = arc(lr - 0.06 * Math.sin(SOFT * DEG), lz - 0.06 * Math.cos(SOFT * DEG), 0.06, (90 - SOFT) * DEG, Math.PI, 7, true);
  add(group, lathe([
    [[D.bezelR - 0.6, FOOT], [R - 0.05, FOOT]], [[R - 0.05, FOOT], [R - 0.045, 5.5]], [[R - 0.045, 5.5], [R, 5.55]],      // [R] side: a fine step at the band's foot
    [[R, 5.55], [R, 5.75], ...roll, ...dome.slice(1), ...lip, [D.bezelIn, 7.4], [D.bezelIn, 7.2]],
  ], { segs: SEGS }), trim.polished, 'bezel');
  add(group, lathe([[[R - 0.12, 5.1], [R - 0.12, 5.55]]], { segs: 128 }), F.dark, 'bezel seam');

  // round the glass and under its edge: a dark line, a turned ring with one bright line in it, and the wall's own rim. [R] front, 278608-3012 at 12 o'clock
  const ledge = 7.24, rim = D.wall[3];
  add(group, lathe([[[D.bezelIn + 0.02, 7.5], [D.glassR - 0.02, 7.3]]], { segs: 160 }), F.gasket, 'gasket');
  add(group, lathe(spans([[D.bezelIn + 0.02, ledge], [13.07, ledge]]).concat(spans([[13.03, ledge], [rim[0] + 0.06, ledge]])), { segs: 160 }), trim.hand, 'ledge');
  add(group, lathe([[[13.07, ledge], [13.06, ledge + 0.03], [13.04, ledge + 0.03], [13.03, ledge]], [[rim[0] + 0.06, ledge], [rim[0] + 0.06, rim[1] - 0.02]], [[rim[0] + 0.06, rim[1] - 0.02], [rim[0] + 0.03, rim[1]], [rim[0], rim[1] - 0.01]]], { segs: 160 }), trim.polished, 'ledge lines');

  const bright = F.overDial(F.copy(trim.polished)), [foot, step, seat, top] = D.wall;
  add(group, lathe([[[top[0], top[1] - 0.01], [(top[0] + seat[0]) / 2 + 0.004, (top[1] + seat[1]) / 2], seat], [seat, step], [step, [foot[0], foot[1] - 0.2]]], { segs: 240 }), bright, 'wall');
  return { group, dispose() { bright.dispose(); } };
}

function buildCrystals({ M }) {
  const group = new THREE.Group(), own = []; group.name = 'crystals';
  const glass = (from, strength) => { const m = from.clone(); m.specularIntensity = strength; own.push(m); return m; };
  const edge = GLASS_EDGE[3], dome = Array.from({ length: 15 }, (_, i) => { const r = edge[0] * (1 - i / 14); return [r, D.glassTop - (D.glassTop - edge[1]) * (r / edge[0]) ** 2]; });
  add(group, lathe([[[0, D.floorUnder], [6, D.floorUnder], [D.floorR, D.floorUnder]]], { segs: 128 }), glass(M.crystalInner, GLASS.floorUnder), 'crystal floor underside', 16);
  add(group, lathe([[[D.floorR, D.floorTop], [6, D.floorTop], [0, D.floorTop]]], { segs: 128 }), glass(M.crystal, GLASS.floor), 'crystal floor', 17);
  add(group, lathe([[[0, D.glassUnder], [6, D.glassUnder], [D.glassR - 0.02, D.glassUnder]]], { segs: 128 }), glass(M.crystalInner, GLASS.under), 'crystal underside', 18);
  add(group, lathe([dome], { segs: 128 }), glass(M.crystal, GLASS.top), 'crystal', 20);
  add(group, lathe(spans(GLASS_EDGE), { segs: 192 }), glass(M.crystal, GLASS.edge), 'crystal edge', 20);
  return { group, dispose() { for (const m of own) m.dispose(); } };
}
export default { buildBezel, buildCrystals };
