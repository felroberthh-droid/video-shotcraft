"""Deterministic foley for the Two Germanys FX pass (no third-party samples, no licence questions).
Writes 48 kHz mono 16-bit WAVs into public/sfx/. Seeded RNG -> identical output every run."""
import sys, wave, numpy as np

SR = 48000
OUT = sys.argv[1]
rng = np.random.default_rng(1961)

def t(d): return np.arange(int(SR * d)) / SR

def lp(x, fc):  # one-pole low-pass, fc may be an array
    fc = np.broadcast_to(np.asarray(fc, float), x.shape)
    a = np.exp(-2 * np.pi * fc / SR)
    y = np.empty_like(x); s = 0.0
    for i in range(len(x)):
        s = (1 - a[i]) * x[i] + a[i] * s; y[i] = s
    return y

def hp(x, fc): return x - lp(x, fc)
def bp(x, lo, hi): return hp(lp(x, hi), lo)

def save(name, x, peak_db):
    x = x / (np.abs(x).max() + 1e-9) * 10 ** (peak_db / 20)
    fade = min(len(x), int(0.004 * SR)); x[-fade:] *= np.linspace(1, 0, fade)
    with wave.open(f'{OUT}/{name}.wav', 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())

# 1 · ink drop: falling pitch "plip" with a wet body + tiny contact click
tt = t(0.42)
f = 1300 * np.exp(-tt * 9) + 260
ph = 2 * np.pi * np.cumsum(f) / SR
drop = np.sin(ph) * np.exp(-tt * 13) * (1 - np.exp(-tt * 900))
click = bp(rng.standard_normal(len(tt)), 1800, 7000) * np.exp(-tt * 260) * 0.5
save('ink-drop', drop + click, -6)

# 2 · ink bleed: wet paper soaking — band-limited noise, slow swell, opening filter, soft tail
tt = t(2.2)
env = np.clip(tt / 1.35, 0, 1) ** 1.6 * np.exp(-np.clip(tt - 1.5, 0, None) * 3.2)
n = rng.standard_normal(len(tt)) + 0.6 * lp(rng.standard_normal(len(tt)), 300) * 6
fc = 400 + 1900 * np.clip(tt / 1.6, 0, 1)
bleed = hp(lp(n, fc), 120) * env
crackle = (rng.random(len(tt)) > 0.9993) * rng.standard_normal(len(tt))  # fibres soaking
bleed += bp(crackle, 1500, 6000) * env * 0.9
save('ink-bleed', bleed, -9)

# 3 · paper tick (two variants): dry, short, like a fingernail on card stock
for k, (lo, hi, dec) in enumerate([(1400, 6500, 420), (1100, 5200, 360)]):
    tt = t(0.06)
    x = bp(rng.standard_normal(len(tt)), lo, hi) * np.exp(-tt * dec) * (1 - np.exp(-tt * 4000))
    save(f'paper-tick-{"ab"[k]}', x, -8)

# 4 · paper flutter: many tiny paper dots popping up (one soft texture, not 135 clicks)
tt = t(0.9)
x = np.zeros(len(tt))
for j in range(26):
    at = int(SR * (0.04 + 0.6 * (j / 26) ** 1.3 + rng.random() * 0.03))
    L = int(SR * 0.035)
    seg = bp(rng.standard_normal(L), 1600, 7000) * np.exp(-np.arange(L) / SR * 180)
    x[at:at + L] += seg[: len(x) - at] * (0.5 + 0.5 * rng.random())
save('paper-flutter', x * np.exp(-np.clip(tt - 0.6, 0, None) * 6), -10)

# 5 · stamp thunk: tape stops dead on 1989 — low body, felt-pad attack, no ring
tt = t(0.32)
body = np.sin(2 * np.pi * (95 + 60 * np.exp(-tt * 40)) * tt) * np.exp(-tt * 22)
felt = lp(rng.standard_normal(len(tt)), 900) * np.exp(-tt * 70) * 2.5
save('stamp-thunk', body + felt, -5)

# 6 · stop-motion tension: noise riser gated on 3s (8 steps/s at 24 fps), rising pitch, cuts dead at the tear
D = (1128 - 1090) / 24
tt = t(D)
fc = 300 + 2600 * (tt / D) ** 1.7
riser = hp(lp(rng.standard_normal(len(tt)), fc), 150)
gate = ((tt * 8) % 1 < 0.55).astype(float)
gate = lp(gate, 60)  # soften the gate edges, keep the stepping audible
tone = np.sin(2 * np.pi * np.cumsum(70 + 40 * (tt / D)) / SR) * 0.6
save('sakuga-riser', (riser + tone) * gate * (0.15 + 0.85 * (tt / D) ** 1.4), -8)

# 7 · air recede: slow pull-back, filter closes as the camera leaves Greta
tt = t(3.9)
env = np.clip(tt / 0.5, 0, 1) * np.exp(-tt * 0.55)
x = hp(lp(rng.standard_normal(len(tt)), 2400 * np.exp(-tt * 0.7) + 180), 60) * env
save('air-recede', x, -12)
print('ok')
