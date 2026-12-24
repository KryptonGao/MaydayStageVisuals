# /// script
# requires-python = ">=3.12,<3.13"
# dependencies = [
#   "numpy==2.5.5",
#   "scipy==1.18.1",
#   "pedalboard==0.9.26",
#   "demucs==4.1.0",
#   "torch==2.8.0",
#   "torchaudio==2.8.0",
#   "soundfile==0.14.0",
# ]
# ///
"""Assemble the three studio takes and the bowed parts on the concert clock."""

import argparse
import subprocess
import tempfile
from pathlib import Path

import numpy as np
import pedalboard as pb
import strings_gb
from scipy import signal
from scipy.io.wavfile import write

ROOT = Path(__file__).resolve().parents[2]
SR = 44100
END = 199.63
BEAT = 60 / 83
FIRST = 0.515
# source_second = show_second * speed + offset
SOURCES = {
    "a": (60, 1, 6.890, -2),
    "b": (130, 83 / 80, 44.694, -2),
    "c": (60, 83 / 82, -84.425, -1),
    "d": (141, 83 / 82, -84.425 + 112 * 60 / 82, -1),
}


def frame(t):
    return round(t * SR)


def beat(index):
    return FIRST + index * BEAT


def fade(t):
    return np.sin(0.5 * np.pi * np.clip(t, 0, 1)) ** 2


def layer(
    bus, track, start, stop, level=1.0, fadein=0.05, fadeout=0.05, origin=0, move=0
):
    """Place a track interval starting at show time 'start' with two raised-cosine ramps."""
    i, j = frame(start), frame(stop)
    k = frame(start - origin - move)
    sound = track[:, k : k + j - i]
    assert k >= 0 and sound.shape[-1] == (j - i), (k, start, stop, origin, move)
    envelope = np.ones(j - i, "f")
    n, m = frame(fadein), frame(fadeout)
    if n:
        envelope[:n] *= fade(np.arange(n) / n)
    if m:
        envelope[-m:] *= fade(np.arange(m)[::-1] / m)
    if isinstance(level, list):
        pts, values = zip(*level)
        envelope *= np.interp(np.arange(i, j) / SR, pts, values)
    else:
        envelope *= level
    bus[:, i:j] += sound * envelope


def stretch(wave, speed, shift=0, keep=False):
    return pb.time_stretch(
        np.ascontiguousarray(wave),
        SR,
        stretch_factor=float(speed),
        pitch_shift_in_semitones=float(shift),
        preserve_formants=keep,
    )


def hold_vowel(source, duration, speed):
    """Extend an already pitched vowel with phase-aligned stereo overlaps."""
    # Match adjacent cycles on both channels at once to keep the natural
    # timbre and stereo width even on the short final 明 syllable.
    hop, search = frame(0.032), frame(0.008)
    count = frame(duration)
    output = np.zeros((2, count + 2 * hop), dtype="f")
    output[:, : 2 * hop] = source[:, : 2 * hop]
    ramp = fade(np.arange(hop) / hop)
    mono = source.mean(axis=0).astype(float)
    power = np.r_[0, np.cumsum(mono * mono)]
    for i in range(hop, count, hop):
        target = round(i * speed)
        lo = max(0, target - search)
        hi = min(len(mono) - 2 * hop, target + search)
        overlap = output[:, i : i + hop].mean(axis=0)
        similarity = signal.correlate(mono[lo : hi + hop], overlap, mode="valid")
        energy = power[lo + hop : hi + hop + 1] - power[lo : hi + 1]
        offset = lo + np.argmax(similarity / np.sqrt(energy + 1e-9))
        output[:, i : i + hop] *= 1 - ramp
        output[:, i : i + hop] += source[:, offset : offset + hop] * ramp
        output[:, i + hop : i + 2 * hop] = source[:, offset + hop : offset + 2 * hop]
    return output[:, :count]


def read_intro():
    data = subprocess.check_output(
        [
            "ffmpeg",
            "-v",
            "error",
            "-i",
            str(ROOT / "九号球" / "九号球.mp3"),
            "-t",
            "69",
            "-ac",
            "2",
            "-ar",
            str(SR),
            "-f",
            "f32le",
            "-",
        ]
    )
    return np.frombuffer(data, dtype="<f4").reshape(-1, 2).T.copy()


def render(cache):
    """Transform stereo tracks with linked channels. Drums retain their recorded tuning."""

    def get(key, name):
        p = cache / f"{key}-{name}.npy"
        return np.load(p, mmap_mode="r")

    def prep(key, name):
        f = cache / f"live-{key}-{name}.npy"
        if not f.exists():
            print("Rendering", key, name, flush=True)
            _, speed, _, shift = SOURCES[key]
            data = read_intro() if name == "intro" else get(key, name)
            x = stretch(
                data,
                speed,
                shift if name != "drums" else 0,
                name in ("intro", "vocals"),
            )
            np.save(f, x)

    prep("a", "intro")
    for key in SOURCES:
        if key in "ab":
            prep(key, "drums")
            prep(key, "bass")
            prep(key, "other")
        prep(key, "vocals")


def make_mix(cache):
    def stem(key, name):
        return np.load(cache / f"live-{key}-{name}.npy", mmap_mode="r")

    def origin(key):
        start, speed, offset, _ = SOURCES[key]
        return (start - offset) / speed

    bus = np.zeros((2, frame(END)), dtype="f")

    def add(key, name, start, stop, *args, **kwargs):
        layer(bus, stem(key, name), start, stop, *args, origin=origin(key), **kwargs)

    # The reference begins partway through the intro. The nine-ball break in
    # the studio recording precedes that point. The band stays subdued through
    # the first chorus, so leave space for the guitar and lead vocal.
    layer(bus, stem("a", "intro"), 0, 57.98, 1.04, 0.48, 0.46, origin=-SOURCES["a"][2])
    add("a", "vocals", 57.52, 89.72, 1.09, 0.46, 0.5)
    add(
        "a",
        "other",
        57.52,
        90.08,
        [(58, 1), (60, 0.91), (84, 0.94), (88.7, 0.84)],
        0.46,
        1.1,
    )
    add("a", "bass", 57.52, 90.13, 0.85, 0.46, 0.75)
    add("a", "drums", 57.52, 88.33, 0.27, 0.46, 1.15)
    # Transition into the second chorus of 恒星的恒心, dropping the overlapping
    # words at the top of its drum fill. Keep the instrumental solo and bridge.
    add(
        "b",
        "drums",
        88.58,
        147.72,
        [
            (88.58, 0.65),
            (90.08, 0.98),
            (143, 0.98),
            (145.1, 0.72),
            (147.4, 0.75),
        ],
        0.31,
        0.45,
    )
    add("b", "bass", 89.99, 145.70, 0.96, 0.12, 0.33)
    add("b", "other", 89.58, 145.70, 0.98, 0.56, 0.33)
    add("b", "vocals", 90.32, 142.99, 0.98, 0.11, 0.23)
    # Lengthen only the sustained vowel before the modulation to 时光机.
    w = stem("b", "vocals")
    v = w[:, frame(142.76 - origin("b")) : frame(145.49 - origin("b"))]
    layer(
        bus, stretch(v, 0.575, 0, True), 142.76, 147.30, 0.97, 0.23, 0.38, origin=142.76
    )

    # Take only vocals from 时光机. Both backing stems contain the
    # studio piano, including in the section with bowed strings.
    add("d", "vocals", 146.86, 165.94, 1.25, 0.2, 0.12, move=0.01)
    add("c", "vocals", 165.82, 179.94, 1.98, 0.12, 0.12, move=0.02)

    def sustain(key, start, stop, speed, level, advance, overlap, release):
        # Leave the consonant and pitch attack untouched. Only draw out
        # the vowel, crossfading into the original performance.
        k = frame(start + advance - origin(key))
        length = frame((stop - start) * speed + 0.085)
        held = hold_vowel(stem(key, "vocals")[:, k : k + length], stop - start, speed)
        layer(bus, held, start, stop, level, overlap, release, origin=start)

    sustain(
        "c",
        179.82,
        182.54,
        0.236,
        [(179.82, 2), (181, 1.88), (182.2, 1.78)],
        -0.02,
        0.12,
        0.38,
    )

    # Measured displacement of transients in the stretched stems, in ms
    # per four beats. Apply each correction at the source before re-cutting.
    offset = {
        "drums": [
            98,
            102,
            106,
            110,
            114,
            112,
            106,
            98,
            90,
            88,
            94,
            98,
            102,
            106,
            110,
            114,
        ],
        "bass": [44, 42, 44, 48, 52, 48, 40, 32, 26, 20, 24, 28, 32, 36, 40, 38],
        "other": [42, 40, 42, 46, 50, 48, 40, 30, 22, 18, 22, 26, 30, 34, 38, 40],
    }

    def delay(name, src):
        if src == 140:
            return 0.03
        return offset[name][int((src - 204) // 4)] / 1000

    # New, separately voiced parts. No concert sound and no studio piano.
    start_strings, ensemble = strings_gb.render(beat)
    layer(
        bus,
        ensemble,
        start_strings,
        start_strings + ensemble.shape[1] / SR,
        [
            (147, 0.92),
            (158, 0.95),
            (166, 0.93),
            (169.3, 0.95),
            (170.1, 0.96),
            (172.45, 0.96),
            (173.32, 1.18),
            (176.4, 1.11),
            (179.56, 1),
            (180.85, 0.43),
        ],
        0.04,
        0.1,
        origin=start_strings,
    )

    # (destination, guitar, bass, semitones to shift the bass). The live
    # walk-down takes two extra beats before E, then D, C#, B and G.
    chords = [
        (204, 212, 212, 0),
        (206, 240, 240, 0),
        (208, 244, 244, 0),
        (210, 220, 220, 0),
        (212, 236, 236, 0),
        (214, 224, 224, 0),
        (216, 244, 244, 0),
        (218, 218, 218, 0),
        (220, 208, 208, 0),
        (222, 240, 208, -1),
        (224, 220, 216, 0),
        (226, 208, 216, -1),
        (228, 228, 228, 0),
        (230, 240, 240, 0),
        (232, 244, 244, 0),
        (234, 140, 140, 0),
        (240, 208, 208, 0),
        (242, 218, 218, 0),
        (244, 212, 212, 0),
        (246, 218, 232, 0),
    ]
    for dst, guitar, bass, shift in chords:
        start, stop = beat(dst) - 0.085, beat(dst + 2) + 0.015
        for name, src, level in [("bass", bass, 0.96), ("other", guitar, 0.85)]:
            if 220 <= dst < 228:
                level *= 0.71 if shift else 0.86
            if dst >= 236:
                level *= 0.81 if dst < 244 and name == "other" else 0.97
            if dst == 234:
                # Keep G ringing in the bass while the guitar releases.
                level = (
                    [(start, 0.94), (beat(235.68), 0.84), (stop, 0.34)]
                    if name == "bass"
                    else [
                        (start, 0.84),
                        (beat(234.37), 0.64),
                        (beat(234.85), 0.14),
                        (beat(235.25), 0.02),
                        (stop, 0),
                    ]
                )
            move = (dst - src) * BEAT - delay(name, src) - 0.012
            if name == "bass" and shift:
                k = frame(start - origin("b") - move)
                cut = stem("b", name)[:, k : k + frame(stop - start + 0.12)]
                layer(
                    bus,
                    stretch(cut, 1, shift),
                    start,
                    stop,
                    level,
                    0.1,
                    0.1,
                    origin=start,
                )
            else:
                add("b", name, start, stop, level, 0.1, 0.1, move=move)

    # The two short A hits answer 起 and 独. Delay C#m by an eighth,
    # allowing a breath before the rising strings over 空气.
    for dst, duration, src, velocity in [
        (236, 0.72, 248, 1),
        (237.5, 0.51, 220, 0.96),
        (238.5, 1.5, 240, 1.0),
    ]:
        start = beat(dst) - 0.059
        for name, gain in [("bass", 0.93), ("other", 0.85)]:
            length = duration + (0.12 if name == "bass" and dst < 238 else 0)
            stop = beat(dst + length) + 0.015
            release = 0.1 if dst == 238.5 else 0.18
            add(
                "b",
                name,
                start,
                stop,
                gain * velocity,
                0.058,
                release,
                move=(dst - src) * BEAT - delay(name, src) - 0.012,
            )

    # Half-time first phrase, full backbeat at the second 好后悔, a stop
    # on 机 and a quieter reply. All hits come from the same studio drum kit.
    def hit(dst, src, gain, length):
        move = (dst - src) * BEAT - delay("drums", src)
        add(
            "b",
            "drums",
            beat(dst) - 0.045,
            beat(dst) + length,
            gain,
            0.023,
            min(length * 0.23, 0.22),
            move=move,
        )

    def groove(dst, src, count, gain):
        add(
            "b",
            "drums",
            beat(dst) - 0.045,
            beat(dst + count) - 0.021,
            gain,
            0.023,
            0.065,
            move=(dst - src) * BEAT - delay("drums", src),
        )

    def half_time(bar, first, second, snare, gain):
        hit(bar, first, gain, 1.34 if first == 264 else 0.66)
        hit(bar + 1, 211.5, gain * 0.66, 0.31)
        hit(bar + 1.5, second, gain * 0.95, 0.31)
        hit(bar + 2, snare, gain, 0.67)

    for bar, first, second, snare in [
        (204, 264, 208, 205),
        (208, 236, 212, 209),
        (212, 264, 216, 213),
        (216, 244, 208, 217),
    ]:
        half_time(bar, first, second, snare, 0.96)
        if bar < 216:
            hit(bar + 3, 227.5, 0.7, 0.31)
            hit(bar + 3.5, 207.5, 0.54, 0.31)
    hit(218.5, 216, 0.87, 0.33)
    groove(219, 219, 1, 0.98)
    for bar, first in [(220, 236), (224, 240), (228, 244), (232, 236)]:
        hit(bar, first, 1, 0.68)
        groove(bar + 1, bar + 1, 1 if bar == 232 else 3, 1)
    hit(234, 264, 1.08, 1.52)
    half_time(236, 236, 212, 209, 0.8)
    hit(238.5, 236, 0.8, 0.32)
    hit(239, 211.5, 0.68, 0.32)
    hit(239.5, 227.5, 0.67, 0.32)
    # Syncopated kicks below 没人听, then one accent per syllable
    # leading into the downbeat on 明.
    for bar, first, second in [(240, 240, 208), (244, 244, 216)]:
        hit(bar, first, 0.74, 0.32)
        hit(bar + 0.5, second, 0.97, 0.32)
        hit(bar + 1, 211.5, 0.77, 0.32)
        hit(bar + 1.5, 227.5, 0.65, 0.32)
    hit(242, 213, 0.82, 0.67)
    hit(242.5, 236, 0.95, 0.67)
    hit(243.5, 211.5, 0.69, 0.32)
    for n, kick, snare in [(246, 236, 215), (247, 240, 223)]:
        hit(n, kick, 1.02, 0.66)
        hit(n, snare, 0.78, 0.66)

    # Guitar response, three pickups of 等着你 and the last unison hit.
    groove(248, 224, 4, 0.98)
    groove(252, 252, 4, 0.98)
    groove(256, 256, 4, 0.98)
    hit(260, 264, 0.93, 1.34)
    hit(260, 211, 0.72, 0.66)
    hit(262, 236, 0.98, 0.64)
    hit(262, 215, 0.86, 0.66)
    hit(263, 244, 1.0, 0.66)
    hit(263, 223, 0.88, 0.66)
    add("b", "drums", beat(264) - 0.046, END, 1, 0.023, 1.6, move=-0.105)
    for name in ["bass", "other"]:
        add(
            "b",
            name,
            beat(248) - 0.085,
            END,
            [(179, 0.97), (192, 0.97), (196.9, 1.42), (199.6, 0.56)],
            0.1,
            1.45,
            move=-delay(name, 256) - 0.009,
        )
    add("b", "vocals", 184.32, 191.54, 1, 0.105, 0.16, move=-0.06)
    sustain(
        "b",
        191.38,
        198.58,
        0.322,
        [(191.38, 1), (193.8, 1.06), (196.4, 1), (197.46, 0.9), (198.58, 0)],
        0.06,
        0.16,
        0.62,
    )
    return bus


def master(audio, cache):
    # Cut inaudible sub-bass. Soft look-ahead gain reduction operates on both
    # channels together, keeping the stereo image fixed.
    from scipy.ndimage import maximum_filter1d, uniform_filter1d

    audio = signal.sosfilt(
        signal.butter(2, 26, "highpass", fs=SR, output="sos"), audio
    ).astype("f")
    peak = np.abs(audio).max(0)
    peak = maximum_filter1d(peak, frame(0.014))
    gain = np.minimum(0.78, 0.90 / np.maximum(peak, 1e-5))
    gain = uniform_filter1d(gain, frame(0.012))
    audio *= gain
    print(
        "peak",
        float(abs(audio).max()),
        "rms dB",
        float(10 * np.log10((audio * audio).mean())),
    )
    assert np.isfinite(audio).all() and np.max(abs(audio)) < 1
    wav = cache / "master.wav"
    write(wav, SR, audio.T)
    dst = ROOT / "assets" / "medley.mp3"
    dst.parent.mkdir(exist_ok=True)
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-i",
            str(wav),
            "-map_metadata",
            "-1",
            "-metadata",
            "artist=五月天",
            "-metadata",
            "title=九号球 · 恒星的恒心 · 时光机",
            "-ar",
            str(SR),
            "-codec:a",
            "libmp3lame",
            "-b:a",
            "320k",
            str(dst),
        ],
        check=True,
    )


def run(cache):
    if any(
        not (cache / f"{key}-{stem}.npy").exists()
        for key in SOURCES
        for stem in ("drums", "bass", "other", "vocals")
    ):
        import separate

        separate.main(cache)
    render(cache)
    master(make_mix(cache), cache)


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument(
        "--cache", type=Path, help="Optional directory for reusing intermediate stems"
    )
    args = cli.parse_args()
    if args.cache:
        run(args.cache)
    else:
        with tempfile.TemporaryDirectory() as folder:
            run(Path(folder))
