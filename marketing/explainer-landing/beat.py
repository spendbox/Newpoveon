"""A warm, upbeat Afrobeat-style groove made from scratch: kick, clap, shaker, log drum, marimba and soft pads,
plus whooshes, pops and a ding. Kept smooth (no harsh square waves) so it sits nicely under the voices."""
import json, os, sys
import numpy as np, soundfile as sf

SR, BPM, DUR = 44100, 112, float(sys.argv[1]) if len(sys.argv) > 1 else 30.0
HERE = os.path.dirname(os.path.abspath(__file__))
beat = 60 / BPM
n = int(SR * DUR)
mix = np.zeros(n)
rng = np.random.default_rng(7)

def put(sig, t, gain=1.0):
    i = int(t * SR)
    if i >= n: return
    seg = sig[: n - i]
    mix[i : i + len(seg)] += seg * gain

def env(length, attack=0.002, decay=0.15):
    t = np.arange(int(length * SR)) / SR
    return np.minimum(t / attack, 1) * np.exp(-t / decay)

def kick():
    t = np.arange(int(0.35 * SR)) / SR
    f = 50 + 110 * np.exp(-t * 30)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(0.35, 0.001, 0.12)

def clap():
    noise = rng.standard_normal(int(0.2 * SR))
    # simple band-pass: difference of two smoothings
    a = np.convolve(noise, np.ones(4) / 4, "same") - np.convolve(noise, np.ones(40) / 40, "same")
    e = env(0.2, 0.001, 0.05)
    for d in (0.0, 0.012, 0.024):  # three quick hits read as hands
        i0 = int(d * SR); hit = env(0.2, 0.001, 0.02)[: len(e) - i0]
        e[i0:] += hit * 0.6
    return a * e * 0.9

def shaker():
    noise = rng.standard_normal(int(0.06 * SR))
    hp = noise - np.convolve(noise, np.ones(6) / 6, "same")
    return hp * env(0.06, 0.004, 0.018)

def logdrum(freq):
    t = np.arange(int(0.45 * SR)) / SR
    f = freq * (1 + 0.5 * np.exp(-t * 40))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.3 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    return np.tanh(1.2 * s) * env(0.45, 0.002, 0.16)

def pluck(freq):
    """A soft marimba note: a sine with a quickly fading wooden overtone."""
    t = np.arange(int(0.5 * SR)) / SR
    s = np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * freq * 4 * t) * np.exp(-t * 40)
    return s * env(0.5, 0.003, 0.18)

def pad(freqs, length):
    """A soft chord that swells in and out, for warmth under everything."""
    t = np.arange(int(length * SR)) / SR
    s = sum(np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 2.003 * t) for f in freqs) / len(freqs)
    shape = np.minimum(t / 0.4, 1) * np.minimum((length - t) / 0.4, 1)
    return s * shape

def whoosh():
    L = 0.35
    noise = rng.standard_normal(int(L * SR))
    k = np.linspace(30, 3, len(noise)).astype(int)
    out = np.array([noise[max(0, i - k[i]): i + 1].mean() for i in range(len(noise))])
    return out * np.sin(np.linspace(0, np.pi, len(noise))) * 2.2

def ding():
    t = np.arange(int(1.4 * SR)) / SR
    return (np.sin(2 * np.pi * 1318.5 * t) + 0.5 * np.sin(2 * np.pi * 1975.5 * t)) * np.exp(-t * 3) * 0.5

stop_at = float(os.environ.get("STOP", DUR - 1.2))   # music breaks for the "And you?" moment
quiet = [tuple(map(float, q.split(":"))) for q in os.environ.get("QUIET", "").split(",") if q]
# log drum riff, in A minor, one bar of sixteenths (None = rest)
riff = [55, None, None, 55, None, None, 65.4, None, 73.4, None, None, 65.4, None, 55, None, None]
lead = [440, None, 523.3, None, None, 587.3, None, 523.3, None, None, 440, None, 392, None, 440, None]
CHORDS = [(220, 261.6, 329.6), (174.6, 220, 261.6), (261.6, 329.6, 392), (196, 246.9, 293.7)]
t = 0.0
step = beat / 4
i = 0
while t < DUR - 0.5:
    if any(a <= t < b for a, b in quiet):  # the quiet intro: only soft chords and a slow, gentle melody
        pos = i % 16
        if pos == 0: put(pad(CHORDS[(i // 16) % 4], beat * 4), t, 0.16)
        if pos in (0, 6, 10) and lead[pos]: put(pluck(lead[pos] / 2), t, 0.09)
    else:
        pos = i % 16
        if pos in (0, 8) or pos == 10: put(kick(), t, 0.9)
        if pos in (4, 12): put(clap(), t, 0.45)
        put(shaker(), t, 0.16 if pos % 2 else 0.09)
        if riff[pos]: put(logdrum(riff[pos]), t, 0.5)
        if (i // 16) % 2 == 1 and lead[pos]: put(pluck(lead[pos]), t, 0.16)
        if pos == 0:  # a soft chord each bar: Am, F, C, G
            put(pad(CHORDS[(i // 16) % 4], beat * 4), t, 0.09)
    t += step
    i += 1

for w in [float(x) for x in os.environ.get("WHOOSH", "").split(",") if x]:
    put(whoosh(), w - 0.2, 0.12)
def tick():
    """A soft bubble pop."""
    t = np.arange(int(0.14 * SR)) / SR
    f = 500 + 700 * np.exp(-t * 50)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(0.14, 0.002, 0.035)

for d in [float(x) for x in os.environ.get("TICK", "").split(",") if x]:
    put(tick(), d, 0.45)
for d in [float(x) for x in os.environ.get("DING", "").split(",") if x]:
    put(ding(), d, 0.5)

k = np.ones(3) / 3
mix = np.convolve(mix, k, "same")
mix /= np.max(np.abs(mix)) + 1e-9
# fade out at the end
fade = int(1.0 * SR)
mix[-fade:] *= np.linspace(1, 0, fade)
sf.write(os.path.join(HERE, "beat.wav"), (mix * 0.9).astype(np.float32), SR)
print("beat ok", DUR)
