"""Separate just the supplied studio sections used for the opening.
Run once, optionally keeping the temporary stems outside the project.
"""
from pathlib import Path
import random
import subprocess
import sys

import numpy as np
import torch
from demucs.apply import apply_model
from demucs.pretrained import get_model

ROOT = Path(__file__).resolve().parents[2]
RATE = 44100


def separate(cache, model_name, name, path, start, length, shifts):
    cache.mkdir(exist_ok=True, parents=True)
    outfile = cache / (name + '.npz')
    if outfile.exists():
        return
    print(f'{model_name}  {name}', flush=True)
    random.seed(542)
    torch.manual_seed(542)
    torch.set_num_threads(min(torch.get_num_threads(), 5))
    model = get_model(model_name)
    audio = subprocess.check_output([
        'ffmpeg', '-v', 'error', '-ss', str(start), '-i', str(path),
        '-t', str(length), '-ac', '2', '-ar', str(RATE), '-f', 'f32le', '-'])
    mix = torch.from_numpy(np.frombuffer(audio, '<f4').reshape(-1, 2).T.copy())
    mono = mix.mean(0)
    with torch.no_grad():
        separated = apply_model(model, ((mix - mono.mean()) / mono.std())[None],
                                device='cpu', shifts=shifts, overlap=.4,
                                progress=False)[0] * mono.std() + mono.mean()
    np.savez(outfile, **{s: channel.T.contiguous().numpy()
                         for s, channel in zip(model.sources, separated)})
    print('Wrote', outfile, flush=True)


def prepare(cache):
    first = ROOT / '第二人生' / '第二人生.mp3'
    separate(cache, 'htdemucs_6s', 'life', first, 190, 35, 2)
    separate(cache, 'htdemucs', 'lead', first, 190, 35, 2)
    separate(cache, 'htdemucs_6s', 'sky', ROOT / '星空' / '星空.mp3', 0, 24, 1)


if __name__ == '__main__':
    prepare(Path(sys.argv[1]))
