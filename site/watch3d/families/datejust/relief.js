// Metal and stones cut in flat faces: numerals, settings, the beads of a gem-set bezel. In the studio their small flat tops all mirror one grey
// patch and are lost, so each face takes part of its tone from a plain room of its own, `room`: GLSL for the brightness of the direction `d` it
// mirrors (+Z out of the dial, +Y to 12), as rooms.js does for the case. `share` is how much. The room stands still as the watch turns.
export function relief(metal, { room, share, name }) {
  const m = metal.clone(), before = metal.onBeforeCompile, key = metal.customProgramCacheKey(), vary = 'varying vec3 vCut;\n';
  m.onBeforeCompile = (s, renderer) => {
    s.vertexShader = vary + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCut = ( modelMatrix * vec4( normal, 0.0 ) ).xyz;');
    s.fragmentShader = `${vary}float cutRoom( vec3 d ) { ${room} }\n${s.fragmentShader.replace('#include <opaque_fragment>', `
        #ifdef USE_ENVMAP
          float drawn = ${share.toFixed(3)} * smoothstep( 0.1, 0.45, envMapIntensity );   // the display case has lamps of its own to flash in: there the metal mirrors them
          outgoingLight = mix( outgoingLight, diffuseColor.rgb * envMapIntensity * cutRoom( reflect( - inverseTransformDirection( geometryViewDir, viewMatrix ), normalize( vCut ) ) ), drawn );
        #endif
        #include <opaque_fragment>`)}`;
    before.call(m, s, renderer);
  };
  m.customProgramCacheKey = () => `${key}|dj41 relief ${name}`;
  return m;
}
