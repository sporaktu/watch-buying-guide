// The four watches Grand Seiko sells with the birch pattern on its dial, in the 40 mm Evolution 9 case of June 2026. Each has
// its own reference, dial and case-back engraving; the white one comes with either movement, the black one is titanium. The
// first is the one the watch opens with. What differs inside each part is in looks.js. No three.js: node reads this.
export const axes = [
  { id: 'version', name: 'Version', choices: [
    { id: 'white-spring-drive', name: 'White, Spring Drive U.F.A.', swatch: '#e9eaea', phrase: 'White Birch SLGB009, silver-white dial over the Spring Drive U.F.A. movement' },
    { id: 'white-hi-beat', name: 'White, Hi-Beat 36000', swatch: '#d4d7da', phrase: 'White Birch SLGH031, deeply ridged silver-white dial over the mechanical Hi-Beat movement' },
    { id: 'green-hi-beat', name: 'Green, Hi-Beat 36000', swatch: '#123c34', phrase: 'green birch dial, SLGH033, over the mechanical Hi-Beat movement' },
    { id: 'night-hi-beat', name: 'Night Birch, titanium', swatch: '#17171a', phrase: 'Night Birch SLGH029, black dial in a titanium case, over the mechanical Hi-Beat movement' },
  ] },
];
export const models = [
  { ref: 'SLGB009', version: 'white-spring-drive' },
  { ref: 'SLGH031', version: 'white-hi-beat' },
  { ref: 'SLGH033', version: 'green-hi-beat' },
  { ref: 'SLGH029', version: 'night-hi-beat' },
];
