// PLACEHOLDER, to be replaced
import * as THREE from '../../vendor/three.module.js';
export default () => ({ buildHands() { const group = new THREE.Group(); for (const n of ['hour', 'minute', 'seconds', 'cap']) { const g = new THREE.Group(); g.name = n; group.add(g); } return { group }; } });
