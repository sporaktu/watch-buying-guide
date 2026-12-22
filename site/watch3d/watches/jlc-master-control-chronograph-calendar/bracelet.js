// Both halves of the bracelet from the first H-link to the half link under the clasp. Where every piece stands comes from
// band.js; what each looks like from links.js.
import * as THREE from '../../vendor/three.module.js';
import { BAND, bandWidth, solveBand } from './band.js';
import { bothHalves, gather, placeRuns, push } from './solids.js';
import { addCentre, addCore, addLink, barRuns } from './links.js';

export function buildBracelet({ F }) {
  const group = new THREE.Group(), L = solveBand(), bin = gather();
  for (const l of L.links) addLink(bin, l.A, l.heading, (y) => bandWidth(l.sA + y), l.k);
  for (const c of L.centres) { if (!c.fixed) addCentre(bin, c.from, c.heading, c.k); addCore(bin, c.from, c.heading, bandWidth(Math.max(0, c.s - BAND.linkB))); }
  // The half link: full width up to the clasp's edge, where the plate takes over.
  const h = L.half, edge = BAND.halfShows - BAND.linkB / 2;
  addLink(bin, h.A, h.heading, () => h.width, 9, { flatEnd: edge - 0.06, len: 0 });
  bin.add(push(placeRuns(barRuns(), h.A, h.heading), -BAND.inner - 0.3, BAND.inner + 0.3, { edge: 0, cap: null, bowX: 1, jitter: 0.6 }));   // its bar shows for a millimetre
  bothHalves(group, bin.meshes(F, 'bracelet'));
  return { group };
}
