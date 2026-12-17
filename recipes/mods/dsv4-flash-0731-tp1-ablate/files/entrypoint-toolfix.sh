#!/usr/bin/env bash
# Boot fix for NVIDIA 26.02 vLLM + xgrammar 0.1.27 tool-calling 500.
# https://forums.developer.nvidia.com/t/nvcr-io-nvidia-vllm-26-07-py3-tool-calling-requests-500/378582/1
# vLLM build calls xgrammar.normalize_tool_choice (exists >= 0.2.4) but the
# image pins xgrammar==0.1.27. Upgrade xgrammar, then restore transformers
# (pip would otherwise downgrade it as a side effect).
set -Eeuo pipefail
PY=/opt/runtime-venv/bin/pip
# pip prints a benign "dependency resolver" ERROR to stderr even on success
# (expected: upgrading xgrammar conflicts with vllm's pin). Capture stderr and
# only surface it if pip actually fails.
err="$(mktemp)"
# spark-forge: hold apache-tvm-ffi at the image's 0.1.10. An unpinned upgrade pulls 0.1.16,
# which breaks tilelang's bundled tvm ("attribute '__dict__' of 'type' objects is not writable")
# and kills the engine at memory profiling (tilelang is required for mhc).
"$PY" install -q -U "xgrammar>=0.2.4" "apache-tvm-ffi==0.1.10" 2>"$err" || { cat "$err" >&2; exit 1; }
"$PY" install -q "transformers==5.13.1" 2>"$err" || { cat "$err" >&2; exit 1; }
rm -f "$err"
"$PY" check >/dev/null 2>&1 || true
echo "[toolfix] xgrammar upgraded, transformers restored" >&2
