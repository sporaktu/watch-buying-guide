// The end links, with the bar of the first centre link in them: the Supersede's shapes with this watch's joints, in the finish of its centre links.
import * as THREE from '../../vendor/three.module.js';
import { merge } from '../../kit/geo.js';
import { plain } from '../horage-supersede/case.js';
import { endLinks } from '../horage-supersede/endlinks.js';
import { BAND } from './dims.js';

export async function buildEnds({ F }) {
  const lists = {}, group = new THREE.Group();
  endLinks((k, g) => (lists[k] || (lists[k] = [])).push(plain(g)), { B: BAND, face: 'centre' });
  for (const [k, list] of Object.entries(lists)) {
    const m = new THREE.Mesh(merge(list), F[k]); m.name = `case end ${k}`; m.castShadow = m.receiveShadow = true;
    group.add(m);
  }
  return { group };
}
