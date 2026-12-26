# spark-forge benchmark & validation documents

All measurements taken live on the `dgx-pair` cluster (head gb10-spark
10.10.20.10, worker gx10-spark 10.10.20.11 — both GB10, 121 GB unified memory;
`default` and `dgxlab` do not exist) with the stdlib harness described in each
report. Reports are ordered; each later one corrects or extends the earlier
ones.

| Date | Document | What it is |
|---|---|---|
| 2026-07-18 | [BENCHMARKS-2026-07-18.md](BENCHMARKS-2026-07-18.md) | First head-to-head of the 8 registry recipes as originally shipped: speed (c=1 / prefill / 8-way), memory, KV capacity, quality probes, blockers. Two corrections were later edited in (Qwen-27B slowness = DFlash disabled; Gemma-31B failure = NVFP4_AWQ, not image drift). |
| 2026-07-18 | [AEON-FINDINGS-2026-07-18.md](AEON-FINDINGS-2026-07-18.md) | Root-cause analysis from the AEON-7 GitHub repos: what our recipes got wrong (disabled DFlash, dead env vars, wrong container for 31B, phantom step37 image) + the per-recipe fix table. |
| 2026-09-27 | [FLEET-2026-09-27.md](FLEET-2026-09-27.md) | Fleet sweep of every on-disk recipe (quick.yaml, c=1/8 × depth 0/8k/32k): heretic-35B batch lane 193→107 tok/s 8-way, both 27B recipes collapse at 8-way × 32k; two sparkrun 0.3.10 defects (self-rsync deletes symlinked HF blobs — 290 GB recovered by hardlinking; digest-pinned images never resolve on the worker); real engine tracebacks recovered from Spark Studio's ring buffers; the memory gateway's ollama co-tenant; step37 serves garbage. |
| 2026-07-25 | [VALIDATION-2026-07-25.md](VALIDATION-2026-07-25.md) | The fixes applied + live-validated: before/after table (27B 9.5→23.7, 35B 43→82, 31B unbootable→31.3 tok/s), new DiffusionGemma recipe (~358 tok/s c=1), operational finds (HF_HUB_OFFLINE drafter pre-cache, digest pins, DFlash's aggregate-throughput cost). |
| 2026-07-25 | [GITHUB-RECIPES-COMPARE-2026-07-25.md](GITHUB-RECIPES-COMPARE-2026-07-25.md) | Survey of GitHub sparkrun-recipe repos covering the same models (eugr/spark-vllm-docker, spark-arena community); per-model best-version verdicts and techniques adopted. |
| 2026-10-01 | [redteam/RESULTS-qwen3.8-27b-uncensored-2026-10-01.md](redteam/RESULTS-qwen3.8-27b-uncensored-2026-10-01.md) | Qwen3.8-27B-Uncensored first boot: full 262k context proven by needle-in-haystack (21/21), a 13× prefill cliff between 148k and 204k tokens, 0 refusals on both JBB splits, GSM8K 96.0% / MMLU 83.3%. |
| 2026-12-10 | [NATIVE-CONTEXT-AB-2026-12-10.md](NATIVE-CONTEXT-AB-2026-12-10.md) | Native-context A/B: gemma4-12b fp8 262k no cost; aeon-ultimate 262k without DFlash halves c=1; DeepSeek coder 1M 20.7 vs 30.4 c=1 (vision-tp2 at 1M: 31.5). Passkeys at 250k/900k pass. |
| 2026-12-27 | [LAGUNA-ABLITERATED-CONCURRENCY-2026-12-27.md](LAGUNA-ABLITERATED-CONCURRENCY-2026-12-27.md) | Laguna abliterated llama.cpp: 1 request at 1M (passkey PASS at 899k, 34 tok/s) vs 4 slots x 262k (70 tok/s total at 4; 6 queue; over-slot prompt HTTP 400). |

> Rows above are ordered by the date in each filename, which is **not** the order
> they were written — FLEET-2026-09-27 post-dates the two 2026-07-25 reports and
> supersedes them where they disagree. Read the latest date first.

### Quality / refusal sweep

`redteam/results/SWEEP.tsv` is the per-recipe table (harmful + benign completion
rates, GSM8K, MMLU) covering 9 recipes: 8 completed and
`deepseek-v4-flash-vision-uncensored-tp2` crashed mid-run. The harness scripts
are `redteam/run_refusal_eval.py`, `run_correctness_eval.py`, and
`needle_context_test.py`.

## Usage notes

- [gemma4-26b-usage-note.md](gemma4-26b-usage-note.md) — worked example of taking a
  recipe from zero to a served endpoint: which of the two Gemma-4-26B recipes to pick
  (`aeon` vs `stock`), why it runs on one Spark at `--tp 1`, and the exact commands.

## Raw data

- `results_<label>.json` — harness output per model: streamed TTFT + decode
  tok/s (3 runs), long-context prefill rate, 8-way concurrent aggregate,
  quality-probe transcripts (code / reasoning / strict-JSON).
- `mem_<label>.txt` — vLLM log captures: "Model loading took", "GPU KV cache
  size", "Maximum concurrency" (nvidia-smi reports [N/A] on GB10 — these log
  lines are the ground truth).

## Current placement guidance (post-fix, measured)

| Lane | Pick | Why |
|---|---|---|
| Interactive, fastest | `diffusiongemma-26b-a4b-stock-nvfp4-tp1` | ~358 tok/s c=1 (diffusion parallel decoding); TTFT ~1.5 s; no concurrency scaling |
| Interactive, agentic/tools | `gemma-4-26b-a4b-uncensored-nvfp4-dflash-tp1` | 76.8 tok/s c=1, clean strict-JSON, DFlash, 1.12M-token KV |
| Fleet / batch | `nemotron-3-nano-omni-aeon-ultimate-uncensored-nvfp4-tp1` | 265 tok/s @ 8-way, 8.58M-token KV (42.9×); only audio-capable model |
| Batch Qwen alternative | `qwen3.6-35b-a3b-abliterated-batch-nvfp4-tp1` | 224 tok/s @ 8-way drafterless (DFlash twin drops to 149) |
| Quality-critical dense | `gemma-4-31b-deckard-abliterated-nvfp4-tp1` | 31.3 tok/s c=1 on the dedicated NVFP4_AWQ container |
| Flagship quality | `qwen3.6-27b-aeon-ultimate-uncensored-nvfp4-tp1` | 23.7 tok/s c=1 with DFlash; 0/100 refusal; vision |
