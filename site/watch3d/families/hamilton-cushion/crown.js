// Placeholder: an empty group until the part is built.
import * as THREE from '../../vendor/three.module.js';

export default () => ({ async buildCrown() { const group = new THREE.Group(); group.name = 'crown'; return { group }; } });
