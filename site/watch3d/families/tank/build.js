// The Cartier Tank in every version sold of one width: which parts it is made of. The part files are shared by the widths; what differs
// between two widths stands in each watch's own folder: its measures (dims.js) and its versions (models.js). How the parts are put
// together and changed is the kit's (kit/versions.js). A version names its line (must, louis ...): each line has its own measures.
//
// Who builds what (the seams). Every measure comes from size.of(model), the bands' paths from size.bracelet(model) and size.strap(model):
//   case.js      the two brancards with their screws, the body between them, the brushed bars, the frame round the crystal down to the
//                dial's edge, and the dark inside (buildCase); the crystal (buildCrystal, meshes named 'crystal...').
//   crown.js     collar, beaded ring, cone and stone.
//   back.js      everything below z 0 inside the back plate's outline: plate, screws, engraving.
//   dial.js      the dial's plate and print. faces.js: what each dial looks like. numerals.js: the Roman numerals as outlines.
//   hands.js     hour and minute hand, hubs and pin.
//   bracelet.js  end pieces, H links and centre plates, screws; clasp.js: the folding clasp under the middle links, clasp-push.js: the extra-large one's, with two push pieces.
//   strap.js     the leather, its lining, stitches, holes and loops; buckle.js: the pin buckle on it, buckle-fold.js: the folding one.
//   *-francaise.js, *-americaine.js   the same parts of the two curved Tanks, which have cases, crowns and dials of their own.
//   finish.js    the metals: F is the set of the version's metal.
import * as THREE from '../../vendor/three.module.js';
import { inVersions } from '../../kit/versions.js';
import { makeFinishes } from './finish.js';
import { faceOf } from './faces.js';

const metalBand = (m) => m.band.startsWith('bracelet');
/** Where the curved Tanks have a part of their own; every other line shares the file named in UNITS. */
const OWN = {
  francaise: { case: () => import('./case-francaise.js'), crown: () => import('./crown-francaise.js'), dial: () => import('./dial-francaise.js'), bracelet: () => import('./bracelet-francaise.js') },
  americaine: { case: () => import('./case-americaine.js'), crown: () => import('./crown-americaine.js'), dial: () => import('./dial-americaine.js') },
  skeleton: { case: () => import('./case-americaine.js'), crown: () => import('./crown-americaine.js'), dial: () => import('./skeleton.js') },     // its movement is its dial
};
const own = (m, file, usual) => (OWN[m.line] && OWN[m.line][file]) || usual;
const UNITS = {
  case: { key: (m) => `${m.line} ${m.metal}`, parts: (m) => ['case', 'crystal'].map((name) => [name, own(m, 'case', () => import('./case.js')), name === 'case' ? 'buildCase' : 'buildCrystal']) },
  crown: { key: (m) => `${m.line} ${m.metal} ${m.stone || 'blue'}`, parts: (m) => [['crown', own(m, 'crown', () => import('./crown.js')), 'buildCrown']] },
  back: { key: (m) => `${m.line} ${m.metal} ${m.back} ${m.no || ''}`, parts: () => [['back', () => import('./back.js'), 'buildBack']] },
  face: { key: (m) => `${m.line} ${m.dial} ${m.dial === 'open' ? m.metal : ''}`, parts: (m) => [['dial', own(m, 'dial', () => import('./dial.js')), 'buildDial']] },
  // a group of their own: watch3d/flat.js takes the hands' pictures by hiding every group of the watch but theirs
  hands: { key: (m) => `${m.line} ${faceOf(m.dial).hands}`, parts: () => [['hands', () => import('./hands.js'), 'buildHands']] },
  band: { key: (m) => `${m.line} ${m.metal} ${m.band} ${m.loops || ''} ${m.release || ''} ${m.buckle || ''} ${metalBand(m) ? m.back : ''}`, parts: (m) => (metalBand(m)
    ? [['bracelet', own(m, 'bracelet', () => import('./bracelet.js')), 'buildBracelet'], ['clasp', /-auto$/.test(m.back) ? () => import('./clasp-push.js') : () => import('./clasp.js'), 'buildClasp']]
    : [['strap', () => import('./strap.js'), 'buildStrap'], ['buckle', m.buckle === 'folding' ? () => import('./buckle-fold.js') : () => import('./buckle.js'), 'buildBuckle']]) },
};

/** The flat dial (watch3d/flat.js) cuts a watch to a circle as wide as its case at 9 o'clock. A Tank is longer than it is wide, so that circle
 *  would cut through its numerals. This puts a mark at 9 as far out as the case's corners, which nobody sees (nothing is drawn of it), and takes
 *  it away at the first tick: flat.js measures before that, and the stage, the wrist and the compare view never meet it. */
function reaching(built) {
  let far = 0;
  const v = new THREE.Vector3();
  built.group.updateMatrixWorld(true);
  for (const unit of built.group.children) if (/^case:/.test(unit.name)) unit.traverse((o) => {
    const p = o.isMesh && o.geometry.getAttribute('position');
    if (p) for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); far = Math.max(far, Math.hypot(v.x, v.y)); }
  });
  if (!far) return built;
  let mark = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-far, 0, 0, -far, 0, 0, -far, 0, 0], 3)), new THREE.MeshBasicMaterial({ visible: false }));
  mark.name = 'reach';
  built.group.add(mark);
  const { tick } = built;
  built.tick = (...now) => {
    if (mark) { mark.removeFromParent(); mark.geometry.dispose(); mark.material.dispose(); mark = null; }
    tick(...now);
  };
  return built;
}

/** The build() of a watch: size as sizeOf() makes it (its dims.js), models the versions it is sold in (its models.js). */
export const tank = (size, models) => {
  const make = inVersions({
    size, models, fixed: [], units: UNITS,
    dress({ M }) {
      const { sets, dispose } = makeFinishes(M);
      return { metal: (m) => sets[m.metal], face: (m) => faceOf(m.dial), keep: Object.values(sets), dispose };
    },
  });
  return async (how) => { const built = await make(how); return how.frozen ? reaching(built) : built; };
};
