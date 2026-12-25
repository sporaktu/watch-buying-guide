// The Santos-Dumont's metals: the Santos's (families/santos/finish.js), the black lacquer of the lacquered version and the crown's smooth stones.
import * as THREE from '../../vendor/three.module.js';
import { makeMetals as santosMetals } from '../../families/santos/finish.js';

export function makeMetals(M, rooms) {
  const base = santosMetals(M, rooms), own = [], keep = (m) => { own.push(m); return m; };
  // [R] deep black with a hard, clear skin; the steel shows as thin lines at its edges
  const lacquer = keep(new THREE.MeshPhysicalMaterial({ color: 0x08080a, metalness: 0, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.04 }));
  lacquer.userData.sparkle = { room: 'sharp', strength: 0.6 };
  // [M] synthetic spinel, a sapphire in the gold cases: a smooth, pointed cabochon
  const gem = (color) => { const m = keep(new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness: 0.04, ior: 1.75, reflectivity: 1, clearcoat: 1, clearcoatRoughness: 0.02 })); m.userData.sparkle = { gem: true, room: 'sharp', strength: 1 }; return m; };
  const spinel = gem(0x0f3ba6), sapphire = gem(0x14328c), set = (id) => (id === 'lacquer' ? { ...base.steel, lacquer } : base.of(id));
  return {
    of: set, steel: base.steel, gold: base.of('yellow'),
    stone: (id) => (id === 'yellow' || id === 'rose' ? sapphire : spinel),
    /** The pin buckle: the case's metal in gold, steel on the rest [M]. */
    buckle: (id) => (id === 'yellow' || id === 'rose' ? base.of(id) : base.steel),
    all: [...base.all, ...own], dispose() { base.dispose(); for (const m of own) m.dispose(); },
  };
}
