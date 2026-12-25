// A smooth curve through given points: pure arithmetic, so that measurements (dims.js) can use it in node.
/** A smooth curve through points [at, value], without overshoot; beyond its ends it goes on level, or straight on (`on`). */
export function through(points, on = false) {
  const n = points.length, x = points.map((p) => p[0]), y = points.map((p) => p[1]);
  const d = x.slice(1).map((q, i) => (y[i + 1] - y[i]) / (q - x[i]));
  const m = x.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 3 * (x[i + 1] - x[i - 1]) / ((2 * x[i + 1] - x[i] - x[i - 1]) / d[i - 1] + (x[i + 1] + x[i] - 2 * x[i - 1]) / d[i])));
  return (q) => {
    if (q <= x[0]) return on ? y[0] + m[0] * (q - x[0]) : y[0];
    if (q >= x[n - 1]) return on ? y[n - 1] + m[n - 1] * (q - x[n - 1]) : y[n - 1];
    let i = 0; while (q > x[i + 1]) i++;
    const h = x[i + 1] - x[i], t = (q - x[i]) / h, a = t * t * (3 - 2 * t), b = t * (1 - t) * (1 - t), c = t * t * (t - 1);
    return y[i] * (1 - a) + y[i + 1] * a + h * (b * m[i] + c * m[i + 1]);
  };
}
