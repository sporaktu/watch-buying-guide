// The bracelet from the case to the clasp's links: eleven links a half, each one piece with a raised polished cap, and the
// figure-8 connectors between them, on the loop band.js solves. The clasp's own links are clasp.js.
// buildBracelet is not async and paints nothing: tools/watch3d-loopcheck.mjs runs it in node with no materials.
import * as THREE from '../../vendor/three.module.js';
import { rng } from '../../kit/geo.js';
import { BAND, DEG, solveBand, bandWidth } from './band.js';
import { mesher } from './solids.js';
import { addBlock, addCap, addConnector, ends, wristFace } from './links.js';

export const BRACELET = BAND;   // the written figures, for the loop check

/** Places a piece with its origin at p ([y, z]) and its length along heading, on the 12 o'clock half or, turned, the 6. */
export function placer(p, heading, side) {
  return new THREE.Matrix4().makeRotationZ(side * Math.PI).multiply(new THREE.Matrix4().makeTranslation(0, p[0], p[1])).multiply(new THREE.Matrix4().makeRotationX(heading));
}

export function buildBracelet({ F = {}, report }) {
  const group = new THREE.Group(), warn = (t) => (report.warnings = report.warnings || []).push(`bracelet: ${t}`);
  let L;
  try { L = solveBand(BRACELET); } catch (e) { report.bracelet = { failures: [e.message] }; warn(e.message); return { group }; }
  report.bracelet = L.summary;
  L.failures.forEach(warn);

  const K = mesher(), r = rng(4141), inside = [];      // inside: the middle of each link's wrist face, one wide flat with corners at its edges only. The wrist view lays the links by it
  for (const side of [0, 1]) {
    // The first connector comes out of the case's end: it runs 23 degrees down there [R].
    const h0 = -23 * DEG, b0 = 1.5, p0 = BRACELET.pin0;
    K.set(placer([p0[0] - b0 * Math.cos(h0), p0[1] - b0 * Math.sin(h0)], h0, side), [r(), r()]);
    addConnector(K, b0, bandWidth(0) / 2, true);
    for (const l of L.links) {
      K.set(placer(l.A, l.heading, side), [r(), r()]);
      addBlock(K, l);
      for (const y of wristFace(l)) inside.push(new THREE.Vector3(0, y, -BRACELET.thicknessDown).applyMatrix4(placer(l.A, l.heading, side)).toArray());
      addCap(K, ...ends(l));
      K.set(placer(l.next.from, l.next.heading, side), [r(), r()]);
      addConnector(K, l.next.b, bandWidth(l.sB) / 2);
    }
  }
  for (const [name, g] of Object.entries(K.geometries())) { const m = new THREE.Mesh(g, F[name]); m.name = `links ${name}`; if (name === 'polishedAO') m.userData.inside = inside; group.add(m); }
  return { group };
}
