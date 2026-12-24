"""Soundtrack for the reel: an original cumbia cut to picture, plus kitchen sound and motion-graphics foley.

- Everything is synthesised (numpy/scipy, no samples). 4/4 at recipe.json's bpm; the music runs on a bar grid and
  scenes start on bars or half bars, so every cut lands on a beat. The groove opens up at "3 horas después" (the drop).
- Kitchen sound comes from the clips (clips/<name>.wav, written by prep_clips.sh). A shot without usable sound
  ("audio": false, or no wav) falls back to the scene's synthesised "sfx".
- Stems are balanced by measured loudness, then mastered to -14 LUFS with peaks under -1 dBFS.
Writes soundtrack.wav (full mix) and soundtrack_sin_musica.wav (kitchen sound and effects only).
"""
import json
import os
import wave

import numpy as np
import pyloudnorm as pyln
from scipy import signal

import instruments as I

CFG = json.load(open('recipe.json', encoding='utf-8'))
SR = I.SR
BAR = 240 / CFG['bpm']
BEAT, E8 = BAR / 4, BAR / 8
SCENES = CFG['scenes']
START = np.concatenate([[0], np.cumsum([s.get('bars', 1) for s in SCENES])]) * BAR
DUR = float(START[-1])
NB = int(round(DUR / BAR))
N = int(SR * DUR)
rng = np.random.default_rng(8)
tt, filt, note = I.tt, I.filt, I.note
meter = pyln.Meter(SR)


class Bus:
    def __init__(self):
        self.x = np.zeros((N + SR * 3, 2)); self.send = np.zeros((N + SR * 3, 2))

    def add(self, sig, start, gain=1.0, pan=0.0, send=0.0):
        i = int(round(start * SR))
        if i < 0:
            sig = sig[-i:]; i = 0
        if i >= len(self.x) or len(sig) == 0:
            return
        n = min(len(sig), len(self.x) - i)
        if sig.ndim == 1:
            g = np.array([np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)]) * np.sqrt(2) * gain
            st = sig[:n, None] * g
        else:
            st = sig[:n] * gain
        self.x[i:i + n] += st
        if send:
            self.send[i:i + n] += st * send

    def out(self, room=0.05, size=1.4):
        ir_t = tt(size)
        ir = [filt(rng.standard_normal(len(ir_t)) * np.exp(-ir_t * 4.2 / size), 'band', [220, 5200]) for _ in range(2)]
        wet = np.stack([signal.fftconvolve(self.send[:, k], ir[k])[:len(self.send)] for k in range(2)], 1)
        return (self.x + wet * room)[:N]


# ───────── instruments ─────────
def marimba(f, dur=0.9, vel=1.0):
    t = tt(dur)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * (3.2 + f / 260))
    x += 0.32 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 17) + 0.10 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t * 38)
    k = filt(rng.standard_normal(len(t)), 'band', [700, 3200]) * np.exp(-t * 150) * 0.16
    env = np.minimum(1, t / 0.002) * np.minimum(1, (dur - t) / 0.04).clip(0)
    return (x + k) * env * vel


def guacharaca(dur, vel):                                 # scraped gourd: noise chopped by the ridges
    t = tt(dur)
    teeth = 0.45 + 0.55 * signal.sawtooth(2 * np.pi * (70 + 60 * t / dur) * t, 0.2)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.5
    return filt(rng.standard_normal(len(t)), 'band', [3200, 9500]) * teeth * env * vel


def drum(f0, f1, decay, vel, click=0.2, dur=0.45):
    t = tt(dur); f = f1 + (f0 - f1) * np.exp(-t * 45)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * decay)
    c = filt(rng.standard_normal(len(t)), 'band', [900, 4200]) * np.exp(-t * 160) * click
    return np.tanh((x + c) * 1.4) * vel


def bass(f, dur, vel=1.0):                                # some harmonics so phone speakers carry it
    t = tt(dur)
    x = np.sin(2 * np.pi * f * t) + 0.42 * np.sin(4 * np.pi * f * t) * np.exp(-t * 3) + 0.2 * np.sin(6 * np.pi * f * t) * np.exp(-t * 6)
    env = np.minimum(1, t / 0.006) * np.exp(-t * 1.6) * np.minimum(1, (dur - t) / 0.05).clip(0)
    return np.tanh(x * 0.9) * env * vel


def stab(notes, dur=0.17):                                # off-beat chord, like an accordion's left hand
    t = tt(dur); x = np.zeros(len(t))
    for m in notes:
        for d in (-0.0025, 0.0025):
            x += signal.sawtooth(2 * np.pi * note(m) * (1 + d) * t + rng.random() * 6.28, 0.5)
    env = np.minimum(1, t / 0.012) * np.minimum(1, (dur - t) / 0.06).clip(0)
    return filt(x / len(notes) / 2, 'band', [240, 2600]) * env


# ───────── harmony, melody and form ─────────
CH = {'Am': ([57, 60, 64], 45, 40), 'Dm': ([57, 62, 65], 50, 45), 'E7': ([56, 62, 64], 40, 47), 'F': ([57, 60, 65], 41, 48), 'C': ([55, 60, 64], 48, 43)}
A = {'Am1': [(69, 0, 2), (72, 2, 1), (76, 3, 2), (74, 5, 1), (72, 6, 2)], 'Dm': [(74, 0, 2), (77, 2, 1), (76, 3, 2), (74, 5, 1), (69, 6, 2)],
     'E7': [(71, 0, 2), (74, 2, 1), (72, 3, 2), (71, 5, 1), (68, 6, 2)], 'Am2': [(69, 0, 2), (72, 2, 1), (71, 3, 1), (69, 4, 4)]}
B = {'F': [(69, 0, 1), (72, 1, 1), (77, 2, 1), (76, 3, 2), (72, 5, 1), (69, 6, 2)], 'C': [(67, 0, 1), (72, 1, 1), (76, 2, 1), (74, 3, 2), (72, 5, 1), (67, 6, 2)],
     'E7': [(68, 0, 1), (71, 1, 1), (74, 2, 1), (76, 3, 2), (74, 5, 1), (71, 6, 2)], 'Am': [(72, 0, 1), (71, 1, 1), (69, 2, 3), (64, 5, 1), (69, 6, 2)]}
#        chord  melody     groove     (27 bars; comments: scene that starts there)
FORM = [('Am', None, 'intro'),                                                                     # portada
        ('Am', None, 'light'), ('E7', None, 'light'),                                              # ingredientes
        ('Am', A['Am1'], 'full'), ('Dm', A['Dm'], 'full'), ('E7', A['E7'], 'full'), ('Am', A['Am2'], 'full'),      # 1 sazonar · 2 sellar
        ('F', B['F'], 'full'), ('C', B['C'], 'full'), ('Am', B['Am'], 'full'),                     # 3 sofrito · 4 cerveza
        ('Dm', None, 'break'), ('E7', None, 'break'),                                              # 5 braseado lento
        ('Am', A['Am1'], 'drop'), ('Dm', A['Dm'], 'drop'), ('E7', A['E7'], 'drop'), ('Am', A['Am2'], 'drop'),      # 3 horas después · 6 salsa
        ('F', B['F'], 'drop'), ('C', B['C'], 'drop'), ('E7', B['E7'], 'drop'),                     # 7 mantequilla · 8 glasear
        ('Am', None, 'light'), ('Dm', None, 'light'), ('E7', None, 'full'), ('Am', B['Am'], 'full'),               # puré · montaje
        ('F', None, 'light'), ('E7', None, 'light'),                                               # secretos
        ('Am', A['Am2'], 'end'), ('Am', None, 'ring')]                                             # cierre
assert len(FORM) == NB, f'form has {len(FORM)} bars, the video {NB}'

DR, BS, CP, LD, PD, FX, KT = (Bus() for _ in range(7))
for b, (ch, mel, g) in enumerate(FORM):
    t0 = b * BAR
    chord, root, fifth = CH[ch]
    perc = {'intro': 0, 'light': .75, 'full': 1, 'break': .45, 'drop': 1.1, 'end': .9, 'ring': 0}[g]
    if perc:
        for q in range(4):                                # guacharaca: long–short–short on every beat
            for pos, d, v in ((0, .125, .9), (.5, .06, .5), (.75, .06, .62)):
                DR.add(guacharaca(d, v * perc), t0 + (q + pos) * BEAT + rng.normal(0, .0015), 0.34, pan=-.32)
    if g in ('full', 'drop', 'light', 'end'):
        for q in range(4):                                # llamador: always on the off-beat
            DR.add(drum(420, 330, 21, .8 if q % 2 else .7, .3, .25), t0 + (q + .5) * BEAT, 0.42 * perc, pan=.28)
    if g in ('full', 'drop', 'end'):
        for pos, v in ((0, 1.0), (4, .72), (7, .5)):      # tambora
            DR.add(drum(170, 74, 9, v, .12), t0 + pos * E8, 0.9)
        for pos in ((2, 5) if b % 2 else (3, 6)):         # rim on the shell
            DR.add(I.tek(.5, .9), t0 + pos * E8, 0.3, pan=.1)
    if g == 'light':
        DR.add(drum(150, 74, 10, .8, .1), t0, 0.7)
    nxt = FORM[b + 1][2] if b + 1 < NB else None
    if (g in ('full', 'drop') and b % 4 == 2) or nxt in ('drop', 'end') and g != 'drop':    # alegre roll into the next phrase
        for k in range(4):
            DR.add(drum(560 - 40 * k, 400 - 30 * k, 24, .45 + .12 * k, .4, .2), t0 + (6 + k / 2) * E8, 0.42, pan=.3 - .2 * k)
    if g in ('light', 'full', 'drop', 'end'):             # bass: root … fifth, root
        for pos, m, d in ((0, root, 1.45), (2, fifth, .9), (3, root, .9)):
            BS.add(bass(note(m), d * BEAT), t0 + pos * BEAT, 0.5)
    elif g == 'break':
        BS.add(bass(note(root), 3.6 * BEAT, .9), t0, 0.5)
    if g in ('light', 'full', 'drop', 'end'):
        for q in range(4):
            CP.add(stab(chord), t0 + (q + .5) * BEAT, 0.5 if g != 'light' else .42, pan=.18, send=.25)
    if g != 'ring':
        PD.add(I.pad([note(m) for m in [root] + chord], BAR + .5, cutoff=1500 if g == 'break' else 900), t0 - .2, 1.4 if g in ('break', 'intro') else .8, send=.3)
    if g in ('light', 'break'):                           # quiet arpeggio where there is more to read
        for k, idx in enumerate((0, 1, 2, 1, 0, 2, 1, 2)):
            if g == 'light' or k % 2 == 0:
                LD.add(marimba(note(chord[idx] + 12), .6, .42), t0 + k * E8, 0.5, pan=-.1, send=.5)
    if mel:
        for m, pos, d in mel:
            LD.add(marimba(note(m), max(.5, d * E8 + .45), .95), t0 + pos * E8, 0.6, pan=-.12, send=.45)
            LD.add(I.oud(note(m), max(.5, d * E8 + .3), .55, .992), t0 + pos * E8, 0.32, pan=.15, send=.3)
            if g == 'drop' and pos in (0, 3, 6):          # second marimba a third or a sixth below
                below = max((c + o for c in chord for o in (-12, 0, 12) if c + o < m - 2), default=m - 12)
                LD.add(marimba(note(below), .6, .5), t0 + pos * E8, 0.5, pan=.3, send=.4)
for k, m in enumerate((57, 60, 64, 69, 72, 76, 81)):      # pickup in the first bar
    LD.add(marimba(note(m), 1.0, .5 + .06 * k), .02 + k * E8, 0.6, pan=-.3 + .1 * k, send=.6)
end = (NB - 1) * BAR
for k, m in enumerate((45, 57, 64, 69, 72, 76, 81)):      # last chord, rolled
    LD.add(marimba(note(m), 3.0, .8), end + k * .045, 0.6, pan=-.3 + .1 * k, send=.8)
DR.add(drum(170, 74, 7, 1.0, .12, .7), end, 0.8)

# ───────── kitchen sound ─────────
SFX = {
    'bubbles': lambda d: I.bubbles(d, 45), 'bubbles_soft': lambda d: I.bubbles(d, 22) * .8, 'simmer': lambda d: I.bubbles(d, 14, 200, 520),
    'pour': lambda d: I.pour(min(d, 1.8)), 'sizzle': lambda d: I.sizzle(d, 160, .15) * .7, 'sizzle_strong': lambda d: I.sizzle(d, 420, .3),
    'clink': lambda d: I.clink(), 'rustle': lambda d: I.rustle(min(d, 1.8)), 'ding': lambda d: I.ding(.22),
}


def clip_audio(h, t0, t1):
    p = f"clips/{h.get('clip')}.wav"
    if h.get('audio') is False or not os.path.exists(p):
        return None
    with wave.open(p) as w:
        a = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2).astype(float) / 32768
    a0 = max(0.0, h.get('in', 0) - .15); seg = a[int(a0 * SR):int((h.get('in', 0) + t1 - t0 + .15) * SR)].copy()
    if len(seg) < SR // 3:
        return None
    seg = filt(seg.T, 'high', 110).T
    rms = np.sqrt(np.mean(seg ** 2))
    if rms < 10 ** (-60 / 20):
        return None
    seg *= min(.09 / rms, 14)                             # level-match every clip
    f = int(.16 * SR); env = np.ones(len(seg)); env[:f] = np.linspace(0, 1, f); env[-f:] = np.linspace(1, 0, f)
    return seg * env[:, None], h.get('in', 0) - a0


used = {}
for i, s in enumerate(SCENES):
    t = START[i]; shots = s.get('shots', [])
    free = (s.get('bars', 1) - sum(h.get('bars', 0) for h in shots)) / max(1, sum(1 for h in shots if not h.get('bars')))
    real = False
    for h in shots:
        d = h.get('bars', free) * BAR; ca = clip_audio(h, t, t + d)
        if ca is not None:
            KT.add(ca[0], t - ca[1], h.get('gain', 1.0)); real = True
        for name in h.get('sfx', []):                     # sound of one shot: "name" or "name:gain"
            name, _, g = name.partition(':'); KT.add(SFX[name](d), t + .04, float(g or 1), send=.1); real = True
        t += d
    if not real:
        for name in s.get('sfx', []):
            name, _, g = name.partition(':'); KT.add(SFX[name](START[i + 1] - START[i]), START[i] + .05, float(g or 1), send=.1)
    used[i] = 'por toma' if real else ','.join(s.get('sfx', [])) or '-'

# ───────── graphics foley (same timings as engine.js) ─────────
DEFAULT_TR = ['zoom', 'whipUp', 'whipL', 'zoom', 'whipL', 'whipUp', 'whipL', 'zoom']
def pop(f=1900, g=.10): return I.clink(f, g)
for i, s in enumerate(SCENES):
    t0 = START[i]
    if i:
        tr = s.get('transition') or ('dissolve' if i in (1, len(SCENES) - 1) else DEFAULT_TR[(i - 2) % 8])
        if tr == 'flash':
            FX.add(I.whoosh(1.0, .34), t0 - .75); FX.add(drum(150, 52, 5, 1.0, .1, .9), t0, 1.0)
        elif tr != 'cut':
            FX.add(I.whoosh(.36, .2 if tr != 'dissolve' else .1), t0 - .2, pan=-.3 if i % 2 else .3)
    if s.get('timer'):
        for k in range(12):
            FX.add(I.tick(.16), t0 + .5 + k * E8 / 2 * 1.35, pan=.4)
        FX.add(I.ding(.05), t0 + min(START[i + 1] - t0 - .7, 2.4), pan=.4, send=.4)
    lead = .45 if s.get('chips') else None
    for k in range(len(s.get('chips', []))):
        FX.add(pop(1700 + 140 * k), t0 + lead + k * E8, pan=-.2)
    if s['kind'] == 'ingredients':
        for k in range(len(CFG['videoIngredients'])):
            FX.add(pop(1500 + 60 * k, .06), t0 + .3 + k * E8 / 2, pan=-.3 if k < 7 else .3)
    if s['kind'] == 'secrets':
        for k in range(len(s['rows'])):
            FX.add(pop(1300 + 200 * k, .12), t0 + .55 + k * s.get('every', 1.1)); FX.add(drum(130, 70, 10, .7, .1), t0 + .55 + k * s.get('every', 1.1), .5)
        FX.add(pop(2300, .12), t0 + .55 + len(s['rows']) * s.get('every', 1.1))
    if s.get('pill') and s['kind'] == 'step':
        FX.add(pop(2200), t0 + s.get('pillAt', 1.3))
    if s['kind'] == 'final':
        FX.add(pop(2400, .14), t0 + 1.25)

# ───────── balance by measurement, then master ─────────
def level(x, target, kind='lufs'):
    v = meter.integrated_loudness(x) if kind == 'lufs' else 20 * np.log10(np.sqrt(np.mean(x[np.abs(x).max(1) > 1e-4] ** 2)) + 1e-12)
    return x * 10 ** ((target - v) / 20)


stems = {'percusión': level(DR.out(.02), -21), 'bajo': level(BS.out(0), -20.5, 'rms'), 'acordes': level(CP.out(.04), -28),
         'marimba': level(LD.out(.05), -20.5), 'colchón': level(PD.out(.03), -32)}
music = sum(stems.values())
kitchen = level(KT.out(.02), -23.5)
fx = level(FX.out(.03), -27)
brk = np.ones(N)                                          # the braise: music steps back, the simmer comes forward
for b, f in enumerate(FORM):
    if f[2] == 'break':
        brk[int(b * BAR * SR):int((b + 1) * BAR * SR)] = 0.8
brk = signal.filtfilt(*signal.butter(1, 3 / (SR / 2)), brk)[:, None]


def master(x, target=-14.0):
    x = filt(x.T, 'high', 32).T
    fo = int(.35 * SR); x[-fo:] *= np.linspace(1, 0, fo)[:, None]
    fi = int(.01 * SR); x[:fi] *= np.linspace(0, 1, fi)[:, None]
    ceil = 10 ** (-2.8 / 20)                              # AAC adds up to 2 dB of overshoot
    for _ in range(3):                                    # loudness and soft limiter settle together
        x = x * 10 ** ((target - meter.integrated_loudness(x)) / 20)
        a = np.abs(x); k = ceil * .75
        x = np.where(a > k, np.sign(x) * (k + (ceil - k) * np.tanh((a - k) / (ceil - k))), x)
    return x


def write(path, x):
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
    print(f'{path}: {len(x) / SR:.2f} s · {meter.integrated_loudness(x):.1f} LUFS · pico {20 * np.log10(np.abs(x).max()):.1f} dBFS')


write('soundtrack.wav', master(music * brk + kitchen * (2 - brk) + fx))
write('soundtrack_sin_musica.wav', master(kitchen + fx * .8, -18.0))
print('compases', NB, '· cocina:', ' | '.join(f"{SCENES[i].get('title', SCENES[i]['kind'])}: {u}" for i, u in used.items()))
