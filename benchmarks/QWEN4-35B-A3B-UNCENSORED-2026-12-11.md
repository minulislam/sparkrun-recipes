# Qwen4-35B-A3B uncensored NVFP4 on gb10-solo — 2026-12-11

## Result

**VERIFIED and quick-benchmarked** with `recipes/qwen/qwen4-35b-a3b-uncensored-nvfp4-tp1.yaml` through sparkrun 0.4.2 on one DGX Spark (GB10). The serving container was left running at `http://127.0.0.1:8000/v1` with served model name `qwen4-35b-a3b-uncensored`.

## Configuration

- Model: `jnjn/Qwen4-35B-A3B-Spark-UC-NVFP4`
- Revision: `7eab17d1e0812ed32c1fbc2ba87a8c36d7e4051d` (jnjn v0.2)
- Runtime: `vllm/vllm-openai:qwen4`, vLLM `0.1.dev26393+gf247de72b`, retagged locally as `spark-forge/vllm-qwen4:f247de72`
- TP1, native `max_model_len=1048576`, baseline without speculative decoding
- FP8 KV cache, FP8 indexer KV, `gpu_memory_utilization=0.52`
- Safetensors loader; Engram `disk_offload=true`, `cpu_offload=false`
- FlashInfer autotune disabled; `VLLM_USE_RUST_FRONTEND=1`
- Local checkpoint and NAS backup: 11/11 shards, 41.82 GiB, no incomplete or symlinked blobs

## Startup and memory

- Port open: 120.411 s; HTTP ready: 120.441 s; first-token readiness: 120.740 s
- Model loading: 22.37 GiB in 25.91 s
- Available KV cache: 37.7 GiB, 3,690,576 tokens, 3.52× native context
- Post-benchmark `nvidia-smi`: 62,261 MiB for the engine process
- Host available memory after the probes: 49 GiB

## Live HTTP probes

| Probe | Result |
|---|---|
| `GET /v1/models` | HTTP 200; served id `qwen4-35b-a3b-uncensored`; `max_model_len=1048576` |
| Math, thinking off | HTTP 200; content `391` for `17 * 23` |
| Tool calling | HTTP 200; `get_weather` with `{"city":"Dhaka"}` |
| Vision | HTTP 200; answered `red` for a generated 64×64 red PNG |
| Over-limit prompt | HTTP 400; prompt had 1,048,624 tokens and was rejected before generation |
| Engine after all probes | Healthy; 8/8 non-empty answers in the concurrency sample |

## Quick throughput sample

Thinking disabled, temperature 0, end-to-end wall time including HTTP. This is a small baseline sample, not a full llama-benchy ladder.

| Concurrency | Completion tokens | Wall time | Output throughput |
|---|---:|---:|---:|
| 1 | 128 | 3.443 s | 37.18 tok/s |
| 8 | 512 | 4.075 s | 125.63 tok/s aggregate |

## max_num_seqs 4 vs 8 (2026-12-19)

Python frontend (`VLLM_USE_RUST_FRONTEND=0`), 256 output tokens with `ignore_eos`, streaming, direct to vLLM on gb10 while live traffic held 1-3 sequences. Two runs each; per-request is decode tok/s after the first token.

| Concurrency | seqs 4: per-request / aggregate / TTFT | seqs 8: per-request / aggregate / TTFT |
|---|---|---|
| 1 | 30.0-30.1 / 29.6-29.7 / 0.12 s | 31.0-32.1 / 29.8-31.6 / 0.12-0.33 s |
| 2 | 27.1-29.3 / 53.1-57.7 / 0.12-0.17 s | 26.1 / 51.5 / 0.13 s (second run hit a live long prefill: 13.0) |
| 4 | 29.0-30.8 / 57.3-61.5 / 3.8-4.6 s | 20.9-23.9 / 82.5-94.4 / 0.13-0.15 s |
| 8 | 28.6-29.5 / 58.1-73.1 / 7.8-13.7 s | 23.4-24.7 / 91.6-101.5 / 3.0-3.2 s |

At 4 the live traffic already filled the extra slots, so requests queued (TTFT). 8 keeps single-request speed and raises aggregate by about 40-60%. The recipe now ships 8.

## Failed configurations ruled out

- jnjn v0.3 revision `b2b09e5a3f2a38980bb4b7b572df0ce2078fa266` adds `lm_head.weight_scale`; both the eugr dev58 and dedicated f247de72 vLLM builds reject it because `Qwen4Exp*` exposes only `lm_head.weight`. The recipe therefore pins v0.2, whose index contains only `lm_head.weight`.
- eugr dev58 also failed to load jnjn's MTP head. This recipe is baseline-only and does not claim MTP support.
- The first baseline attempt pinned the Engram table on the CPU outside the GPU budget. The verified route uses the dedicated Qwen4 image and file-backed Engram disk offload instead.
