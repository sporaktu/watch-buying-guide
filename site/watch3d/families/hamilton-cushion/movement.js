// Placeholder: an empty group until the part is built.
import * as THREE from '../../vendor/three.module.js';

export default () => ({ async buildMovement() { const group = new THREE.Group(); group.name = 'movement'; return { group }; } });
