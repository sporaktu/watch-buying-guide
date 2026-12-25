// The Bulgari Serpenti Tubogas in the versions Bulgari sells with a plain or a diamond bezel (models.js), by default in steel with the silver dial and
// a single spiral, ref. 101817: what the stage needs to know about it, and which parts it is made of. The kit puts them together
// (kit/versions.js) and lays the coiled bracelet (kit/coil.js).
//
// Built once: the crystal. Built again when a version needs another one: the body (case, back), the ring (bezel, crown), the dial, the
// hands, the band.
//
// Who builds what (the seams). Sizes come from dims.js, the bracelet's from band.js, metals from finish.js:
//   case.js      the polished steel body from its underside to the bezel's foot, with the neck down to y -20 (buildCase)
//   bezel.js     the domed ring over the body, from the foot to the crystal's edge, with the wall inside it down to the dial (buildBezel);
//                the crystal (buildCrystal, meshes named 'crystal...')
//   bezel-diamonds.js  the same ring with a crescent of set diamonds down each side (buildDiamondBezel)
//   crown.js     the pronged crown and its cabochon (buildCrown)
//   crown-auto.js, back-auto.js, movement.js  the automatic's fluted crown, its back with a window, and the movement behind it
//   dial.js      the dial with its rays, print, applied markers (buildDial)
//   hands.js     hour and minute hands, boss and pin, one child per hand (buildHands)
//   back.js      the plate under the body and the neck's piece, with screws and engraving (buildBack)
//   bracelet.js  the whole coil, from the ring behind the neck to its rounded end (buildBracelet)
// Each part file's default export is { build<Part> }, called with { M, renderer, frozen, report, model, steel, body, trim }: steel the
// steel set of finish.js, body(model) the set of the case, back and second strip, trim(model) that of the bezel, crown, markers, hands
// and first strip.
import { inVersions } from '../../kit/versions.js';
import { D, checkDims, dropAt } from './dims.js';
import { makeTrims } from './finish.js';
import { axes, models } from './models.js';

export const about = {
  id: 'serpenti-tubogas',
  label: '3D model of a small watch with a drop-shaped head like a snake\'s, on a polished coiled bracelet that winds round the wrist once or twice. The caption below names the version. Drag to rotate.',
  hint: 'Drag to rotate.',
  caption: 'After the Bulgari Serpenti Tubogas, ref. 101817.',
  views: {      // each keeps the double spiral whole in the frame, the widest thing any version has
    hero: { dir: [0.38, 0.41, 0.83], dist: 190, target: [-10.4, -1, -12.9] },
    front: { dir: [0, 0, 1], dist: 170, target: [-7.2, -4, 0] },
    side: { dir: [1, 0.06, 0.03], dist: 185, target: [-5, -3.8, -15] },
    back: { dir: [0.55, 0.1, -0.79], dist: 190, target: [-14.4, -3.5, -18.8] },
    clasp: { dir: [-0.75, -0.2, -0.62], dist: 180, target: [-12.8, -3, -11.6] },
    bracelet: { dir: [0.5, -0.9, 0.33], dist: 185, target: [-12.8, -7.1, -16] },
  },
  options: { axes, models },
  flat: { outline: Array.from({ length: 180 }, (_, i) => dropAt(D.RIM, i * Math.PI / 90)) },      // the flat picture is cut to the bezel's drop, not to a circle
};

const FIXED = [
  ['crystal', () => import('./bezel.js'), 'buildCrystal'],
];
// What each choice of metal is made of: [case, back and second strip; bezel, crown, markers, hands and first strip].
const MADE = { steel: ['steel', 'steel'], rose: ['steel', 'rose'], yellow: ['steel', 'yellow'], rosegold: ['rose', 'rose'], yellowgold: ['yellow', 'yellow'] };
const kind = (m) => (m.auto ? 'automatic' : 'quartz');
const UNITS = {
  body: { key: (m) => `${MADE[m.metal][0]} ${m.metal === 'steel' ? 'all' : 'part'} ${kind(m)}`, parts: (m) => [['case', () => import('./case.js'), 'buildCase'],
    ...(m.auto ? [['back', () => import('./back-auto.js'), 'buildBackAuto'], ['movement', () => import('./movement.js'), 'buildMovement']] : [['back', () => import('./back.js'), 'buildBack']])] },
  face: { key: (m) => `${m.dial} ${m.metal} ${kind(m)}`, parts: () => [['dial', () => import('./dial.js'), 'buildDial']] },
  hands: { key: (m) => `${m.metal} ${kind(m)}`, parts: () => [['hands', () => import('./hands.js'), 'buildHands']] },
  ring: { key: (m) => `${m.metal} ${m.bezel} ${kind(m)}`, parts: (m) => [
    m.bezel === 'diamonds' ? ['bezel', () => import('./bezel-diamonds.js'), 'buildDiamondBezel'] : ['bezel', () => import('./bezel.js'), 'buildBezel'],
    m.auto ? ['crown', () => import('./crown-auto.js'), 'buildCrownAuto'] : ['crown', () => import('./crown.js'), 'buildCrown']] },
  band: { key: (m) => `${m.coil} ${m.metal}`, parts: () => [['bracelet', () => import('./bracelet.js'), 'buildBracelet']] },
};

export const build = inVersions({
  size: { checkDims, part: (made) => made }, models, fixed: FIXED, units: UNITS,
  dress({ M }) {
    const trims = makeTrims(M);
    const of = (i) => (m) => trims[m ? MADE[m.metal][i] : 'steel'];
    return { steel: trims.steel, body: of(0), trim: of(1), keep: Object.values(trims), dispose() { for (const t of Object.values(trims)) for (const m of Object.values(t)) m.dispose(); } };
  },
});
