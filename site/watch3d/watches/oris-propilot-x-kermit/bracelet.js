// Placeholder: solves and reports the real loop, and marks each link with a plain bar, until the real links land.
import * as THREE from '../../vendor/three.module.js';
import { solveBand, bandWidth, BAND } from './band.js';

export const BRACELET = BAND;

export function buildBracelet({ F = {}, report } = {}) {
  const { halves, failures, summary } = solveBand();
  if (report) {
    report.bracelet = summary;
    (report.warnings ||= []).push(...failures.map(f => `bracelet: ${f}`));
  }
  const group = new THREE.Group();
  group.name = 'bracelet';
  halves.forEach((L, h) => {
    const half = new THREE.Group();
    half.rotation.z = h ? Math.PI : 0;
    L.heading.forEach((th, k) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(bandWidth(L.s[k]), BAND.pitch - 0.3, 2 * BAND.r), F.ti);
      m.position.set(0, L.pins[k][0] + BAND.pitch / 2 * Math.cos(th), L.pins[k][1] + BAND.pitch / 2 * Math.sin(th));
      m.rotation.x = th;
      half.add(m);
    });
    group.add(half);
  });
  return { group };
}
