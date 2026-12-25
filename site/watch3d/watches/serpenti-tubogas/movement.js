// Stand-in until the movement is built.
import * as THREE from '../../vendor/three.module.js';
export default { buildMovement() { const group = new THREE.Group(); group.name = 'movement'; return { group }; } };
