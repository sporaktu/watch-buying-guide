// Placeholder.
import * as THREE from '../../vendor/three.module.js';
import { extrude, merge } from '../../kit/geo.js';
import { BAND, solveBand, moon, outerY, centreY, place } from './band.js';
export const BRACELET = BAND;
export function buildBracelet({ F = {}, report }) {
  const group = new THREE.Group(), L = solveBand(BRACELET); report.bracelet = L.summary; L.failures.forEach(f => (report.warnings = report.warnings || []).push(`bracelet: ${f}`));
  const list = [];
  for (const [H, side] of [[L.A, 0], [L.B, 1]]) for (const l of H.links) for (const [y, w, x] of [[outerY(), (l.w0 - BAND.centreW) / 2, (l.w0 + BAND.centreW) / 4], [outerY(), (l.w0 - BAND.centreW) / 2, -(l.w0 + BAND.centreW) / 4], [centreY(), BAND.centreW, 0]]) {
    const { skin, capA, capB } = extrude(place(moon(y), l.at, l.heading), w - 0.05, { edge: 0.2 }); for (const g of [skin, capA, capB]) list.push(g.translate(x, 0, 0).rotateZ(side * Math.PI)); }
  const m = new THREE.Mesh(merge(list), F.brushed); group.add(m); return { group };
}
