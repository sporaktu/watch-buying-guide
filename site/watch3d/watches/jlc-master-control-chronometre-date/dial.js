// Jaeger-LeCoultre Master Control Chronometre Date: the dial plate, everything printed on it, and the date disc
// under its window. A flat disc of blue-grey lacquer over a sunray brushing, lighter in the middle and darker at the
// edge, with the print in silver-white: the maker's signature with its long underline, CHRONOMETRE, the minute track
// that reads to a quarter of a second, and SWISS MADE along it at the bottom. The applied numerals, indices, hour
// pearls, emblem and the window's frame are numerals.js; nothing here glows.
//
// The print is painted in millimetres by one painter that runs twice, once for colour and once for the surface
// (height, roughness, metal), so the ink can never drift from its own surface.
//
// No font is used. The signature, CHRONOMETRE and SWISS MADE are outlines traced from JLC's straight-on front picture
// (73.0 px/mm): the picture enlarged four times, the white ink cut at half its brightness, each edge smoothed over
// about one picture pixel. The signature and CHRONOMETRE are placed about the lead's dial centre (3246, 2827), as
// every other part is. SWISS MADE belongs to the track, so it is placed about the hour pearls' own circle: the picture
// is squeezed 1.2% from 12 to 6 (the pearls at 12 and 6 are 14.72 from the centre at 73 px/mm, those at 3 and 9
// 14.9), and its words sit 15.1 below the centre only once that is undone.

import * as THREE from '../../vendor/three.module.js';
import { flatRing, planarUV, merge, roundPoly, rng } from '../../kit/geo.js';
import { D } from './dims.js';
import { COL } from './finish.js';

const TAU = Math.PI * 2, DEG = Math.PI / 180;
const PLATE_R = D.dialR + 0.3;   // the plate runs on under the foot of the rehaut
const HALF = PLATE_R + 0.05;     // the canvas covers the dial from -HALF to +HALF mm
const RIM = 240;                 // points round the edge

// The sunray: a metal brushed in rays from the centre under a clear lacquer. The anisotropy map says which way the
// brushing spreads the light at each point; the fine rays are in the height map (and, faintly, in the colour).
const SUNRAY = { anisotropy: 0.7, rays: 14000, bump: 0.06, lean: [[90, 1], [360, 1.5], [1440, 5], [2880, 5]] };   // lean: [rays round the dial, degrees]
// The lacquer's colour from the centre out: [radius in mm, colour], falling off faster over the last millimetre and a
// half, where the picture's track stands on a darker band.
// ASK: finish.js has COL.dialCentre 0x5a6b7d, dialMid 0x3a4b5e and dialEdge 0x1f2a38. Under this stage they came out
// a deeper, purer blue than the watch (blue twice the red in the shadows, where JLC's picture and the photographs
// have about one and a half), so these are the same steps a fifth lighter, with the red and green lifted towards grey.
const TONE = [[0, 0x788594], [7.5, 0x525e6c], [13.4, 0x3a434f], [14.7, 0x2b323c], [HALF, 0x2b323c]];
const BAND = { r0: D.printR, colour: 0x191e25 };   // outside the print the dial is plain and dark to its edge

// The track, read on the picture (see dims.js for the radii). Where it differs from dims.js's notes: the inner row
// has a dash at 12, 3, 6 and 9 as well, and is missing only at the eight hours that carry an index; the fine row has
// no tick inside the dark seat of an hour pearl (the two a quarter of a minute either side of it), and none under
// SWISS and MADE, whose "bars" are the ticks left standing at their ends (30.5 and 31.75 minutes, and their mirror).
const TRACK = {
  fineW: 0.07, minuteW: 0.17, dashW: 0.16,
  seatR: 0.55,                // the dark seat each pearl stands in, 1.1 across
  wordsFrom: 28.25, wordsTo: 31.75,   // minutes: the fine row is cleared between these, bars included (they are traced)
};
const INK = 0.012;            // the corner radius printing leaves on a sharp form, mm

// The date. The numerals are drawn as strokes in the face JLC uses (round bowls, an even stroke); only the 2 and the
// 8 could be read off the picture, where they are 1.5 high, 0.93 and 0.97 wide and 0.26 thick; the rest are drawn to
// match. Under the dial's opening the window's polished walls slope in to a smaller opening with round corners just
// over the disc (2.75 by 2.04 on the picture).
const DATE = {
  cap: 1.5, weight: 0.174, gap: 0.095,   // weight and gap in cap heights
  r0: 8.4, r1: 12.4,                     // the disc: a ring under the window
  lowW: 2.75, lowH: 2.04, lowR: 0.15, topR: 0.05,
  clear: 0.02,                           // the walls stop this far over the disc
  cellW: 3.5, cellH: 2.5, cols: 6, rows: 6,   // the numerals' sheet: one cell a day
};
const STEP = TAU / 31;

const hex = (c) => `#${c.toString(16).padStart(6, '0')}`;

// ---------------------------------------------------------------- the traced lettering
// Closed outlines as x, y, x, y... in units of 0.002 mm from the dial's centre, +Y to 12; holes are outlines too (the
// lot is filled even-odd). Made by the tracing described at the top; the signature's underline was straightened
// between its curls, where the seconds hand's tail crosses it on the picture.
const UNIT = 0.002;
export const TRACED = {
  wordmark: [
    [-1956,3138,-1907,3135,-1897,3130,-1893,3119,-1897,3107,-1916,3095,-1924,3081,-1931,2922,-1934,2890,-1946,2842,-1960,2814,-1997,2771,-2026,2753,-2058,2739,-2063,2731,-2052,2714,-2018,2678,-1992,2659,-1954,2641,-1927,2633,-1881,2628,-1713,2627,-1660,2627,1516,2627,1605,2627,1648,2632,1664,2628,1730,2629,1753,2626,1847,2630,1883,2627,1908,2629,1954,2641,2017,2672,2087,2739,2085,2749,2076,2753,1989,2752,1981,2756,1987,2775,2003,2794,2006,2819,2009,2958,2004,2981,1990,3003,1991,3010,1996,3015,2033,3022,2095,3024,2121,3021,2140,3026,2182,3022,2189,3019,2212,2995,2209,2975,2199,2968,2186,2971,2150,2992,2104,2990,2090,2993,2079,2986,2073,2965,2081,2942,2093,2940,2109,2949,2122,2961,2135,2963,2153,2937,2163,2905,2158,2887,2146,2881,2129,2897,2108,2907,2088,2908,2080,2904,2075,2872,2077,2795,2084,2785,2102,2783,2120,2788,2148,2814,2188,2864,2242,2906,2276,2918,2302,2923,2315,2915,2331,2913,2350,2887,2354,2874,2349,2847,2333,2817,2295,2786,2259,2767,2232,2759,2144,2749,2113,2714,2089,2676,2041,2629,2002,2600,1934,2574,1892,2566,1689,2566,1674,2569,1655,2566,1333,2562,-1693,2562,-1782,2562,-1838,2560,-1852,2563,-1922,2568,-1971,2583,-1997,2595,-2017,2609,-2032,2624,-2113,2727,-2124,2731,-2181,2732,-2211,2739,-2250,2754,-2288,2776,-2317,2816,-2325,2839,-2322,2862,-2309,2887,-2287,2899,-2248,2900,-2215,2887,-2184,2865,-2105,2783,-2085,2779,-2065,2788,-2045,2807,-2037,2822,-2024,2868,-2018,2927,-2019,3039,-2017,3056,-2020,3075,-2027,3092,-2051,3106,-2053,3121,-2047,3129,-2033,3136,-1970,3135],
    [-2211,2816,-2230,2804,-2231,2797,-2227,2791,-2202,2776,-2169,2772,-2156,2766,-2149,2768,-2150,2777,-2167,2791,-2199,2812],
    [-1770,3021,-1742,3016,-1724,2993,-1710,2962,-1673,2855,-1648,2800,-1626,2772,-1625,2761,-1639,2753,-1657,2749,-1720,2752,-1737,2768,-1730,2792,-1736,2811,-1742,2817,-1830,2818,-1844,2812,-1853,2801,-1852,2792,-1839,2768,-1844,2758,-1864,2749,-1924,2753,-1932,2763,-1933,2774,-1906,2799,-1882,2842,-1851,2929,-1822,2991,-1820,3007,-1794,3019],
    [-1792,2956,-1786,2957,-1780,2952,-1756,2875,-1747,2860,-1751,2850,-1819,2851,-1829,2856,-1830,2863,-1823,2873],
    [-1587,3023,-1566,3018,-1497,3024,-1424,3023,-1395,3018,-1375,3004,-1369,2980,-1372,2969,-1376,2965,-1389,2967,-1415,2986,-1429,2991,-1494,2991,-1502,2986,-1505,2975,-1503,2948,-1494,2937,-1485,2938,-1456,2960,-1449,2960,-1437,2952,-1418,2914,-1414,2895,-1417,2884,-1430,2881,-1461,2900,-1480,2908,-1490,2908,-1496,2904,-1500,2893,-1504,2859,-1500,2792,-1489,2784,-1426,2784,-1395,2797,-1378,2812,-1367,2812,-1360,2804,-1362,2786,-1369,2770,-1384,2753,-1431,2747,-1484,2751,-1586,2751,-1600,2760,-1603,2768,-1600,2776,-1581,2787,-1575,2794,-1571,2828,-1573,2900,-1570,2948,-1572,2973,-1579,2984,-1598,2993,-1604,3006,-1601,3016],
    [-1226,3025,-1184,3018,-1169,3022,-1148,3009,-1124,3019,-1116,3018,-1102,2995,-1092,2965,-1103,2948,-1119,2944,-1130,2950,-1154,2984,-1172,2994,-1213,3001,-1246,2986,-1264,2939,-1267,2881,-1256,2830,-1235,2793,-1221,2785,-1201,2781,-1181,2784,-1164,2795,-1160,2834,-1165,2843,-1185,2857,-1186,2867,-1179,2873,-1077,2878,-1068,2873,-1062,2865,-1063,2857,-1081,2842,-1087,2805,-1095,2788,-1126,2769,-1175,2753,-1234,2753,-1272,2768,-1299,2788,-1317,2807,-1338,2854,-1340,2886,-1338,2910,-1323,2959,-1285,2999],
    [-946,3023,-847,3022,-824,3014,-818,3008,-808,2973,-811,2967,-819,2963,-833,2965,-860,2988,-888,2993,-914,2993,-936,2989,-942,2985,-944,2979,-943,2948,-932,2937,-919,2940,-893,2961,-884,2962,-877,2959,-865,2937,-854,2895,-859,2884,-871,2878,-909,2903,-925,2904,-938,2897,-942,2886,-943,2845,-938,2792,-932,2785,-922,2782,-862,2783,-815,2809,-802,2811,-798,2804,-802,2782,-813,2764,-828,2751,-857,2749,-985,2751,-1015,2748,-1036,2752,-1043,2759,-1041,2771,-1020,2784,-1016,2792,-1011,2819,-1012,2866,-1009,2895,-1011,2971,-1019,2984,-1035,2996,-1040,3011,-1033,3017,-1013,3021,-958,3018],
    [-753,3023,-723,3019,-657,3024,-576,3022,-535,3012,-512,2994,-497,2971,-498,2937,-519,2912,-529,2903,-556,2893,-559,2883,-508,2804,-495,2790,-464,2774,-461,2768,-463,2761,-477,2752,-509,2751,-528,2753,-551,2765,-575,2793,-607,2854,-624,2869,-650,2876,-660,2872,-667,2857,-667,2811,-659,2789,-636,2772,-634,2765,-637,2760,-653,2752,-703,2750,-721,2754,-754,2752,-762,2754,-768,2770,-742,2789,-734,2823,-736,2972,-741,2983,-761,2995,-769,3006,-766,3014],
    [-629,2992,-592,2986,-572,2977,-569,2968,-570,2927,-577,2916,-594,2907,-656,2903,-663,2908,-668,2922,-669,2985,-662,2992],
    [-408,2917,-374,2912,-328,2914,-316,2904,-314,2892,-324,2876,-345,2868,-433,2871,-441,2880,-439,2902,-428,2911],
    [-257,3019,-201,3017,-158,3021,-144,3013,-141,3006,-144,2999,-168,2984,-176,2970,-172,2927,-175,2838,-170,2793,-166,2785,-159,2782,-113,2783,-69,2810,-58,2811,-52,2799,-59,2777,-81,2753,-100,2748,-119,2752,-244,2750,-264,2751,-271,2757,-274,2765,-272,2771,-254,2782,-244,2795,-239,2838,-237,2955,-245,2981,-266,3003,-265,3013],
    [158,3021,165,3020,175,3012,192,2986,193,2974,185,2965,175,2966,139,2991,116,2989,78,2994,65,2991,59,2985,58,2951,68,2935,76,2935,89,2943,112,2964,123,2963,131,2950,146,2896,143,2887,133,2884,86,2908,74,2910,66,2906,58,2881,60,2804,64,2787,69,2782,107,2784,129,2781,146,2784,186,2808,198,2810,203,2799,193,2768,177,2754,148,2749,121,2748,62,2752,13,2749,-6,2752,-26,2749,-40,2754,-43,2761,-40,2769,-17,2785,-11,2798,-7,2831,-10,2925,-5,2948,-9,2980,-17,2986,-39,2995,-42,3003,-39,3011,-29,3018,-11,3021,11,3017,107,3021,131,3016],
    [377,3139,434,3141,475,3131,489,3125,497,3127,511,3139,519,3138,529,3129,541,3096,543,3069,535,3057,523,3055,466,3100,438,3110,419,3113,374,3105,348,3083,332,3051,318,3001,321,2901,338,2838,359,2807,371,2797,400,2786,426,2784,459,2792,483,2805,534,2847,548,2849,556,2835,550,2795,539,2774,526,2761,518,2761,501,2771,491,2772,438,2753,374,2751,337,2766,289,2800,264,2828,245,2862,230,2911,225,2943,238,3011,245,3028,272,3073,326,3125,359,3138],
    [714,3023,759,3022,817,2984,853,2926,857,2915,859,2884,849,2835,823,2796,774,2761,725,2751,699,2753,663,2767,622,2794,595,2839,587,2898,602,2947,621,2977,682,3019],
    [724,3004,695,2996,675,2976,662,2943,661,2914,665,2852,677,2808,694,2789,718,2776,747,2784,765,2802,778,2829,784,2890,781,2939,764,2977],
    [933,3021,996,3021,1008,3011,1007,2999,987,2985,981,2973,981,2848,990,2820,999,2805,1016,2789,1032,2782,1056,2784,1076,2795,1100,2831,1108,2896,1104,2915,1106,2968,1100,2981,1078,2999,1077,3009,1084,3015,1105,3023,1147,3021,1166,3013,1164,2999,1142,2979,1135,2955,1139,2932,1137,2841,1123,2799,1095,2771,1073,2760,1031,2752,992,2757,960,2771,932,2799,918,2827,915,2855,916,2970,906,2984,889,2998,887,3004,890,3013,901,3020],
    [1202,3023,1292,3021,1309,3019,1318,3012,1318,3001,1291,2983,1286,2973,1287,2931,1283,2859,1288,2794,1292,2786,1299,2783,1340,2783,1372,2797,1389,2810,1402,2810,1407,2804,1406,2793,1396,2770,1380,2756,1366,2751,1275,2753,1206,2749,1197,2751,1189,2758,1186,2766,1188,2773,1209,2787,1214,2795,1221,2859,1220,2972,1213,2987,1194,2994,1189,3003,1191,3015],
    [1413,3026,1433,3021,1470,3024,1486,3020,1518,3024,1535,3021,1600,3023,1622,3014,1631,3002,1640,2982,1638,2965,1632,2961,1619,2962,1605,2976,1577,2992,1547,2992,1538,2983,1539,2883,1541,2867,1538,2848,1541,2809,1548,2789,1567,2779,1571,2771,1568,2761,1559,2753,1461,2753,1448,2759,1449,2773,1467,2796,1475,2843,1471,2903,1475,2941,1473,2982,1465,2991,1436,2993,1388,2962,1375,2963,1372,2976,1384,3007,1394,3018],
    [1675,3025,1740,3021,1765,3026,1783,3023,1866,3024,1882,3018,1916,2995,1928,2973,1931,2951,1927,2936,1914,2916,1901,2905,1873,2891,1870,2881,1905,2824,1928,2794,1963,2776,1965,2767,1960,2758,1946,2751,1925,2755,1902,2754,1887,2758,1870,2768,1854,2790,1816,2858,1795,2874,1785,2877,1768,2876,1761,2871,1757,2828,1761,2798,1770,2786,1791,2774,1788,2761,1761,2754,1701,2755,1682,2750,1664,2755,1657,2768,1658,2775,1685,2790,1692,2812,1690,2973,1684,2986,1662,2998,1656,3006,1658,3012],
    [1768,2994,1760,2989,1756,2980,1758,2920,1762,2909,1773,2905,1829,2910,1851,2922,1858,2936,1861,2960,1850,2981,1826,2993,1799,2991],
    [2236,2835,2194,2812,2180,2798,2181,2788,2187,2785,2220,2792,2254,2811,2258,2818,2256,2825,2246,2833],
  ],
  chrono: [
    [-1577,-2814,-1520,-2814,-1489,-2822,-1457,-2819,-1447,-2825,-1439,-2839,-1443,-2864,-1441,-2893,-1449,-2905,-1458,-2901,-1477,-2870,-1497,-2851,-1544,-2837,-1564,-2839,-1579,-2846,-1610,-2873,-1623,-2894,-1635,-2938,-1635,-2975,-1621,-3022,-1601,-3049,-1566,-3066,-1534,-3066,-1497,-3059,-1455,-3033,-1448,-3033,-1443,-3037,-1446,-3048,-1466,-3059,-1483,-3076,-1530,-3095,-1579,-3095,-1602,-3088,-1626,-3074,-1652,-3055,-1679,-3017,-1690,-2992,-1688,-2977,-1693,-2953,-1688,-2915,-1670,-2875,-1623,-2830],
    [-1331,-2816,-1295,-2819,-1277,-2814,-1269,-2819,-1271,-2827,-1290,-2837,-1300,-2855,-1303,-2925,-1298,-2938,-1290,-2942,-1273,-2939,-1208,-2939,-1195,-2933,-1188,-2907,-1189,-2864,-1196,-2841,-1218,-2828,-1215,-2820,-1196,-2815,-1134,-2819,-1121,-2817,-1115,-2820,-1114,-2827,-1130,-2842,-1136,-2871,-1138,-3048,-1133,-3060,-1118,-3076,-1120,-3088,-1131,-3091,-1208,-3092,-1224,-3086,-1222,-3077,-1195,-3062,-1189,-3033,-1189,-2982,-1196,-2965,-1205,-2961,-1218,-2965,-1251,-2967,-1270,-2962,-1292,-2965,-1300,-2970,-1304,-2982,-1303,-3045,-1297,-3058,-1279,-3077,-1283,-3086,-1330,-3093,-1347,-3089,-1369,-3090,-1380,-3085,-1381,-3076,-1362,-3064,-1358,-3052,-1355,-3012,-1359,-2897,-1357,-2871,-1362,-2844,-1383,-2829,-1385,-2823,-1378,-2818],
    [-945,-2814,-904,-2821,-869,-2835,-843,-2863,-835,-2891,-843,-2922,-858,-2938,-890,-2957,-894,-2968,-831,-3051,-800,-3076,-799,-3082,-806,-3088,-854,-3091,-865,-3087,-956,-2977,-965,-2972,-971,-2977,-976,-2997,-975,-3041,-968,-3061,-947,-3078,-947,-3087,-982,-3092,-1044,-3092,-1056,-3086,-1055,-3076,-1037,-3065,-1029,-3052,-1026,-3018,-1028,-2977,-1025,-2931,-1032,-2843,-1039,-2834,-1054,-2829,-1055,-2823,-1047,-2817,-1023,-2815,-970,-2818],
    [-961,-2841,-970,-2852,-974,-2912,-970,-2942,-965,-2948,-958,-2950,-910,-2930,-903,-2918,-897,-2893,-900,-2869,-912,-2850,-926,-2843],
    [-670,-2811,-614,-2812,-576,-2822,-529,-2870,-515,-2896,-507,-2932,-506,-2963,-513,-2998,-530,-3033,-564,-3070,-586,-3083,-617,-3091,-662,-3091,-678,-3095,-718,-3075,-737,-3062,-760,-3038,-781,-2992,-784,-2963,-782,-2929,-771,-2887,-758,-2867,-734,-2844,-714,-2830],
    [-653,-2831,-684,-2847,-708,-2875,-717,-2897,-724,-2960,-722,-2999,-708,-3034,-686,-3058,-648,-3071,-608,-3059,-585,-3036,-571,-3009,-564,-2958,-564,-2932,-573,-2897,-591,-2858,-623,-2833],
    [-436,-2814,-406,-2816,-385,-2826,-364,-2846,-256,-2981,-247,-2985,-242,-2983,-240,-2977,-241,-2857,-249,-2842,-266,-2830,-267,-2823,-244,-2813,-193,-2813,-181,-2817,-181,-2825,-200,-2837,-210,-2856,-211,-2968,-215,-2992,-211,-3021,-214,-3049,-213,-3076,-218,-3089,-230,-3088,-259,-3058,-278,-3030,-386,-2901,-396,-2896,-402,-2903,-398,-2944,-401,-3003,-398,-3040,-388,-3065,-370,-3076,-367,-3084,-378,-3090,-451,-3091,-460,-3087,-460,-3078,-436,-3058,-429,-3040,-427,-2965,-431,-2946,-426,-2888,-430,-2849,-448,-2826,-444,-2819],
    [4,-2809,20,-2808,45,-2815,75,-2829,98,-2845,118,-2865,130,-2884,144,-2926,146,-2944,137,-2999,124,-3027,111,-3047,77,-3075,49,-3089,18,-3096,-31,-3090,-70,-3074,-95,-3053,-115,-3026,-124,-3006,-132,-2970,-131,-2933,-124,-2899,-116,-2884,-88,-2849,-73,-2836,-46,-2821,-23,-2813],
    [-12,-2836,-36,-2847,-59,-2875,-66,-2894,-76,-2960,-72,-2999,-56,-3037,-35,-3058,-16,-3067,2,-3070,30,-3065,52,-3051,72,-3030,87,-2985,87,-2932,67,-2869,49,-2848,30,-2837],
    [205,-2814,234,-2818,256,-2816,280,-2829,293,-2849,298,-2868,322,-2912,346,-2966,359,-2988,366,-2991,374,-2986,418,-2890,430,-2876,439,-2849,453,-2827,463,-2819,477,-2815,517,-2814,532,-2820,533,-2827,520,-2834,512,-2842,507,-2862,505,-3040,512,-3062,535,-3074,534,-3085,525,-3089,489,-3091,426,-3091,418,-3086,420,-3077,445,-3064,454,-3050,451,-3003,452,-2927,456,-2907,453,-2900,448,-2898,441,-2903,425,-2943,376,-3048,360,-3078,352,-3083,344,-3078,316,-3026,281,-2956,263,-2909,257,-2903,250,-2904,248,-2912,253,-2934,254,-3052,258,-3063,278,-3074,280,-3081,275,-3086,265,-3089,206,-3090,194,-3086,192,-3076,212,-3065,218,-3058,225,-3015,222,-2991,224,-2869,215,-2835,208,-2831,193,-2830,189,-2826,194,-2818],
    [650,-2811,773,-2811,800,-2814,809,-2821,813,-2860,810,-2872,804,-2876,794,-2873,784,-2853,769,-2845,691,-2837,680,-2843,675,-2854,674,-2874,674,-2922,679,-2933,688,-2936,737,-2937,759,-2927,778,-2910,786,-2918,789,-2944,788,-2975,782,-2983,744,-2961,689,-2959,677,-2962,673,-2972,673,-3044,676,-3054,687,-3061,755,-3062,784,-3052,813,-3022,824,-3020,829,-3025,829,-3035,821,-3068,811,-3084,797,-3089,705,-3091,629,-3087,600,-3090,589,-3083,590,-3076,614,-3062,621,-3046,618,-3023,622,-2879,619,-2845,611,-2834,591,-2827,589,-2821,595,-2818],
    [915,-2812,1087,-2814,1100,-2818,1108,-2829,1111,-2878,1105,-2887,1097,-2884,1082,-2859,1067,-2847,1035,-2836,1022,-2838,1016,-2846,1016,-3049,1022,-3064,1041,-3075,1039,-3083,999,-3090,968,-3090,937,-3079,939,-3072,957,-3062,963,-3048,962,-2849,949,-2838,920,-2841,897,-2853,880,-2877,872,-2877,868,-2869,871,-2831,876,-2819,888,-2813],
    [1204,-2812,1230,-2815,1265,-2813,1300,-2817,1332,-2830,1364,-2853,1377,-2884,1370,-2915,1346,-2946,1324,-2958,1321,-2968,1340,-2999,1381,-3052,1416,-3076,1418,-3083,1392,-3090,1371,-3090,1343,-3083,1283,-3007,1268,-2995,1253,-2972,1246,-2968,1239,-2970,1236,-2977,1236,-3037,1247,-3063,1266,-3074,1267,-3082,1251,-3090,1203,-3087,1181,-3090,1153,-3083,1153,-3076,1175,-3064,1182,-3052,1186,-2912,1179,-2847,1173,-2837,1156,-2827,1155,-2821,1164,-2814],
    [1246,-2838,1239,-2848,1237,-2924,1243,-2943,1251,-2948,1294,-2935,1303,-2929,1311,-2906,1312,-2883,1306,-2856,1298,-2848],
    [1507,-2807,1547,-2813,1578,-2809,1638,-2814,1653,-2811,1667,-2815,1675,-2824,1677,-2836,1673,-2871,1670,-2876,1664,-2874,1652,-2858,1636,-2846,1600,-2837,1573,-2837,1560,-2844,1544,-2845,1539,-2851,1537,-2871,1538,-2925,1544,-2934,1571,-2937,1588,-2931,1607,-2934,1626,-2924,1645,-2905,1652,-2907,1655,-2917,1653,-2968,1647,-2982,1636,-2980,1608,-2962,1545,-2959,1539,-2962,1536,-2973,1536,-3040,1539,-3054,1552,-3062,1625,-3059,1646,-3051,1678,-3023,1687,-3021,1693,-3026,1693,-3035,1683,-3063,1670,-3084,1652,-3090,1629,-3091,1598,-3088,1479,-3090,1456,-3082,1457,-3076,1475,-3065,1484,-3050,1485,-2981,1482,-2944,1483,-2859,1475,-2838,1456,-2829,1453,-2821,1459,-2816,1493,-2812],
  ],
  swiss: [
    [-1345,-7269,-1337,-7270,-1326,-7281,-1324,-7308,-1350,-7409,-1351,-7435,-1363,-7479,-1371,-7532,-1376,-7540,-1387,-7541,-1396,-7535,-1395,-7506,-1377,-7416,-1376,-7393,-1363,-7346,-1354,-7288],
    [-1223,-7328,-1208,-7330,-1204,-7339,-1236,-7361,-1241,-7370,-1241,-7381,-1226,-7407,-1181,-7457,-1173,-7490,-1184,-7515,-1203,-7542,-1238,-7552,-1280,-7536,-1300,-7536,-1303,-7530,-1306,-7503,-1301,-7476,-1296,-7471,-1291,-7476,-1273,-7513,-1250,-7530,-1240,-7532,-1223,-7528,-1207,-7504,-1208,-7489,-1244,-7451,-1272,-7412,-1278,-7388,-1273,-7366,-1263,-7348,-1249,-7338],
    [-1131,-7347,-1087,-7350,-1078,-7357,-1076,-7407,-1066,-7475,-1063,-7484,-1058,-7488,-1048,-7483,-1029,-7447,-1026,-7434,-1031,-7383,-1034,-7377,-1047,-7369,-1043,-7359,-1009,-7360,-985,-7368,-984,-7374,-990,-7395,-984,-7458,-975,-7489,-969,-7495,-958,-7490,-939,-7451,-935,-7434,-919,-7402,-921,-7382,-902,-7376,-880,-7384,-880,-7394,-893,-7408,-924,-7457,-929,-7477,-949,-7508,-969,-7558,-985,-7587,-989,-7588,-992,-7584,-1010,-7481,-1017,-7472,-1027,-7478,-1071,-7568,-1077,-7571,-1083,-7567,-1109,-7437,-1109,-7417,-1123,-7368,-1134,-7355],
    [-858,-7385,-819,-7385,-794,-7392,-789,-7396,-804,-7413,-811,-7436,-826,-7541,-829,-7578,-825,-7586,-812,-7597,-812,-7604,-816,-7606,-837,-7607,-854,-7602,-871,-7606,-883,-7597,-882,-7590,-868,-7583,-864,-7577,-845,-7435,-848,-7405,-860,-7391],
    [-716,-7399,-699,-7398,-669,-7409,-648,-7406,-647,-7463,-650,-7471,-657,-7470,-679,-7426,-698,-7414,-711,-7416,-726,-7436,-727,-7450,-720,-7465,-660,-7530,-654,-7543,-652,-7563,-653,-7572,-676,-7607,-694,-7615,-721,-7619,-777,-7606,-781,-7558,-778,-7549,-771,-7549,-750,-7580,-721,-7602,-701,-7596,-690,-7582,-687,-7568,-692,-7555,-711,-7532,-750,-7496,-760,-7476,-762,-7448,-750,-7420,-737,-7407],
    [-554,-7409,-525,-7420,-502,-7415,-495,-7421,-493,-7451,-499,-7477,-507,-7474,-531,-7440,-547,-7430,-557,-7431,-567,-7439,-575,-7459,-563,-7484,-506,-7541,-496,-7562,-496,-7572,-513,-7611,-528,-7625,-573,-7632,-618,-7624,-624,-7618,-627,-7598,-625,-7567,-621,-7560,-613,-7562,-595,-7595,-572,-7611,-546,-7611,-534,-7594,-531,-7577,-535,-7564,-569,-7532,-587,-7520,-605,-7495,-610,-7473,-608,-7459,-597,-7431],
    [-382,-7385,-370,-7388,-361,-7406,-367,-7442,-379,-7650,-383,-7658,-390,-7662,-401,-7655,-404,-7641,-401,-7546,-397,-7520,-395,-7403,-391,-7392],
  ],
  made: [
    [397,-7385,405,-7387,414,-7397,416,-7428,415,-7470,420,-7558,417,-7577,422,-7596,417,-7615,419,-7652,412,-7660,399,-7657,394,-7645,387,-7482,389,-7445,384,-7409,387,-7396],
    [655,-7406,687,-7405,697,-7413,696,-7419,684,-7433,680,-7464,690,-7593,694,-7603,708,-7613,709,-7617,677,-7625,659,-7624,642,-7628,636,-7624,637,-7616,651,-7601,655,-7579,650,-7518,652,-7484,649,-7476,644,-7474,635,-7482,627,-7518,587,-7626,581,-7624,576,-7616,523,-7503,517,-7498,510,-7500,508,-7509,515,-7558,512,-7585,521,-7614,536,-7624,537,-7629,528,-7635,488,-7637,480,-7635,479,-7629,491,-7620,494,-7612,493,-7515,489,-7497,491,-7482,483,-7446,478,-7439,464,-7431,463,-7422,470,-7419,507,-7418,521,-7425,537,-7450,583,-7548,593,-7555,599,-7551,600,-7531,639,-7419],
    [808,-7392,818,-7394,834,-7415,847,-7447,865,-7479,897,-7547,914,-7579,926,-7589,923,-7597,887,-7600,870,-7605,861,-7603,858,-7595,870,-7585,872,-7574,855,-7544,844,-7535,836,-7533,790,-7542,781,-7547,775,-7584,779,-7593,790,-7603,787,-7610,772,-7616,748,-7618,740,-7614,741,-7603,754,-7582,757,-7562,765,-7540,784,-7462,792,-7444,803,-7398],
    [811,-7459,803,-7466,802,-7483,793,-7507,793,-7517,800,-7522,829,-7519,836,-7511,821,-7467],
    [1040,-7366,1054,-7366,1089,-7385,1111,-7412,1127,-7462,1123,-7506,1103,-7544,1073,-7570,1015,-7588,986,-7587,957,-7594,954,-7585,966,-7574,969,-7565,965,-7510,951,-7421,944,-7398,930,-7382,934,-7378,963,-7370],
    [1007,-7386,1035,-7389,1059,-7405,1067,-7416,1090,-7468,1089,-7501,1075,-7534,1050,-7556,1016,-7568,1006,-7563,1000,-7539,987,-7447,986,-7397,993,-7389],
    [1258,-7328,1274,-7327,1283,-7335,1285,-7367,1278,-7367,1266,-7353,1255,-7346,1219,-7348,1201,-7354,1192,-7367,1196,-7385,1196,-7407,1204,-7432,1214,-7437,1253,-7424,1261,-7417,1268,-7401,1275,-7400,1282,-7423,1284,-7467,1277,-7471,1265,-7454,1255,-7449,1224,-7450,1214,-7453,1205,-7471,1213,-7525,1218,-7534,1226,-7537,1267,-7527,1285,-7518,1315,-7483,1319,-7488,1319,-7507,1312,-7530,1307,-7536,1298,-7540,1235,-7554,1169,-7561,1165,-7555,1179,-7540,1180,-7511,1171,-7468,1165,-7413,1154,-7369,1137,-7360,1135,-7354,1166,-7342,1186,-7341,1203,-7336],
    [1356,-7269,1363,-7268,1368,-7273,1377,-7292,1412,-7523,1410,-7534,1402,-7540,1393,-7537,1385,-7523,1377,-7485,1375,-7462,1370,-7447,1356,-7333,1344,-7286,1346,-7276],
  ],
};
// What the picture measures for each: width and where the capitals stand (mm). Checked against the canvas below.
const WORDS = {
  wordmark: { width: 9.41, base: 5.55, cap: 0.71 },
  chrono: { width: 6.77, base: -6.19, cap: 0.53 },
};

function fillTraced(x, loops) {
  x.beginPath();
  for (const l of loops) {
    x.moveTo(l[0] * UNIT, l[1] * UNIT);
    for (let i = 2; i < l.length; i += 2) x.lineTo(l[i] * UNIT, l[i + 1] * UNIT);
    x.closePath();
  }
  x.fill('evenodd');
}

// ---------------------------------------------------------------- canvases
// A 4096 canvas on the GPU can come out blank after one large fill, with no message: paint in software.
function softCanvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return { c, x: c.getContext('2d', { willReadFrequently: true }) };
}
function mmSoftCanvas(size, half) {
  const s = softCanvas(size), k = size / (2 * half);
  s.x.setTransform(k, 0, 0, -k, size / 2, size / 2); // millimetres from the centre, +Y up
  return { ...s, k };
}
function canvasTexture(canvas, aniso, srgb = true) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  return t;
}

/**
 * Which way the brushing spreads the light at each point of the plate: across the rays, that is, round the centre.
 * A lamp then lights two opposite wedges of the dial, which turn as the watch or the light does.
 *
 * Real brushing is not perfectly radial: each scratch lies a few degrees off its radius, which is what opens the
 * wedge out into a broad soft sector made of fine bright lines (with every ray true, the wedge is a hard streak whose
 * width only the finish's roughness sets). So each ray here leans by a small angle of its own, the same all the way
 * out: layers of rays from 4 degrees wide down to an eighth, the fine ones leaning most, so the sector stays soft.
 */
function sunrayMap(size = 2048) {
  const r = rng(11), TABLE = 1440 * 4;   // a quarter of a degree, in four steps
  const lean = new Float32Array(TABLE);
  for (const [cells, amount] of SUNRAY.lean) {
    const v = Array.from({ length: cells }, () => (r() + r() + r() - 1.5) * 2 * amount * DEG);
    for (let i = 0; i < TABLE; i++) {
      const t = i / TABLE * cells, k = Math.floor(t), f = t - k, e = f * f * (3 - 2 * f);
      lean[i] += v[k] * (1 - e) + v[(k + 1) % cells] * e;
    }
  }
  const data = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const xm = (i + 0.5) / size * 2 - 1, ym = (j + 0.5) / size * 2 - 1, k = (j * size + i) * 4;
      const at = Math.atan2(ym, xm), a = at + lean[Math.floor(((at / TAU + 1) % 1) * TABLE) % TABLE];
      data[k] = Math.round(127.5 - 127.5 * Math.sin(a));
      data[k + 1] = Math.round(127.5 + 127.5 * Math.cos(a));
      data[k + 2] = 255;
      data[k + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------- the two palettes
// Colour: the lacquer's gradient and the inks. Surface: red is height (the print stands a hair proud, the rays are
// fine grooves and ridges), green multiplies the finish's roughness, blue its metalness (ink is not metal).
const COLOUR = {
  ground(x) {
    const g = x.createRadialGradient(0, 0, 0, 0, 0, HALF);
    for (const [r, c] of TONE) g.addColorStop(r / HALF, hex(c));
    return g;
  },
  rayLight: '#b4bcc6', rayDark: '#0a0d11', rayAlpha: 0.3,
  band: hex(BAND.colour), seat: hex(COL.ringDark), print: hex(COL.print),
};
const SURFACE = {
  ground: () => 'rgb(128,255,255)',
  rayLight: 'rgb(255,215,255)', rayDark: 'rgb(0,255,255)', rayAlpha: 4,
  band: 'rgb(128,235,255)', seat: 'rgb(104,200,0)', print: 'rgb(210,255,0)',
};

/** The fine rays of the brushing: thin light and dark streaks running out from the centre. */
function rays(x, pal) {
  const r = rng(7);
  x.lineCap = 'butt';
  for (let n = 0; n < SUNRAY.rays; n++) {
    const a = r() * TAU, r0 = r() * r() * 10, r1 = Math.min(BAND.r0, r0 + 2 + r() * 14);
    x.strokeStyle = (n & 1) ? pal.rayLight : pal.rayDark;
    x.globalAlpha = Math.min(1, (0.02 + 0.05 * r()) * pal.rayAlpha);
    x.lineWidth = 0.008 + 0.022 * r() * r();
    x.beginPath(); x.moveTo(r0 * Math.sin(a), r0 * Math.cos(a)); x.lineTo(r1 * Math.sin(a), r1 * Math.cos(a)); x.stroke();
  }
  x.globalAlpha = 1;
}

/** Draw with +Y running outward along the radius at `minute` of the track. */
function radial(x, minute, fn) { x.save(); x.rotate(-minute * 6 * DEG); fn(); x.restore(); }

/** A printed bar from r0 to r1, w wide, its corners rounded as ink leaves them. */
function bar(x, r0, r1, w) {
  const s = Math.min(INK, w / 2 - 0.004);
  x.beginPath();
  x.rect(-w / 2 + s, r0 + s, w - 2 * s, r1 - r0 - 2 * s);
  x.fill();
  x.lineWidth = 2 * s; x.lineJoin = 'round';
  x.stroke();
}

function paintTrack(x, pal) {
  const count = { fine: 0, minutes: 0, dashes: 0, seats: 0 };
  // the dark seats first: the pearls (numerals.js) stand in them
  x.fillStyle = pal.seat;
  for (let h = 0; h < 12; h++) {
    radial(x, h * 5, () => { x.beginPath(); x.arc(0, D.dotR, TRACK.seatR, 0, TAU); x.fill(); });
    count.seats++;
  }
  x.fillStyle = x.strokeStyle = pal.print;
  for (let q = 0; q < 240; q++) {
    const minute = q / 4, hourOff = Math.abs(((minute + 2.5) % 5) - 2.5);
    if (hourOff < 0.3) continue;                                   // the pearl and its seat
    if (minute >= TRACK.wordsFrom && minute <= TRACK.wordsTo) continue;   // SWISS, MADE and their bars
    const whole = q % 4 === 0;
    radial(x, minute, () => bar(x, D.trackFineR0, D.trackFineR1, whole ? TRACK.minuteW : TRACK.fineW));
    count[whole ? 'minutes' : 'fine']++;
  }
  for (let m = 0; m < 60; m++) {
    if (m % 5 === 0 && m % 15 !== 0) continue;                     // an index stands here
    radial(x, m, () => bar(x, D.trackDashR0, D.trackDashR1, TRACK.dashW));
    count.dashes++;
  }
  return count;
}

// ---------------------------------------------------------------- the one painter
function paintDial(x, pal) {
  x.fillStyle = pal.ground(x);
  x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  rays(x, pal);
  // the plain dark band outside the print, to the edge
  x.fillStyle = pal.band;
  x.beginPath(); x.arc(0, 0, 2 * HALF, 0, TAU); x.arc(0, 0, BAND.r0, 0, TAU, true); x.fill('evenodd');

  const marks = paintTrack(x, pal);
  x.fillStyle = pal.print;
  for (const loops of Object.values(TRACED)) fillTraced(x, loops);
  return marks;
}

// ---------------------------------------------------------------- the date's numerals
// Centre lines for one even stroke, in cap heights: the origin at the numeral's lower left, `h` half the stroke.
const arcPts = (cx, cy, r, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => {
  const a = (a0 + (a1 - a0) * i / n) * DEG;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
});
const quadPts = (p0, p1, p2, n = 16) => Array.from({ length: n + 1 }, (_, i) => {
  const t = i / n, u = 1 - t;
  return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]];
});
function dateFace(weight) {
  const h = weight / 2, top = 1 - h;
  const six = [...quadPts([0.5, 0.955], [0.13, 0.86], [0.09, 0.36]), ...arcPts(0.31, 0.31, 0.31 - h, 170, -190, 40)];
  const turn = (p, w) => p.map(([px, py]) => [w - px, 1 - py]);
  return {
    0: { w: 0.62, s: [[...arcPts(0.31, 0.69, 0.31 - h, 180, 0), ...arcPts(0.31, 0.31, 0.31 - h, 0, -180), [h, 0.69]]] },
    1: { w: 0.4, s: [[[0.02, 0.74], [0.3, top], [0.3, 0]]] },
    2: { w: 0.62, s: [[[h, 0.665], ...arcPts(0.31, 0.69, 0.31 - h, 172, -42), [h + 0.01, h], [0.64, h]]] },
    3: { w: 0.62, s: [[...arcPts(0.3, 0.72, top - 0.72, 155, -90), ...arcPts(0.3, 0.3, 0.3 - h, 90, -155)], [[0.2, 0.527], [0.3, 0.527]]] },
    4: { w: 0.68, s: [[[0.48, 0], [0.48, top - 0.02], [0.05, 0.27], [0.68, 0.27]]] },
    5: { w: 0.62, s: [[[0.55, top], [0.15, top], [0.11, 0.5], ...arcPts(0.3, 0.32, 0.32 - h, 128, -155)]] },
    6: { w: 0.62, s: [six] },
    7: { w: 0.6, s: [[[0, top], [0.55, top], [0.2, 0]]] },
    8: { w: 0.64, s: [[...arcPts(0.32, 0.72, top - 0.72, 90, -270, 40)], [...arcPts(0.32, 0.31, 0.31 - h, 90, -270, 40)]] },
    9: { w: 0.62, s: [turn(six, 0.62)] },
  };
}
const FACE = dateFace(DATE.weight);
const numberWidth = (str) => [...str].reduce((s, ch) => s + FACE[ch].w, 0) + DATE.gap * (str.length - 1);

/** Stroke a number `cap` tall, centred on the origin. */
function number(x, str, cap) {
  x.save();
  x.scale(cap, cap);
  x.translate(-numberWidth(str) / 2, -0.5);
  x.lineWidth = DATE.weight; x.lineJoin = 'round'; x.lineCap = 'butt';
  for (const ch of str) {
    for (const s of FACE[ch].s) {
      x.beginPath();
      s.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py)));
      const end = s[s.length - 1];
      if (Math.hypot(end[0] - s[0][0], end[1] - s[0][1]) < 1e-6) x.closePath();   // a ring, as in the 8: no seam
      x.stroke();
    }
    x.translate(FACE[ch].w + DATE.gap, 0);
  }
  x.restore();
}

/**
 * The date disc: a ring under the dial with the 31 numerals round it, each lying along its radius so that it stands
 * upright in the window at 3 o'clock. Day n is n - 1 steps anticlockwise from +X; the ring turns it back to +X.
 */
function dateDisc(F, aniso, size) {
  const { cols, rows, cellW, cellH } = DATE;
  const sheet = softCanvas(size), x = sheet.x, cw = size / cols, ch = size / rows;
  x.fillStyle = hex(COL.dateDisc);
  x.fillRect(0, 0, size, size);
  x.strokeStyle = hex(COL.dateInk);
  for (let i = 0; i < 31; i++) {
    x.save();
    x.translate((i % cols + 0.5) * cw, (Math.floor(i / cols) + 0.5) * ch);
    x.scale(cw / cellW, -ch / cellH);
    number(x, String(i + 1), DATE.cap);
    x.restore();
  }
  const map = canvasTexture(sheet.c, aniso);
  const P = [], UV = [], I = [], N = 4;
  for (let i = 0; i < 31; i++) {
    const col = i % cols, row = Math.floor(i / cols), base = P.length / 3;
    for (let j = 0; j <= N; j++) {
      const da = (j / N - 0.5) * STEP;
      for (const r of [DATE.r0, DATE.r1]) {
        const a = i * STEP + da;
        P.push(r * Math.cos(a), r * Math.sin(a), 0);
        const lx = r * Math.cos(da) - D.dateX, ly = r * Math.sin(da);   // within the day's own cell
        UV.push((col + 0.5 + lx / cellW) / cols, 1 - (row + 0.5 - ly / cellH) / rows);
      }
      if (j < N) { const k = base + 2 * j; I.push(k, k + 1, k + 3, k, k + 3, k + 2); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  const mat = F.dateDisc.clone();
  mat.name = 'date disc';
  mat.map = map;
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = 'date disc';
  mesh.position.z = D.dateZ;
  mesh.receiveShadow = true;
  return { mesh, map, mat, sheet };
}

// ---------------------------------------------------------------- the plate
const rectAt = (cx, cy, w, h) => [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]];

/** A strip of flat faces between two outlines of the same count, facing into the opening. */
function collar(a, za, b, zb) {
  const P = [], n = a.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    P.push(a[i][0], a[i][1], za, a[j][0], a[j][1], za, b[i][0], b[i][1], zb);
    P.push(a[j][0], a[j][1], za, b[j][0], b[j][1], zb, b[i][0], b[i][1], zb);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  return g;
}

const HOLE_R = 0.5;   // the hands' hole at the centre, under the cap (capR 0.75)

function plateGeo(windowTop) {
  const shape = new THREE.Shape();
  for (let i = 0; i < RIM; i++) {
    const a = i / RIM * TAU, p = [PLATE_R * Math.cos(a), PLATE_R * Math.sin(a)];
    if (i) shape.lineTo(p[0], p[1]); else shape.moveTo(p[0], p[1]);
  }
  shape.closePath();
  const cut = (pts) => {
    const hole = new THREE.Path();
    pts.forEach((p, i) => (i ? hole.lineTo(p[0], p[1]) : hole.moveTo(p[0], p[1])));
    hole.closePath();
    shape.holes.push(hole);
  };
  cut(windowTop);
  cut(Array.from({ length: 24 }, (_, i) => [HOLE_R * Math.cos(i / 24 * TAU), HOLE_R * Math.sin(i / 24 * TAU)]));
  return planarUV(new THREE.ShapeGeometry(shape), HALF);
}

function triangles(object) {
  let n = 0;
  object.traverse((o) => { if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  return Math.round(n);
}

export async function buildDial({ M, F, renderer, report }) {
  const group = new THREE.Group();
  const warn = (text) => report.warnings.push(`dial: ${text}`);
  const size = Math.min(4096, renderer.capabilities.maxTextureSize);

  const colour = mmSoftCanvas(size, HALF), surface = mmSoftCanvas(size / 2, HALF);
  const marks = paintDial(colour.x, COLOUR);
  paintDial(surface.x, SURFACE);

  const map = canvasTexture(colour.c, M.maxAniso);
  const surf = canvasTexture(surface.c, M.maxAniso, false);
  const rayMap = sunrayMap();
  const lacquer = F.dial.clone();   // colour, metalness and roughness stay the finish's own; the maps only shape them
  lacquer.name = 'dial sunray and print';
  lacquer.map = map;
  lacquer.roughnessMap = lacquer.metalnessMap = surf;
  lacquer.bumpMap = surf; lacquer.bumpScale = SUNRAY.bump;
  lacquer.anisotropy = SUNRAY.anisotropy; lacquer.anisotropyMap = rayMap;

  // --- the plate, cut through for the date and for the hands
  const z = D.dialZ, lowZ = D.dateZ + DATE.clear;
  const windowTop = roundPoly(rectAt(D.dateX, 0, D.dateW, D.dateH), DATE.topR, 5);
  const windowLow = roundPoly(rectAt(D.dateX, 0, DATE.lowW, DATE.lowH), DATE.lowR, 5);
  const plate = new THREE.Mesh(plateGeo(windowTop), lacquer);
  plate.name = 'dial plate';
  plate.position.z = z;
  plate.receiveShadow = true;
  group.add(plate);

  // the window's walls: polished, sloping in from the opening to just over the disc
  const walls = new THREE.Mesh(collar(windowTop, z, windowLow, lowZ), M.rhodium);
  walls.name = 'date window walls';
  walls.receiveShadow = true;
  // a dark floor under the hands' hole, and a dark skirt under the window's walls so nothing shows past the disc
  const dark = new THREE.Mesh(merge([
    flatRing(0, HOLE_R + 0.6, z - 0.15, { segs: 24 }),
    collar(windowLow, lowZ, windowLow, D.dateZ - 0.2),
  ].map((g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); return n; })), F.shadow);
  dark.name = 'dial shadows';
  group.add(walls, dark);

  // --- the date
  const date = dateDisc(F, M.maxAniso, Math.min(2048, size));
  const ring = new THREE.Group();
  ring.name = 'date';
  ring.add(date.mesh);
  group.add(ring);
  let day = 0;
  const show = (d) => { day = d; ring.rotation.z = -(d - 1) * STEP; report.dial.date = d; };

  // --- this part's own checks
  const lit = (c, mmX, mmY) => c.x.getImageData(Math.round(size / 2 + mmX * c.k), Math.round(size / 2 - mmY * c.k), 1, 1).data[0] > 200;
  /** The ink's extent in a band of the colour canvas, in mm: [x0, x1, y0, y1]. */
  const extent = (x0, y0, x1, y1) => {
    const px0 = Math.round(size / 2 + x0 * colour.k), py0 = Math.round(size / 2 - y1 * colour.k);
    const w = Math.round((x1 - x0) * colour.k), h = Math.round((y1 - y0) * colour.k);
    const d = colour.x.getImageData(px0, py0, w, h).data;
    let a = w, b = -1, c = h, e = -1;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (d[(j * w + i) * 4] > 200) { if (i < a) a = i; if (i > b) b = i; if (j < c) c = j; if (j > e) e = j; }
    return b < 0 ? null : [x0 + a / colour.k, x0 + (b + 1) / colour.k, y1 - (e + 1) / colour.k, y1 - c / colour.k];
  };
  const wm = extent(-5.2, 4.9, 5.2, 6.5), chrono = extent(-4, -6.4, 4, -5.4);
  if (!wm || !chrono) warn('the print did not reach the canvas');
  else {
    // the tall J stands at the left of the signature; across the centre line the same spot is clear dial
    if (!lit(colour, -4.0, 6.05) || lit(colour, 4.0, 6.05)) warn('the print is mirrored left to right on the canvas');
    if (lit(colour, 0, -5.9) === lit(colour, 0, 5.9)) warn('the print is upside down on the canvas');
    const off = (got, want) => Math.abs(got / want - 1) > 0.03;
    if (off(wm[1] - wm[0], WORDS.wordmark.width)) warn(`the signature is ${(wm[1] - wm[0]).toFixed(2)} wide, not ${WORDS.wordmark.width}`);
    if (off(chrono[1] - chrono[0], WORDS.chrono.width)) warn(`CHRONOMETRE is ${(chrono[1] - chrono[0]).toFixed(2)} wide, not ${WORDS.chrono.width}`);
    if (Math.abs(chrono[2] - WORDS.chrono.base) > 0.05) warn(`CHRONOMETRE stands at ${chrono[2].toFixed(2)}, not ${WORDS.chrono.base}`);
    if (wm[3] > D.emblemY - 0.55 - 0.1) warn('the signature reaches the applied emblem');
  }
  const uv = plate.geometry.attributes.uv, pos = plate.geometry.attributes.position;
  let right = 0, up = 0;
  for (let i = 0; i < pos.count; i++) { if (pos.getX(i) > pos.getX(right)) right = i; if (pos.getY(i) > pos.getY(up)) up = i; }
  if (!(uv.getX(right) > 0.9 && uv.getY(up) > 0.9 && map.flipY)) warn('the dial face would show its print mirrored');
  if (marks.fine + marks.minutes !== 192 || marks.minutes !== 46 || marks.dashes !== 52 || marks.seats !== 12) {
    warn(`the track has ${marks.fine} fine ticks, ${marks.minutes} minute ticks and ${marks.dashes} dashes`);
  }
  if (D.trackFineR1 > D.printR) warn('the fine ticks run outside the print');
  if (D.dateX + D.dateW / 2 > D.trackDashR0 - 0.3) warn('the date window reaches the minute track');
  // the neighbouring days must stay hidden under the plate when the window is looked at straight on
  const pitch = D.dateX * Math.sin(STEP), hidden = pitch - DATE.cap / 2 - DATE.lowH / 2;
  if (hidden < 0.15) warn(`the neighbouring date shows in the window (${hidden.toFixed(2)} mm to spare)`);
  if (numberWidth('28') * DATE.cap > DATE.lowW - 0.3) warn('a two-figure date does not fit the window');
  if (!(D.dateZ < lowZ && lowZ < z)) warn('the window\'s walls do not stand between the disc and the dial');
  if (DATE.r0 > D.dateX - D.dateW / 2 - 0.3 || DATE.r1 < D.dateX + D.dateW / 2 + 0.2) warn('the date disc does not fill the window');
  const pixelsPerMm = size / (2 * HALF);
  if (pixelsPerMm < 100) warn(`the print has only ${pixelsPerMm.toFixed(0)} pixels to the millimetre`);
  const count = triangles(group);
  if (count > 6000) warn(`${count} triangles for a flat plate and a ring`);

  report.dial = {
    texture: size, pixelsPerMm: +pixelsPerMm.toFixed(0), triangles: count, marks,
    words: { signature: wm && wm.map((v) => +v.toFixed(2)), chronometre: chrono && chrono.map((v) => +v.toFixed(2)) },
    tones: TONE.map(([r, c]) => [r, hex(c)]), sunray: SUNRAY,
    font: 'none: the lettering is traced, the date is drawn', date: null,
  };

  return {
    group,
    // The date jumps at midnight; nothing here moves by dt.
    tick(now) { const d = now.getDate(); if (d !== day) show(d); },
    dispose() { map.dispose(); surf.dispose(); rayMap.dispose(); lacquer.dispose(); date.map.dispose(); date.mat.dispose(); },
  };
}
