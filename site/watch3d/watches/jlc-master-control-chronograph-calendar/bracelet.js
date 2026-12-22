// PLACEHOLDER: a plain stand-in so the watch loads; the real part replaces this file.
import * as THREE from '../../vendor/three.module.js';
import { BAND, solveBand, capsuleProfile, centreProfile, barProfile, place } from './band.js';
import { extrude, merge } from '../../kit/geo.js';
export function buildBracelet({ F }) {
  const group = new THREE.Group(), L = solveBand();
  for (const s of [1, -1]) {
    const half = new THREE.Group(); if (s < 0) half.rotation.z = Math.PI; group.add(half);
    const add = (poly, w, x, mat) => { const e = extrude(poly, w, {}); for (const g of [e.skin, e.capA, e.capB]) { const m = new THREE.Mesh(g, mat); m.position.x = x; half.add(m); } };
    for (const l of L.links) { const w = (l.w0 + l.w1) / 4 - BAND.inner; for (const k of [1, -1]) add(place(capsuleProfile(), l.A, l.heading), w, k * (BAND.inner + w / 2), F.bright); add(place(barProfile(), l.A, l.heading), 2 * BAND.inner, 0, F.bright); }
    for (const c of L.centres) if (!c.fixed) add(place(centreProfile(), c.from, c.heading), 2 * BAND.centreHalf, 0, F.brushed);
  }
  return { group };
}
