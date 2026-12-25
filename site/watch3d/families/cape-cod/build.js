// The Cape Cod in every version of one size: which parts it is made of. The part files are shared by the sizes, and what differs
// between two sizes stands in each watch's own folder: its measures (dims.js) and its versions (models.js). How the parts are put
// together and changed is the kit's (kit/versions.js). Nothing on the watch is pressed or turned by the reader. What moves: the hands.
//
// Nothing is the same on every version, so everything is a unit that is built again when a version needs another one: the case with its
// crown by the metal and the movement (an automatic is deeper), the back and the crystal too, then the face, the hands, the band.
//
// Who builds what (the seams). Every size comes from dims.js by way of size.js, and from band.js for the strap:
//   case.js      the two rails from tip to tip with the lugs, the body between them, its face up to the crystal's groove, the flank
//                down to z D.flankZ, the two stubs, the bars between the lugs, a floor under the dial (buildCase); the crown and its
//                tube (buildCrown). Not the back plate.
//   back.js      the brushed plate from z 0 to D.plateThick with its four screws and the sunk medallion.
//   dial.js      the dial at z D.dialZ, its numerals and print, and the wall from it up to the crystal (buildDial).
//   numerals.js  the shapes of the numerals and the letters, as outlines.
//   titanium.js  the titanium case, flat from side to side, with its own crown (buildCase, buildCrown).
//   window.js    the back of the automatics: a plate with four screws round a sapphire window (buildBack).
//   movement.js  the H1912 behind that window (buildMovement).
//   crystal.js   the sapphire between size.glassUnder and size.glassTop with the grey line round it; meshes named 'crystal...', the
//                line named 'gasket'.
//   hands.js     the hands, hubs and the pin; one child per hand under a group named 'hands'.
//   strap.js     both pieces of leather: from the bars at 12 and 6 to the pin of the buckle and to the point, once or twice round.
//   buckle.js    the buckle, its tongue and pin, and the two keepers.
//   folding.js   the folding clasp of the automatics' leather straps, with the keepers (buildBuckle).
//   rubber.js    the titanium watch's rubber strap (buildStrap) and what closes it (buildBuckle).
//   links.js     the bracelet, steel or steel and gold (buildBracelet), and its clasp (buildClasp).
//   finish.js    the metals; rooms.js: the light room the polished steel mirrors; leathers.js, faces.js: colours.
import * as THREE from '../../vendor/three.module.js';
import { inVersions } from '../../kit/versions.js';
import { makeMetals } from './finish.js';
import { makeRooms } from './rooms.js';
import { faceOf } from './faces.js';
import { leatherOf } from './leathers.js';
import { automatic } from './size.js';

const titanium = (m) => m.metal === 'titanium';
const kind = (m) => (automatic(m) ? m.dial : 'quartz');      // which heights the case has: the quartz watch's, the steel automatic's, the titanium one's
const CASE = () => import('./case.js'), TITANIUM = () => import('./titanium.js'), RUBBER = () => import('./rubber.js'), LINKS = () => import('./links.js');

export const FIXED = [];
export const UNITS = {
  case: { key: (m) => `${m.metal} ${kind(m)}`, parts: (m) => [['case', titanium(m) ? TITANIUM : CASE, 'buildCase'], ['crown', titanium(m) ? TITANIUM : CASE, 'buildCrown']] },
  back: { key: (m) => `${m.metal} ${kind(m)}`, parts: (m) => (automatic(m)
    ? [['back', () => import('./window.js'), 'buildBack'], ['movement', () => import('./movement.js'), 'buildMovement']]
    : [['back', () => import('./back.js'), 'buildBack']]) },
  crystal: { key: kind, parts: () => [['crystal', () => import('./crystal.js'), 'buildCrystal']] },
  face: { key: (m) => m.dial, parts: () => [['dial', () => import('./dial.js'), 'buildDial']] },
  // a group of their own: watch3d/flat.js takes the hands' pictures by hiding every group of the watch but theirs
  hands: { key: (m) => m.dial, parts: () => [['hands', () => import('./hands.js'), 'buildHands']] },
  band: { key: (m) => `${m.tour} ${m.leather || m.strap} ${m.clasp || ''} ${kind(m)}`, parts: (m) => {
    if (m.tour === 'bracelet') return [['bracelet', LINKS, 'buildBracelet'], ['clasp', LINKS, 'buildClasp']];
    if (m.strap.startsWith('rubber')) return [['strap', RUBBER, 'buildStrap'], ['buckle', RUBBER, 'buildBuckle']];
    return [['strap', () => import('./strap.js'), 'buildStrap'], ['buckle', m.clasp === 'folding' ? () => import('./folding.js') : () => import('./buckle.js'), 'buildBuckle']];
  } },
};

/** How far the flat dial reaches. The flat dial (site/watch3d/flat.js) cuts the head out as a circle as wide as the case is at 9 o'clock,
 *  which would take the ends off a case longer than it is wide. So where the clock is pinned, as it is there, the head carries one
 *  triangle without area, which draws nothing, as far out at 9 o'clock as the tips of the lugs are from the middle. */
function reach(watch) {
  let far = 0; const v = new THREE.Vector3();
  watch.getObjectByName('case').traverse((o) => {
    const p = o.isMesh && o.geometry.attributes.position; if (!p) return;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrix); far = Math.max(far, Math.hypot(v.x, v.y)); }
  });
  const g = new THREE.BufferGeometry(), at = [-far - 0.1, 0, 4];
  g.setAttribute('position', new THREE.Float32BufferAttribute([...at, ...at, ...at], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  const mark = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ name: 'draws nothing' })); mark.name = 'how far the flat dial reaches';
  return mark;
}

/** The build() of a watch: size as sizeOf() makes it (its dims.js), models the versions it is sold in (its models.js). */
export const capeCod = (size, models) => {
  const build = inVersions({
    size, models, fixed: FIXED, units: UNITS,
    dress({ M, renderer }) {
      const rooms = makeRooms(renderer), metals = makeMetals(M, rooms, models);
      // metals: finish.js, metals.of(model): its case's, metals.trim(model): its crown's, hands' and buckle's; face(model): its dial; leather(model): the strap's colours; path(model): the strap's way round the wrist
      return {
        metals, rooms, face: (m) => faceOf(m.dial), leather: leatherOf, path: (m) => size.of(m).band(m.tour),
        keep: [rooms, ...Object.values(metals.sets)], dispose() { metals.dispose(); rooms.dispose(); },
      };
    },
  });
  return async (given) => { const watch = await build(given); if (given.frozen) watch.group.add(reach(watch.group)); return watch; };
};
