#!/usr/bin/env python3
"""
Procedural 120 BPM Cyberpunk / Pop-Industrial / Future Bass Master Audio Synthesizer
for SECTION 9 // OPTIC-X09 CYBERNETIC EYE PROMO (33.0s, 44.1kHz Stereo 16-bit WAV).
"""
import math
import os
import wave
import numpy as np
from scipy.signal import butter, lfilter

SR = 44100
DURATION = 33.0
N = int(SR * DURATION)
BPM = 120.0
BEAT = 60.0 / BPM  # 0.5s

rng = np.random.default_rng(2029)

L = np.zeros(N, dtype=np.float64)
R = np.zeros(N, dtype=np.float64)


def add_stereo(t_sec: float, sig_l: np.ndarray, sig_r: np.ndarray = None, gain: float = 1.0):
    if sig_r is None:
        sig_r = sig_l
    idx = int(round(t_sec * SR))
    if idx >= N:
        return
    end = min(N, idx + len(sig_l))
    if end <= idx:
        return
    seg_len = end - idx
    L[idx:end] += sig_l[:seg_len] * gain
    R[idx:end] += sig_r[:seg_len] * gain


def add_mono_panned(t_sec: float, sig: np.ndarray, pan: float = 0.0, gain: float = 1.0):
    # pan in [-1, 1]
    gl = gain * math.cos((pan + 1.0) * math.pi / 4.0)
    gr = gain * math.sin((pan + 1.0) * math.pi / 4.0)
    add_stereo(t_sec, sig * gl, sig * gr, 1.0)


def lowpass(sig: np.ndarray, cutoff_hz: float, order: int = 3) -> np.ndarray:
    nyq = 0.5 * SR
    w = max(0.001, min(0.99, cutoff_hz / nyq))
    b, a = butter(order, w, btype="low")
    return lfilter(b, a, sig)


def highpass(sig: np.ndarray, cutoff_hz: float, order: int = 2) -> np.ndarray:
    nyq = 0.5 * SR
    w = max(0.001, min(0.99, cutoff_hz / nyq))
    b, a = butter(order, w, btype="high")
    return lfilter(b, a, sig)


def bandpass(sig: np.ndarray, f_lo: float, f_hi: float, order: int = 2) -> np.ndarray:
    nyq = 0.5 * SR
    w1 = max(0.001, min(0.98, f_lo / nyq))
    w2 = max(w1 + 0.002, min(0.99, f_hi / nyq))
    b, a = butter(order, [w1, w2], btype="band")
    return lfilter(b, a, sig)


def midi_to_hz(m: float) -> float:
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


# --- DRUM & PERCUSSION SYNTHS ---

def synth_kick(dur: float = 0.36, f_start: float = 165.0, f_end: float = 42.0, punch: float = 1.0) -> np.ndarray:
    t = np.arange(int(SR * dur)) / SR
    freq = f_end + (f_start - f_end) * np.exp(-t * 32.0)
    phase = 2.0 * np.pi * np.cumsum(freq) / SR
    body = np.sin(phase) * np.exp(-t * 7.5)
    click = rng.normal(0, 1, len(t)) * np.exp(-t * 220.0) * 0.28 * punch
    return np.tanh((body * 1.45 + click) * 1.2)


def synth_808_drop(dur: float = 1.2, freq: float = 46.25) -> np.ndarray:
    t = np.arange(int(SR * dur)) / SR
    f = freq + 95.0 * np.exp(-t * 45.0)
    phase = 2.0 * np.pi * np.cumsum(f) / SR
    env = np.exp(-t * 2.2) * (1.0 - np.exp(-t * 400.0))
    return np.tanh(np.sin(phase) * 1.8) * env


def synth_snare(dur: float = 0.22, pitch: float = 195.0, tight: bool = False) -> np.ndarray:
    t = np.arange(int(SR * dur)) / SR
    tone = np.sin(2.0 * np.pi * (pitch + 90.0 * np.exp(-t * 50.0)) * t) * np.exp(-t * (28.0 if tight else 18.0))
    noise = highpass(rng.normal(0, 1, len(t)), 1400.0) * np.exp(-t * (24.0 if tight else 14.0))
    return np.tanh((tone * 0.65 + noise * 0.85) * 1.3)


def synth_hihat(dur: float = 0.08, open_hat: bool = False) -> np.ndarray:
    d = 0.24 if open_hat else dur
    t = np.arange(int(SR * d)) / SR
    noise = highpass(rng.normal(0, 1, len(t)), 6800.0)
    env = np.exp(-t * (10.0 if open_hat else 48.0))
    return noise * env * 0.45


def synth_shutter_click(pitch_mult: float = 1.0) -> np.ndarray:
    dur = 0.075
    t = np.arange(int(SR * dur)) / SR
    n1 = bandpass(rng.normal(0, 1, len(t)), 2200 * pitch_mult, min(16000, 7500 * pitch_mult))
    env1 = np.exp(-t * 140.0)
    # Second mechanical latch 22ms later
    t2 = np.maximum(0.0, t - 0.022)
    env2 = np.where(t >= 0.022, np.exp(-t2 * 180.0), 0.0)
    metal = np.sin(2.0 * np.pi * (3200.0 * pitch_mult) * t) * np.exp(-t * 95.0) * 0.35
    return (n1 * (env1 + 0.75 * env2) + metal) * 0.9


def synth_reverse_crash(dur: float = 0.25) -> np.ndarray:
    t = np.arange(int(SR * dur)) / SR
    noise = highpass(rng.normal(0, 1, len(t)), 3000.0)
    env = (t / dur) ** 3.0
    return noise * env * 0.55


def synth_riser(dur: float = 0.45, f0: float = 220.0, f1: float = 2400.0) -> np.ndarray:
    t = np.arange(int(SR * dur)) / SR
    freq = f0 * ((f1 / f0) ** (t / dur))
    phase = 2.0 * np.pi * np.cumsum(freq) / SR
    saw = 2.0 * (phase / (2.0 * np.pi) % 1.0) - 1.0
    noise = bandpass(rng.normal(0, 1, len(t)), 1500.0, 9000.0) * 0.35
    env = (t / dur) ** 1.5 * np.minimum(1.0, (dur - t) * 40.0)
    return lowpass((saw * 0.6 + noise) * env, 7500.0)


def synth_supersaw_chord(midi_notes, dur: float, bpm_sidechain: bool = True, detune_cents: float = 16.0):
    n_s = int(SR * dur)
    t = np.arange(n_s) / SR
    sl = np.zeros(n_s)
    sr = np.zeros(n_s)
    offsets = [-detune_cents, -detune_cents * 0.45, 0.0, detune_cents * 0.45, detune_cents]
    pans = [-0.85, -0.4, 0.0, 0.4, 0.85]
    for m in midi_notes:
        base_f = midi_to_hz(m)
        for off, pan in zip(offsets, pans):
            f = base_f * (2.0 ** (off / 1200.0))
            ph = (f * t + rng.uniform(0, 1)) % 1.0
            saw = 2.0 * ph - 1.0
            gl = math.cos((pan + 1.0) * math.pi / 4.0)
            gr = math.sin((pan + 1.0) * math.pi / 4.0)
            sl += saw * gl
            sr += saw * gr
    norm = max(1.0, len(midi_notes) * len(offsets) * 0.42)
    sl = lowpass(sl / norm, 6200.0)
    sr = lowpass(sr / norm, 6200.0)
    env = np.minimum(1.0, t * 50.0) * np.minimum(1.0, (dur - t) * 18.0)
    if bpm_sidechain:
        beat_pos = (t % BEAT) / BEAT
        sc = 0.22 + 0.78 * (1.0 - np.exp(-beat_pos * 9.5))
        env *= sc
    return sl * env, sr * env


def synth_bass_note(midi: float, dur: float, acid: bool = False) -> np.ndarray:
    t = np.arange(int(SR * dur)) / SR
    f = midi_to_hz(midi)
    ph = (f * t) % 1.0
    saw = 2.0 * ph - 1.0
    sub = np.sin(2.0 * np.pi * f * t)
    sig = saw * (0.75 if acid else 0.45) + sub * 0.65
    sig = lowpass(sig, 1800.0 if acid else 420.0)
    env = np.minimum(1.0, t * 120.0) * np.exp(-t * (4.5 if acid else 2.8))
    return np.tanh(sig * 1.4) * env


def synth_piano_note(midi: float, dur: float = 2.0) -> np.ndarray:
    t = np.arange(int(SR * dur)) / SR
    f = midi_to_hz(midi)
    sig = (
        1.00 * np.sin(2 * np.pi * f * t) * np.exp(-t * 1.5)
        + 0.42 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 2.6)
        + 0.18 * np.sin(2 * np.pi * f * 3 * t) * np.exp(-t * 4.2)
        + 0.08 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 6.5)
    )
    attack = np.minimum(1.0, t * 180.0)
    # Simple stereo-friendly metallic reverb tail via multi-tap delay
    out = sig * attack
    for d_ms, g in [(37, 0.35), (79, 0.26), (131, 0.20), (211, 0.14)]:
        d = int(SR * d_ms / 1000.0)
        if d < len(out):
            out[d:] += out[:-d] * g
    return lowpass(out, 4200.0) * 0.55


def synth_chime(midi: float, dur: float = 0.28) -> np.ndarray:
    t = np.arange(int(SR * dur)) / SR
    f = midi_to_hz(midi)
    sig = (
        np.sin(2 * np.pi * f * t)
        + 0.45 * np.sin(2 * np.pi * f * 2.0 * t)
        + 0.2 * np.sin(2 * np.pi * f * 3.01 * t)
    ) * np.exp(-t * 14.0) * np.minimum(1.0, t * 250.0)
    return sig * 0.45


def synth_water_drop(dur: float = 0.65) -> np.ndarray:
    t = np.arange(int(SR * dur)) / SR
    # Classic rising pitch sine droplet + long tail
    freq = 620.0 + 980.0 * (1.0 - np.exp(-t * 28.0))
    phase = 2.0 * np.pi * np.cumsum(freq) / SR
    drop = np.sin(phase) * np.exp(-t * 16.0)
    for d_ms, g in [(55, 0.4), (120, 0.3), (210, 0.22), (320, 0.15)]:
        d = int(SR * d_ms / 1000.0)
        if d < len(drop):
            drop[d:] += drop[:-d] * g
    return drop * 0.7


# =============================================================================
# TIMELINE ARRANGEMENT (0.0s -> 33.0s, 120 BPM)
# =============================================================================

# --- SECTION 01: HOOK (0.0s - 2.0s) ---
add_stereo(0.0, synth_808_drop(1.1, 46.25), gain=0.72)
add_mono_panned(0.0, synth_shutter_click(1.0), pan=0.0, gain=0.65)
for b in range(4):
    t0 = b * BEAT
    add_stereo(t0, synth_kick(0.32), gain=0.78)
    add_mono_panned(t0 + 0.25, synth_hihat(0.07), pan=0.25 if b % 2 == 0 else -0.25, gain=0.35)
add_stereo(1.75, synth_reverse_crash(0.25), gain=0.65)

# --- SECTION 02: TRANSFORM (2.0s - 4.0s) ---
for b in range(4):
    t0 = 2.0 + b * BEAT
    add_stereo(t0, synth_kick(0.28), gain=0.75)
    add_stereo(t0 + 0.25, synth_snare(0.18, tight=True), gain=0.58)
# S02 metallic latch + bleep
add_mono_panned(2.0, synth_chime(84, 0.12), pan=-0.3, gain=0.5)
add_mono_panned(2.05, synth_shutter_click(1.3), pan=0.3, gain=0.5)
# S03 acid bass + motor whirr
add_stereo(2.5, synth_bass_note(34, 0.45, acid=True), gain=0.62)
add_mono_panned(2.55, synth_riser(0.35, 380, 1450), pan=-0.25, gain=0.35)
# S04 16th snare roll + electric zap
for i in range(4):
    add_stereo(3.0 + i * 0.125, synth_snare(0.10, pitch=220 + i * 18, tight=True), gain=0.45 + i * 0.08)
# S05 riser + silence gap 3.93-4.00
add_stereo(3.5, synth_riser(0.42, 260, 3200), gain=0.65)

# --- SECTION 03: DROP 1 EXPLODED (4.0s - 6.5s) ---
add_stereo(4.0, synth_808_drop(1.4, 41.2), gain=0.85)
add_stereo(4.0, synth_kick(0.35, punch=1.3), gain=0.82)
# Metallic foley cascade across stereo field
for i in range(8):
    add_mono_panned(4.0 + i * 0.055, synth_chime(78 + i * 3, 0.14), pan=-0.7 + i * 0.2, gain=0.38)
# 5.0 - 6.5s Funk / UK Garage groove + callout pops
for t0 in [4.5, 5.0, 5.375, 5.75, 6.0, 6.25]:
    add_stereo(t0, synth_kick(0.24), gain=0.68)
for t0 in [4.5, 5.5, 6.0]:
    add_stereo(t0, synth_snare(0.18, tight=True), gain=0.52)
bass_line = [(5.0, 42, 0.32), (5.375, 45, 0.25), (5.75, 47, 0.25), (6.0, 49, 0.22), (6.25, 45, 0.22)]
for t0, m, d in bass_line:
    add_stereo(t0, synth_bass_note(m, d, acid=True), gain=0.58)
# Callout Tick-Pop
for idx, t0 in enumerate([5.15, 5.45, 5.75, 6.05]):
    add_mono_panned(t0, synth_chime(74 + idx * 4, 0.12), pan=-0.5 if idx % 2 == 0 else 0.5, gain=0.45)

# --- SECTION 04: MONTAGE & QUAD SPLIT (6.5s - 10.0s) ---
montage_times = [6.5, 7.0, 7.5, 8.0, 8.5]
for i, t0 in enumerate(montage_times):
    add_stereo(t0, synth_kick(0.26), gain=0.78)
    if i % 2 == 1:
        add_stereo(t0, synth_snare(0.16, tight=True), gain=0.55)
    add_mono_panned(t0, synth_shutter_click(1.0 + i * 0.12), pan=(-0.4 if i % 2 == 0 else 0.4), gain=0.55)
    add_stereo(t0, synth_bass_note(42 + i * 2, 0.42, acid=True), gain=0.52)
# 8.5s double kick
add_stereo(8.75, synth_kick(0.22), gain=0.72)

# S13 Quad Split (9.0 - 10.0s): ascending arpeggio + counter DING at 9.85s
arp_notes = [66, 69, 73, 76, 78, 81, 85, 88]
for i, m in enumerate(arp_notes):
    add_mono_panned(9.0 + i * 0.105, synth_chime(m, 0.16), pan=-0.6 + i * 0.17, gain=0.42)
add_stereo(9.0, synth_kick(0.3), gain=0.75)
add_stereo(9.5, synth_kick(0.3), gain=0.75)
add_stereo(9.85, synth_chime(90, 0.35), gain=0.75)

# --- SECTION 05: REBUILD (10.0s - 11.0s) ---
add_stereo(10.0, synth_reverse_crash(0.48), gain=0.72)
# 10.5s Heavy magnetic CLANG-THUD!
add_stereo(10.5, synth_808_drop(0.45, 38.0), gain=0.88)
add_stereo(10.5, synth_snare(0.28, pitch=140.0), gain=0.75)
add_mono_panned(10.5, synth_shutter_click(0.75), pan=0.0, gain=0.75)

# --- SECTION 06: BREAKDOWN 1995 RAINY NIGHT (11.0s - 15.0s) ---
# Warm F#m9 ambient pad + gentle lo-fi rain noise
pad_l, pad_r = synth_supersaw_chord([54, 61, 64, 68, 73], 3.85, bpm_sidechain=False, detune_cents=10.0)
pad_l = lowpass(pad_l, 900.0)
pad_r = lowpass(pad_r, 900.0)
add_stereo(11.0, pad_l, pad_r, gain=0.30)

rain_len = int(SR * 3.85)
rain_t = np.arange(rain_len) / SR
rain_env = np.minimum(1.0, rain_t * 2.5) * np.minimum(1.0, (3.85 - rain_t) * 4.0)
rain_l = bandpass(rng.normal(0, 1, rain_len), 900.0, 5200.0) * rain_env * 0.065
rain_r = bandpass(rng.normal(0, 1, rain_len), 900.0, 5200.0) * rain_env * 0.065
add_stereo(11.0, rain_l, rain_r, gain=1.0)

# S16: 12.0s lonely reverb piano F#4 (MIDI 66)
add_mono_panned(12.0, synth_piano_note(66, 2.2), pan=-0.15, gain=0.75)
# S17: 13.0s warm piano chord (D4, F#4, A4, C#5)
for m, p in [(62, -0.35), (66, -0.1), (69, 0.15), (73, 0.35)]:
    add_mono_panned(13.0, synth_piano_note(m, 1.8), pan=p, gain=0.45)
# S18: 14.0s teardrop plop + 14.6s granular sparkle + 14.85s snare wake-up
add_stereo(14.0, synth_water_drop(0.75), gain=0.68)
for i in range(6):
    add_mono_panned(14.55 + i * 0.045, synth_chime(82 + i * 2, 0.10), pan=-0.6 + i * 0.24, gain=0.35)
add_stereo(14.85, synth_snare(0.14, tight=True), gain=0.78)

# --- SECTION 07: RISER 6-SHOT BURST (15.0s - 17.0s) ---
for i in range(6):
    t0 = 15.0 + i * (2.0 / 6.0)
    pm = 2.0 ** ((i * 2.0) / 12.0)
    add_mono_panned(t0, synth_shutter_click(pm), pan=-0.45 if i % 2 == 0 else 0.45, gain=0.72)
    add_stereo(t0, synth_kick(0.20), gain=0.62)
add_stereo(15.0, synth_riser(1.95, 180.0, 1200.0), gain=0.32)

# --- SECTION 07b: 4 SURREAL OUTFITS (17.0s - 20.0s) ---
# S25 Tactical (17.0 - 17.75)
add_stereo(17.0, synth_kick(0.30), gain=0.82)
add_stereo(17.5, synth_kick(0.25), gain=0.75)
add_stereo(17.25, synth_snare(0.18), gain=0.60)
add_mono_panned(17.02, synth_shutter_click(0.85), pan=0.0, gain=0.70)
add_stereo(17.0, synth_bass_note(42, 0.7, acid=True), gain=0.58)

# S26 Kintsugi Porcelain (17.75 - 18.50)
add_stereo(17.75, synth_kick(0.26), gain=0.78)
add_mono_panned(17.75, synth_chime(88, 0.45), pan=0.2, gain=0.65)
add_stereo(18.0, synth_snare(0.18), gain=0.58)
add_stereo(18.25, synth_kick(0.24), gain=0.74)

# S27 Y2K Gummy Tamagotchi (18.50 - 19.25): 8-bit square beeps
add_stereo(18.5, synth_kick(0.26), gain=0.78)
add_stereo(19.0, synth_kick(0.24), gain=0.78)
for idx, (dt, m) in enumerate([(0.0, 78), (0.125, 83), (0.25, 85), (0.375, 90), (0.5, 85)]):
    tt = np.arange(int(SR * 0.10)) / SR
    sq = np.sign(np.sin(2.0 * np.pi * midi_to_hz(m) * tt)) * np.exp(-tt * 18.0) * 0.25
    add_mono_panned(18.5 + dt, sq, pan=-0.35 if idx % 2 == 0 else 0.35, gain=0.85)

# S28 Amber Mycelium (19.25 - 20.00): 32nd snare roll + pitch riser
for i in range(12):
    add_stereo(19.25 + i * 0.0625, synth_snare(0.08, pitch=200 + i * 20, tight=True), gain=0.35 + i * 0.04)
add_stereo(19.25, synth_riser(0.74, 300.0, 3600.0), gain=0.60)

# --- SECTION 07c: VHS GLITCH (20.0s - 21.5s) ---
vhs_len = int(SR * 1.45)
vt = np.arange(vhs_len) / SR
raw_g = np.sin(2.0 * np.pi * (120.0 + 480.0 * np.sin(2.0 * np.pi * 11.0 * vt)) * vt)
raw_g += rng.normal(0, 0.55, vhs_len)
# Bitcrush / sample-and-hold effect
step = 18
crushed = np.repeat(raw_g[::step], step)[:vhs_len]
crushed = np.round(crushed * 5.0) / 5.0
vhs_env = np.minimum(1.0, vt * 40.0) * np.minimum(1.0, (1.45 - vt) * 20.0)
add_stereo(20.0, crushed * vhs_env * 0.32, np.roll(crushed, 140) * vhs_env * 0.32, gain=1.0)
# 21.38s CRT power-off sweep down
crt_t = np.arange(int(SR * 0.12)) / SR
crt_f = 5800.0 * np.exp(-crt_t * 32.0)
crt_s = np.sin(2.0 * np.pi * np.cumsum(crt_f) / SR) * np.exp(-crt_t * 18.0)
add_stereo(21.38, crt_s, gain=0.50)

# --- SECTION 07d: PRE-DROP GOLDEN BREATH (21.50s - 22.00s) ---
# Ensure absolute dead silence 21.50s - 21.84s!
s_sil_start = int(21.50 * SR)
s_sil_end = int(21.84 * SR)
L[s_sil_start:s_sil_end] = 0.0
R[s_sil_start:s_sil_end] = 0.0
# 21.85s hyper-crisp mechanical focus 'Ti-click'
add_stereo(21.85, synth_shutter_click(1.45), gain=0.82)

# --- SECTION 08: DROP 2 DREAMSCAPE (22.0s - 27.0s) ---
# Lush Future Bass / Hyperpop Super-Saw chords (F#m - D - A - E progression)
chords_d2 = [
    (22.0, 1.25, [54, 61, 64, 69, 73]),  # F#m7
    (23.25, 1.25, [50, 57, 62, 66, 73]), # Dmaj7
    (24.5, 1.25, [57, 64, 69, 73, 76]),  # A (octave lift!)
    (25.75, 1.25, [52, 59, 64, 68, 76]), # E
]
for t0, dur, notes in chords_d2:
    sl, sr = synth_supersaw_chord(notes, dur, bpm_sidechain=True, detune_cents=18.0)
    add_stereo(t0, sl, sr, gain=0.58)
    add_stereo(t0, synth_bass_note(notes[0] - 12, dur, acid=False), gain=0.62)

# Drop 2 drums (22.0 - 27.0s, 10 beats)
for b in range(10):
    t0 = 22.0 + b * BEAT
    add_stereo(t0, synth_kick(0.34, punch=1.25), gain=0.84)
    if b % 2 == 1:
        add_stereo(t0, synth_snare(0.22), gain=0.66)
    add_mono_panned(t0 + 0.25, synth_hihat(0.08, open_hat=(b % 2 == 1)), pan=0.3 if b % 2 == 0 else -0.3, gain=0.38)
# 24.5s Massive mechanical aperture snap-stare unison 'KSHHH-CLICK!'
add_stereo(24.5, synth_808_drop(0.9, 44.0), gain=0.82)
for i in range(5):
    add_mono_panned(24.5 + i * 0.012, synth_shutter_click(1.0 + i * 0.15), pan=-0.6 + i * 0.3, gain=0.45)

# --- SECTION 08b: TURNTABLE 360° (27.0s - 30.0s) ---
for b in range(6):
    t0 = 27.0 + b * BEAT
    add_stereo(t0, synth_kick(0.24), gain=0.72)
    if b % 2 == 1:
        add_stereo(t0, synth_snare(0.16, tight=True), gain=0.54)
    add_mono_panned(t0 + 0.25, synth_hihat(0.06), pan=-0.25 if b % 2 == 0 else 0.25, gain=0.32)
# 3 Streetwear Capsule Pop-Chimes ascending in pitch (27.0, 28.0, 29.0)
add_mono_panned(27.0, synth_chime(78, 0.30), pan=-0.35, gain=0.62)
add_mono_panned(28.0, synth_chime(82, 0.30), pan=0.35, gain=0.62)
add_mono_panned(29.0, synth_chime(85, 0.32), pan=-0.2, gain=0.65)
# 29.5s tight drum fill into CTA
for i in range(4):
    add_stereo(29.5 + i * 0.125, synth_snare(0.11, pitch=180 + i * 25, tight=True), gain=0.45 + i * 0.08)

# --- SECTION 08c: CTA LOOP CLOSURE (30.0s - 33.0s) ---
add_stereo(30.0, synth_808_drop(1.6, 46.25), gain=0.76)
add_stereo(30.0, synth_kick(0.32), gain=0.78)
add_mono_panned(30.0, synth_chime(90, 0.45), pan=0.0, gain=0.60)
add_mono_panned(30.03, synth_shutter_click(1.1), pan=0.0, gain=0.55)

end_l, end_r = synth_supersaw_chord([54, 61, 66, 70, 73], 2.82, bpm_sidechain=False, detune_cents=12.0)
fade_t = np.arange(len(end_l)) / SR
fade_env = np.exp(-fade_t * 1.15) * np.minimum(1.0, (2.82 - fade_t) * 12.0)
add_stereo(30.0, lowpass(end_l, 2200.0) * fade_env, lowpass(end_r, 2200.0) * fade_env, gain=0.50)

# Gentle 50ms fade-out at 32.92s -> 33.00s for click-free seamless loop back to 0.0s
fade_out_n = int(SR * 0.08)
fade_curve = np.linspace(1.0, 0.0, fade_out_n)
L[-fade_out_n:] *= fade_curve
R[-fade_out_n:] *= fade_curve

# Master soft limiter & normalization to -1.0 dBFS
L = np.tanh(L * 0.92)
R = np.tanh(R * 0.92)
peak = max(np.max(np.abs(L)), np.max(np.abs(R)), 1e-6)
scale = 0.89 / peak
L *= scale
R *= scale

# Interleave 16-bit PCM stereo
stereo = np.empty(N * 2, dtype=np.int16)
stereo[0::2] = np.clip(L * 32767.0, -32768, 32767).astype(np.int16)
stereo[1::2] = np.clip(R * 32767.0, -32768, 32767).astype(np.int16)

out_path = os.path.abspath("public/audio/bgm_120bpm.wav")
os.makedirs(os.path.dirname(out_path), exist_ok=True)
with wave.open(out_path, "wb") as wf:
    wf.setnchannels(2)
    wf.setsampwidth(2)
    wf.setframerate(SR)
    wf.writeframes(stereo.tobytes())

print(f"Generated master audio: {out_path} | duration={N/SR:.2f}s | peak={peak:.3f}")
