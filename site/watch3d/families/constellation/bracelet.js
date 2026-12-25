// STAND-IN: replaced by the builder of the bracelet. It already solves and reports the real loop.
import * as THREE from '../../vendor/three.module.js';
import band from './band.js';
export default (size) => {
  const { BRACELET, BAND, bandWidth, solveBand } = size.part(band);
  function buildBracelet({ report, metals, trim, surface, model }) {
    const { L, failures, summary } = solveBand();
    if (report) { report.bracelet = summary; if (!Array.isArray(report.warnings)) report.warnings = []; report.warnings.push(...failures.map((f) => `bracelet: ${f}`)); }
    const group = new THREE.Group(); group.name = 'bracelet';
    const link = metals ? metals.steel[surface(model)] : undefined, bar = metals ? trim(model).polished : undefined;
    for (const turn of [0, Math.PI]) {
      const half = new THREE.Group(); half.rotation.z = turn; half.name = turn ? 'bracelet, 6 o\'clock half' : 'bracelet, 12 o\'clock half';
      L.pins.forEach((p, k) => {
        const w = bandWidth(L.s[k]), b = new THREE.Mesh(new THREE.CylinderGeometry(BAND.barR, BAND.barR, w, 24).rotateZ(Math.PI / 2), bar); b.position.set(0, ...p); half.add(b);
        if (k === L.len.length) return;
        const n = L.len[k], m = new THREE.Mesh(new THREE.BoxGeometry(bandWidth(L.s[k] + n / 2) - 0.2, n - 2 * BAND.headR, BAND.up + BAND.down), link);
        m.position.set(0, (p[0] + L.pins[k + 1][0]) / 2, (p[1] + L.pins[k + 1][1]) / 2); m.rotation.x = L.heading[k]; half.add(m);
      });
      group.add(half);
    }
    return { group, loops: [L, L] };
  }
  return { BRACELET, buildBracelet };
};
