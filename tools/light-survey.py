# The sums of tools/light-survey.mjs: python3 light-survey.py <out-dir> [watch ...]
# Reads each watch's pictures, masks and parts, and writes survey.json (each kind of metal, each part) and survey.csv (a line for each watch and view).
# Kinds: polished (metal under roughness 0.2, not brushed), brushed (the kit's brushed steel, or metal with a grain, or metal of roughness 0.2 to 0.5),
# matt (rougher metal). Head: case, bezel and crown. Band: bracelet, clasp and buckle. Dial, hands and movement are left out.
#   dark, bright   the darkest and brightest 5% of its dots, 0 to 255, all eight angles together
#   black, white   the share of dots under 45 and over 200, per cent
#   steps, width   sharp changes from under 60 to over 180 inside a part, for each 1,000 dots, and their middle width in dots
#   range          the middle, over the eight angles, of bright less dark in one picture: how much light and shade the metal has at once
#   band           for brushed parts: how often, per cent of its dots over all angles, a part has light and shade of 60 or more at once, as a lamp's soft
#                  band beside the darker steel gives. Real satin steel has it at most angles; under 40 it reads matt
#   grain          how much neighbouring dots differ, per cent of their brightness (a dot is 0.06 mm)
#   swing          the middle spot's change of brightness as the watch turns through the 90 degrees: near 0, the light sits still like paint
#   mean, tint     the middle brightness, and red less blue
import csv, json, re, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image

BAND = r'bracelet|band|clasp|buckle|strap|link|lug ?bar|spring'
SKIP = r'dial|\bhands?\b|marker|index|indice|numeral|date|movement|rotor|logo|applied|lume|rehaut|inner wall|flange|calib|balance|wheel|bridge|screw|jewel|disc|moon|counter|pointer|letter|crown cap'


def kind(p):
    m, r, n = p.get('metal') or 0, p.get('rough'), p['name']
    if m < 0.5 or r is None or p.get('clear'): return None
    band = re.search(BAND, n, re.I)
    if not band and re.search(SKIP, n, re.I): return None
    k = 'mixed' if p.get('roughMap') and not p.get('brushed') else 'brushed' if p.get('brushed') or p.get('aniso', 0) > 0.05 else 'polished' if r < 0.2 else 'brushed' if r <= 0.5 else 'matt'
    return ('band' if band else 'head') + ' ' + k


def box(a, n):
    for ax in (0, 1):
        c = np.cumsum(np.concatenate([np.zeros_like(a[:1] if ax == 0 else a[:, :1]), a], ax), ax)
        lo = np.clip(np.arange(a.shape[ax]) - n, 0, None); hi = np.clip(np.arange(a.shape[ax]) + n + 1, None, a.shape[ax])
        a = np.take(c, hi, ax) - np.take(c, lo, ax)
    return a


def steps(y, k):
    w = []
    for Y, K in ((y, k), (y.T, k.T)):
        on = K & ((Y < 60) | (Y > 180)); breaks = np.cumsum(~K, 1)
        for r in np.flatnonzero(on.sum(1) > 1):
            i = np.flatnonzero(on[r]); hot = Y[r, i] > 180; c = breaks[r, i]
            j = np.flatnonzero((hot[1:] != hot[:-1]) & (c[1:] == c[:-1])); w += list(i[j + 1] - i[j])
    return w


class Sum:
    def __init__(self): self.v, self.w, self.g, self.r, self.t, self.per, self.at, self.n = [], [], [], [], [], [], [], []

    def add(self, rgb, y, k, solid, fine, mean, place, i):
        n = int(k.sum())
        if n < 150: self.per.append(None); return
        v = y[k]; self.v.append(v); self.w += steps(y, k); self.t.append((rgb[..., 0] - rgb[..., 2])[k])
        a, b = np.percentile(v, [5, 95]); self.r.append(b - a); self.n.append(n); self.per.append([round(float(a)), round(float(np.median(v))), round(float(b)), round(100 * float((v < 45).mean()))])
        s = k & solid
        if s.sum() > 80: self.g.append(np.sqrt(np.maximum(fine[s], 0)).mean() / max(20, mean[s].mean()))
        p = place[k] // 3; self.at.append((p[:, 0].astype(np.int64) << 16 | p[:, 1].astype(np.int64) << 8 | p[:, 2], v, np.full(n, i)))

    def out(self):
        if not self.v: return None
        v = np.concatenate(self.v); r = lambda x, n=0: round(float(x), n)
        key, val, ang = (np.concatenate([a[j] for a in self.at]) for j in range(3)); u, inv = np.unique(key, return_inverse=True)
        size = len(u); cell = inv * 8 + ang; c = np.bincount(cell, minlength=size * 8).reshape(size, 8); m = np.bincount(cell, val, size * 8).reshape(size, 8) / np.maximum(c, 1)
        m[c < 6] = np.nan; seen = (~np.isnan(m)).sum(1) >= 4; m, weight = m[seen], c[seen].sum(1)
        swing = None
        if len(m) > 5:
            d = np.nanmax(m, 1) - np.nanmin(m, 1); o = np.argsort(d); swing = r(d[o][np.searchsorted(np.cumsum(weight[o]), weight.sum() / 2)])
        return dict(dots=len(v), dark=r(np.percentile(v, 5)), mean=r(np.median(v)), bright=r(np.percentile(v, 95)), black=r(100 * (v < 45).mean(), 1), white=r(100 * (v > 200).mean(), 1), burnt=r(100 * (v > 248).mean(), 1),
                    range=r(np.median(self.r)), band=r(100 * sum(n for n, d in zip(self.n, self.r) if d >= 60) / sum(self.n)), grain=r(100 * np.median(self.g), 1) if self.g else None, swing=swing, steps=r(1000 * len(self.w) / len(v), 1), width=r(np.median(self.w)) if self.w else None, tint=r(np.median(np.concatenate(self.t))), angles=self.per)


def watch(d):
    said = json.loads((d / 'parts.json').read_text()); out = {}
    for view, x in said['views'].items():
        if not (d / f'{view}-1.png').exists(): continue
        parts = {p['id']: p for p in x['parts']}; kinds = {i: kind(p) for i, p in parts.items()}; K, P = {}, {}
        for i in range(8):
            read = lambda s: np.asarray(Image.open(d / f'{view}-{i + 1}{s}.png').convert('RGB'))
            rgb = read('').astype(np.float32); y = rgb @ np.array([.2126, .7152, .0722], np.float32); m = read('.mask').astype(int); place = read('.place')
            ids = np.where(m[..., 2] > 250, m[..., 0] + np.round(m[..., 1] / 16).astype(int) * 256, 0); e = np.ones(ids.shape, bool)
            for ax in (0, 1):
                for s in (-1, 1): e &= np.roll(ids, s, ax) == ids
            solid = box((~e).astype(np.float32), 3) < 0.5; mean = box(y, 1) / 9; high = y - box(y, 3) / 49; fine = box(high * high, 3) / 49
            now = {}
            for n in np.unique(ids[e]):
                k = kinds.get(int(n))
                if k:
                    a = e & (ids == n); now[k] = a | now.get(k, False); P.setdefault(int(n), Sum()).add(rgb, y, a, solid, fine, mean, place, i)
            for k, a in now.items(): K.setdefault(k, Sum()).add(rgb, y, a, solid, fine, mean, place, i)
        out[view] = dict(kinds={k: s for k, s in ((k, s.out()) for k, s in sorted(K.items())) if s}, parts=[dict(name=parts[n]['name'], kind=kinds[n], **s) for n, s in ((n, s.out()) for n, s in P.items()) if s])
    for x in out.values():
        for k, s in x['kinds'].items():
            q = [p for p in x['parts'] if p['kind'] == k]
            if q: s['band'] = round(sum(p['band'] * p['dots'] for p in q) / sum(p['dots'] for p in q))
    (d / 'sums.json').write_text(json.dumps(out)); return d.name, out


if __name__ == '__main__':
    root = Path(sys.argv[1]).resolve(); only = sys.argv[2:]; todo = [p.parent for p in sorted(root.glob('*/parts.json')) if not only or p.parent.name in only]; full = {}
    new = [d for d in todo if only or not (d / 'sums.json').exists() or (d / 'sums.json').stat().st_mtime < (d / 'parts.json').stat().st_mtime]
    with ProcessPoolExecutor(4) as pool: list(pool.map(watch, new))
    for d in todo: full[d.name] = json.loads((d / 'sums.json').read_text())
    if not only: (root / 'survey.json').write_text(json.dumps(full))
    F = 'dark mean bright black white burnt range band grain swing steps width tint dots'.split()
    rows = [[w, v, k] + [s.get(f) for f in F] for w, x in full.items() for v, y in x.items() for k, s in y['kinds'].items()]
    if not only:
        with open(root / 'survey.csv', 'w', newline='') as f: csv.writer(f).writerows([['watch', 'view', 'metal'] + F] + rows)
    if len(todo) <= 6:
        print(f"{'watch':28s}{'view':13s}{'metal':15s}" + ''.join(f'{f:>7s}' for f in F))
        for r in rows: print(f'{r[0][:27]:28s}{r[1]:13s}{r[2]:15s}' + ''.join(f'{"-" if a is None else a:>7}' for a in r[3:]))
