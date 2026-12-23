// The Black Bay 58 GMT's own colours and materials, beside the kit's steels (M). One place, so that parts built
// separately match. Sampled on the maker's front picture and on press close-ups; see the research file, "Colours".
// A part that needs a map of its own (the dial's print, the insert) clones the material here and adds the map.
import * as THREE from '../../vendor/three.module.js';
import { buildStudio } from '../../kit/env.js';
import { FLANK, keepRoom } from '../../families/tudor/steel.js';

export const COL = {
  gilt: 0xe2be97,        // hands, applied markers' rings: a pale rose gold (blue 0.6 of red, as in the maker's pictures)
  // Print, each set so that it shows the colour it has in the maker's front picture: the fine lettering is painted paler
  // than the large, because a thin stroke loses light to the black round it.
  printTrack: '#f2d1a0', // minute track, round ring and strokes: gilt
  printBlock: '#d3b084', // the wide hour blocks: gilt
  printLogo: '#f3d6a5',  // shield, TUDOR and GENEVE: warm cream
  printText: '#ffdaa8',  // GMT, MASTER CHRONOMETER and SWISS MADE: warm cream
  bezelPrint: '#cfa87c', // numerals, dots and triangle on the insert
  dial: '#0c0e12',       // charcoal black
  bezelBlack: '#0e0f12', // insert from 18 through 24 to 6
  burgundy: '#670f1f',   // insert from 6 through 12 to 18: set beside the maker's front picture
  lume: 0xefedd0,        // cream
  dateDisc: '#f1f0cc',
  dateInk: '#050506',
  dateFrame: 0x08090b,   // the window's sloped frame
  glow: '#2be494',       // night: median of the lit lume in a press picture; strength 0.28 below draws it at that colour
};

const smooth = (v) => { const u = Math.min(1, Math.max(0, v)); return u * u * (3 - 2 * u); };

/**
 * What the watch's polished sides mirror (case flanks, link sides, clasp sides): the kit's studio with a round pale
 * card at each side of the watch, as a photographer sets one. The kit's own side walls end just below the crown, so the
 * half of the flank towards 6 looked into the dark between wall and floor and went black. The card is graded so
 * that the flank shows what it does in photographs: pale beside the crown, a soft dark band on each side of that, then the
 * lugs' long flat sides bright towards 12 and a middle grey towards 6. It darkens outward, more so above, because from
 * three-quarters the flank mirrors its rim. The display-case light puts its own room in place of this one, dark between its lamps: there
 * the flank keeps a share of the Tudors' pale walls (families/tudor/steel.js).
 */
function flankRoom(renderer) {
  const studio = buildStudio(), R = 34, RINGS = 36, SEGS = 48, FAR = 78 * Math.PI / 180;
  // The kit's strong strip behind the watch at the right fills a whole flat flank from three-quarters and burns it white.
  for (const o of studio.children) if (o.position.x === 18 && o.position.z === -22) o.material.color.multiplyScalar(0.14);
  for (const sx of [1, -1]) {
    const pos = [], col = [], idx = [];
    for (let i = 0; i <= RINGS; i++) for (let j = 0; j <= SEGS; j++) {
      const off = FAR * i / RINGS, deg = off * 180 / Math.PI, a = 2 * Math.PI * j / SEGS, up = Math.sin(off) * Math.sin(a);
      pos.push(sx * R * Math.cos(off), R * up, R * Math.sin(off) * Math.cos(a));
      const v = 0.95 - 0.6 * smooth((deg - 14) / 10) + (0.42 + 0.35 * up) * smooth((deg - 30) / 8) - (0.25 + 0.2 * up) * smooth((deg - 40) / 30);
      col.push(v, v * 0.995, v * 0.985);
      if (i < RINGS && j < SEGS) { const q = i * (SEGS + 1) + j; idx.push(q, q + 1, q + SEGS + 1, q + 1, q + SEGS + 2, q + SEGS + 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    studio.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false })));
  }
  const pmrem = new THREE.PMREMGenerator(renderer), room = pmrem.fromScene(studio, 0.02, 0.1, 200, { size: 256 });
  pmrem.dispose();
  studio.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  return room;
}

/** Call once in build(), before any part: it tags M.lume, and the parts' clones keep the tag. F.dispose() frees its light map. */
export function makeFinish(M, renderer) {
  M.lume.color.set(COL.lume);
  M.lume.userData.lume = { color: COL.glow, strength: 0.28 };
  const F = {};
  F.gilt = new THREE.MeshPhysicalMaterial({ name: 'gilt', color: COL.gilt, metalness: 1, roughness: 0.1 });
  // The hands' flat tops: the same gold, a touch softer, so they never go black when they mirror the dark room.
  F.giltSoft = new THREE.MeshPhysicalMaterial({ name: 'giltSoft', color: COL.gilt, metalness: 1, roughness: 0.24, envMapIntensity: 1.15 });
  F.dateFrame = new THREE.MeshStandardMaterial({ name: 'dateFrame', color: COL.dateFrame, metalness: 0, roughness: 0.55 });
  // The flanks are so nearly flat that they magnify the light map until its pixels show: a touch softer than M.polished.
  const room = flankRoom(renderer);
  F.flank = M.polishedAO.clone();
  F.flank.name = 'flankMirror'; F.flank.roughness = 0.12; F.flank.envMap = room.texture;
  keepRoom(F.flank, FLANK, { share: 0.6, least: 0.1, name: 'tudor flank' });
  F.dispose = () => room.dispose();
  return F;
}
