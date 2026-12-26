import * as THREE from '../../vendor/three.module.js';
import band from './band.js';

// PLACEHOLDER until the real part is built.
export default (size) => {
  const { D } = size, B = size.part(band);
  const BRACELET = { get pin0() { return B.solve().pins[0]; } };

  function buildBracelet({ M, F, report } = {}) {
    const { failures, summary } = B.solve();
    if (report) {
      report.bracelet = summary;
      if (!Array.isArray(report.warnings)) report.warnings = [];
      report.warnings.push(...failures.map((f) => `bracelet: ${f}`));
    }
    const group = new THREE.Group(); group.name = 'bracelet';
    const { heading, pins } = B.solve();
    for (let k = 0; k < B.n; k++) {
      const s = (k + 0.5) * B.P;
      B.rowsAt(s).forEach(([x0, x1], r) => {
        if ((r % 2 === 0) !== (k % 2 === 1)) return;
        const o = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 6.4, 3.0, 4, 2, 1), F && (r === 0 || r === 4 ? F.satin : F.polish));
        const p = [(pins[k][0] + pins[k + 1][0]) / 2, (pins[k][1] + pins[k + 1][1]) / 2];
        o.position.set((x0 + x1) / 2, p[0], p[1]); o.rotation.x = heading[k]; group.add(o);
      });
    }
    return { group };
  }
  return { BRACELET, buildBracelet };
};
