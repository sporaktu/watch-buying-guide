// The end links: a polished wing against each lug, the first brushed centre piece fixed between them, one brushed wrist side,
// and the quick-release knobs. Their inner ends run into the case's round wall, so no gap shows there.
import * as THREE from '../../vendor/three.module.js';
import { D } from './dims.js';
import { BAND, solveBand } from './band.js';
import { arcRun, bothHalves, curveRun, gather, lineRun, placeRuns, push } from './solids.js';
import { EDGE, centreHalf } from './links.js';

const T = BAND.thick / 2, SIDE = 0.06;    // air between a wing and its lug

/** Height of the end link's top at y: the lug's own top line a hair lower, running into the outer end's slope. */
export function endTop(from, heading) {
  const n = [-Math.sin(heading), Math.cos(heading)], end = [from[0] + n[0] * T, from[1] + n[1] * T], m1 = Math.tan(heading);
  const y0 = 18.6, z0 = 2.42, m0 = -0.6, w = end[0] - y0;
  return {
    end,
    z: (y) => { if (y <= y0) return Math.min(3.2, z0 + (y - y0) * m0); const t = Math.min(1, (y - y0) / w), a = t * t, b = a * t; return (2 * b - 3 * a + 1) * z0 + (b - 2 * a + t) * w * m0 + (3 * a - 2 * b) * end[1] + (b - a) * w * m1; },
  };
}

export function buildEndlinks({ F, report }) {
  const group = new THREE.Group(), L = solveBand(), c = L.centres[0], bin = gather(), top = endTop(c.from, c.heading), deg = c.heading * 180 / Math.PI;
  const line = (y1, y0, n) => Array.from({ length: n + 1 }, (_, i) => { const y = y1 + (y0 - y1) * i / n; return [y, top.z(y)]; });
  const low = [c.from[0] + Math.sin(c.heading) * T, c.from[1] - Math.cos(c.heading) * T];       // foot of the round end, on the wrist side

  // The wings: a round end about the joint's pin, as the capsules have, and a straight wrist side back to the case.
  const wing = (y0) => [
    arcRun('bright', c.from[0], c.from[1], BAND.endR, BAND.endR, -90 + deg, 90 + deg, 16),
    curveRun('bright', line(top.end[0], y0, 16)),
    lineRun('shadow', [y0, top.z(y0)], [y0, low[1]]),
    lineRun('brushed', [y0, low[1]], low, { edgeMat: 'bright' }),
  ];
  const out = D.lugInX - SIDE;
  bin.add(push(wing(17.1), BAND.inner, out, { edge: EDGE, cap: 'bright', bow: 3, bowX: 1.2, jitter: 0.21 }));
  bin.add(push(wing(17.1), -out, -BAND.inner, { edge: EDGE, cap: 'bright', bow: 3, bowX: 1.2, jitter: 0.57 }));

  // The centre: brushed face from the case to link 1's pin, a small polished roll at its end.
  const reach = (BAND.linkA - BAND.bar) / 2 - BAND.gap, u = BAND.centreR, l = BAND.centreLow, b = BAND.linkB + reach, y0 = 18.6;
  const tongue = placeRuns([
    arcRun('polished', b - l, -T + l, l, l, -90, 0, 9), lineRun('polished', [b, -T + l], [b, T - u]), arcRun('polished', b - u, T - u, u, u, 0, 90, 6),
    lineRun('brushedFlat', [b - u, T], [0, T], { edgeMat: 'polished' }),
  ], c.from, c.heading);
  tongue.push(curveRun('brushedFlat', line(top.end[0], y0, 14), { edgeMat: 'polished' }), lineRun('shadow', [y0, top.z(y0)], [y0, low[1]]), lineRun('brushed', [y0, low[1]], low));
  tongue.push(...placeRuns([lineRun('brushed', [0, -T], [b - l, -T])], c.from, c.heading));
  bin.add(push(tongue, -centreHalf, centreHalf, { edge: 0.2, cap: 'polished', bow: 2, jitter: 0.13 }));

  // Behind the two gaps beside the centre: the end link is one piece, so its floor is steel in shade.
  const floor = [lineRun('shadow', [21.6, -1.5], [21.6, -0.9]), curveRun('shadow', line(21.6, 18.6, 6).map(([y, z]) => [y, z - 0.75])), lineRun('shadow', [18.6, 1.6], [18.6, -1.9]), lineRun('shadow', [18.6, -1.9], [21.6, -1.5])];
  bin.add(push(floor, -9.4, 9.4, { edge: 0, cap: null }));
  // The brushed wrist side is one plate across wings and centre.
  bin.add(push([lineRun('brushed', [18.6, low[1] - 0.015], [low[0] - 0.05, low[1] - 0.015])], -out + 0.25, out - 0.25, { edge: 0, cap: null, jitter: 0.21 }));

  // Quick release: a slot in the wrist side near each lug with a slotted knob standing in it. [R] back picture.
  for (const s of [1, -1]) {
    const x = s * 9.15, z = low[1], slot = new THREE.PlaneGeometry(2.1, 1.25); slot.rotateX(Math.PI); slot.translate(s * 8.85, 19.95, z - 0.035); bin.put('shadow', slot);
    const turned = (r0, r1, h, at) => { const g = new THREE.CylinderGeometry(r0, r1, h, 28); g.rotateX(Math.PI / 2); g.translate(x, 20.45, at); return g; };
    bin.put('polished', turned(0.42, 0.42, 0.6, z - 0.2)); bin.put('polished', turned(0.7, 0.62, 0.42, z - 0.62)); bin.put('polished', turned(0.62, 0.7, 0.1, z - 0.88));
    const cut = new THREE.BoxGeometry(0.16, 1.2, 0.05); cut.rotateZ(-0.35); cut.translate(x, 20.45, z - 0.925); bin.put('shadow', cut);
  }
  // The ears that hook under the lugs from behind. [R] back picture: x 11.1, y 17.4 to 18.9; their height off the lug [E].
  const ear = [lineRun('polished', [18.9, -2.98], [18.9, -2.2]), lineRun('shadow', [18.9, -2.2], [17.4, -2.2]), lineRun('polished', [17.4, -2.2], [17.4, -2.98]), lineRun('brushed', [17.4, -2.98], [18.9, -2.98], { edgeMat: 'polished' })];
  for (const s of [1, -1]) bin.add(push(ear, Math.min(s * 9.1, s * 11.1), Math.max(s * 9.1, s * 11.1), { edge: 0.16, cap: 'polished', jitter: 0.4 }));
  if (Math.abs(top.end[0] - 22.04) > 0.6) report.warnings.push(`endlinks: the wing ends at ${top.end[0].toFixed(2)}, away from the lug's line`);
  bothHalves(group, bin.meshes(F, 'end link'));
  return { group };
}
