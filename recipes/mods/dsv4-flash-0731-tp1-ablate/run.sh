#!/usr/bin/env bash
# run.sh — executed inside the container before serve (deepseek-v4-flash-0731-abliterated-exl3-tp1).
# Installs MiaAI-Lab/DeepSeek-v4-Flash-One-DGX-Spark's image-patch overlay (MIT, see
# LICENSE.MiaAI-Lab; source commit in files/SOURCE_COMMIT) into the 0xSero sparkinfer image.
# Upstream bind-mounts these files via docker compose; sparkrun has no per-recipe bind mounts,
# so they are copied over the image's copies here. The refusal-direction overlay
# (vllm/models/deepseek_v4/nvidia/model.py) is always installed: this recipe always ablates.
# The coalescer is upstream's copy-fallback version, patched to hardlink the blob a snapshot
# symlink points to (the image's version hardlinks the symlink itself, which dangles).
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
F="$HERE/files"

install_file() {  # src(relative to files/) dst
    install -D -m 0644 "$F/$1" "$2"
    echo "[dsv4-tp1] installed $2"
}

install_file sparkinfer/moe/fused_moe/_impl.py              /opt/sparkinfer/sparkinfer/moe/fused_moe/_impl.py
install_file sparkinfer/moe/_shared/kernels/tiny_decode.py  /opt/sparkinfer/sparkinfer/moe/_shared/kernels/tiny_decode.py
install_file sparkinfer/attention/_shared/mla/prefill.py    /opt/sparkinfer/sparkinfer/attention/_shared/mla/prefill.py
install_file sparkinfer/attention/_shared/mla/prefill_mg.py /opt/sparkinfer/sparkinfer/attention/_shared/mla/prefill_mg.py
install_file vllm/models/deepseek_v4/nvidia/dspark.py       /opt/vllm/vllm/models/deepseek_v4/nvidia/dspark.py
install_file vllm/models/deepseek_v4/nvidia/model.py        /opt/vllm/vllm/models/deepseek_v4/nvidia/model.py
install_file serve-ds4-flash.sh                             /opt/vllm/serve-ds4-flash.sh
install_file entrypoint-256k.sh                             /opt/recipe/scripts/entrypoint.sh
install_file coalesce_rank_sliced_exl3.py                   /opt/recipe/scripts/coalesce_rank_sliced_exl3.py
chmod 0755 /opt/vllm/serve-ds4-flash.sh /opt/recipe/scripts/entrypoint.sh
find /opt/sparkinfer /opt/vllm/vllm/models/deepseek_v4 -name '__pycache__' -type d -prune -exec rm -rf {} + 2>/dev/null || true

# Refusal direction (sha256 6e4d8a8f..., from drowzeys/keys-DeepSeekV4-Flash-GA-0731-Dspark-
# Abliterated-Anchored-Tensors, MIT). DSV4_ABLATE_FILE in the recipe points here.
install -D -m 0644 "$F/direction_r1.pt" /models/files/direction_r1.pt
echo "[dsv4-tp1] installed /models/files/direction_r1.pt"

# Upstream's boot fix for the 26.02 image (entrypoint-toolfix.sh): xgrammar>=0.2.4 for tool
# calling, then restore transformers. Needs PyPI reachable from the container.
bash "$F/entrypoint-toolfix.sh"
