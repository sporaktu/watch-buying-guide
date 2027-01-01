// The real watches' sizes in millimetres, for the labels in the compare view (kit/compare.js): the case's diameter without
// the crown, the thickness over all, and lug to lug. From each watch's research file and dims.js; a figure those do not
// give is left out. M the maker's, P press, R read off a picture. Two builds of one real watch carry the same figures.
// of: a reference of the same watch that measures otherwise, by its number, with only the figures that differ.
// called: the number the maker names the size by, where that isn't the case's width (a rectangular watch sold by its height).
// Only the size's name in WBMFamilies must match it; diameter stays the true width, and the labels show that.
export const SIZES = {
  'alpine-eagle-41': { diameter: 41, thickness: 9.7, lugToLug: 47 },   // M M P
  'anordain-model-1-plum-fume': { diameter: 41, thickness: 11, lugToLug: 50 },   // M M M
  'anordain-model-1-porcelain': { diameter: 38, thickness: 11, lugToLug: 46 },   // M M M
  'aqua-terra-41': { diameter: 41, thickness: 13.26, lugToLug: 47.91 },   // M M M
  'baltic-aquascaphe-blue-gilt': { diameter: 39, thickness: 13, lugToLug: 47 },   // M M M
  'black-bay-58-gmt': { diameter: 39, thickness: 12.8, lugToLug: 47.8 },   // M P P
  'black-bay-chrono': { diameter: 41, thickness: 14.4, lugToLug: 49.9 },   // P P P
  'black-bay-one-41': { diameter: 41, thickness: 12.2, lugToLug: 50.2 },   // P P P
  'black-bay-pro-opaline': { diameter: 39, thickness: 14.6, lugToLug: 47 },   // M M P
  'brew-metric': { diameter: 36, thickness: 10.75, lugToLug: 41.5 },   // M P P
  'cape-cod-27': { called: 27, diameter: 21, thickness: 6, lugToLug: 30.6 },   // M P R
  'cape-cod-31': { called: 31, diameter: 23, thickness: 6.75, lugToLug: 33.1 },   // M R R
  'cape-cod-37': { called: 37, diameter: 29, lugToLug: 40.7 },   // M R
  'cape-cod-41': { called: 41, diameter: 33, lugToLug: 46.3, of: { W408196WW00: { thickness: 10.36 }, W408275WW00: { thickness: 10.36 }, W408276WW00: { thickness: 10.36 }, W408277WW00: { thickness: 10.36 } } },   // M R, P
  'cartier-tank-15-2': { diameter: 15.2, thickness: 6.52, lugToLug: 27.9 },   // M M M; the width and the length of the case
  'cartier-tank-16-5': { diameter: 16.5, thickness: 6.2, lugToLug: 24 },   // M M M; the width and the length of the case
  'cartier-tank-22': { diameter: 22, thickness: 6.6, lugToLug: 29.5, of: { WGTA0342: { thickness: 6.35 }, WGTA0358: { thickness: 6.35 }, 'WGTA0358-brown': { thickness: 6.35 }, WGTA0010: { thickness: 6.62 }, WGTA0061: { thickness: 6.62 }, 'WGTA0061-burgundy': { thickness: 6.62 } } },   // M M M; the width and the length of the case
  'cartier-tank-24-4': { diameter: 24.4, thickness: 8.54, lugToLug: 44.4 },   // M M M; the width and the length of the case
  'cartier-tank-25-5': { diameter: 25.5, thickness: 6.6, lugToLug: 33.7, of: { WGTA0343: { thickness: 6.33 } } },   // M M M; the width and the length of the case
  'cartier-tank-27-75': { diameter: 27.75, thickness: 8.18, lugToLug: 38.1 },   // M M M; the width and the length of the case
  'cartier-tank-19-4': { diameter: 19.4, thickness: 6.76, lugToLug: 35.4 },   // M M M; the width and the length of the case
  'cartier-tank-21-2': { diameter: 21.2, thickness: 6.79, lugToLug: 25.7 },   // M M M; the width and the length of the case
  'cartier-tank-27': { diameter: 27, thickness: 7.08, lugToLug: 32 },   // M M M; the width and the length of the case
  'cartier-tank-30-5': { diameter: 30.5, thickness: 10.11, lugToLug: 36.7 },   // M M M; the width and the length of the case
  'cartier-tank-31': { diameter: 31, thickness: 8.37, lugToLug: 41 },   // M M M; the width and the length of the case
  'casio-a1000d': { diameter: 38, thickness: 7.3, lugToLug: 39.6 },   // M M M
  'casio-abl-100': { diameter: 37.9, thickness: 8.2, lugToLug: 41.6 },   // M M M
  'casio-ga2100': { diameter: 45.4, thickness: 11.8, lugToLug: 48.5 },   // M M M
  'citizen-tsuyosa': { diameter: 40, thickness: 12.1, lugToLug: 45 },   // M M P
  'constellation-25': { diameter: 25, thickness: 8.11, lugToLug: 27.5 },   // M M M
  'constellation-28': { diameter: 28, thickness: 8.48, lugToLug: 30.5 },   // M M M
  'constellation-29': { diameter: 29, thickness: 12, lugToLug: 31.2, of: { '131.20.29.20.52.001': { thickness: 11.67 }, '131.20.29.20.55.001': { thickness: 11.67 }, '131.20.29.20.53.002': { thickness: 12.2 } } },   // M M M
  'damasko-dk36-2': { diameter: 40, thickness: 12.3, lugToLug: 48.6 },   // M M M
  'datejust-126233': { diameter: 36, thickness: 11.6, lugToLug: 43.3 },   // P P P
  'datejust-36-126233': { diameter: 36, thickness: 11.6, lugToLug: 43.3 },   // M P P
  'datejust-41-126300': { diameter: 41, thickness: 11.6, lugToLug: 47.5 },   // M P P
  'doxa-sub-300-aquamarine': { diameter: 42.5, thickness: 13.4, lugToLug: 45 },   // M M M
  'explorer': { diameter: 36, thickness: 11.6, lugToLug: 43 },   // M P P
  'explorer-40-224270': { diameter: 40, thickness: 11.6, lugToLug: 46.7 },   // M P R
  'explorer-ii-226570': { diameter: 42, thickness: 12.5, lugToLug: 50 },   // M P P
  'farer-pembroke-iii': { diameter: 40, thickness: 11.7, lugToLug: 44 },   // M M M
  'farer-resolute-iii': { diameter: 39, thickness: 11.8, lugToLug: 45 },   // M M M
  'formex-aria': { diameter: 40, thickness: 6.9, lugToLug: 45.45 },   // M M M
  'formex-essence-39-white': { diameter: 39, thickness: 10, lugToLug: 45.5 },   // M M M; two reviews measured 10.5 thick
  'glashutte-original-seaq': { diameter: 39.5, thickness: 12.15, lugToLug: 47.5 },   // M M P
  'gmt-master-ii': { diameter: 40, thickness: 12, lugToLug: 48 },   // P P P
  'gmt-master-ii-126720vtnr': { diameter: 40, thickness: 12, lugToLug: 48 },   // M P P
  'grand-seiko-snowflake': { diameter: 41, thickness: 12.5, lugToLug: 49 },   // M M M
  'gs-birch': { diameter: 40, thickness: 11.7, lugToLug: 47.2, of: { SLGH031: { lugToLug: 47 }, SLGH033: { lugToLug: 47 }, SLGH029: { lugToLug: 47 } } },   // M M M
  'gs-lake-suwa': { diameter: 40, thickness: 11.8, lugToLug: 47.9 },   // M M M
  'gs-ushio': { diameter: 40.8, thickness: 12.9, lugToLug: 48.5 },   // M M M
  'gshock-gm2110d-navy': { diameter: 44.4, thickness: 11.8, lugToLug: 49.3 },   // M M M
  'hermes-heure-h-21': { diameter: 17.2, called: 21, thickness: 6.2, lugToLug: 24.2 },   // M R R; the letter H: the square body without the feet, and the height over the feet
  'hermes-heure-h-25': { diameter: 21, called: 25, thickness: 6.5, lugToLug: 29.2 },   // M R R; the letter H: the square body without the feet, and the height over the feet
  'hermes-heure-h-30': { diameter: 26, called: 30, thickness: 7, lugToLug: 33.9 },   // M P R; the letter H: the square body without the feet, and the height over the feet
  'hermes-heure-h-34': { diameter: 30.5, called: 34, thickness: 7.2, lugToLug: 40.2 },   // M R R; the letter H: the square body without the feet, and the height over the feet
  'happy-sport-33': { diameter: 33, thickness: 10.84, lugToLug: 38.5 },   // M M R
  'hermes-h08': { diameter: 39, thickness: 10.6, lugToLug: 45.4 },   // P P R
  'horage-decaflux': { diameter: 40, thickness: 9.98, lugToLug: 46 },   // M M M
  'horage-supersede': { diameter: 39.5, thickness: 10.28, lugToLug: 46.29 },   // M M M
  'horage-supersede-dual-time': { diameter: 39.5, thickness: 9.85, lugToLug: 46.29 },   // M M M
  'hamilton-cushion-34': { diameter: 34, thickness: 8.1, lugToLug: 38 },   // M M M
  'hamilton-cushion-30': { diameter: 30, thickness: 8.1, lugToLug: 34 },   // M M M
  'hydroconquest-2026': { diameter: 42, thickness: 11.7, lugToLug: 51.2 },   // M P P
  'jlc-master-control-chronograph-calendar': { diameter: 40, thickness: 12.05, lugToLug: 47 },   // M M P
  'jlc-master-control-chronometre-date': { diameter: 38, thickness: 8.4, lugToLug: 41.8 },   // M M R (press says about 45, over the first links)
  'lady-datejust-28-279174': { diameter: 28, thickness: 10.5, lugToLug: 33.5 },   // M P R; press has lug to lug from 32 to 35
  'navitimer': { diameter: 41, thickness: 13.6, lugToLug: 47 },   // M M P
  'nomos-ludwig-38-enamel': { diameter: 37.5, thickness: 6.7, lugToLug: 47.5 },   // M M M; ref. 237, with the glass back, is 6.8
  'octo-finissimo': { diameter: 40, thickness: 6.4, lugToLug: 46 },   // M M P
  'oris-pointer-date-473': { diameter: 38, thickness: 12.7, lugToLug: 45.5 },   // M P P
  'oris-propilot-x-115': { diameter: 44, thickness: 12.5, lugToLug: 51.6 },   // M P P
  'oris-propilot-x-kermit': { diameter: 39, thickness: 11.8, lugToLug: 47 },   // M P P
  'oyster-perpetual-124300': { diameter: 41, thickness: 11.7, lugToLug: 47.4 },   // M P P
  'oyster-perpetual-36': { diameter: 36, thickness: 11.7, lugToLug: 43.1 },   // M P P
  'oyster-perpetual-41-opus56': { diameter: 41, thickness: 11.6, lugToLug: 46, of: { 124300: { thickness: 11.7, lugToLug: 47.4 } } },   // M P P, both
  'oyster-perpetual-41-sonnet': { diameter: 41, thickness: 11.7, lugToLug: 47.4 },   // M P P
  'oyster-perpetual-41-sonnet56': { diameter: 41, thickness: 11.7, lugToLug: 47.4 },   // P P P
  'pelagos-39': { diameter: 39, thickness: 11.8, lugToLug: 47 },   // M P P
  'portugieser-automatic-42': { diameter: 42.4, thickness: 13 },   // M M; lug to lug: a review's 48 and the maker's pictures' 52 disagree
  'patek-5172g': { diameter: 41, thickness: 11.45, lugToLug: 49.3 },   // M M R
  'patek-6119': { diameter: 39, thickness: 8.08, lugToLug: 46.9 },   // M M M
  'portugieser-chrono': { diameter: 41, thickness: 13.1, lugToLug: 47 },   // P P P
  'ranger-79950': { diameter: 39, thickness: 12, lugToLug: 47 },   // M M P
  'ranger-36-79930': { diameter: 36, thickness: 11, lugToLug: 44 },   // M M P
  'royal-oak-jumbo': { diameter: 39, thickness: 8.1 },   // M M
  'royal-oak-jumbo-gold': { diameter: 39, thickness: 8.1 },   // M M
  'seamaster-007': { diameter: 42, thickness: 13.48, lugToLug: 49.6 },   // M M M
  'seamaster-first-light': { diameter: 44, thickness: 17.2, lugToLug: 52.8 },   // M M M
  'seiko-5-srpd': { diameter: 42.5, thickness: 13.4, lugToLug: 46 },   // M M M
  'serica-6190-commando': { diameter: 38, thickness: 10.4, lugToLug: 46.5 },   // M M M
  'serica-8315': { diameter: 39, thickness: 12.3, lugToLug: 46.5 },   // M M M
  'sinn-104': { diameter: 41, thickness: 11.9, lugToLug: 46.5 },   // M M M
  'sinn-556-i': { diameter: 38.5, thickness: 11, lugToLug: 45.5 },   // M M P
  'serpenti-tubogas': { diameter: 26.8, thickness: 13.4, lugToLug: 39, called: 35, of: { 103903: { thickness: 13.8 }, 103905: { thickness: 13.8 } } },   // R R R: Bulgari's 35 mm is the head's length; the two automatics have a domed back
  'sinn-903-jubilaeum': { diameter: 41, thickness: 14.5, lugToLug: 48.5 },   // M M M
  'stowa-marine-41': { diameter: 41, thickness: 12.1, lugToLug: 50.2 },   // M M M
  'timex-q-marbella-gold': { diameter: 34, thickness: 9, lugToLug: 42 },   // M P R
  'studio-underd0g-watermel0n': { diameter: 38.5, thickness: 12.9, lugToLug: 44.5 },   // M M M
  'timex-marlin': { diameter: 34, thickness: 10, lugToLug: 41 },   // M M P
  'timex-q-marbella-blue': { diameter: 40.5, thickness: 9.5, lugToLug: 50 },   // M P P
  'tissot-prx-40-quartz': { diameter: 40, thickness: 10.4, lugToLug: 44.6 },   // M M P
  'cartier-santos': { diameter: 39.8, thickness: 9.38, lugToLug: 47.5 },   // M M M
  'cartier-santos-medium': { diameter: 35.1, thickness: 8.83, lugToLug: 42 },   // M M M
  'cartier-santos-dumont': { diameter: 31.4, thickness: 7.3, lugToLug: 43.5 },   // M M M
  'tudor-royal-gold': { diameter: 40, thickness: 11.4, lugToLug: 47 },   // M P P
  'tudor-royal-36': { diameter: 36, thickness: 9.7, lugToLug: 42.4 },   // M P P
  'tudor-royal-30': { diameter: 30, thickness: 8.7, lugToLug: 35.8 },   // M P P
  'ug-polerouter': { diameter: 39, thickness: 9.5, lugToLug: 47.6 },   // M M M
  'vc-overseas-4520v': { diameter: 41, thickness: 10.69, lugToLug: 48 },   // M M R
  'jlc-reverso-small': { diameter: 21, thickness: 7.4, lugToLug: 35.8 },   // M M M; a rectangle: 21 is its width
  'yacht-master': { diameter: 40, thickness: 11.6, lugToLug: 47.1 },   // M P P
  'yacht-master-37-268622': { diameter: 37, thickness: 10.8, lugToLug: 43.6 },   // M P P
  'yacht-master-42-226627': { diameter: 42, thickness: 11.6, lugToLug: 50.3 },   // M P P
  'land-dweller-40-127334': { diameter: 40, thickness: 9.7, lugToLug: 47.9 },   // M P R; the case's own ends, before the first link
  'land-dweller-36-127234': { diameter: 36, thickness: 9.7, lugToLug: 43.3 },   // M P R
};
