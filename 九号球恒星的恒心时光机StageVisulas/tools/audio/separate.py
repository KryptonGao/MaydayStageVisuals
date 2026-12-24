"""Separate the supplied studio masters for the short instrumental crossovers."""

import random
import subprocess
import sys
from pathlib import Path

import numpy as np
import torch
from demucs.apply import apply_model
from demucs.pretrained import get_model

ROOT = Path(__file__).resolve().parents[2]
RATE = 44100


def decode(name, start=0, end=None):
    command = [
        "ffmpeg",
        "-loglevel",
        "error",
        "-ss",
        str(start),
        "-i",
        str(ROOT / name / (name + ".mp3")),
    ]
    if end is not None:
        command += ["-t", str(end - start)]
    command += ["-ac", "2", "-ar", str(RATE), "-f", "f32le", "-"]
    return (
        np.frombuffer(subprocess.check_output(command), dtype="<f4")
        .reshape(-1, 2)
        .T.copy()
    )


def main(cache):
    cache.mkdir(parents=True, exist_ok=True)
    random.seed(83)
    torch.set_num_threads(min(torch.get_num_threads(), 5))
    model = get_model("htdemucs")
    for name, key, start, end in [
        ("恒星的恒心", "b", 130, 254),
        ("时光机", "c", 60, 104),
        ("时光机", "d", 141, 188),
        ("九号球", "a", 60, 102),
    ]:
        if all((cache / f"{key}-{source}.npy").exists() for source in model.sources):
            continue
        print("Separating", name, start, "–", end, flush=True)
        mix = torch.from_numpy(decode(name, start, end))
        ref = mix.mean(0)
        outputs = (
            apply_model(
                model,
                ((mix - ref.mean()) / ref.std())[None],
                device="cpu",
                shifts=1,
                overlap=0.25,
                progress=True,
            )[0]
            * ref.std()
            + ref.mean()
        )
        for source, channel in zip(model.sources, outputs):
            np.save(cache / f"{key}-{source}.npy", channel.numpy())


if __name__ == "__main__":
    main(Path(sys.argv[1]))
