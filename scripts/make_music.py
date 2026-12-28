"""Render the background loops in public/audio/music (original, so no licence is needed).

Usage:  python3 scripts/make_music.py     Needs: numpy ; ffmpeg

Everything is mixed onto a circular 64 s buffer, so tails wrap round and the
loop has no seam. The files hold one loop plus 1.5 s (see LOOP_START in
src/lib/music.ts). Bump the -v1 in both places after a change: phones keep the
old file otherwise.
"""

import subprocess
from pathlib import Path

import numpy as np

SR = 44100
LOOP = 64
N = SR * LOOP
OUT = Path("public/audio/music")
rng = np.random.default_rng(7)


def hz(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def add(mix, sound, at, gain=1.0, pan=0.0):
    idx = (int(at * SR) + np.arange(len(sound))) % N
    mix[0][idx] += sound * gain * np.sqrt((1 - pan) / 2)
    mix[1][idx] += sound * gain * np.sqrt((1 + pan) / 2)


def pad(midi, dur, attack=2.5, release=3.5):
    """Soft detuned sines with a few quiet overtones."""
    t = np.arange(int((dur + release) * SR)) / SR
    s = np.zeros_like(t)
    for cents in (-5, 0, 6):
        f = hz(midi + cents / 100)
        for k, g in ((1, 1), (2, 0.22), (3, 0.07)):
            s += g * np.sin(2 * np.pi * f * k * t + rng.uniform(0, 6.28))
    env = np.clip(t / attack, 0, 1) * np.clip((dur + release - t) / release, 0, 1)
    return s / 3 * (0.5 - 0.5 * np.cos(np.pi * env))


def keys(midi, dur=2.5, decay=0.9):
    """Electric-piano-like note."""
    t = np.arange(int(dur * SR)) / SR
    f = hz(midi)
    s = np.sin(2 * np.pi * f * t + 0.9 * np.exp(-t / 0.25) * np.sin(2 * np.pi * f * t)) + 0.12 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t / 0.08)
    return s * np.exp(-t / decay) * np.clip(t / 0.008, 0, 1) * np.clip((dur - t) / 0.2, 0, 1)


def bass(midi, dur):
    t = np.arange(int(dur * SR)) / SR
    f = hz(midi)
    return (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t)) * np.clip(t / 0.015, 0, 1) * np.clip((dur - t) / 0.08, 0, 1) * np.exp(-t / 1.2)


def kick():
    t = np.arange(int(0.35 * SR)) / SR
    return np.sin(2 * np.pi * (48 * t + 3.2 * (1 - np.exp(-t / 0.035)))) * np.exp(-t / 0.1) * np.clip(t / 0.003, 0, 1)


def noise(dur, decay, low, high):
    """Band-limited noise hit (snare brush, shaker)."""
    n = int(dur * SR)
    spec = np.fft.rfft(rng.standard_normal(n))
    f = np.fft.rfftfreq(n, 1 / SR)
    spec *= 1 / (1 + (low / np.maximum(f, 1)) ** 4) / (1 + (f / high) ** 4)
    s = np.fft.irfft(spec, n)
    t = np.arange(n) / SR
    return s / np.abs(s).max() * np.exp(-t / decay) * np.clip(t / 0.004, 0, 1)


def room(mix, seconds, wet):
    """Circular reverb: noise with an exponential tail, highs rolled off."""
    n = int(seconds * 3 * SR)
    t = np.arange(n) / SR
    f = np.fft.rfftfreq(N, 1 / SR)
    out = np.empty_like(mix)
    for ch in range(2):
        ir = rng.standard_normal(n) * np.exp(-t * 3 / seconds)
        ir /= np.sqrt((ir**2).sum())
        out[ch] = mix[ch] + wet * np.fft.irfft(np.fft.rfft(mix[ch]) * np.fft.rfft(ir, N) / (1 + (f / 3000) ** 2), N)
    return out


def calm():
    mix = np.zeros((2, N))
    # Cmaj9, Am9, Fmaj9, G6: 8 s each, twice.
    chords = [(48, 55, 64, 71, 74), (45, 52, 60, 67, 71), (41, 53, 60, 64, 67), (43, 55, 59, 64, 69)]
    for i in range(8):
        for j, m in enumerate(chords[i % 4]):
            add(mix, pad(m, 7), i * 8, 0.24 if j else 0.3, (j - 2) * 0.25)
    # A few slow bell-like notes, never on a strict beat.
    for at, m in ((3, 79), (6.5, 76), (12, 76), (19, 72), (22, 76), (28, 74), (35.5, 83), (39, 79), (44.5, 79), (51, 76), (55, 72), (60, 71)):
        add(mix, keys(m, 5, 1.6), at, 0.09, rng.uniform(-0.5, 0.5))
    return room(mix, 3.0, 0.7)


def beat():
    mix = np.zeros((2, N))
    b = 60 / 90  # 90 bpm: 24 bars of 4 in 64 s
    chords = [(57, 60, 64, 67), (53, 57, 60, 64), (48, 55, 59, 64), (55, 59, 62, 64)]  # Am7 Fmaj7 Cmaj7 G6
    roots = [33, 29, 36, 31]
    tune = [(0.5, 76), (1.5, 79), (2.5, 74), (3, 72)]
    for bar in range(24):
        t0 = bar * 4 * b
        chord, root = chords[bar % 4], roots[bar % 4]
        for at, g in ((0, 0.16), (1.5, 0.11), (3, 0.09)):
            for j, m in enumerate(chord):
                add(mix, keys(m, 2.4, 0.7), t0 + at * b + j * 0.008, g, (j - 1.5) * 0.25)
        for at, m, d in ((0, root, 1.4), (1.5, root, 0.8), (2.5, root + 7, 0.6), (3, root + 12, 0.8)):
            add(mix, bass(m + 12, d * b), t0 + at * b, 0.3)
        for at in (0, 1.5, 2) if bar % 2 else (0, 2):
            add(mix, kick(), t0 + at * b, 0.55)
        for at in (1, 3):
            add(mix, noise(0.25, 0.06, 900, 5000), t0 + at * b, 0.16, 0.1)
        for h in range(8):
            swing = 0.06 if h % 2 else 0
            add(mix, noise(0.09, 0.02, 5000, 9000), t0 + (h / 2 + swing) * b, 0.07 if h % 2 else 0.045, -0.3)
        if bar % 8 >= 4:  # a small tune in half of the bars, so it does not wear out
            for at, m in tune if bar % 2 else tune[:2]:
                add(mix, keys(m, 2.5, 0.8), t0 + at * b, 0.1, 0.3)
    return room(mix, 1.2, 0.25)


def write(name, mix):
    # Same loudness for both, peaks well below clipping.
    mix = np.tanh(mix / np.sqrt((mix**2).mean()) * 0.14)
    mix = np.concatenate([mix, mix[:, : int(1.5 * SR)]], axis=1)
    pcm = (mix.T * 32767).astype("<i2").tobytes()
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", "-b:a", "80k", str(OUT / f"{name}-v1.mp3")], input=pcm, check=True)


OUT.mkdir(parents=True, exist_ok=True)
write("calm", calm())
write("beat", beat())
