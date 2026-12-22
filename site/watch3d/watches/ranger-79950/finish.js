// The Ranger's own colours, its satin steel, and what glows at night. Tudor calls the case, the bezel and the bracelet
// satin and names no polished part, so the steel here is M.brushed and M.satin, with M.polished only where a picture shows
// a bright edge (the bezel's rounded rim, the crown's grooves and chamfers, the clasp's pins and spring). applySteel()
// retunes this watch's own copies of the kit's steel to Tudor's even, neutral grey; the kit itself is not touched.
// Sources in research/watch3d/ranger-79950.md: [M] Tudor's words, [R] sampled from Tudor's own pictures.

export const RANGER_COLORS = {
  // The dial is what this watch is about: [M] "a matt Dune white dial". Tudor's front picture reads 246 229 207 near 12
  // and 237 219 197 near 6, its beauty picture 241 224 201. That is the colour the page must show, so the paint itself
  // is set by dial.js against rendered pictures, starting from here.
  dial: '#f1e0c9',
  dialShown: [241, 224, 201], // [R] target on screen, straight on, 10% a channel
  ink: '#110f10',             // [R] numerals, batons, print: 17 15 16
  hand: '#121011',            // [R] the hands' black paint, satin, not glossy
  handLume: '#f7e7d0',        // [R] 247 231 208: a touch lighter than the dial
  dotLume: '#e2d2ba',         // [R] 224 208 185: the twelve dots are a little darker than the dial round them
  steel: '#cdccca',           // set by eye against Tudor's beauty shot under the kit's lamps: neutral, not blue
  red: '#e80008',             // [R] the seconds hand's tip: 232 0 8
  night: '#4cf0b0',           // [R] mint green on Tudor's own lume picture; hands, seconds lozenge and the hour dots
};

// The crystal: how strongly its two shells reflect. The kit's own strength lays a grey veil over a pale dial, so both are
// turned down, as on the Black Bay Chrono. bezel.js uses these; dial.js sets its paint with them in place.
// `glare` is the most the flat top may add to the picture, as a share of full white on screen, and `wall` the same for the
// rounded shoulder and wall. Without it the top mirrors the key lamp at some angles (az 30, el -35) and the beige goes white
// with RANGER wiped out; Tudor's crystal is coated and its dial stays beige as it turns.
export const CRYSTAL = { outer: 0.09, inner: 0.04, glare: 0.045, wall: 0.3 };

/** Tags every material that glows. Numerals and batons are plain black paint: they never get this tag. */
export function lumeTag(material, strength = 1) {
  material.userData.lume = { color: RANGER_COLORS.night, strength };
  return material;
}

/** The kit's shared lume material, set to this watch's hand fill. hands.js uses M.lume; dial.js makes its own for the dots. */
export function applyLume(M) {
  M.lume.color.set(RANGER_COLORS.handLume);
  lumeTag(M.lume);
}

/**
 * The kit's steel, set to Tudor's satin for this watch only. The materials in M are this build's own copies, but the brush
 * textures they hold are the kit's for every watch, so the finer grain goes on copies of those (the picture itself is
 * shared). Returns a function that frees the copies. In Tudor's pictures the
 * steel is neutral (blue minus red -2 to 0) with a fine, even grain and soft gradients; the kit's is bluer and more streaked.
 */
export function applySteel(M) {
  for (const m of [M.brushed, M.brushedAO, M.satin, M.polished, M.polishedAO]) m.color.set(RANGER_COLORS.steel);
  for (const m of [M.brushed, M.brushedAO]) { m.normalScale.set(0.28, 0.28); m.roughness = 0.27; }
  M.satin.normalScale.set(0.22, 0.22);
  const own = new Map([M.brushN, M.brushC].map((t) => [t, t.clone()]));
  for (const t of own.values()) t.repeat.set(1, 2);           // twice as fine across the grain, the same along it
  for (const m of Object.values(M)) {
    if (m && m.isMaterial) for (const key of ['map', 'normalMap']) if (own.has(m[key])) m[key] = own.get(m[key]);
  }
  for (const key of ['brushN', 'brushC']) M[key] = own.get(M[key]);
  for (const m of [M.brushed, M.brushedAO, M.satin]) satinLight(m);
  return () => { for (const t of own.values()) t.dispose(); };
}

// How the satin mirrors the room: `room` times the kit's strength, then rolled off above `knee` toward `top`. The dark faces
// come up toward Tudor's pictures (median steel 181 of 255; ours was 162) and no flank goes blank white as the watch turns.
export const SATIN = { room: 1.25, knee: 0.46, top: 0.84 };

/**
 * Turns down what the three lamps mirror straight into a satin face, and takes the key lamp's warm tint out of it: they are
 * points of light, so at full strength a face turned to one goes cream and blank where Tudor's stays an even mid-grey. The
 * studio round it is left alone. (kit/finishes.js does the same for its own plates.) A clone() loses this: call it again.
 * The studio's own blue and pink are taken 0.85 of the way to grey: Tudor's steel is neutral on every face.
 * room: how much of the studio the face mirrors, 1 being the kit's own strength. (A material's own envMapIntensity does
 * nothing here: three.js reads it only for a material with an envMap of its own, and the kit's studio is the scene's.)
 */
export function satinLight(m, room = SATIN.room) {
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>',
      // the lamps first: the kit's brushed steel holds back lamps and room together at the end of that chunk
      'reflectedLight.directSpecular *= vec3( 0.48, 0.50, 0.53 );\n#include <lights_fragment_end>\n'
      + `
        vec3 room = reflectedLight.indirectSpecular * ${room.toFixed(3)};
        float grey = dot( room, vec3( 0.2126, 0.7152, 0.0722 ) );
        float held = grey < KNEE ? grey : KNEE + ( TOP - KNEE ) * ( 1.0 - exp( ( KNEE - grey ) / ( TOP - KNEE ) ) );
        reflectedLight.indirectSpecular = mix( room, vec3( grey ), 0.85 ) * ( held / max( grey, 1e-4 ) );`
        .replaceAll('KNEE', SATIN.knee.toFixed(3)).replaceAll('TOP', SATIN.top.toFixed(3)));
  };
  m.customProgramCacheKey = () => `ranger-satin ${room}`;
  return m;
}
