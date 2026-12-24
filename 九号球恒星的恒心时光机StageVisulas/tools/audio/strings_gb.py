"""Time Machine string arrangement. All positions count quarter notes from mix.beat(0)."""

from functools import lru_cache
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy import signal

BANK = Path(
    "/Library/Application Support/GarageBand/Instrument Library/Sampler/Sampler Files/String Ensemble"
)
ROOM = Path(
    "/Library/Audio/Impulse Responses/Apple/02 Medium Spaces/01 Rooms/1.5s_String Chamber.SDIR"
)
SR = 44100

# Beat, held beats, pitch, dynamic (dB), optional stroke. The pitch lines
# are an ear transcription, not audio or samples from the live recording.
FIRST_VIOLINS = [
    (203.25, 0.75, "G#5", -29),
    (204, 1.22, "A5", -25),
    (205.25, 0.38, "G#5", -31),
    (205.63, 0.74, "A5", -27),
    (206.42, 0.42, "G#5", -32),
    (206.88, 0.57, "A5", -29),
    (208.05, 1.85, "A5", -29, "swell"),
    (210, 0.48, "B4", -27),
    (210.52, 0.8, "C#5", -29),
    (211.43, 0.5, "E5", -31),
    (212, 2, "A5", -27),
    (214, 1.85, "F#5", -29, "swell"),
    (216, 1.66, "F#5", -26),
    (217.7, 0.41, "A5", -31),
    (218.12, 0.81, "G#5", -29),
    (219.35, 0.53, "G#5", -30),
    (220, 1.13, "F#5", -28, "swell"),
    (221.13, 0.4, "G#5", -27),
    (221.54, 0.68, "A5", -26),
    (222.3, 1.86, "G#5", -27),
    (224.29, 1.59, "A5", -28, "swell"),
    (226, 0.4, "C#6", -33),
    (226.45, 0.59, "B5", -28),
    (227.1, 0.41, "G#5", -31),
    (227.55, 0.4, "F#5", -32),
    (228, 1.35, "A5", -28, "swell"),
    (229.43, 0.49, "B4", -29),
    (230, 0.5, "A4", -27),
    (230.55, 0.69, "F#5", -32),
    (231.28, 1.23, "A5", -29),
    (232.5, 0.73, "C#6", -31),
    (233.25, 0.63, "D6", -31),
    # 机 ... 对不起. First a suspended response, then two short bows.
    (234, 1.94, "B5", -29, "swell"),
    # Keep the two A-major attacks in A3–A4, below the following legato.
    (236, 1.04, "A4", -26, "accent"),
    (237.5, 0.6, "A4", -30, "accent"),
    (238.53, 0.56, "G#5", -32, "accent"),
    (239.16, 0.44, "C#6", -34),
    (239.61, 0.48, "B5", -31),
    # Air opens up under 空气 / 没人听. The top line falls through G# and F#.
    (240.13, 1.18, "A5", -26.5, "swell"),
    (241.31, 0.4, "G#5", -29),
    (241.73, 0.37, "A5", -29),
    (242.12, 0.34, "G#5", -30),
    (242.5, 0.49, "F#5", -28),
    (243, 0.65, "A5", -29),
    (244, 0.91, "A5", -28),
    (245, 0.49, "B5", -25),
    (245.51, 0.44, "A5", -26),
    (246, 0.53, "C#6", -27, "accent"),
    (246.61, 1.48, "B5", -25, "swell"),
    (248.15, 0.91, "A5", -27),
]
SECOND_VIOLINS = [
    (203.5, 1.4, "E5", -30),
    (205.02, 0.86, "A4", -29),
    (206, 1.4, "C#5", -30),
    (208, 1.5, "F#4", -31),
    (209.5, 1.64, "E5", -30),
    (211.2, 1, "A4", -28),
    (212.35, 0.74, "F#4", -27),
    (213.1, 0.8, "D5", -31),
    (214, 1.5, "A4", -26),
    (215.5, 0.44, "C#5", -29),
    (216, 1.49, "D5", -29),
    (217.58, 1.31, "B4", -26),
    (219, 0.79, "C#5", -30),
    (220, 1, "B4", -28),
    (221.05, 0.95, "A4", -25),
    (222, 0.65, "F5", -28),
    (222.65, 0.7, "C#5", -30),
    (223.5, 0.48, "B4", -29),
    (224, 1.85, "A4", -27),
    (226.05, 0.81, "E5", -32),
    (227, 1.08, "D#5", -31),
    (228.12, 0.75, "A4", -26),
    (228.95, 0.6, "D5", -28),
    (229.58, 1.23, "F#4", -29),
    (231, 0.98, "E5", -29),
    (232, 1.26, "D5", -28),
    (233.28, 0.62, "F#5", -29),
    (234, 0.81, "G5", -30),
    (235, 0.48, "A5", -31),
    (235.52, 0.42, "G5", -30),
    (236, 1.08, "E4", -25, "accent"),
    (237.5, 0.62, "E4", -26, "accent"),
    (238.54, 1.08, "C#5", -22, "swell"),
    (239.63, 0.55, "B4", -22.5),
    (240.19, 1.07, "A4", -22),
    (241.28, 0.42, "G#4", -24),
    (241.73, 0.51, "A4", -24),
    (242.25, 1.08, "E5", -27, "swell"),
    (243.4, 0.43, "C#5", -29),
    (244, 0.88, "D5", -25),
    (245.01, 0.51, "E5", -29),
    (245.53, 0.45, "A4", -25),
    (246, 0.94, "B4", -24, "accent"),
    (247, 1.52, "E5", -28),
]
VIOLAS = [
    (203.5, 0.86, "E4", -29),
    (204.4, 1.54, "F#4", -27),
    (206, 1.5, "E4", -26),
    (208, 1.39, "D4", -29),
    (209.47, 0.83, "F#4", -27),
    (210.42, 0.66, "E4", -29),
    (211.08, 0.71, "C#4", -28),
    (212.05, 1.69, "D4", -28),
    (214, 1.6, "C#4", -27),
    (216, 1.78, "F#4", -25),
    (218, 1.7, "E4", -29),
    (220, 2, "F#4", -26),
    (222, 1.75, "F4", -27),
    (224, 1.86, "E4", -28),
    (226, 1.89, "C#4", -26, "swell"),
    (228, 0.98, "F#4", -25),
    (229, 1, "D4", -27),
    (230, 1.55, "C#4", -28),
    (232, 1.86, "F#4", -27),
    (234, 0.7, "G4", -28),
    (234.66, 0.59, "B4", -31),
    (235.31, 0.61, "G4", -27),
    (236, 1.09, "C#4", -25, "accent"),
    (237.5, 0.6, "C#4", -22.5, "accent"),
    (238.52, 1.42, "G#4", -24, "accent"),
    (240, 1.91, "F#4", -25),
    (242.03, 1.85, "C#5", -26, "swell"),
    (244, 0.63, "F#4", -26),
    (244.69, 1.14, "A4", -26),
    (246, 0.58, "C#5", -27),
    (246.64, 0.4, "B4", -26),
    (247.04, 0.9, "G#4", -26),
    (248, 1.15, "A4", -29),
]
CELLOS = [
    (204, 2, "A3", -31),
    (206, 1.55, "C#4", -31),
    (208.25, 1.71, "B3", -30),
    (210, 1.88, "A3", -28),
    (212, 1.89, "A3", -30),
    (214, 1.87, "C#3", -32),
    (216, 1.8, "B3", -30),
    (218, 1.45, "E3", -30),
    (220, 1.95, "A3", -29),
    (222, 1.87, "G#3", -30),
    (224, 1.92, "E3", -31),
    (226, 1.88, "D#3", -31),
    (228, 2.49, "A3", -26),
    (230.62, 1.15, "E3", -30),
    (232, 1.72, "B3", -30),
    (234, 1.93, "G3", -27, "swell"),
    (236, 1.37, "A3", -23.5),
    (237.5, 0.82, "A3", -24.5, "accent"),
    (238.5, 1.45, "E4", -27, "accent"),
    (240, 1.89, "C#5", -27),
    (242, 0.92, "E4", -28),
    (243, 0.85, "A4", -25),
    (244, 1.21, "D4", -27),
    (245.32, 1.55, "E4", -27),
    (247, 1.74, "E4", -29),
]
PARTS = [FIRST_VIOLINS, SECOND_VIOLINS, VIOLAS, CELLOS]


def midi(pitch):
    return 12 * (int(pitch[-1]) + 1) + [
        "C",
        "C#",
        "D",
        "D#",
        "E",
        "F",
        "F#",
        "G",
        "G#",
        "A",
        "A#",
        "B",
    ].index(pitch[:-1])


@lru_cache(maxsize=32)
def sample(pitch, forte):
    # Use one section per register. The two dynamic layers have distinct
    # bow attacks. File names refer to concert pitch with A4 at 440 Hz.
    low = ["C3", "D#3", "E3", "F#3", "A3", "C4", "D#4", "F#4", "A4", "A#4"]
    high = ["C#5", "G5", "A#5", "C#6", "E6"]
    available = high if pitch >= 72 else low
    tag = "2a" if pitch >= 72 else "7a"
    root = min(available, key=lambda name: abs(pitch - midi(name)))
    files = sorted(BANK.glob(f"*{tag}{root}*.wav"))
    if not files:
        raise FileNotFoundError(f"GarageBand String Ensemble {root} in {BANK}")
    path = files[0] if forte else files[-1]
    audio, sr = sf.read(path, dtype="float32", always_2d=True)
    assert sr == SR and audio.shape[1] == 2
    rate = 2 ** ((pitch - midi(root)) / 12)
    # Stereo linked resampling, detuning no more than a few semitones.
    t = np.arange(0, min(len(audio) - 1, 4.0 * SR), rate)
    y = np.array([np.interp(t, np.arange(len(x)), x) for x in audio.T], dtype="f")
    return y / np.sqrt(np.mean(y[:, SR // 2 : SR * 2] ** 2))


def curve(t):
    return np.sin(np.clip(t, 0, 1) * np.pi / 2) ** 2


def render(beat):
    # Keep the sampler entirely on the authoring side. The player uses only
    # the finished mix, with no dependency on GarageBand or sample files.
    origin = beat(202)
    bus = np.zeros((2, round(SR * (beat(252) - origin))), "f")
    for line, pan, lag in zip(
        PARTS, [-0.31, 0.21, -0.09, 0.23], [0, 0.006, -0.004, 0.009]
    ):
        balance = np.sqrt([[1 - pan], [1 + pan]])
        for i, (start, beats, name, db, *mark) in enumerate(line):
            accent = "accent" in mark
            duration = beat(start + beats) - beat(start)
            y = sample(midi(name), accent or db >= -26)
            # Start at the actual bow change. Short strokes use a faster
            # part of the take and leave real silence between attacks.
            lead = 0.032 if accent else 0.077
            release = 0.108 if accent else 0.174
            pos = round((beat(start) - origin - lead + lag) * SR)
            length = round((duration + release + lead) * SR)
            skip = round(SR * ((0.285 if accent else 0.144) + 0.019 * (i % 4)))
            t = np.arange(length) / SR - lead
            gain = curve((t + lead) / (0.056 if accent else 0.155))
            gain *= 1 - curve((t - duration + 0.052) / (release + 0.052))
            if accent:
                gain *= np.interp(
                    t / duration, [0, 0.18, 0.65, 1], [1, 1.16, 0.83, 0.42]
                )
            elif "swell" in mark:
                gain *= np.interp(
                    t / duration, [0, 0.54, 0.85, 1], [0.46, 1.11, 1, 0.71]
                )
            else:
                gain *= np.interp(t / duration, [0, 0.43, 1], [0.9, 1, 0.79])
            note = y[:, skip : skip + length]
            level = np.sqrt(np.mean(note**2))
            bus[:, pos : pos + length] += (
                note * balance * gain * (10 ** (db / 20) / level)
            )
    # Leave the low end to bass and kick, and round off close-miked bow noise.
    bus = signal.sosfilt(
        signal.butter(2, [140, 8100], btype="bandpass", fs=SR, output="sos"), bus
    ).astype("f")
    ir, rate = sf.read(ROOM, dtype="float32", always_2d=True)
    assert rate == SR
    wet = signal.oaconvolve(bus, ir.T, axes=1)[:, : bus.shape[1]]
    # Fix the measured String Chamber return gain so local edits do not
    # change the room level in other phrases.
    wet *= 0.06679607
    return origin, bus + 0.34 * wet
