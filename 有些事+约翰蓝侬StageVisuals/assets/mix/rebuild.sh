#!/bin/bash
# Rebuild from the supplied MP3s and LRCs on macOS. Outputs stay here for audition.
set -eu
cd "$(dirname "$0")"
uv venv --allow-existing --python 3.12 .venv
uv pip install --python .venv/bin/python onnxruntime==1.32.0 scipy==1.18.1 numpy==2.5.5
if ! test -f rubber.dylib; then
  curl --retry 3 --retry-all-errors -fLsS https://breakfastquay.com/files/releases/rubberband-4.0.0.tar.bz2 -o rb.tar.bz2
  tar xjf rb.tar.bz2
  clang++ -std=c++17 -O3 -dynamiclib -framework Accelerate rubberband-4.0.0/single/RubberBandSingle.cpp -o rubber.dylib
fi
if ! test -f inst.onnx; then
  curl --retry 3 --retry-all-errors -fLsS https://github.com/TRvlvr/model_repo/releases/download/all_public_uvr_models/UVR-MDX-NET-Inst_HQ_3.onnx -o inst.onnx
fi
.venv/bin/python - <<'PY'
from separate import separate
from stretch import prepare
for i, a, b, transpose in [
    ('有',55,68,-2), ('有',175,216,-2), ('约',183,206,0), ('约',132,148,0), ('约',113,128,0),
    ('有',124,147,-2), ('约',55,96,2)
]:
    separate(i, a, b)
    prepare(i, a, b, transpose, True)
prepare('约',87,206,0)
PY
.venv/bin/python assemble.py
.venv/bin/python master.py
.venv/bin/python times.py
ffprobe -hide_banner candidate.mp3
