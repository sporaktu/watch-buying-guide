// What each dial of the Santos looks like, by the name it has in models.js. Pure data: dial.js paints from it, hands.js takes the hands.
//
//   ground         the color of the dial as it is seen in the light [R]
//   weave          'opaline' a fine grain, 'sun' sunray fading into a grained rim, 'lines' black with an upright brushed square inside the
//                  minute track and circular brushing outside it, 'plain' matt, 'patent' a gray lacquer with a fine pebble grain
//   pale, dark, rim, fans   of a 'sun' dial: a bright fan, the ground between two, the rim, and [strength, steepness] of its two pairs of
//                  fans, the first running to half past one and half past seven, the second to half past ten and half past four
//   grain          how strong the grain is
//   numerals       'black' or 'white' flat print, 'steel' raised polished metal, null none
//   ink            the color of the print; struck: it is not printed but raised in the dial's own metal
//   track, auto    whether it has the minute track and AUTOMATIC
//   secret         whether the tiny CARTIER is in the V of VII
//   hands          'blue' steel, 'steel', 'steel lume' steel filled with lume, 'black lume' black filled with lume with a steel seconds hand
//   disc, digits   the date's ground and its figures; figures: 'thin' or 'bold'
const SILVER = { weave: 'opaline', ground: '#f2efec', grain: 0.035, numerals: 'black', ink: '#111010', track: true, auto: true, secret: true, hands: 'blue', disc: '#c6c6c5', digits: '#151515', figures: 'thin' };   // [R]
const DARK = { track: true, auto: true, disc: '#131313', digits: '#f4f4f2', figures: 'bold', ink: '#eef0ee' };
const FACES = {
  silver: SILVER,
  green: { ...DARK, weave: 'sun', pale: '#3a7250', dark: '#08190e', rim: '#0e180e', fans: [[1, 9], [0.92, 9]], grain: 0.16, ink: '#e6f3ec', numerals: 'steel', secret: false, hands: 'steel lume' },     // [R]
  blue: { ...DARK, weave: 'sun', pale: '#466896', dark: '#10192c', rim: '#0c111f', fans: [[1, 9], [0.95, 9]], grain: 0.12, numerals: 'steel', secret: false, hands: 'steel lume' },      // [R]
  gray: { ...DARK, weave: 'sun', pale: '#d2d2d2', dark: '#6b6b6b', rim: '#2b2b2b', fans: [[1, 2.2], [0.2, 4]], grain: 0.22, struck: true, numerals: 'steel', secret: false, hands: 'steel', ink: '#c9c9c8', disc: '#2f2f2f', digits: '#b9b9b8', figures: 'thin' },   // [R]
  black: { ...DARK, weave: 'lines', ground: '#1b1b1b', grain: 0.2, numerals: 'white', secret: true, hands: 'black lume' },                 // [R]
  matte: { ...DARK, weave: 'plain', ground: '#0d0d0d', grain: 0.12, numerals: 'white', secret: true, hands: 'black lume' },                 // [R]
  patent: { weave: 'patent', ground: '#565a5d', grain: 0.02, numerals: null, ink: '#c4c7c9', track: false, auto: false, secret: false, hands: 'steel' },   // [R]
};

/**
 * The polish of the raised numerals and of the hands (dial.js, hands.js). The light room of the case is even over the dial, so small flat pieces
 * would all come out one white. In the maker's pictures they run from mid gray, where they lean towards 12, to near white, where they lean
 * towards 6 [R]: that is laid over the reflection here. least and most: the least and the most light they give back, as shares of their own color, so none goes black or burns out.
 * m is changed and returned. Night takes the least light away with the room.
 */
export function polish(m, low, high, least, most = 1.3) {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      #ifdef USE_ENVMAP
      { vec3 way = inverseTransformDirection( reflect( - geometryViewDir, normal ), viewMatrix );
        float side = mix( ${low.toFixed(3)}, ${high.toFixed(3)}, smoothstep( - 0.55, 0.5, dot( way.xy, vec2( 0.35, - 0.94 ) ) ) );
        outgoingLight = min( max( outgoingLight, diffuseColor.rgb * ${least.toFixed(3)} * smoothstep( 0.05, 0.1, envMapIntensity ) ), diffuseColor.rgb * ${most.toFixed(3)} ) * side; }
      #endif
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `santos polish ${low} ${high} ${least} ${most}`;
  return m;
}
export const faceOf = (dial) => FACES[dial];
