// The GMT-Master II: what the stage needs to know about it, and the build that assembles its parts and drives them.
// Each part is its own file and takes its sizes from dims.js (band.js for the bracelet), so the parts meet.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { D, checkDims } from './dims.js';

export const about = {
  id: 'gmt-master-ii',
  label: '3D model of a steel watch with a red and blue 24-hour bezel on a five-row steel bracelet. Drag to turn.',
  hint: 'Drag to turn. Press the bezel\'s toothed edge to turn it a click: the right side clockwise, the left side back.',
  caption: 'After the Rolex GMT-Master II, ref. 126710BLRO.',
};

// name, loader, the function the file exports. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['back', () => import('./back.js'), 'buildBack'],
  ['bracelet', () => import('./bracelet.js'), 'buildBracelet'],
  ['clasp', () => import('./clasp.js'), 'buildClasp'],
];

// BUILD-TIME ONLY (removed at integration): ?parts=case,bezel builds just those parts, for close-ups of one part.
function wanted() {
  try {
    const p = new URLSearchParams(location.search).get('parts');
    return p ? p.split(',') : null;
  } catch (e) { return null; }
}

const CLICK = (2 * Math.PI) / D.bezelClicks;

/** frozen: the time is pinned for a screenshot; nothing then moves by dt (the bezel jumps to where it was turned). */
export async function build({ M, renderer, frozen = false }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: [] };
  report.warnings.push(...checkDims().map(f => `dims: ${f}`));

  const only = wanted();
  const built = {};
  for (const [name, load, fn] of PARTS) {
    if (only && !only.includes(name)) continue;
    // BUILD-TIME ONLY: a part that fails to load or build is reported and left out, so the other parts still show.
    try {
      const mod = await load();
      const part = await mod[fn]({ M, renderer, frozen, report });
      if (part && part.group) { group.add(part.group); built[name] = part; }
    } catch (err) {
      report.warnings.push(`${name}: ${err && err.message ? err.message : err}`);
      console.warn(`gmt-master-ii: ${name} failed`, err);
    }
  }

  // The bezel turns both ways in 24 clicks, an hour on its scale each. Pressing its toothed edge on the 3 o'clock
  // side of the watch turns it a click clockwise, on the 9 o'clock side a click back. The parts pressed are two
  // unseen half-rings that stay put while the bezel turns under them: the top of the edge and its outer wall, and
  // nothing of the insert, so a drag that starts on the bezel's face still turns the watch.
  const bezel = built.bezel || null;
  let clicks = 0, shown = 0;
  const tick = (date, dt, camera) => {
    for (const part of Object.values(built)) if (part.tick) part.tick(date, dt, camera);
    if (bezel && bezel.ring) {
      const target = clicks * CLICK;
      shown = frozen ? target : shown + (target - shown) * Math.min(1, dt * 16);
      bezel.ring.rotation.z = shown;
    }
  };
  const press = [];
  if (bezel && bezel.ring) {
    const unseen = new THREE.MeshBasicMaterial({ visible: false });
    const edge = [[[D.toothR + 0.3, D.toothZ0], [D.toothR + 0.3, D.rimZ + 0.05]], [[D.toothR + 0.3, D.rimZ + 0.05], [D.rimR - 0.45, D.rimZ + 0.05]]];
    for (const [name, phi0, step] of [['bezel edge, 3 o\'clock side', -Math.PI / 2, -1], ['bezel edge, 9 o\'clock side', Math.PI / 2, 1]]) {
      const zone = new THREE.Mesh(lathe(edge, { segs: 48, phi0, phiLen: Math.PI }), unseen);
      zone.name = name;
      group.add(zone);
      press.push({ object: zone, down() { clicks += step; } });   // rotation about +Z is anticlockwise from the front
    }
  }

  report.parts = Object.keys(built);
  return { group, tick, press, report };
}
