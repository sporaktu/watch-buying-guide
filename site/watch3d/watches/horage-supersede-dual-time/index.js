// Horage Supersede Dual Time: 39.5 mm in 904L steel, 9.85 mm thick, a fixed bezel with two rows of teeth and a brushed ring, a dial brushed like
// blue denim with a 24-hour disc for a second time zone in a window at 9, a big date, an integrated bracelet with polished or brushed centre
// links, and the K2 micro-rotor behind sapphire. The watch for the shared stage (../../kit/stage.js). What is measured and what is estimated:
// NOTES.md here and research/watch3d/horage-supersede-dual-time.md.
//
// The part contract is the Supersede Date's (../horage-supersede/index.js). The case, crown, clasp, markers, back and movement ARE the Date's part
// files; the end links and the bracelet are its shapes with this watch's joints. This watch's own: bezel, glass sizes, dial, hands, finishes.
import * as THREE from '../../vendor/three.module.js';
import { BAND, checkDims, D } from './dims.js';
import { checkDrape, profiles, solveBand } from '../horage-supersede/band.js';
import { makeFinish } from './finish.js';

export const about = {
  id: 'horage-supersede-dual-time',
  name: 'Horage Supersede Dual Time',
  label: '3D model of a Horage Supersede Dual Time in steel on its integrated bracelet, with a blue dial brushed like denim, a red seconds hand, a large date at 3, a second time zone on a 24-hour disc in a window at 9, a fixed toothed bezel, and hands showing the current time',
  hint: 'Drag to rotate. The disc at 9 shows a second time zone, UTC to begin with: click the crown to move it on by one hour. Flip the watch over and click the caseback to spin the rotor.',
  caption: 'Horage Supersede Dual Time, in 3D',
  views: { back: { dir: [0.6, 0.1, -0.79], dist: 180, target: [-4, 0, -11] } },       // the stage's own stands so near that the bracelet's lower bend is cut off
  options: {
    axes: [{ id: 'links', name: 'Center links', choices: [{ id: 'polished', name: 'Polished', phrase: 'polished center links' }, { id: 'brushed', name: 'Brushed', phrase: 'brushed center links' }] }],
    models: [{ ref: 'polished-links', links: 'polished' }, { ref: 'brushed-links', links: 'brushed' }],
  },
};

const HEAD = [
  ['case', () => import('../horage-supersede/case.js'), 'buildCase'],
  ['back', () => import('../horage-supersede/back.js'), 'buildBack'],
  ['bezel', () => import('./bezel.js'), 'buildBezel'],
  ['glass', () => import('../horage-supersede/glass.js'), 'buildGlass'],
  ['dial', () => import('./dial.js'), 'buildDial'],
  ['markers', () => import('../horage-supersede/markers.js'), 'buildMarkers'],
  ['hands', () => import('./hands.js'), 'buildHands'],
  ['movement', () => import('../horage-supersede/movement.js'), 'buildMovement'],
  ['clasp', () => import('../horage-supersede/clasp.js'), 'buildClasp'],
];
/** What the finish of the centre links changes. */
const LINKS = [['ends', () => import('./ends.js'), 'buildEnds'], ['bracelet', () => import('./bracelet.js'), 'buildBracelet']];
const GROUP_NAME = { movement: 'back movement', ends: 'case ends' };   // flat.js leaves out groups named back, bracelet, clasp
const PUSH = 20;                                                       // rad/s given to the rotor by a press on the back
const BACK_TURN = 209.6;                                               // [R] degrees: the engraved ring screws in, and on the maker's picture of this watch it stands this much further round than on the Date's
// How much of the display case the movement's metals mirror. The kit gives a matt metal 0.56, and at that the ribbed bridge and its neighbours sank to one
// dark brown behind the glass; photographs have the ribs run from dark to silver.
const LIT = [[/ribs/, 1.2], [/grid|cock|well|steel/, 1.05], [/gold|gilt|print|balance/, 1.0], [/screw/, 0.8]];
const BLUE = [0.2, 0.36, 0.62];                                        // what the foot of the rehaut mirrors of the dial

export async function build({ M, renderer, frozen = false, model }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = {}, find = (m) => about.options.models.find((x) => x.ref === (m && m.ref ? m.ref : m)), first = find(model) || about.options.models[0];
  const finish = makeFinish(M, renderer), F = finish.F;
  const given = {
    back: { F: { ...F, brushed: F.ring } },
    case: { ends: false },
    movement: { F: { ...F, polished: F.bridge } },
    glass: { D, tint: (k, mark) => BLUE.map((v) => 1 + (v - 1) * 0.8 * k ** 0.7 * (1 - 0.6 * mark)) },
  };
  const make = async (list, own, steel) => {
    const parts = {};
    for (const [name, load, fn] of list) {
      try {
        const part = await (await load())[fn]({ M, F: steel, renderer, frozen, report: own, ...given[name] });
        if (!part || !part.group) throw new Error('built nothing');
        part.group.name = GROUP_NAME[name] || name;
        parts[name] = part;
      } catch (err) { own.warnings.push(`${name}: left out (${err && err.message ? err.message : err})`); }
    }
    return parts;
  };
  const free = (unit) => {
    for (const p of Object.values(unit.parts)) { group.remove(p.group); p.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); if (p.dispose) p.dispose(); }
    unit.F.centre.dispose();
  };

  const drape = checkDrape(solveBand(), profiles(solveBand(), BAND));
  const head = { warnings: [...checkDims().map((f) => `dims: ${f}`), ...drape.failures.map((f) => `bracelet: ${f}`)] };
  const built = await make(HEAD, head, F);
  for (const p of Object.values(built)) group.add(p.group);
  if (built.movement) built.movement.group.traverse((o) => { const lit = o.isMesh && LIT.find(([name]) => name.test(o.name)); if (lit) o.material.userData.sparkle = { room: 'soft', strength: lit[1] }; });
  if (built.back) built.back.group.children[0].children.forEach((o) => { o.rotation.z += -BACK_TURN * Math.PI / 180; });

  let worn = null, ticket = 0, gone = false;
  const account = () => {
    for (const key of Object.keys(report)) delete report[key];
    Object.assign(report, head, worn.own, { warnings: [...head.warnings, ...worn.own.warnings], model: worn.model.ref, parts: [...Object.keys(built), ...Object.keys(worn.parts)] });
  };
  /** Puts the other centre links on. False when it is not a version that is sold, or when a later wish has overtaken this one. */
  const setModel = async (wish) => {
    const m = find(wish); if (!m) return false;
    const mine = ++ticket; if (worn && worn.model === m) return true;
    const unit = { model: m, own: { warnings: [] }, F: finish.links(m.links) };
    unit.parts = await make(LINKS, unit.own, unit.F);
    if (mine !== ticket || gone) { free(unit); return false; }
    if (worn) free(worn);
    worn = unit;
    for (const p of Object.values(unit.parts)) group.add(p.group);
    account();
    return true;
  };
  await setModel(first);

  const all = () => [...Object.values(built), ...Object.values(worn.parts)];
  const tick = (date, dt, camera) => { for (const p of all()) if (p.tick) p.tick(date, dt, camera); };
  const dispose = () => { gone = true; ticket++; for (const p of all()) { try { if (p.dispose) p.dispose(); } catch (e) { /* free the rest */ } } worn.F.centre.dispose(); finish.dispose(); };

  const press = [];
  if (built.dial) {        // the crown sets the second time: an unseen sleeve round it, so there is something to hit
    const zone = new THREE.Mesh(new THREE.CylinderGeometry(D.crownR + 0.5, D.crownR + 0.5, D.crownX1 - D.crownX0 + 0.9, 24), new THREE.MeshBasicMaterial({ visible: false }));
    zone.name = 'crown, for a press'; zone.rotation.z = Math.PI / 2; zone.position.set((D.crownX0 + D.crownX1) / 2 + 0.25, 0, D.crownZ); group.add(zone);
    press.push({ object: zone, down: built.dial.jump });
  }
  let way = 1;
  if (built.movement && built.movement.spin) for (const name of ['back', 'movement']) if (built[name]) press.push({ object: built[name].group, down() { way = -way; built.movement.spin(PUSH * way); } });
  return { group, tick, press, dispose, report, setModel, get model() { return worn.model.ref; } };
}
