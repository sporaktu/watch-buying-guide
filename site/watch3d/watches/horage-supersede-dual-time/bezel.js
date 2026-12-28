// The fixed bezel: the plain polished band and the two rows of teeth of every Supersede (../horage-supersede/bezel.js), and inside them, where
// the Date has its scale, a plain ring brushed round between two fine polished lines. Nothing on it turns and nothing is printed on it.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { row, soup } from '../horage-supersede/bezel.js';
import { D } from './dims.js';

const top = (r) => D.insertZ0 + (r - D.insertR0) * (D.insertZ1 - D.insertZ0) / (D.insertR1 - D.insertR0);

export async function buildBezel({ F, report }) {
  const group = new THREE.Group(), segs = 240, plain = (g) => (g.index ? g.toNonIndexed() : g);
  const add = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; group.add(m); };
  const steel = soup(), frost = soup();
  const low = row([19.73, D.row1R[1]], [D.row1Z[0], D.row1Z[1]], steel, frost), high = row([D.row2R[1], D.row2R[1] + 0.02], [D.row2Z[0], D.row2Z[1]], steel, frost);
  add(merge([steel.geo(), lathe([[low.A, high.E]], { segs })].map(plain)), F.spark, 'bezel lands');
  add(frost.geo(), F.frost, 'bezel cuts');
  add(merge([
    lathe([[[D.bandR - 0.12, D.bezelZ0], [D.bandR, D.bezelZ0 + 0.12]], [[D.bandR, D.bezelZ0 + 0.12], [D.bandR, D.bandZ1]], [[D.bandR, D.bandZ1], [low.E[0], D.bandZ1]]], { segs }),
    lathe([[[16.3, D.bezelZ0], [D.bandR - 0.12, D.bezelZ0]]], { segs: 90 }),
    // the polished lines beside the brushing, and the falls to the glass and to the teeth
    lathe([[[D.ringIn, top(D.ringIn)], [D.insertR0 + 0.05, top(D.insertR0) - 0.03]], [[D.insertR0 + 0.05, top(D.insertR0) - 0.03], [D.insertR0, D.insertZ0 - 0.1]], [[D.insertR0, D.insertZ0 - 0.1], [D.insertR0, D.insertZ0 - 0.4]]], { segs }),
    lathe([[high.A, [D.row2R[0] - 0.03, D.insertZ1 - 0.07]], [[D.row2R[0] - 0.03, D.insertZ1 - 0.07], [D.insertR1, D.insertZ1 - 0.03]], [[D.insertR1, D.insertZ1 - 0.03], [D.ringOut, top(D.ringOut)]]], { segs }),
  ].map(plain)), F.bright, 'bezel band');
  add(lathe([Array.from({ length: 5 }, (_, i) => { const r = D.ringOut + (D.ringIn - D.ringOut) * i / 4; return [r, top(r)]; })], { segs }), F.ring, 'bezel ring');
  if (Math.abs(low.reach * 2 - D.diameter) > 0.02) report.warnings.push(`bezel: ${(low.reach * 2).toFixed(2)} mm across, should be ${D.diameter}`);
  report.bezel = { lands: 2 * D.teeth, across: low.reach * 2 };
  return { group };
}
