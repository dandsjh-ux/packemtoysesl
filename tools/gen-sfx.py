# Synthesises every sound effect and both tunes (no samples, no licences). Usage: python tools/gen-sfx.py [names]
import sys, os, subprocess
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve, sawtooth, square

SR = 32000; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio', 'sfx'); os.makedirs(OUT, exist_ok=True)
R = np.random.default_rng(5)
T = lambda d: np.arange(int(d * SR)) / SR
noise = lambda d: R.standard_normal(int(d * SR))
def filt(x, lo=None, hi=None, o=2):
    if lo and hi: s = butter(o, [lo, hi], 'band', fs=SR, output='sos')
    elif lo: s = butter(o, lo, 'high', fs=SR, output='sos')
    else: s = butter(o, hi, 'low', fs=SR, output='sos')
    return sosfilt(s, x)
def env(d, a=.005, k=6.): t = T(d); return np.minimum(t / a, 1) * np.exp(-t * k)
def place(parts, d):
    y = np.zeros(int(d * SR))
    for at, x in parts:
        i = int(at * SR); n = min(len(x), len(y) - i)
        if n > 0: y[i:i + n] += x[:n]
    return y
def verb(x, secs=1.6, wet=.35, hi=3500, pad=True):
    ir = filt(noise(secs) * np.exp(-T(secs) * 5.5 / secs), None, hi); ir /= np.sqrt((ir ** 2).sum()); w = fftconvolve(x, ir)
    y = np.concatenate([x, np.zeros(len(w) - len(x))]) + w * wet; return y if pad else y[:len(x)]
def sweep(f0, f1, d, curve=1.): t = np.linspace(0, 1, int(d * SR)); f = f0 + (f1 - f0) * t ** curve; return 2 * np.pi * np.cumsum(f) / SR
def modes(fs, d, k, a=None):
    """struck metal: a set of ringing partials"""
    t = T(d); y = np.zeros(len(t))
    for i, f in enumerate(fs): y += (a[i] if a else 1 / (1 + i * .5)) * np.sin(2 * np.pi * f * t + i) * np.exp(-t * k * (1 + i * .35))
    return y
def loopable(x, f=.5): n = int(f * SR); w = np.linspace(0, 1, n); y = x[:-n].copy(); y[:n] = y[:n] * np.sqrt(w) + x[-n:] * np.sqrt(1 - w); return y
def drive(x, g=3): return np.tanh(x * g)
def write(name, x, peak=.85, br='64k'):
    x = x / (np.abs(x).max() + 1e-9) * peak; p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', br, os.path.join(OUT, name + '.mp3')], stdin=subprocess.PIPE)
    p.communicate(x.astype('float32').tobytes()); return name

NOTE = {n: i for i, n in enumerate(['C', 'c', 'D', 'd', 'E', 'F', 'f', 'G', 'g', 'A', 'a', 'B'])}
hz = lambda s: 440 * 2 ** ((NOTE[s[0]] + 12 * (int(s[1]) + 1) - 69) / 12)

def amb():
    d = 26; t = T(d); y = filt(noise(d), None, 90, 2) * 5 + filt(noise(d), 180, 420) * .25 * (.6 + .4 * np.sin(2 * np.pi * t / 13))
    for f, a in ((41, .5), (43.6, .45), (61.7, .25)): y += a * np.sin(2 * np.pi * f * t) * (.6 + .4 * np.sin(2 * np.pi * t / 26 * (f % 5 // 1 + 1)))
    g = []
    for at, f in ((4, 190), (11, 143), (18.5, 231)):
        dd = 3.2; vib = np.cumsum(f * (1 + .05 * np.sin(2 * np.pi * .7 * T(dd)) + .012 * filt(noise(dd), None, 12) * 6)) / SR; g.append((at, filt(sawtooth(2 * np.pi * vib), 200, 900) * np.sin(np.pi * T(dd) / dd) ** 2 * .22))
    return loopable(verb(y + place(g, d), 3, .5, 1500, False), 2)
def hum(): t = T(6); return loopable(sum(a * np.sin(2 * np.pi * f * t) for f, a in ((100, 1), (200, .6), (300, .35), (400, .2), (1200, .04))) + filt(noise(6), 2000, 6000) * .05, .5)
def show():
    # cheerful fairground organ, 132 bpm, 16 bars of 3/4
    b = 60 / 176; mel = 'G4 1 C5 1 E5 1|G5 2 E5 1|F5 1 E5 1 D5 1|C5 2 G4 1|A4 1 C5 1 F5 1|A5 2 F5 1|E5 1 D5 1 C5 1|D5 3|G4 1 C5 1 E5 1|G5 2 E5 1|A5 1 G5 1 F5 1|E5 2 C5 1|F5 1 E5 1 D5 1|G5 1 F5 1 D5 1|E5 1 D5 1 B4 1|C5 3'
    ch = ['C', 'C', 'G', 'C', 'F', 'F', 'C', 'G', 'C', 'C', 'F', 'C', 'F', 'G', 'G', 'C']; tri = {'C': ('C3', 'E4', 'G4'), 'F': ('F2', 'F4', 'A4'), 'G': ('G2', 'D4', 'G4')}
    def pipe(f, d, v=1.): t = T(d); vi = 1 + .004 * np.sin(2 * np.pi * 6 * t); p = 2 * np.pi * f * np.cumsum(vi) / SR; e = np.minimum(t / .015, 1) * np.minimum((d - t) / .05, 1); return v * e * (np.sin(p) + .45 * np.sin(2 * p) + .22 * np.sin(3 * p) + .2 * np.sin(4 * p) + .08 * filt(noise(d), f, f * 2) )
    bell = lambda f: modes([f * 2, f * 5.4, f * 8.9], .9, 5, [1, .3, .15]); P = []
    for i, bar in enumerate(mel.split('|')):
        at = i * 3 * b; w = bar.split()
        for j in range(0, len(w), 2):
            L = int(w[j + 1]) * b; f = hz(w[j]); P += [(at, pipe(f, L * .94, .7)), (at, bell(f) * .22)]; at += L
        c = tri[ch[i]]; P += [(i * 3 * b, pipe(hz(c[0]), b * .8, .75))]
        for q in (1, 2): P += [((i * 3 + q) * b, pipe(hz(n), b * .4, .3)) for n in c[1:]] + [((i * 3 + q) * b, filt(noise(.08), 5000) * env(.08, .001, 50) * .25)]
        P += [(i * 3 * b, np.sin(sweep(130, 45, .16)) * env(.16, .002, 18) * 1.3)]
    return verb(place(P, 48 * b), .7, .16, 5000, False)
def musicbox():
    # slow, slightly out-of-tune music box
    b = .62; seq = 'A5 E5 C6 B5 G5 E5 F5 D5 A5 G5 E5 C5 D5 E5 F5 E5 B4 C5 A4 A4'.split(); P = []
    for i, n in enumerate(seq):
        f = hz(n) * (1 + R.uniform(-.006, .006)); P.append((i * b + R.uniform(0, .05), modes([f, f * 2.76, f * 5.4, f * 8.93], 2.4, 2.4, [1, .35, .14, .05]) * env(2.4, .001, .4) + place([(0, filt(noise(.01), 3000) * .2)], 2.4)))
        if i % 4 == 0: P.append((i * b, modes([f / 2, f / 2 * 2.76], 2.6, 1.6, [.5, .1])))
    return verb(place(P, len(seq) * b + 2.5), 2, .35, 4000, False)
def stinger(k):
    d = 2.2; t = T(d); e = np.minimum(t / .004, 1) * np.exp(-t * 1.9); base = [311, 277, 370][k]; y = np.zeros(len(t))
    for m in (1, 1.06, 1.414, 1.5, 2.12, 2.83): y += sawtooth(2 * np.pi * np.cumsum(base * m * (1 + .03 * np.sin(2 * np.pi * (7 + m) * t) + .18 * np.exp(-t * 14))) / SR)
    y = filt(y, 250, 7000) * e * .4; y += filt(noise(d), 1200, 9000) * np.exp(-t * 7) * .9; y += drive(np.sin(sweep(120, 32, d, .3)) * np.exp(-t * 3), 3) * 1.4
    scr = np.sin(sweep(1500 + k * 400, 700, d) + 6 * np.sin(2 * np.pi * 87 * t)) * np.exp(-t * 3.4) * .7; return verb(drive(y + scr, 1.6), 1.8, .3, 5000)
def cymbals():
    fs = [317, 523, 811, 1187, 1733, 2411, 3203, 4177, 5381, 6673]; P = []
    for i in range(9): P.append((i * .19 + R.uniform(0, .02), (modes(fs, .7, 5, [.5, .6, .8, .9, 1, 1, .9, .8, .6, .5]) * .3 + filt(noise(.7), 3000, 14000) * env(.7, .001, 9)) * R.uniform(.7, 1)))
    return verb(place(P, 2.4), 1, .25, 7000)
def servo():
    d = 1.1; f = np.interp(T(d), [0, .15, .8, 1.1], [120, 420, 470, 160]); p = 2 * np.pi * np.cumsum(f) / SR; return filt(square(p, .3) * .5 + sawtooth(p * 2.01) * .3 + filt(noise(d), 900, 3000) * .25, 250, 5000) * np.minimum(T(d) / .04, 1) * np.minimum((d - T(d)) / .12, 1)
def powerdown():
    d = 2.8; t = T(d); p = sweep(420, 18, d, .55); y = filt(square(p, .3) * .5 + sawtooth(p * 1.5) * .4, 60, 3000) * (1 - t / d) ** .7; cl = [(x, modes([900 * R.uniform(.7, 1.4), 2300, 3900], .14, 40) * .5) for x in np.cumsum(np.linspace(.08, .42, 10)) if x < d]; return verb(y + place(cl, d), 1.4, .25)
def spark():
    d = .9; P = [(R.uniform(0, .6) ** 1.4, filt(noise(.05), 2500, 14000) * env(.05, .0005, 90) * R.uniform(.3, 1)) for _ in range(26)]; return place(P, d) + filt(square(2 * np.pi * 100 * T(d)) * noise(d), 1200, 8000) * np.exp(-T(d) * 6) * .4
def breaker(): return verb(place([(0, modes([88, 143, 390, 777, 1310], .6, 11) + filt(noise(.6), 300, 5000) * env(.6, .001, 38)), (.16, modes([64, 110, 512], .8, 8) * 1.2), (.2, drive(sum(np.sin(2 * np.pi * f * T(1.3)) / i for i, f in enumerate((100, 200, 300, 500), 1)) * np.exp(-T(1.3) * 2.6)) * .5)], 1.6), 1.8, .35)
def flicker():
    P = [(at, drive(square(2 * np.pi * 100 * T(L)) + noise(L) * .6, 1) * .5 * np.minimum((L - T(L)) / .01, 1)) for at, L in ((0, .07), (.35, .12), (.75, .05), (1.15, .2), (1.7, .07), (2.1, .3))]; tk = [(at, modes([2900, 4700, 7100], .12, 40) * .5) for at in (0, .35, .75, 1.15, 1.7, 2.1, 2.38)]; return filt(place(P + tk, 2.7), 150, 7000)
def lightsoff(): return verb(place([(0, drive(np.sin(sweep(95, 26, 1.3, .4)) * np.exp(-T(1.3) * 3.4), 3) * 1.3 + filt(noise(1.3), 200, 2600) * env(1.3, .001, 24)), (.02, modes([61, 97, 233, 419], 1.2, 5) * .6)], 1.5), 3.2, .7, 1800)
def step(k): return place([(0, filt(noise(.16), 90, 700 + k * 120) * env(.16, .004, 34)), (.05 + k * .006, filt(noise(.12), 1200, 5200) * env(.12, .008, 46) * .22), (0, np.sin(sweep(105, 52, .1)) * env(.1, .002, 30) * .8)], .24)
def door():
    d = 2.6; t = T(d); f = 95 + 60 * np.sin(2 * np.pi * .42 * t) + 22 * filt(noise(d), None, 5) * 8; st = (sawtooth(2 * np.pi * np.cumsum(np.clip(f, 40, 400)) / SR)); cr = filt(st * (.5 + .5 * np.sign(np.sin(2 * np.pi * np.cumsum(np.clip(f, 40, 300) * .23) / SR))), 350, 2600) * np.sin(np.pi * t / d) ** .7
    return verb(place([(0, modes([140, 377, 911, 1460], .5, 14) * .9), (.15, cr * .5 + filt(noise(d), 60, 260) * np.sin(np.pi * t / d) * .5)], d + .2), 1.8, .35)
def slam(): return verb(place([(0, drive(modes([47, 71, 118, 207, 341, 689], 1.4, 5.5) + filt(noise(1.4), 80, 2500) * env(1.4, .001, 20) * 1.6, 1.4)), (.11, modes([530, 1240, 2210], .3, 18) * .25)], 1.5), 2.8, .6, 2200)
def beep(f, d=.09): return np.sign(np.sin(2 * np.pi * f * T(d))) * .3 * np.minimum((d - T(d)) / .01, 1) + np.sin(2 * np.pi * f * T(d)) * .5 * np.minimum((d - T(d)) / .01, 1)
def keyok(): return verb(place([(i * .11, modes([f, f * 2.01, f * 3], .7, 6)) for i, f in enumerate((523, 659, 784, 1047))] + [(.55, modes([120, 260, 700], .5, 12) * 1.2)], 1.3), .9, .2)
def keybad(): return filt(place([(0, square(2 * np.pi * 98 * T(.26)) + square(2 * np.pi * 104 * T(.26))), (.32, square(2 * np.pi * 82 * T(.5)) + square(2 * np.pi * 87 * T(.5)))], .85), 80, 2600)
def ring():
    P = []
    for at in (0, .5): t = T(.4); P.append((at, (square(2 * np.pi * 740 * t) * (np.sin(2 * np.pi * 22 * t) > 0) + square(2 * np.pi * 932 * t) * (np.sin(2 * np.pi * 22 * t) <= 0)) * np.minimum((.4 - t) / .02, 1)))
    return np.concatenate([filt(place(P, 1), 500, 4200), np.zeros(int(1.2 * SR))])
def rip(): d = .8; t = T(d); return filt(noise(d) * (.35 + .65 * (R.random(int(d * SR) // 160 + 1).repeat(160)[:int(d * SR)] > .4)), 900, 8500) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** .5
def cloth(): d = 1.1; t = T(d); return filt(noise(d), 250, 2600) * np.sin(np.pi * t / d) ** 2 * (.6 + .4 * np.sin(2 * np.pi * 5 * t))
def creak():
    d = 1.2; t = T(d); f = np.interp(t, [0, .5, 1.2], [210, 330, 180]) * (1 + .1 * filt(noise(d), None, 9) * 8); y = filt(sawtooth(2 * np.pi * np.cumsum(f) / SR) * (sawtooth(2 * np.pi * np.cumsum(f * .11) / SR) > .1), 400, 3800) * np.sin(np.pi * t / d); return verb(place([(0, y), (1.05, modes([190, 420], .15, 30) * .8)], 1.25), .8, .2)
def zipp(): d = .75; t = T(d); r = sweep(60, 190, d); return filt((sawtooth(r) > .3) * noise(d) + (sawtooth(r) > .7) * .6, 1200, 9000) * np.minimum(t / .03, 1) * np.minimum((d - t) / .04, 1)
def winch(): return verb(place([(i * .13, modes([410 * R.uniform(.95, 1.05), 1120, 2650], .12, 38) + filt(noise(.12), 700, 5000) * env(.12, .001, 60) * .6) for i in range(15)] + [(0, filt(sawtooth(2 * np.pi * 33 * T(2)), 100, 700) * .25)], 2.1), 1, .25)
def heart(): one = np.sin(sweep(72, 40, .2)) * env(.2, .008, 16); return filt(place([(0, one), (.24, one * .72)], .95), None, 200)
def chain(): return verb(place([(x, modes([R.uniform(900, 2600), R.uniform(2800, 5200), R.uniform(5200, 8000)], .2, 26) * R.uniform(.3, 1)) for x in np.sort(R.uniform(0, 1.3, 30))], 1.6), 1, .25, 6000)
def scurry(): return verb(place([(i * .085 + R.uniform(0, .02), (filt(noise(.05), 700, 4800) * env(.05, .001, 90) + modes([610, 1500], .05, 70) * .5) * R.uniform(.5, 1)) for i in range(17)], 1.6), 1.2, .3)
def drip(): p = np.sin(sweep(900, 2100, .07, 2)) * env(.07, .002, 30); return verb(place([(0, p), (.09, p * .3)], .3), 2.2, .8, 5000)
def boing(): d = 1.3; t = T(d); y = np.sin(2 * np.pi * np.cumsum(230 + 170 * np.sin(2 * np.pi * (11 - 5 * t / d) * t) * np.exp(-t * 2.2)) / SR) * np.exp(-t * 2.6); return verb(place([(0, filt(noise(.2), 300, 6000) * env(.2, .001, 30) * 1.4), (0, drive(y, 2))], d), .9, .2)
def crank(): # the tune winds up note by note, then stops
    s = [('G4', 1), ('C5', 1), ('C5', 1), ('D5', 1), ('E5', 2), ('C5', 1), ('G4', 1), ('A4', 1), ('B4', 2)]; at = 0; P = []
    for n, l in s: P.append((at, modes([hz(n) * 2, hz(n) * 5.5, hz(n) * 9], .8, 5, [1, .35, .12]))); at += l * .24
    return verb(place(P, at + .4), .8, .2)
def machine():
    d = 6; t = T(d); y = filt(sawtooth(2 * np.pi * 37 * t) * .5 + noise(d) * .5, 50, 420); P = [(i * .375, modes([150, 340, 880, 1700], .3, 16) * (.8 if i % 2 else .5)) for i in range(16)]; sq = [(1.1 + i * 1.5, np.sin(sweep(900, 1250, .4)) * np.sin(np.pi * T(.4) / .4) * .12) for i in range(3)]; return y + place(P + sq, d)
def growl(): d = 1.7; t = T(d); f = 62 + 16 * np.sin(2 * np.pi * 1.1 * t); y = drive(sawtooth(2 * np.pi * np.cumsum(f) / SR) * (1 + .8 * np.sin(2 * np.pi * 27 * t)) + noise(d) * .3, 2.5); return verb(filt(y, 80, 1500) * np.sin(np.pi * t / d) ** .6, 1.4, .3)
def screech(): d = 1.3; t = T(d); f = np.interp(t, [0, .1, .7, 1.3], [700, 2300, 1900, 600]); p = 2 * np.pi * np.cumsum(f * (1 + .05 * np.sin(2 * np.pi * 41 * t))) / SR; return verb(drive(np.sin(p + 3 * np.sin(p * .503)) + sawtooth(p * 1.49) * .4 + noise(d) * .15, 2) * np.minimum(t / .01, 1) * (1 - t / d) ** .6, 1.4, .3, 6000)
def heavy(): return verb(place([(0, drive(np.sin(sweep(80, 34, .5, .5)) * env(.5, .003, 8), 2)), (0, filt(noise(.4), 60, 900) * env(.4, .003, 14))], .6), 2.2, .5, 1200)
def bang(): return verb(place([(i, (modes([83, 121, 262, 540], .7, 9) + filt(noise(.7), 90, 1500) * env(.7, .001, 24))) for i in (0, .42, .84)], 1.6), 2.4, .5, 1600)
def whoosh(): d = .8; t = T(d); return filt(noise(d), 250, 1800) * np.sin(np.pi * t / d) ** 3
def click(): return modes([1700, 3400], .05, 90) + place([(0, filt(noise(.02), 2000))], .05)
# touch sounds
def rub(lo, hi, rate, d=1.5, grain=0.): t = T(d); g = 1 - grain + grain * (R.random(int(d * SR) // 90 + 1).repeat(90)[:int(d * SR)] > .62); return filt(noise(d) * g, lo, hi) * (np.abs(np.sin(np.pi * rate * t)) ** .7) * np.minimum((d - t) / .2, 1)
def squelch(): d = 1.4; P = [(at, filt(np.sin(sweep(R.uniform(140, 260), R.uniform(420, 900), .22, 2)) * noise(.22) * 1.2 + np.sin(sweep(180, 520, .22)) * .5, 120, 2400) * np.sin(np.pi * T(.22) / .22)) for at in (0, .28, .5, .85, 1.05)]; return place(P, d)
def sizzle(): d = 1.1; return filt(noise(d) * (R.random(int(d * SR) // 40 + 1).repeat(40)[:int(d * SR)] > .5), 3000, 12000) * np.exp(-T(d) * 3)
def crinkle(): return place([(x, filt(noise(.04), R.uniform(1500, 4000), 13000) * env(.04, .0005, 110) * R.uniform(.2, 1)) for x in np.sort(R.uniform(0, 1.3, 75))], 1.4)
def squeak(): return place([(at, np.sin(sweep(f, f * 1.5, .2) + np.sin(sweep(f / 2, f / 1.6, .2))) * np.sin(np.pi * T(.2) / .2)) for at, f in ((0, 720), (.3, 890), (.72, 640), (1.0, 980))], 1.3)
def popp(): return place([(at, np.sin(sweep(500, 160, .05)) * env(.05, .001, 50) + filt(noise(.05), 1000, 9000) * env(.05, .0005, 90)) for at in (.15, .5, .62, 1.0)], 1.2)
def thud(): return place([(at, np.sin(sweep(150, 62, .16)) * env(.16, .004, 20) + filt(noise(.16), 90, 600) * env(.16, .004, 22)) for at in (0, .4, .8)], 1.1)
def clink(): return place([(at, modes([1900, 4300, 7200], .5, 9)) for at in (0, .33, .7)], 1.3)

ALL = dict(amb=amb, hum=hum, show=show, musicbox=musicbox, sting1=lambda: stinger(0), sting2=lambda: stinger(1), sting3=lambda: stinger(2), cymbals=cymbals, servo=servo, powerdown=powerdown, spark=spark, breaker=breaker, flicker=flicker, lightsoff=lightsoff,
    step1=lambda: step(0), step2=lambda: step(1), step3=lambda: step(2), step4=lambda: step(3), door=door, slam=slam, key=lambda: beep(880, .06), keyok=keyok, keybad=keybad, ring=ring, rip=rip, cloth=cloth, creak=creak, zip=zipp, winch=winch, heart=heart, chain=chain, scurry=scurry,
    drip=drip, boing=boing, crank=crank, machine=machine, growl=growl, screech=screech, heavy=heavy, bang=bang, whoosh=whoosh, click=click, t_scrape=lambda: rub(900, 6500, 2, grain=.8), t_soft=lambda: rub(200, 1300, 1.4), t_grain=lambda: rub(2500, 11000, 2.6, grain=.9), t_brush=lambda: rub(1500, 8000, 3.4, grain=.45),
    t_squelch=squelch, t_sizzle=sizzle, t_crinkle=crinkle, t_squeak=squeak, t_pop=popp, t_thud=thud, t_clink=clink)
QUIET = dict(amb=.6, hum=.4, heart=.9, step1=.6, step2=.6, step3=.6, step4=.6)
if __name__ == '__main__':
    names = sys.argv[1:] or list(ALL); made = [(k, ALL[k]()) for k in names]
    with ThreadPoolExecutor(8) as ex: done = list(ex.map(lambda a: write(a[0], a[1], QUIET.get(a[0], .85), '80k' if a[0] in ('show', 'amb') else '64k'), made))
    print(len(done), 'sounds;', {k: round(len(x) / SR, 1) for k, x in made})
