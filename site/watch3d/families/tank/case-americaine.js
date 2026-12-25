// Stand-in until this part is built: an empty group, so that the watches load.
import * as THREE from '../../vendor/three.module.js';

const nothing = () => ({ group: new THREE.Group() });
export default () => ({ buildCase: nothing, buildCrystal: nothing });
