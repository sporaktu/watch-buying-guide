// Printer specifications, 9-slot Bambu Lab H3C filament palette, and scale-derived mechanical parameters.
// Every printer fact and preset string is verified from opened official Bambu Lab pages and bambulab/BambuStudio (2026-12-30).

export const PINNED_COMMIT = '223940716';

export const PRINTER = {
  name: 'Bambu Lab H3C',
  profileName: 'Bambu Lab H3C 0.4 nozzle',
  bedType: 'Textured PEI Plate',
  bedX: 330,
  bedY: 320,
  bedZ: 325,
  margin: 10,          // keep parts 10 mm inside bed edges
  partGap: 6,          // spacing between parts on a plate
  primeTowerBox: { x: 270, y: 265, w: 50, h: 45 }, // reserved corner for SwapTek prime tower
  nozzle: 0.4,
  lineWidth: 0.42,
  layerStructural: 0.16,
  layerDetail: 0.12,
  layerFast: 0.20,
  maxTools: 9,
  swapTimeSec: 3.4,    // SwapTek mechanical swap time (<= 6 s print-to-print)
  swapWasteG: 0.038,   // prime tower waste per tool switch in filament-saving mode
  studioVersion: '02.09.02.62',
};

// Exact 9-slot H3C AMS 3H layout matching out-of-the-box hardware:
// Slots 1-7 & 9: 1.75 mm Direct Drive Standard (0.4 mm); Slot 8: pre-installed 2.85 mm Direct Drive TPU285 (0.4 mm).
export const FILAMENTS = [
  {
    slot: 1,
    id: 'velocity-blue',
    name: 'Velocity Blue',
    plastic: 'PETG-HF',
    filamentType: 'PETG',
    diameter: '1.75',
    extruderVariant: 'Direct Drive Standard',
    preset: 'Bambu PETG HF @BBL H3C',
    inherits: 'Bambu PETG HF @base',
    hex: '#007DE6',
    density: 1.27, // g/cm^3
    flowMm3s: 16,
    translucent: false,
    roughness: 0.25,
    metalness: 0.25,
    role: 'Body panels (fenders, hood, doors, quarters, tailgate, windshield frame), body-color flares, sill strips, tailgate hinges',
  },
  {
    slot: 2,
    id: 'charcoal-black',
    name: 'Charcoal Black',
    plastic: 'PETG-HF',
    filamentType: 'PETG',
    diameter: '1.75',
    extruderVariant: 'Direct Drive Standard',
    preset: 'Bambu PETG HF @BBL H3C',
    inherits: 'Bambu PETG HF @base',
    hex: '#18191B',
    density: 1.27,
    flowMm3s: 16,
    translucent: false,
    roughness: 0.45,
    metalness: 0.05,
    role: 'Ladder frame, crossmembers, towers, upper arms, rear axle, 4-links, track bar, driveshaft, coil springs, shock tubes, bumpers, grille & FORD letters, 64T wheel spokes, hood insert, cowl, wipers, mirrors, handles, steps, liners, mud flaps, cabin tub/seats, snap-pins',
  },
  {
    slot: 3,
    id: 'hardtop-grey',
    name: 'Hardtop Dark Grey',
    plastic: 'PETG-HF',
    filamentType: 'PETG',
    diameter: '1.75',
    extruderVariant: 'Direct Drive Standard',
    preset: 'Bambu PETG HF @BBL H3C',
    inherits: 'Bambu PETG HF @base',
    hex: '#454546',
    density: 1.27,
    flowMm3s: 16,
    translucent: false,
    roughness: 0.58,
    metalness: 0.02,
    role: 'Molded hard top (Freedom Panels, middle panel, rear cap & lid), tailgate badge inset, wheel center-cap disc',
  },
  {
    slot: 4,
    id: 'cast-silver',
    name: 'Cast Silver',
    plastic: 'PETG-HF',
    filamentType: 'PETG',
    diameter: '1.75',
    extruderVariant: 'Direct Drive Standard',
    preset: 'Bambu PETG HF @BBL H3C',
    inherits: 'Bambu PETG HF @base',
    hex: '#B8BCBF',
    density: 1.27,
    flowMm3s: 15,
    translucent: false,
    roughness: 0.30,
    metalness: 0.72,
    role: 'Front bash plate & skid, tank skid, cast tow hooks, 64T beadlock rings & bolts, lug nuts, front lower arms, front knuckles, steering rack & tie rods, brake rotors & calipers, rear diff cover, exhaust pipes & tips, headlamp reflector bowls, mirror faces',
  },
  {
    slot: 5,
    id: 'fox-orange',
    name: 'FOX Orange',
    plastic: 'PETG-HF',
    filamentType: 'PETG',
    diameter: '1.75',
    extruderVariant: 'Direct Drive Standard',
    preset: 'Bambu PETG HF @BBL H3C',
    inherits: 'Bambu PETG HF @base',
    hex: '#E0401C',
    density: 1.27,
    flowMm3s: 15,
    translucent: false,
    roughness: 0.28,
    metalness: 0.35,
    role: 'FOX 3.1 shock bodies, rear reservoirs & heads, orange spring collars, front & rear bump stops',
  },
  {
    slot: 6,
    id: 'amber-lens',
    name: 'Translucent Amber',
    plastic: 'PETG Translucent',
    filamentType: 'PETG',
    diameter: '1.75',
    extruderVariant: 'Direct Drive Standard',
    preset: 'Bambu PETG Translucent @BBL H3C',
    inherits: 'Bambu PETG Translucent @base',
    hex: '#FF7A00',
    density: 1.27,
    flowMm3s: 8,
    translucent: true,
    opacity: 0.85,
    roughness: 0.14,
    metalness: 0.0,
    role: 'Headlamp amber signature DRL rings & light bars, 3 grille marker lights, front fender side markers, mirror turn lenses',
  },
  {
    slot: 7,
    id: 'red-lens',
    name: 'Translucent Red',
    plastic: 'PETG Translucent',
    filamentType: 'PETG',
    diameter: '1.75',
    extruderVariant: 'Direct Drive Standard',
    preset: 'Bambu PETG Translucent @BBL H3C',
    inherits: 'Bambu PETG Translucent @base',
    hex: '#B8101A',
    density: 1.27,
    flowMm3s: 8,
    translucent: true,
    opacity: 0.80,
    roughness: 0.12,
    metalness: 0.0,
    role: 'Rear tail lamp lenses/pods & high-mount 3rd brake light',
  },
  {
    slot: 8,
    id: 'tpu-black',
    name: 'TPU Tire Black (2.85mm 75A)',
    plastic: 'TPU 75A (2.85mm)',
    filamentType: 'TPU',
    diameter: '2.85',
    extruderVariant: 'Direct Drive TPU285',
    preset: 'Bambu TPU 75A(2.85mm) @BBL H3C',
    inherits: 'Bambu TPU 75A(2.85mm) @base',
    hex: '#1B1B1D',
    density: 1.14,
    flowMm3s: 6,
    translucent: false,
    roughness: 0.78,
    metalness: 0.0,
    role: 'All 5 BFGoodrich 37x12.50R17LT KO2 tires (4 road + 1 spare) with tread blocks, raised sidewall lettering, beadlock seat, and internal compliant ribs',
  },
  {
    slot: 9,
    id: 'smoke-glass',
    name: 'Translucent Smoke Clear',
    plastic: 'PETG Translucent',
    filamentType: 'PETG',
    diameter: '1.75',
    extruderVariant: 'Direct Drive Standard',
    preset: 'Bambu PETG Translucent @BBL H3C',
    inherits: 'Bambu PETG Translucent @base',
    hex: '#7D8890',
    density: 1.27,
    flowMm3s: 8,
    translucent: true,
    opacity: 0.45,
    roughness: 0.08,
    metalness: 0.0,
    role: 'Windshield, front & rear door glass, quarter & rear hardtop glass, headlamp clear covers, fog & reversing lenses',
  },
];

export const SLOT_BY_ID = Object.fromEntries(FILAMENTS.map((f) => [f.id, f]));
export const SLOT_BY_NUM = Object.fromEntries(FILAMENTS.map((f) => [f.slot, f]));

/** Derive print-scale mechanical constants, clamping minimum walls/pins against the 0.4 mm nozzle. */
export function makeScaleConfig(scale = 10) {
  const s = 1 / scale; // full-scale mm -> print mm
  const clampMin = (v, min) => Math.max(min, v);
  return {
    scale,
    s,
    mm: (v) => v * s,
    pt: (p) => [p[0] * s, p[1] * s, p[2] * s],
    // Nozzle-clamped walls & features
    minWallStructural: 1.6,       // 4 perimeters x 0.42 mm
    minWallBody: clampMin(22 * s, 1.8), // ~2.2 mm body wall at 1:10
    minWallTrim: 1.4,
    minWallGlass: 1.4,            // 0.16 mm x ~9 layers or flat printed pane
    minWallTire: clampMin(18 * s, 1.6), // 1.8 mm TPU sidewall
    minLetterStroke: 0.85,        // 2 perimeters at 0.42 mm
    // Joint clearances (radial, in print mm — independent of scale, driven by 0.4 mm nozzle & H3C accuracy)
    clrPivot: 0.225,              // free-turning suspension arm/link pin radial clearance (0.45 mm diametral)
    clrHub: 0.25,                 // free-rolling wheel spindle radial clearance (0.50 mm diametral)
    clrSlide: 0.28,               // telescoping shock piston/body radial clearance
    clrRack: 0.28,                // sliding steering rack bar clearance
    clrSnap: 0.20,                // press/snap fit clip clearance
    clrBodySeam: 0.25,            // front clip to cab/rear body mating tongue clearance
    clrBead: 0.20,                // TPU tire bead slight interference/seat fit
    // Pin & hardware sizes (work printed-only, and standard metric screws/bearings drop straight in!)
    pinMainD: scale <= 11 ? 3.0 : 2.5,         // M3 at 1:10, M2.5 at 1:12
    pinSteerD: scale <= 11 ? 2.4 : 2.0,        // M2.5/M2 at 1:10
    spindleD: scale <= 11 ? 7.90 : 4.90,       // drops straight into 688ZZ (8x16x5) at 1:10 or MR105ZZ (5x10x4) at 1:12
    bearingOD: scale <= 11 ? 16.15 : 10.15,    // bearing seat ID in wheel hub
    bearingW: scale <= 11 ? 5.1 : 4.1,
    bearingName: scale <= 11 ? '688ZZ (8x16x5 mm)' : 'MR105ZZ (5x10x4 mm)',
    // Shock dimensions (scaled from FOX 3.1 with printable clearances)
    shockBodyOD: clampMin(80 * s, 7.6),
    shockRodD: clampMin(38 * s, 3.6),
    springOD: clampMin(138 * s, 11.5),
    springWireD: clampMin(18 * s, 1.6),        // ~1.8 mm PETG-HF spring wire at 1:10
  };
}
