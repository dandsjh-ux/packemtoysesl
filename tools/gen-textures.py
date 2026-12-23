# Builds every surface texture from noise (no photos, no licences). Each set = colour (_c), normal (_n) and AO/roughness/metal (_o).
# Usage: python tools/gen-textures.py [names]
import sys, os
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter, map_coordinates

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tex')
os.makedirs(OUT, exist_ok=True)
R = np.random.default_rng(7)

def norm(a, lo=1, hi=99):
    p, q = np.percentile(a, [lo, hi]); return np.clip((a - p) / (q - p + 1e-9), 0, 1)
def fbm(n, beta=2.0, lo=1, hi=None, ax=1.0, ay=1.0):
    """tileable noise with a 1/f^beta spectrum; ax/ay stretch it"""
    f = np.fft.fft2(R.standard_normal((n, n)))
    fy = np.fft.fftfreq(n)[:, None] * n * ay; fx = np.fft.fftfreq(n)[None, :] * n * ax
    k = np.hypot(fx, fy); amp = np.where(k >= lo, 1 / np.maximum(k, 1) ** (beta / 1.0), 0)
    if hi: amp = amp * np.exp(-(k / hi) ** 2)
    return norm(np.real(np.fft.ifft2(f * amp)))
def blur(a, s): return gaussian_filter(a, s, mode='wrap')
def warp(a, amt, scale=1.6):
    n = a.shape[0]; dx, dy = (fbm(n, scale) - .5) * amt, (fbm(n, scale) - .5) * amt
    y, x = np.mgrid[0:n, 0:n]; return map_coordinates(a, [y + dy, x + dx], order=1, mode='grid-wrap')
def cells(n, count):
    """tileable Voronoi: returns distance to nearest, distance to edge, id"""
    p = R.random((count, 2)) * n; t = cKDTree(p, boxsize=n); y, x = np.mgrid[0:n, 0:n]
    d, i = t.query(np.stack([y.ravel(), x.ravel()], 1).astype(float), k=2)
    return d[:, 0].reshape(n, n), (d[:, 1] - d[:, 0]).reshape(n, n), i[:, 0].reshape(n, n)
def cracks(n, count, width, amt=40):
    _, e, _ = cells(n, count); e = warp(e, amt); m = norm(fbm(n, 1.8)); return np.clip(1 - e / width, 0, 1) * (m > .52)
def mix(a, b, t): t = np.asarray(t)[..., None] if np.ndim(t) == 2 else t; return a * (1 - t) + b * t
def col(h): return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255.
def flat(n, h): return np.ones((n, n, 3)) * col(h)
def step(a, lo, hi): t = np.clip((a - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t)

def save(name, c, h, rough, metal=0., bump=4., ao=1.):
    n = h.shape[0]
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * bump * n / 256; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5 * bump * n / 256
    nz = 1 / np.sqrt(dx * dx + dy * dy + 1); N = np.stack([-dx * nz, dy * nz, nz], -1) * .5 + .5
    occ = np.clip(1 - ao * np.maximum(blur(h, n / 90) - h, 0) * 2.2, .25, 1)
    o = np.stack([occ, np.clip(rough * np.ones((n, n)), .04, 1), np.clip(metal * np.ones((n, n)), 0, 1)], -1)
    for s, a, q in (('c', c * (0.55 + .45 * occ[..., None]), 80), ('n', N, 76), ('o', o, 72)):
        im = Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))
        if s == 'o': im = im.resize((n // 2, n // 2), Image.LANCZOS)
        im.save(os.path.join(OUT, f'{name}_{s}.webp'), quality=q, method=6)
    print(name)

def brick():
    n = 1024; rows, cols = 12, 5; y, x = np.mgrid[0:n, 0:n]; bh, bw = n / rows, n / cols
    wx, wy = (fbm(n, 1.5) - .5) * 9, (fbm(n, 1.5) - .5) * 9
    Y, X = (y + wy) % n, (x + wx); r = (Y // bh).astype(int) % rows; X = (X + (r % 2) * bw / 2) % n; c = (X // bw).astype(int) % cols
    fx, fy = X % bw, Y % bh; e = np.minimum(np.minimum(fx, bw - fx), np.minimum(fy, bh - fy))
    e = e + (fbm(n, 1.1) - .5) * 11; body = step(e, 5, 13); ids = r * cols + c
    v = R.random(rows * cols)[ids]; v2 = R.random(rows * cols)[ids]; big, fine, gr = fbm(n, 1.7), fbm(n, .7, lo=30), fbm(n, .15, lo=80)
    pits = step(fbm(n, .9, lo=20), .72, .9)
    h = body * (.62 + v * .16 + big * .1) + fine * .13 * body + gr * .1 - pits * .13 * body + (1 - body) * fine * .14
    base = mix(flat(n, '7d3526'), flat(n, 'a85a3c'), v); base = mix(base, flat(n, '55271f'), (v2 > .8) * .8)
    base = base * (.72 + .45 * fine[..., None]) * (.8 + .3 * gr[..., None]); mort = flat(n, '8d857a') * (.55 + .5 * fine[..., None])
    c_ = mix(mort, base, body); c_ = mix(c_, flat(n, '15100d'), step(big, .55, 1) * .6); c_ = mix(c_, flat(n, 'cfc6b8'), step(fbm(n, 1.3), .82, 1) * .28)
    save('brick', c_, h, .82 + .16 * fine, bump=7)
def plaster(name='plaster', tint='cdbf9f', under='77706a'):
    n = 1024; big, mid, fine = fbm(n, 1.9), fbm(n, 1.3), fbm(n, .5, lo=30); peel = step(fbm(n, 1.45, lo=2), .66, .69); edge = np.clip(blur(peel, 3) * (1 - peel) * 3, 0, 1); cr = cracks(n, 26, 2.4)
    c = flat(n, tint) * (.8 + .22 * mid[..., None]) * (.93 + .1 * fine[..., None]); c = mix(c, flat(n, under) * (.7 + .4 * fine[..., None]), peel); c = mix(c, flat(n, '1c1712'), np.clip(cr * .8 + edge * .25, 0, 1))
    y = np.mgrid[0:n, 0:n][0] / n; drip = step(fbm(n, 1.4, ax=.12), .62, 1); c = mix(c, flat(n, '3b2f20'), drip * .5); c = mix(c, flat(n, '251d14'), step(big, .5, 1) * .5)
    save(name, c, .6 + mid * .08 + fine * .04 - peel * .16 - cr * .2, .72 + .2 * mid - .1 * (1 - peel), bump=5)
def tile():
    n = 1024; k = 8; s = n / k; y, x = np.mgrid[0:n, 0:n]; fx, fy = x % s, y % s; e = np.minimum(np.minimum(fx, s - fx), np.minimum(fy, s - fy)); body = step(e, 2.5, 8)
    ids = (y // s).astype(int) * k + (x // s).astype(int); v = R.random(k * k)[ids]; big, fine = fbm(n, 1.8), fbm(n, .7, lo=20); cr = cracks(n, 30, 1.6) * (R.random(k * k)[ids] > .72)
    tx, ty = (R.random(k * k) - .5)[ids], (R.random(k * k) - .5)[ids]; h = body * (.7 + tx * .05 * (fx / s - .5) + ty * .05 * (fy / s - .5)) - cr * .2 + big * .02
    c = mix(flat(n, '4a4136') * (.6 + .6 * fine[..., None]), flat(n, 'd9d6c8') * (.86 + .14 * v[..., None]), body); grime = step(big * .7 + fine * .3 + (1 - step(e, 4, 26)) * .22, .55, 1)
    c = mix(c, flat(n, '3a2f1e'), grime * .7); c = mix(c, flat(n, '120e0a'), cr)
    save('tile', c, h, mix(.8, .13, body) + grime * .5 if False else .8 - .66 * body + grime * .5, bump=6)
def epoxy():
    n = 1024; big, mid = fbm(n, 1.9), fbm(n, 1.2); sc = step(fbm(n, .5, lo=6, ax=1, ay=.05), .9, 1) + step(fbm(n, .5, lo=6, ax=.05, ay=1), .92, 1)
    c = flat(n, 'e4e1da') * (.9 + .1 * mid[..., None]); c = mix(c, flat(n, '8f8672'), step(big, .6, 1) * .35); c = mix(c, flat(n, '7a7266'), np.clip(sc, 0, 1) * .35)
    save('epoxy', c, .5 + mid * .02 - sc * .03, .16 + .25 * step(big, .5, 1) + .25 * sc, bump=1.5)
def concrete():
    n = 1024; big, mid, fine, gr = fbm(n, 1.9), fbm(n, 1.2), fbm(n, .6, lo=30), fbm(n, .1, lo=90); cr = cracks(n, 14, 2.6, 70); pits = step(fbm(n, .8, lo=25), .8, .95)
    y, x = np.mgrid[0:n, 0:n]; e = np.minimum(np.minimum(x, n - x), np.minimum(y, n - y)); joint = 1 - step(e, 2, 6); wet = step(fbm(n, 1.8), .6, .72)
    c = flat(n, '77736c') * (.66 + .42 * mid[..., None]) * (.86 + .22 * gr[..., None]); c = mix(c, flat(n, '2a251e'), step(big, .55, 1) * .7); c = mix(c, flat(n, '0c0a08'), np.clip(cr + joint, 0, 1) * .9); c = mix(c, c * .5, wet)
    save('concrete', c, .6 + mid * .1 + fine * .09 * (1 - wet * .8) + gr * .05 * (1 - wet) - pits * .09 - cr * .25 - joint * .25, .92 - .8 * wet + .1 * fine * (1 - wet), bump=5)
def checker():
    n = 1024; k = 4; s = n / k; y, x = np.mgrid[0:n, 0:n]; t = ((x // s + y // s) % 2); fx, fy = x % s, y % s; e = np.minimum(np.minimum(fx, s - fx), np.minimum(fy, s - fy)); j = 1 - step(e, 1, 3.5)
    big, mid, fine = fbm(n, 1.9), fbm(n, 1.2), fbm(n, .6, lo=30); c = mix(flat(n, '191512'), flat(n, 'b9ae98'), t) * (.75 + .3 * mid[..., None]); wear = step(fbm(n, 1.4), .7, .85)
    c = mix(c, flat(n, '5b5045'), wear * .7); c = mix(c, flat(n, '17110b'), step(big, .5, 1) * .6); c = mix(c, flat(n, '0a0806'), j)
    save('checker', c, .6 + mid * .03 - wear * .04 - j * .2 + fine * .02, .3 + .4 * mid + .3 * wear, bump=4)
def rustpaint():
    n = 1024; big = fbm(n, 1.5); fine, gr = fbm(n, .8, lo=16), fbm(n, .2, lo=80); m = big * .72 + fine * .28; rust = step(m, .56, .585); edge = np.clip(blur(rust, 4) - rust, 0, 1) * 2; curl = np.clip(edge * step(fine, .4, .8), 0, 1)
    paint = np.ones((n, n, 3)) * .82 * (.86 + .16 * fbm(n, 1.3)[..., None]); ru = mix(flat(n, '5a2410'), flat(n, 'a4531c'), fine) * (.65 + .5 * gr[..., None]); ru = mix(ru, flat(n, '1c0d08'), step(fbm(n, 1.4), .6, 1) * .7)
    drip = step(blur(fbm(n, 1.2, ax=.1), 1), .66, 1) * (1 - rust); c = mix(paint, ru, rust); c = mix(c, flat(n, '6b3415'), drip * .5)
    save('rustpaint', c, .62 - rust * .2 + curl * .3 + rust * (fine * .22 + gr * .1), .38 + .55 * rust, .15 * rust, bump=6)
def metal():
    n = 512; br = fbm(n, .6, lo=4, ay=1, ax=.05); big, fine = fbm(n, 1.7), fbm(n, .5, lo=20); sc = step(fbm(n, .4, lo=5, ax=.06, ay=1), .93, 1); ru = step(fbm(n, 1.3), .72, .9)
    c = flat(n, 'a5a6a8') * (.68 + .3 * br[..., None]) * (.85 + .2 * big[..., None]); c = mix(c, mix(flat(n, '4a2412'), flat(n, '7c4320'), fine), ru * .8)
    save('metal', c, .5 + br * .05 - sc * .08 + ru * fine * .1, .34 + .22 * br + .45 * ru, 1 - ru * .8, bump=3)
def oilmetal():
    n = 512; blob = blur(step(fbm(n, 1.5), .4, .75), 3); fine = fbm(n, .7, lo=14); c = mix(flat(n, '3a3632'), flat(n, '0b0806'), blob) * (.7 + .5 * fine[..., None]); c = mix(c, flat(n, '2a1a08'), step(fbm(n, 1.4), .7, 1) * .6)
    save('oilmetal', c, blob * .35 + fine * .12 * (1 - blob), .5 - .44 * blob, .75 - .5 * blob, bump=5)
def wood():
    n = 1024; k = 6; s = n / k; y, x = np.mgrid[0:n, 0:n]; b = (x // s).astype(int); fx = x % s; e = np.minimum(fx, s - fx); j = 1 - step(e, 1.5, 5); off = R.random(k)[b]
    g = fbm(n, 1.0, lo=2, ax=.06, ay=1.0); g2 = fbm(n, .45, lo=10, ax=.03, ay=1); w = warp(np.sin((fx / s * 9 + off * 30 + g * 3.2) * 2 * np.pi) * .5 + .5, 10); v = R.random(k)[b]
    c = mix(flat(n, '4b3220'), flat(n, '8a6240'), np.clip(w * .45 + g * .5 + v * .25 - .1, 0, 1)) * (.72 + .36 * g2[..., None]); c = mix(c, flat(n, '120b06'), np.clip(j + step(fbm(n, 1.9), .55, 1) * .5, 0, 1)); sc = step(fbm(n, .7, lo=4), .86, 1); c = mix(c, flat(n, 'a18663'), sc * .35)
    save('wood', c, .6 + g2 * .14 + w * .06 - j * .4 - sc * .06, .62 + .28 * g2, bump=5)
def burlap():
    n = 512; k = 40; y, x = np.mgrid[0:n, 0:n] / n; jx, jy = (fbm(n, 1.3) - .5) * .012, (fbm(n, 1.3) - .5) * .012; u, v = (x + jx) * k, (y + jy) * k
    a, b = np.abs(np.sin(np.pi * u)), np.abs(np.sin(np.pi * v)); over = ((np.floor(u) + np.floor(v)) % 2); f = fbm(n, .4, lo=30); h = np.where(over, a ** .6 * (.6 + .4 * b), b ** .6 * (.6 + .4 * a)); h = h * .7 + f * .3
    c = mix(flat(n, '3d2c19'), flat(n, 'b3935f'), h) * (.8 + .3 * fbm(n, 1.4)[..., None]); c = mix(c, flat(n, '2a1d10'), step(fbm(n, 1.8), .6, 1) * .5); save('burlap', c, h, .95, bump=5)
def cloth():
    n = 512; k = 96; y, x = np.mgrid[0:n, 0:n] / n; h = np.abs(np.sin(np.pi * (x * k))) * .5 + np.abs(np.sin(np.pi * (y * k + np.floor(x * k) * .5))) * .5; f = fbm(n, .5, lo=20); st = step(fbm(n, 1.7), .55, 1)
    c = np.ones((n, n, 3)) * (.68 + .22 * h + .1 * f)[..., None]; c = mix(c, c * col('8a6c48'), st * .8); wr = fbm(n, 2.2, lo=2); save('cloth', c, h * .16 + f * .08 + wr * .75, .9, bump=5)
def plush():
    n = 512; f1, f2 = fbm(n, .25, lo=26, hi=150), fbm(n, 1.1, lo=5); h = f1 * .7 + f2 * .3; c = np.ones((n, n, 3)) * (.45 + .55 * h)[..., None]; c = mix(c, c * col('5a4634'), step(fbm(n, 1.7), .58, 1) * .7); save('plush', c, h, .97, bump=5)
def card():
    n = 512; y, x = np.mgrid[0:n, 0:n] / n; f = fbm(n, .5, lo=16); cor = np.sin(y * 2 * np.pi * 42) * .5 + .5; big = fbm(n, 1.8); c = flat(n, 'a27c50') * (.8 + .18 * f[..., None] + .05 * cor[..., None]); c = mix(c, flat(n, '4b341e'), step(big, .55, 1) * .55); save('card', c, cor * .08 + f * .1 + big * .3, .92, bump=3)
def leather():
    n = 512; d, e, _ = cells(n, 900); e = warp(e, 5); big = fbm(n, 1.8); cr = step(fbm(n, 1.0, lo=4), .74, .95); h = step(e, 0, 7) * .5 + big * .5 - cr * .15; c = flat(n, '5c351d') * (.6 + .5 * h[..., None]); c = mix(c, flat(n, 'a07247'), cr * .5); c = mix(c, flat(n, '160c06'), step(big, .6, 1) * .4); save('leather', c, h, .5 + .3 * cr, bump=5)
def porcelain():
    n = 512; cr = cracks(n, 38, 1.5, 30); fine = cracks(n, 160, .9, 16); big = fbm(n, 1.8); c = flat(n, 'e6d8c8') * (.93 + .08 * big[..., None]); c = mix(c, flat(n, '9b7d63'), step(big, .5, 1) * .35); c = mix(c, flat(n, '1d0f0b'), np.clip(cr * .95 + fine * .5, 0, 1)); save('porcelain', c, .6 - cr * .3 - fine * .1, .2 + .3 * step(big, .5, 1), bump=4)
def corrugated():
    n = 512; x = np.mgrid[0:n, 0:n][1] / n; w = np.sin(x * 2 * np.pi * 10); h = np.clip(w * 1.4, -1, 1) * .5 + .5; big, fine = fbm(n, 1.6), fbm(n, .6, lo=16); ru = step(big * .8 + fine * .2, .6, .78); c = flat(n, '8e9090') * (.7 + .3 * fine[..., None]); c = mix(c, mix(flat(n, '3d1d0e'), flat(n, '804220'), fine), ru); save('corrugated', c, h, .5 + .4 * ru, .7 * (1 - ru), bump=9, ao=.5)
def slime():
    n = 512; d, e, _ = cells(n, 60); b = np.exp(-(d / 26) ** 2); h = blur(warp(b, 24), 2) * .7 + fbm(n, 1.9) * .6; c = np.ones((n, n, 3)) * (.7 + .3 * h)[..., None]; save('slime', c, h, .06, bump=7, ao=.3)
def fur():
    # R = strand length, G = clump shade
    n = 512; d, _, i = cells(n, 7000); v = R.random(7000)[i]; r = np.clip(1 - d / 4.6, 0, 1) ** .8 * (.35 + .65 * v); clump = fbm(n, 1.0, lo=6)
    a = np.stack([norm(r, 0, 99.5), clump, np.zeros((n, n))], -1); Image.fromarray((a * 255).astype('uint8')).save(os.path.join(OUT, 'fur.webp'), quality=92, method=6); print('fur')
ALL = dict(brick=brick, plaster=plaster, tile=tile, epoxy=epoxy, concrete=concrete, checker=checker, rustpaint=rustpaint, metal=metal, oilmetal=oilmetal, wood=wood, burlap=burlap, cloth=cloth, plush=plush, card=card, leather=leather, porcelain=porcelain, corrugated=corrugated, slime=slime, fur=fur)
for k in (sys.argv[1:] or ALL): R = np.random.default_rng(sum(map(ord, k)) * 13); ALL[k]()
