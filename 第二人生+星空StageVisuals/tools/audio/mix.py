"""Rebuild the local 16:9 medley from the two user-supplied studio recordings.
Uses local Demucs stems for the pickup. See README.md for dependencies.
"""
import argparse
from pathlib import Path
from tempfile import TemporaryDirectory
from subprocess import check_output, run
import numpy as np
import pedalboard as pb
from scipy import signal

ROOT = Path(__file__).resolve().parents[2]
RATE = 44100
LENGTH = 7454 / 30
OUTPUT = ROOT / 'assets' / 'medley.m4a'


def n(sec):
    return round(sec * RATE)


def audio(song, start=0., length=300.):
    filename = ROOT / song / (song + '.mp3')
    # Start decoding one second early to prime the MP3 bit reservoir.
    seek = max(0., start - 1.)
    raw = check_output(['ffmpeg', '-v', 'error', '-ss', str(seek), '-i', str(filename),
                        '-ss', str(start - seek), '-t', str(length), '-ar', str(RATE),
                        '-ac', '2', '-f', 'f32le', '-'])
    return np.frombuffer(raw, 'f').reshape(-1, 2).copy()


def fade(t, a, b):
    """Continuous equal-slope joins at either end."""
    return .5 - .5 * np.cos(np.pi * np.clip((t - a) / (b - a), 0., 1.))


def stretch(x, tempo=84/85, voice=False):
    """Keep the key. Use transient preservation for speech and a soft attack for pads."""
    processed = pb.time_stretch(
        x.astype('f').T.copy(), RATE, tempo, 0, high_quality=True,
        preserve_formants=voice, transient_mode='crisp' if voice else 'smooth')
    return processed.T.copy()


def band(x, low, high):
    sos = signal.butter(2, [low, high], btype='bandpass', fs=RATE, output='sos')
    return signal.sosfilt(sos, x, axis=0).astype('f')


def rms(x):
    return np.sqrt(np.mean(x**2))


def room(x, pre, decay, lo, hi, seed):
    """Stereo convolution reverb. Its only input is the supplied recording."""
    rng = np.random.default_rng(seed)
    t = np.arange(n(decay * 2.5)) / RATE
    impulse = band(rng.standard_normal((len(t), 2)), lo, hi)
    impulse *= (fade(t, pre, pre + .063) * np.exp(-t / decay))[:, None]
    wet = signal.fftconvolve(x, impulse, axes=0)[:len(x)]
    return wet * (rms(x) / max(rms(wet), 1e-8))


def opening(cache):
    """Mix the vocal-led opening without the full-band studio chorus."""
    start = n(3.62)  # extracted window begins at 190 s in the original recording
    fragment = slice(start, start + n(27.6))
    with np.load(cache / 'life.npz') as life, np.load(cache / 'lead.npz') as lead:
        vocals = .32 * life['vocals'][fragment] + .68 * lead['vocals'][fragment]
        keys = life['piano'][fragment]
        guitar = life['guitar'][fragment]
        bass = life['bass'][fragment]
    with np.load(cache / 'sky.npz') as sky:
        strings = sky['guitar'][n(11.64):n(14.72)]
        drums = sky['drums']

    t = np.arange(n(34)) / RATE

    def place(x, where=0):
        z = np.zeros((len(t), 2), dtype='f')
        z[n(where):n(where) + len(x)] = x
        return z

    # Favour the centred lead over its wide backing doubles. Keep the breath
    # before the first line, but remove the preceding cut-off studio lyric.
    vox = stretch(.62 * vocals + .38 * vocals.mean(axis=1, keepdims=True), voice=True)
    held = stretch(vox[n(24.98):n(27.4)], tempo=.51, voice=True)
    cut = fade(t, 25.12, 25.37)[:, None]
    v = place(vox) * (1 - cut) + place(held, 24.85) * cut
    v *= ((.96 - .12 * fade(t, 4.15, 5.15) - .05 * fade(t, 24.8, 26.15)) *
          fade(t, .8, 1.03) * (1 - fade(t, 28.13, 28.64)))[:, None]
    v = band(v, 78, 17500)
    wet = room(v, .046, .46, 205, 7200, 147)
    verb = wet * (.34 + .04 * fade(t, 17.4, 24.64) + .082 * fade(t, 26.1, 28.1))[:, None]

    # The sustained part of the piano/guitar sits behind the lead. No drum
    # track, and no dry rhythmic bass line from the first song at any point.
    bed = band(place(stretch(.57 * keys + .43 * guitar)), 146, 2400)
    send = room(bed, .025, .47, 155, 1970, 47)
    intro = 1 - fade(t, .55, 1.68)
    rise = fade(t, 4.22, 5.14)
    lift = fade(t, 9.3, 14.1)
    pad = bed * .18 + send * .87
    pad *= ((.12 + 1.36 * intro + .38 * rise + .34 * lift) *
            fade(t, 0., .09) * (1 - fade(t, 23.95, 25.34)))[:, None]
    low = room(band(place(stretch(bass)), 74, 225), .024, .29, 85, 210, 54)
    low *= (.123 * fade(t, 12.83, 13.34) * (1 - fade(t, 21.7, 23.95)))[:, None]

    # Extend the closing chord under the held syllable. Let the upper strings
    # from the second recording take over before the drum pickup.
    chord = place(stretch(guitar[n(24.45):n(25.78)], tempo=.254), 24.41)
    chord = band(chord, 135, 2800)
    swell = chord * .53 + room(chord, .043, .51, 190, 2950, 58) * .84
    curve = fade(t, 24.52, 25.66) * (1 - fade(t, 27.32, 28.93))
    swell *= (.052 / rms(swell[n(26):n(28)]) * curve)[:, None]
    g = band(place(stretch(strings, tempo=.748), 26.31), 140, 3120)
    halo = room(g, .017, .45, 190, 3050, 23)
    swell += (.39 * g + .77 * halo) * (fade(t, 27.43, 28.72) *
                                      (1 - fade(t, 29.54, 30.67)))[:, None]
    return v + verb + pad + low + swell, drums


def build(cache):
    intro, drums = opening(cache)
    sky = audio('星空')
    mix = np.zeros((n(LENGTH), 2), dtype='f')
    mix[:len(intro)] = intro

    # Two accented hits in the actual studio pickup line up with the live
    # cut at 29.58 and 29.76 s. The full studio band arrives at 30.30 s.
    jump = n(16 * 4 * 60 / 84)
    shift = jump - n(30.120)
    seam, end = n(58.03), n(58.245)
    t = (np.arange(len(drums)) + shift) / RATE
    beat = .38 * fade(t, 29.03, 29.20) + .62 * fade(t, 29.42, 29.57)
    band_in = fade(t, 29.52, 30.30)
    sky_a = sky[:end].copy()
    sky_a[:len(drums)] = (sky[:len(drums)] * band_in[:, None] +
                          drums * ((1 - band_in) * beat)[:, None])

    # The live cut skips 16 bars. Both parts keep the same studio clock.
    cross = fade(np.linspace(0, 1, end-seam), 0., 1.)[:, None] * np.pi / 2
    sky_a[seam:] *= np.cos(cross)
    mix[shift:end+shift] += sky_a
    sky_b = sky[seam+jump:len(mix)-shift+jump]
    sky_b[:end-seam] *= np.sin(cross)
    mix[seam+shift:] += sky_b
    mix[-n(2.):] *= fade(np.linspace(1, 0, n(2.)), 0., 1.)[:, None]
    mix *= .85 / np.max(np.abs(mix))
    return mix


def encode(mix):
    OUTPUT.parent.mkdir(exist_ok=True)
    encoders = check_output(['ffmpeg','-hide_banner','-encoders'], text=True)
    codec = (['-c:a','aac_at','-aac_at_quality','2','-aac_at_mode','cvbr']
             if 'aac_at ' in encoders else ['-c:a','aac'])
    # The last Apple AAC packet may be all padding. Keep the edit list and
    # presentation length equal to the reference's 7,454 video frames.
    trim = (f"noise=drop='gte(pts,{len(mix)})',"
            f"setts=duration='min(DURATION,{len(mix)}-PTS)'")
    run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(RATE),'-ac','2',
         '-i','-', *codec, '-b:a','288k', '-bsf:a',trim,
         '-movflags','+faststart','-movie_timescale',str(RATE),
         '-metadata','title=第二人生 + 星空', '-metadata','artist=五月天',
         str(OUTPUT)], input=mix.astype('<f4').tobytes(), check=True)


def render(cache):
    if not all((cache / (stem + '.npz')).exists() for stem in ['life', 'lead', 'sky']):
        from separate import prepare
        prepare(cache)
    encode(build(cache))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--stems', type=Path, help='Optional reusable local separation cache')
    args = parser.parse_args()
    if args.stems:
        render(args.stems)
    else:
        with TemporaryDirectory() as folder:
            render(Path(folder))
