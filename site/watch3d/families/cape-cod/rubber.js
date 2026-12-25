// The titanium watch's rubber strap and what closes it. Not built yet: an empty group.
import * as THREE from '../../vendor/three.module.js';

export default () => ({ buildStrap: () => ({ group: new THREE.Group() }), buildBuckle: () => ({ group: new THREE.Group() }) });
