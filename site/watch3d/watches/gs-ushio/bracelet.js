import * as THREE from '../../vendor/three.module.js';
import { solveBand, BAND } from './band.js';

export const BRACELET = BAND;

export function buildBracelet({ F, report }) {      // placeholder; not async, node runs it
  const { failures, summary } = solveBand();
  if (report) { report.bracelet = summary; (report.warnings ||= []).push(...failures.map((f) => `bracelet: ${f}`)); }
  const group = new THREE.Group();
  group.add(new THREE.Mesh(new THREE.BoxGeometry(10, 10, 1), F && F.tiMirror));
  return { group };
}
