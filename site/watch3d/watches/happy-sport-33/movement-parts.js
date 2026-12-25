// Chopard's calibre 09.01-C as plain shapes for movement.js: where each part lies and its outline. No three.js, so node can lay it over the picture.
// [R] Traced on Chopard's picture of the back (278608-3001_04, 47.2 px a mm), in that picture's own pixels; mm() turns them into mm from the rotor's
// jewel at (1657, 2318), x to the right and y up as the back shows it (12 up, the crown at the left). What lies under the rotor there is [E], marked so.
const TAU = Math.PI * 2, DEG = Math.PI / 180, S = 47.2, AT = [1657, 2318];
export const mm = ([x, y]) => [(x - AT[0]) / S, (AT[1] - y) / S];
const polar = (r, deg) => [r * Math.cos(deg * DEG), r * Math.sin(deg * DEG)];

/** A smooth line through picture points, in mm. A third number, 1, marks a corner. closed: runs back to its start. */
export function trace(pts, { closed = true, step = 0.14 } = {}) {
  const p = pts.map((q) => [...mm(q), q[2] || 0]), n = p.length, out = [], last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const b = p[i], c = p[(i + 1) % n], a = b[2] || (!closed && !i) ? b : p[(i + n - 1) % n], d = c[2] || (!closed && i + 2 >= n) ? c : p[(i + 2) % n];
    const l = Math.hypot(c[0] - b[0], c[1] - b[1]), k = Math.max(1, Math.ceil(l / step));
    const tan = (u, v) => { const w = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [(v[0] - u[0]) / w * l, (v[1] - u[1]) / w * l]; }, t0 = tan(a, c), t1 = tan(b, d);
    for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t; out.push([0, 1].map((q) => (2 * t3 - 3 * t2 + 1) * b[q] + (t3 - 2 * t2 + t) * t0[q] + (3 * t2 - 2 * t3) * c[q] + (t3 - t2) * t1[q])); }
  }
  if (!closed) out.push(p[n - 1].slice(0, 2));
  return out;
}
/** Points of a circle's arc in mm, degrees anticlockwise from +x. */
export const arcMm = (r, a0, a1, step = 3) => { const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / step)); return Array.from({ length: n + 1 }, (_, i) => polar(r, a0 + (a1 - a0) * i / n)); };
const hole = (x, y, r, more = {}) => ({ at: mm([x, y]), r, ...more });

// ---- Geneva stripes. [R] fitted to the tones, 0.7 to 0.85 of their spread explained: deg the way they run, pitch in mm (Monochrome prints 2), at the
// place of a crisp line in pitches along the stripes' normal. Each striped piece was struck by itself, so the three bridges differ a little.
export const STRIPES = { rotor: [41.5, 1.94, 0.5], main: [43.5, 1.84, 0.6], cock: [44.7, 1.905, 0.535], side: [44.7, 1.99, 0.514] };

// ---- the striped bridges. top: the striped face; margin: the matte slope outside it, from the line `inner` out to `outer`
const MAIN_IN = [[1576, 1965.6, 1], [1566.7, 1966.7], [1546.7, 1971], [1524, 1977.8], [1502, 1985.6], [1480, 1996.7], [1458, 2008], [1435.6, 2021], [1413, 2034], [1393, 2050, 1]];
const COCK_IN = [[1729.7, 1965.6, 1], [1718.7, 1962.5], [1701.6, 1960], [1670, 1959], [1631, 1960], [1590, 1962.5, 1]];
const SIDE_IN = [[1985, 2145, 1], [1992.5, 2160], [2000, 2177.5], [2007.5, 2197.5], [2015, 2220], [2021, 2242.5], [2026, 2267.5], [2027.7, 2280, 1]];
export const BRIDGES = {
  main: {
    top: trace([[1284, 2340], [1286, 2296], [1288, 2280], [1291, 2255], [1296, 2232], [1302, 2208], [1310, 2183], [1320, 2160], [1331, 2140], [1344, 2121], [1358, 2102], [1372, 2085], [1382, 2073], [1387.4, 2062], ...MAIN_IN.slice().reverse(),
      [1579, 1967.8], [1583, 1987.8], [1587.4, 2007.9], [1594.2, 2030], [1604.7, 2048], [1618, 2066], [1628.4, 2081.6], [1637, 2097, 1],
      [1690, 2112], [1745, 2150], [1800, 2220], [1826, 2300], [1824, 2390], [1790, 2470], [1720, 2540], [1620, 2580], [1500, 2575], [1400, 2520], [1325, 2440], [1292, 2380]]),       // from [1690, 2112] on [E]: under the rotor
    inner: trace(MAIN_IN, { closed: false }),
    outer: trace([[1571, 1950.4, 1], [1557.8, 1952.2], [1535.5, 1956.7], [1513, 1964.4], [1491, 1974.4], [1469, 1985.6], [1449, 1996.7], [1431, 2009], [1413, 2021], [1388, 2044, 1]], { closed: false }),
  },
  cock: {
    top: trace([...COCK_IN, [1592.5, 1979], [1598, 2006], [1607.4, 2031.6], [1620.5, 2053], [1631, 2067], [1641, 2077], [1651.6, 2080.5], [1670, 2081], [1693.7, 2082], [1709, 2087.5], [1725, 2093.7], [1742, 2099.5, 1],
      [1752, 2112], [1775, 2133], [1806, 2143], [1838, 2139], [1865, 2120], [1878, 2092], [1877, 2060], [1860, 2033], [1835, 2020], [1806, 2017, 1], [1786.7, 2016.4, 1], [1786.7, 2010, 1], [1768.7, 1997], [1756, 1987.5], [1745, 1978], [1736, 1968.7]]),       // [E] from [1752, 2112] to [1806, 2017]: under the regulator
    inner: trace(COCK_IN, { closed: false }),
    outer: trace([[1720.5, 1949.5, 1], [1712.5, 1944.7], [1693.7, 1941.4], [1662.5, 1940.3], [1623.4, 1941], [1589, 1945, 1]], { closed: false }),
  },
  side: {
    top: trace([...SIDE_IN, [2029, 2305], [2029.5, 2335], [2024, 2400], [1998, 2470], [1950, 2535], [1885, 2582], [1835, 2590, 1], [1846, 2520], [1862, 2440], [1880, 2360], [1890, 2300], [1902.5, 2283.8], [1893.7, 2275], [1887.5, 2266],       // [E] from [2029.5, 2335] to [1890, 2300]
      [1885, 2255], [1887.5, 2245], [1895, 2235], [1910, 2225], [1925, 2215], [1940, 2200], [1952.5, 2186], [1962.5, 2172.5], [1972.5, 2157.5], [1980, 2146]]),
    inner: trace(SIDE_IN, { closed: false }),
    outer: trace([[1988.8, 2123.8, 1], [1992.5, 2122.5], [2000, 2132.5], [2010, 2147.5], [2018.7, 2165], [2027.5, 2185], [2035, 2207.5], [2040, 2230], [2040.7, 2240], [2037.5, 2245], [2031, 2252.5], [2028.7, 2262], [2028.9, 2280, 1]], { closed: false }),
  },
};
export const JEWEL = hole(1496.5, 2134.5, 0.42);                                   // the domed jewel in the main bridge
// [E] on the hidden half: two more jewels where a train needs them, and three screws, so that the bridge is not bare when the rotor swings away
export const HIDDEN = { jewels: [hole(1548, 2455, 0.4), hole(1735, 2440, 0.4), hole(1950, 2430, 0.36)], screws: [hole(1470, 2508, 0.44, { deg: 25 }), hole(1650, 2540, 0.44, { deg: -40 }), hole(1905, 2520, 0.44, { deg: 70 })] };

// ---- the outer plates, a step lower, with what is let into them. Their edge is a circle of 9.5 at the sides and comes in to 9.07 at the top.
export const PLATES = {
  left: trace([[1201, 2330, 1], [1203, 2275], [1205.6, 2259.5, 1], [1217.8, 2260], [1235.6, 2260.7], [1246.7, 2254.4], [1249.5, 2241], [1244.4, 2227.8], [1231, 2219], [1218, 2217.8, 1], [1224.4, 2196.7], [1237.8, 2163], [1251, 2130], [1269, 2099], [1286.7, 2070], [1309, 2041], [1335.6, 2014.4], [1358, 1994.4], [1380, 1979, 1],
    [1389, 1992], [1400, 2004.4], [1415.6, 2011], [1428, 2009], [1444, 2016, 1], [1480, 2010, 1], [1480, 1983.3], [1482.5, 1967.8], [1479, 1950], [1473, 1937.8], [1468, 1929, 1], [1489, 1919, 1],
    [1491, 1936.7], [1497.8, 1950], [1511, 1959], [1524.4, 1960.7], [1540, 1954.4], [1550, 1941], [1552, 1927.8], [1546.7, 1903, 1], [1558.5, 1899.5, 1], [1563, 1921], [1571, 1955, 1], [1560, 2000, 1], [1440, 2060, 1], [1395, 2075, 1],
    [1388, 2057.8, 1], [1375.6, 2057.8], [1362, 2062], [1351, 2072], [1340, 2087.8], [1326.7, 2103], [1313, 2123], [1301, 2143], [1289, 2165.6], [1279, 2190], [1271, 2212], [1264.4, 2232], [1260.4, 2250], [1259.6, 2265.6], [1262, 2279], [1265, 2292], [1266, 2330, 1]]),
  top: trace([[1577.5, 1897, 1], [1600, 1892.5], [1639.5, 1890, 1], [1641, 1908], [1646, 1923.7], [1657, 1934], [1671, 1940], [1686, 1937], [1696, 1926], [1702, 1910.5], [1703.5, 1891, 1], [1725, 1892], [1751.6, 1897.4], [1778, 1905], [1790, 1910.5, 1], [1783, 1916.5], [1767, 1926], [1746, 1935.5], [1730.5, 1942], [1722.6, 1948.7, 1], [1710, 1985, 1], [1600, 1985, 1], [1585, 1940]]),
  right: trace([[2012.5, 2055, 1], [2020, 2063.7], [2032.5, 2080], [2045, 2100], [2060.5, 2126, 1], [2055, 2130], [2040, 2133.7], [2028.7, 2142.5], [2022.5, 2155], [2022, 2167.5], [2026, 2180], [2035, 2188.7], [2050, 2192.5], [2065, 2188.7], [2076, 2180], [2084, 2181, 1], [2090.5, 2198, 1],
    [2072.5, 2202.5], [2057.5, 2207.5], [2047.5, 2220], [2043.7, 2237.5], [2046, 2255], [2055, 2270], [2070, 2278.7], [2087.5, 2281], [2108, 2277, 1], [2112.5, 2305], [2113.5, 2345, 1], [2061.5, 2345, 1], [2060, 2327.5], [2055, 2307.5], [2048.7, 2292.5], [2040, 2277.5], [2031, 2262.5, 1], [2000, 2240, 1], [1985, 2160, 1], [1991, 2122.5], [1993, 2110], [1995.5, 2095], [2000, 2080], [2006, 2065]]),
};
// deg: how the slot lies; r: the head
export const SCREWS = [hole(1523, 1933, 0.5, { deg: -9 }), hole(1671.3, 1912.6, 0.49, { deg: 11 }), hole(2052.5, 2163.7, 0.5, { deg: -35 })];
export const LOWSCREW = hole(1422, 1986.7, 0.42, { deg: 105 });                    // deeper, in the recess at the upper left, with a steel post beside it
export const BIGSCREW = hole(2083.7, 2240, 0.64, { deg: 27 });                     // the domed one at the right
export const POSTS = { low: hole(1459, 1974.4, 0.265), side: hole(1227.4, 2245, 0.28), lever: hole(1288.4, 2214.4, 0.17) };
export const PINS = [hole(1340.4, 2046.7, 0.19), hole(1606.6, 1914.8, 0.19), hole(1736.7, 1914.8, 0.19), hole(2021.3, 2107, 0.19)];       // domed pins in polished countersinks 0.28
// what shows in the slit between the left plate and the main bridge
export const SLIT = {
  plate: trace([[1311, 2129, 1], [1322, 2124], [1338, 2121], [1360, 2122, 1], [1330, 2200, 1], [1296, 2204, 1], [1277, 2198, 1], [1290, 2160]]), arm: trace([[1352, 2070, 1], [1366, 2070, 1], [1352, 2126, 1], [1306, 2126, 1]]),
  bar: trace([[1262, 2239, 1], [1304, 2219, 1], [1304, 2226, 1], [1262, 2247, 1]]), low: trace([[1259, 2254, 1], [1276, 2246, 1], [1300, 2254, 1], [1300, 2375, 1], [1262, 2375, 1]]),
};
/** The gilt wheel whose teeth show at the lower right. [R] three teeth, 0.39 apart; [E] its middle and radius. */
export const WHEEL = hole(1973.9, 2336.3, 1.6, { teeth: 26, depth: 0.38, phase: 0.33 });

// ---- the balance: middle and radius fitted to the rim's edge, within 0.04; the regulator's ring stands 0.23 up and to the left of it in the picture.
// Two arms show, 91 degrees apart; the third is [E], where Chopard's calibre 01.01-C has it.
export const BALANCE = hole(1821, 2090, 3.36, { rim: 0.49, arms: [73.8, -17.5, -106], armW: 0.2, fillet: 0.62, notches: [[-39.5, 0.2], [-51, 0.42]] });
export const REG = {
  at: mm([1816, 2080]), ring: [1.09, 1.33, 1.5], gold: 1.09, stone: 0.43,         // inner edge, the step, outer edge
  arm: trace([[1772, 2042, 1], [1764.5, 2032.4], [1759, 2029.8], [1750.7, 2017], [1740, 2004], [1726.6, 1992.8], [1712.8, 1982.4], [1702.4, 1974.7], [1693.8, 1971.2], [1683, 1972], [1672, 1975.5], [1657, 1979], [1645.5, 1990], [1640.3, 2005], [1641, 2020], [1643, 2032.4], [1648, 2044.5], [1659, 2053], [1678, 2058], [1699, 2063.4], [1716, 2064.3], [1737, 2064.3], [1748, 2067, 1], [1756, 2085, 1]]),
  round: trace([[1682, 1981], [1688, 1986], [1702.4, 1994.5], [1716, 2001], [1726.6, 2008], [1730, 2015], [1723, 2019.5], [1712.8, 2020], [1705.9, 2027], [1705, 2034], [1711, 2044.5], [1709, 2050], [1699, 2048.8], [1681.7, 2044.5], [1666, 2038], [1655, 2028], [1650, 2012], [1653, 1995], [1665, 1984]]),      // the opening round the screw
  window: trace([[1718.8, 2029, 1], [1744, 2028.5], [1750.7, 2035.9], [1751.6, 2046], [1747, 2051.4], [1736, 2052, 1], [1726.6, 2044.5]]),
  fork: trace([[1868, 2108, 1], [1887, 2119], [1900, 2126], [1913, 2132.4], [1926.6, 2142.8], [1931.7, 2152], [1930.5, 2162], [1924, 2167], [1916, 2163, 1], [1911, 2160, 1], [1912.8, 2179], [1905, 2187.4], [1897, 2187.8], [1890, 2182], [1880, 2167], [1869.7, 2151.4], [1859, 2147], [1846, 2146, 1], [1850, 2124, 1]]),
  dark: trace([[1868.5, 2130], [1874, 2127], [1882, 2131], [1883, 2141], [1877, 2142], [1871, 2137]]), point: trace([[1828.5, 2020, 1], [1830.3, 2003, 1], [1833, 2000.5, 1], [1838, 2005, 1], [1842.5, 2017, 1], [1841, 2023, 1]]),
  block: trace([[1882.5, 2134], [1886, 2130.6], [1897, 2129.3], [1909, 2131], [1913.4, 2135], [1913.6, 2153], [1912, 2172], [1907, 2176.4], [1896, 2177.6], [1886, 2175.6], [1882, 2170], [1881.2, 2152]]), pin: hole(1897.8, 2152, 0.13),
  screw: hole(1670, 2007, 0.58, { deg: -26 }), boss: [1700, 2030],
  // the spring's outer end: from its last coil round to the stud
  end: trace([[1886, 2043], [1896, 2046], [1906, 2051], [1919.7, 2061.7], [1924.8, 2077], [1926.9, 2094.5], [1925, 2115], [1920, 2133], [1908, 2147]], { closed: false }),
  // [R] the gilt setting: the well, the slot at the upper left, the two gaps at the right
  slots: [trace([[1800, 2053], [1795, 2051], [1787, 2054], [1780, 2064], [1778.6, 2075], [1781, 2080], [1788, 2081], [1792, 2071], [1798, 2061]])],
  gaps: [trace([[1851, 2069, 1], [1874, 2064, 1], [1874, 2092, 1], [1851, 2087, 1]]), trace([[1827, 2107, 1], [1848, 2104, 1], [1857, 2120, 1], [1836, 2136, 1]])],
  marks: { minus: [[1640, 1976], [1652, 1966.4]], plus: [[1610.2, 2006.3], [1628.8, 2006.6], [1619.4, 1997.5], [1620.2, 2015.5]], ticks: [[[1664.4, 1971.8], [1667, 1965.6]], [[1633.4, 1987.6], [1640, 1992.2]], [[1631.5, 2025.2], [1638.5, 2021.8]]] },
};
/** What lies under the balance: the mainplate's satin floor in pieces with a groove between them, and the dark lever with its grey block below. */
export const DEPTH = {
  groove: trace([[1862, 2020, 1], [1893, 1974, 1], [1903, 1982, 1], [1872, 2030, 1]]), step: trace([[1905, 2090, 1], [1965, 2080, 1], [1990, 2110, 1], [1985, 2170, 1], [1900, 2210, 1], [1880, 2130, 1]]),
  dark: trace([[1822, 2143, 1], [1868, 2143, 1], [1888, 2180, 1], [1925, 2185, 1], [1915, 2205, 1], [1885, 2235, 1], [1862, 2228, 1], [1835, 2185, 1]]),
  block: trace([[1836, 2170], [1845, 2166], [1858, 2167], [1866, 2176], [1866, 2190], [1858, 2197], [1846, 2194]]), post: trace([[1847, 2148, 1], [1857, 2148, 1], [1862, 2165, 1], [1850, 2166, 1]]),
};

// ---- the rotor, as the picture has it: its neck a circle about the hub, its left edge a little over the middle, its right edge a little under. In the
// hub: a sunburst disc, a dark gap where seven balls glint 51 degrees apart, polished rings, teeth 5.7 degrees apart, and a dark ring round them
export const ROTOR = {
  r: 9.7, rimIn: 9.34, face: 9.17, neck: 4.68,
  // from the rim's left end over the neck to its right end
  edge: trace([[1222, 2290.3], [1243, 2291.7], [1265, 2293], [1293, 2294], [1318, 2292.5], [1343, 2288.5], [1362.5, 2281], [1381, 2276], [1400, 2267], [1418.7, 2256], [1434, 2244], [1450, 2227], [1467, 2206], [1484, 2183.5], [1503, 2160], [1530, 2137.5], [1560, 2119.5], [1590, 2107.5], [1622, 2099.7], [1657, 2097], [1687.5, 2099], [1709, 2103.5], [1733, 2111], [1764, 2124.5], [1789, 2140],
    [1808, 2156], [1823, 2170], [1839, 2189], [1855, 2212.5], [1872.5, 2242.5], [1887.5, 2265], [1902.5, 2282.5], [1920, 2295], [1940, 2305], [1965, 2316], [1985, 2324], [2002, 2327.5], [2030, 2331.7], [2060, 2334], [2092, 2334.3]], { closed: false }),
  left: mm([1200.5, 2293.5]), right: mm([2115, 2340.5]),
  script: { k: 0.006801, turn: -3.12, at: mm([1657.75, 2589]) },                   // [R] marks.js's CHOPARD laid over the picture's: scale, degrees, middle
  hub: { shade: 3.83, teeth: 3.62, ring: 3.45, line: 3.19, inner: 2.97, disc: 2.82, count: 64, balls: 7, ball0: 44, screwR: 0.415, sink: 0.5, screws: [hole(1608, 2289, 0, { deg: 57 }), hole(1706, 2288, 0, { deg: 32 }), hole(1658, 2371.5, 0, { deg: -54 })], stone: 0.4, set: 0.45 },
};

// ---- the bridge's lettering, as outlines of its own: a plain capital with even strokes. Letters stand on circles about the movement's middle, tops out.
/** One letter in units of its height: closed outlines, the first the letter, others its eyes. w: the stroke. */
function letter(ch, w) {
  const h = w / 2, bar = (a, b, k = w) => { const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d), n = [-d[1] / l * k / 2, d[0] / l * k / 2]; return [[a[0] + n[0], a[1] + n[1]], [a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]]]; };
  const ring = (cx, cy, rx, ry, a0, a1, n = 22) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * DEG; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
  const band = (path) => { const L = [], R = []; path.forEach((p, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); L.push([p[0] - (b[1] - a[1]) / l * h, p[1] + (b[0] - a[0]) / l * h]); R.push([p[0] + (b[1] - a[1]) / l * h, p[1] - (b[0] - a[0]) / l * h]); }); return [...L, ...R.reverse()]; };
  switch (ch) {
    case 'C': return { a: 0.94, o: [band(ring(0.5, 0.5, 0.5 - h, 0.5 - h, 42, 318, 30))] };
    case 'O': return { a: 1, o: [ring(0.5, 0.5, 0.5, 0.5, 0, 351, 39), ring(0.5, 0.5, 0.5 - w, 0.5 - w, 0, 351, 39)] };
    case 'H': return { a: 0.74, o: [[[0, 0], [w, 0], [w, 0.5 - h], [0.74 - w, 0.5 - h], [0.74 - w, 0], [0.74, 0], [0.74, 1], [0.74 - w, 1], [0.74 - w, 0.5 + h], [w, 0.5 + h], [w, 1], [0, 1]]] };
    case 'E': return { a: 0.54, o: [[[0, 0], [0.54, 0], [0.54, w], [w, w], [w, 0.5 - h], [0.48, 0.5 - h], [0.48, 0.5 + h], [w, 0.5 + h], [w, 1 - w], [0.53, 1 - w], [0.53, 1], [0, 1]]] };
    case 'L': return { a: 0.5, o: [[[0, 0], [0.5, 0], [0.5, w], [w, w], [w, 1], [0, 1]]] };
    case 'T': return { a: 0.62, o: [[[0.31 - h, 0], [0.31 + h, 0], [0.31 + h, 1 - w], [0.62, 1 - w], [0.62, 1], [0, 1], [0, 1 - w], [0.31 - h, 1 - w]]] };
    case 'N': return { a: 0.76, o: [[[0, 0], [w, 0], [w, 0.7], [0.76 - w * 1.05, 0], [0.76, 0], [0.76, 1], [0.76 - w, 1], [0.76 - w, 0.3], [w * 1.05, 1], [0, 1]]] };
    case 'V': return { a: 0.74, o: [[[0.37 - w * 0.55, 0], [0.37 + w * 0.55, 0], [0.74, 1], [0.74 - w * 1.1, 1], [0.37, 0.27], [w * 1.1, 1], [0, 1]]] };
    case 'W': return { a: 1.06, o: [[[0.26 - h, 0], [0.26 + h, 0], [0.53, 0.68], [0.8 - h, 0], [0.8 + h, 0], [1.06, 1], [1.06 - w * 1.05, 1], [0.8 - 0.01, 0.3], [0.53 + h * 0.8, 1], [0.53 - h * 0.8, 1], [0.26 + 0.01, 0.3], [w * 1.05, 1], [0, 1]]] };
    case 'Y': return { a: 0.68, o: [[[0.34 - h, 0], [0.34 + h, 0], [0.34 + h, 0.42], [0.68, 1], [0.68 - w * 1.15, 1], [0.34, 0.6], [w * 1.15, 1], [0, 1], [0.34 - h, 0.42]]] };
    case 'J': return { a: 0.38, o: [band([[0.38 - h, 1], [0.38 - h, 0.6], [0.38 - h, 0.26], [0.34 - h, 0.14], [0.26 - h, 0.08], [0.16 - h, 0.06], [0.02, 0.09]])] };
    case 'A': return { a: 0.86, o: [[[0, 0], [w * 1.05, 0], [0.25, 0.24], [0.61, 0.24], [0.86 - w * 1.05, 0], [0.86, 0], [0.43 + w * 0.56, 1], [0.43 - w * 0.56, 1]], [[0.31, 0.24 + w * 0.85], [0.43, 0.76], [0.55, 0.24 + w * 0.85]]] };
    case 'P': case 'R': {
      const top = 1, low = 0.42, r = (top - low) / 2, cx = 0.33, bowl = ring(cx, low + r, r, r, -90, 90, 16), eye = ring(cx, low + r, r - w, r - w, 90, -90, 14);
      const foot = ch === 'P' ? [[w, low]] : [[w, low], [0.24, low], [0.52, 0], [0.52 + w * 1.25, 0], [0.24 + w * 1.55, low]];
      return { a: ch === 'P' ? 0.62 : 0.7, o: [[[0, 0], [w, 0], ...foot, ...bowl, [0, 1]], [[w, low + w], [w, 1 - w], ...eye]] };
    }
    case 'D': return { a: 0.84, o: [[[0, 0], ...ring(0.34, 0.5, 0.5, 0.5, -90, 90, 22), [0, 1]], [[w, w], [w, 1 - w], ...ring(0.34, 0.5, 0.5 - w, 0.5 - w, 90, -90, 20)]] };
    case 'S': return { a: 0.56, o: [band([[0.5, 0.85], [0.43, 0.91], [0.33, 0.94], [0.22, 0.93], [0.12, 0.86], [0.09, 0.76], [0.12, 0.65], [0.21, 0.57], [0.33, 0.5], [0.43, 0.42], [0.47, 0.31], [0.45, 0.18], [0.36, 0.09], [0.24, 0.06], [0.13, 0.08], [0.04, 0.14]])] };
    default: return { a: 0.3, o: [[[0, 0.5 - h], [0.3, 0.5 - h], [0.3, 0.5 + h], [0, 0.5 + h]]] };      // a hyphen
  }
}
/** Letters on a circle: [character, degrees of its middle, the radius it stands on]. */
const word = (list, cap, w) => list.map(([ch, deg, foot]) => { const { a, o } = letter(ch, w / cap), u = polar(1, deg), t = [u[1], -u[0]]; return o.map((line) => line.map(([x, y]) => { const q = (x - a / 2) * cap, r = foot + y * cap; return [u[0] * r + t[0] * q, u[1] * r + t[1] * q]; })); });
export const WORDS = {
  // [R] each letter moved until it covered the picture's ink: the name's circle draws in by 0.18 towards the D
  seen: [...word([['C', 162.5, 6.65], ['H', 155.2, 6.64], ['O', 147.7, 6.62], ['P', 140.3, 6.58], ['A', 133.2, 6.57], ['R', 125.1, 6.53], ['D', 117, 6.47]], 0.8, 0.148), ...word([['E', 170.9, 5.66], ['V', 166.4, 5.66], ['E', 161.7, 5.66], ['N', 156.4, 5.66]], 0.55, 0.1), ...word([['L', 162.4, 4.76], ['S', 156.4, 4.76]], 0.54, 0.1)],
  // [E] under the rotor in every picture. 27 jewels are the maker's; the words follow from ...EVEN and ...LS and from Chopard's THIRTY-ONE JEWELS on the 01.01-C
  inferred: [...word([['T', 209.4, 5.66], ['W', 203.2, 5.66], ['E', 197.2, 5.66], ['N', 191.9, 5.66], ['T', 186.8, 5.66], ['Y', 182.2, 5.66], ['-', 178.8, 5.66], ['S', 175.5, 5.66]], 0.55, 0.1), ...word([['J', 184.4, 4.76], ['E', 179.8, 4.76], ['W', 173.6, 4.76], ['E', 167.6, 4.76]], 0.54, 0.1)],
};
