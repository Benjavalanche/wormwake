"""Bakes a seamlessly tiling dune field: heights, slopes, ambient occlusion and sun-horizon angles.
Usage: python tools/make_dunes.py assets"""
import sys, json, numpy as np
from scipy.ndimage import map_coordinates
N, L = 1024, 1536.0
cell = L / N
rng = np.random.default_rng(41)
ax = np.arange(N) / N
X, Z = np.meshgrid(ax, ax)          # row = z, column = x

def noise(lo, hi, beta=2.0):
    f = np.fft.fftfreq(N) * N
    fx, fz = np.meshgrid(f, f)
    r = np.hypot(fx, fz); r[0, 0] = 1
    amp = r ** (-beta / 2) * (r >= lo) * (r <= hi)
    g = np.fft.ifft2(np.fft.fft2(rng.standard_normal((N, N))) * amp).real
    return (g - g.mean()) / g.std()

def saw(t, crest=0.74):
    """slow windward climb, sharp crest, steep slip face"""
    t = t % 1.0
    up = np.clip(t / crest, 0, 1); dn = np.clip((1 - t) / (1 - crest), 0, 1)
    up = up * up * (1.55 - 0.55 * up)
    return np.where(t < crest, up, dn ** 1.15)

w1, w2, w3 = noise(1, 5, 2.6), noise(1, 6, 2.6), noise(3, 14, 2.2)
a1, a2, a3 = noise(1, 6, 2.4), noise(1, 7, 2.2), noise(2, 10, 2.0)
main = saw(8 * X + 1 * Z + .42 * w1 + .10 * w3) * 33 * np.clip(.72 + .30 * a1, .12, 1.35)
cross = saw(5 * X - 6 * Z + .40 * w2 + .3) * 25 * np.clip(.42 + .42 * a2, 0, 1.2)
k = 3.0
h = k * np.logaddexp(main / k, cross / k)
small = saw(27 * X + 4 * Z + .9 * w1 + .30 * w3) * 4.6 * np.clip(.35 + .45 * a3, 0, 1.1)
h += small * (0.35 + 0.65 * np.exp(-h / 14)) + noise(1, 4, 2.4) * 3.2 + noise(20, 90, 2.2) * .12

talus = .64 * cell                  # sand avalanches past ~32.6 degrees
for it in range(260):
    d = np.zeros_like(h)
    for dz, dx, s in ((0,1,1),(0,-1,1),(1,0,1),(-1,0,1),(1,1,1.4142),(1,-1,1.4142),(-1,1,1.4142),(-1,-1,1.4142)):
        diff = h - np.roll(h, (dz, dx), (0, 1))
        ex = np.maximum(diff - talus * s, 0) * .11
        d -= ex; d += np.roll(ex, (-dz, -dx), (0, 1))
    h += d
h -= h.min()
sx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * cell)
sz = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * cell)

gz, gx = np.meshgrid(np.arange(N, dtype=np.float32), np.arange(N, dtype=np.float32), indexing='ij')
def horizon(ang, far=420, steps=54):
    best = np.zeros_like(h); c, s = np.cos(ang), np.sin(ang)
    for d in np.geomspace(cell, far, steps):
        o = map_coordinates(h, [gz + s * d / cell, gx + c * d / cell], order=1, mode='grid-wrap')
        best = np.maximum(best, (o - h) / d)
    return np.arctan(best)
AZ = np.radians(24)
he, hw = horizon(AZ), horizon(AZ + np.pi)
ao = 1 - np.mean([np.sin(horizon(a, 160, 16)) for a in np.arange(8) * np.pi / 4], 0) * 1.5
RANGE = 1.0
enc = lambda v: np.clip(v * 255 + .5, 0, 255).astype(np.uint8)
hmax = float(h.max())
surf = np.stack([enc(sx / RANGE * .5 + .5), enc(sz / RANGE * .5 + .5), enc(he / (np.pi / 4)), enc(hw / (np.pi / 4))], -1)
out = sys.argv[1]
(h / hmax * 65535 + .5).astype('<u2').tofile(f'{out}/height.bin')
surf.tofile(f'{out}/surface.bin')
enc(ao).tofile(f'{out}/ao.bin')
json.dump(dict(n=N, size=L, hmax=hmax, azimuth=float(AZ), slopeRange=RANGE), open(f'{out}/dunes.json', 'w'))
print('height range', hmax, 'max slope', np.abs(np.hypot(sx, sz)).max(), 'mean h', h.mean())
if len(sys.argv) > 2:
    from PIL import Image
    el = np.radians(14); shade = np.clip((-(sx*np.cos(AZ) + sz*np.sin(AZ)) * np.cos(el) + np.sin(el)) / np.sqrt(1 + sx**2 + sz**2), 0, 1)
    lit = np.clip((el - he) * 14 + .5, 0, 1) * shade
    img = np.clip((.18 * ao + lit * 1.6), 0, 1)
    Image.fromarray((np.stack([img, img * .72, img * .55], -1) * 255).astype(np.uint8)).save(sys.argv[2])
