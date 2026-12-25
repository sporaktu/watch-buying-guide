// Placeholder, to be built.
import * as THREE from '../../vendor/three.module.js';
import { reportLoop } from '../../kit/loop.js';
import makeBand from './band.js';
const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; return o; }, group = (name, ...c) => { const g = new THREE.Group(); g.name = name; g.add(...c); return g; };
export default function (size) {
  const { D } = size;
  const band = size.part(makeBand);
  const buildBracelet = ({ metals, model, M, report }) => {
    const L = band.line(), g = group('bracelet'), m = metals ? metals.of(model.metal).satin : undefined, c = band.chain;
    if (report) { const failures = reportLoop(report, 'bracelet', band.checkLine(L)); report.bracelet = { failures, pin0: L.pins[0], seam: L.seam, pins: L.pins.length, links: 2 * c.segments, length: 2 * L.length, turns: L.turns }; }
    for (const s of [1, -1]) for (let k = 0; k < c.segments; k++) {
      const [y0, z0] = L.pins[k], a = L.heading[k], b = mesh(new THREE.BoxGeometry(band.widthAt((k + 0.5) * c.pitch), c.pitch - 0.3, c.thickness), m, 'link');
      b.position.set(0, s * (y0 + c.pitch / 2 * Math.cos(a)), z0 + c.pitch / 2 * Math.sin(a)); b.rotation.x = s > 0 ? a : Math.PI - a; g.add(b);
    }
    return { group: g };
  };
  return { BRACELET: band.chain, buildBracelet };
}
