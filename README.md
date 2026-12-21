# sparkrun-recipes

[sparkrun](https://sparkrun.dev) v2 recipes for serving NVFP4 (and a few other
quant) LLMs on a two-node DGX Spark pair. The registry this repo publishes is
named `spark-forge`.

This is a recipe and benchmark registry, not an application. There is nothing
to build — you consume it through the `sparkrun` CLI.

**[`INDEX.md`](INDEX.md) is the source of truth** for every recipe's status and
measured numbers. Vocabulary follows [`CONTEXT.md`](CONTEXT.md): *verified*
means the model **answered a request on this pair**; a lint or dry run never
qualifies. Not every recipe here is verified, and verified is not the same as
production-ready.

> [!NOTE]
> 54 YAML files live under [`recipes/<family>/`](recipes). Status is mixed:
> many former MiaAI-Lab ports have since been verified on this pair; some
> remain lint-only; some serve but are **unfit**; some have no weights on disk.
> Two load-bearing caveats: `deepseek-v4-flash-vision-uncensored-tp2` was
> verified and then **crashed under 200 sustained requests**; Step-3.7 TP=2
> launched coherent then wedged — **do not put it in a serving rotation**.

## Cluster

| | |
|---|---|
| Cluster name | **`dgx-pair`** (sparkrun default; `default` and `dgxlab` do not exist) |
| Also defined | `dgx-pair-ep`, `gb10-solo`, `gx10-solo` |
| Head | `gb10-spark` — `10.10.20.10` |
| Worker | `gx10-spark` — `10.10.20.11` |
| Endpoint | `http://10.10.20.10:8000/v1` |

Both nodes are GB10 with about 121 GiB unified memory.

## Quick start

```bash
# from a local recipe file
sparkrun run ./recipes/gemma/diffusiongemma-26b-a4b-stock-nvfp4-tp1.yaml --cluster dgx-pair --tp 1 --no-follow

# or, after refreshing the registry, by name
sparkrun registry update spark-forge
sparkrun run @spark-forge/diffusiongemma-26b-a4b-stock-nvfp4-tp1 --cluster dgx-pair --tp 1

# stop (same flags as run)
sparkrun stop ./recipes/<family>/<file>.yaml --cluster dgx-pair --tp 1
```

> [!TIP]
> Always `--dry-run` a recipe before launching it, and use `--no-follow` for
> scripted launches. Check [`MODELS.md`](MODELS.md) first: a correct recipe
> still fails if its checkpoint is a stub.

## Recipes

63 recipes live in [`recipes/<family>/`](recipes), registered under
`spark-forge`. Full details, placement guidance, and every measured number are
in [`INDEX.md`](INDEX.md) — the notes below are a pointer, not the source of
truth.

- **Headline table** (INDEX rows 1–9, 11): the original AEON / GB10 set with
  live speed numbers. Row 11 (`gemma-4-26b-a4b-uncensored-nvfp4-tp1`) is the no-DFlash
  fallback; INDEX records its throughput as untested.
- **MiaAI-Lab ports** (INDEX rows 16–38, gaps are retired numbers): auto-ported
  from [MiaAI-Lab](https://github.com/MiaAI-Lab) `start.sh` scripts. **Unverified
  by default — check the row.** Several now carry a dated `VERIFIED` /
  `MEASURED` note (Laguna, Inkling, Nemotron-3.5 Lightning, Qwen3.6-35B NVIDIA,
  Qwen3.8-27B). Rows without that note have not answered a request here.
- **Third-party / later recipes** (INDEX rows 39+): uncensored routes, pooling
  runners, Flash-Next solos, Bolt-74B, GLM-5.3, DeepSeek, MiniMax. Status
  ranges from verified and benchmarked through unfit (garbage output or a
  kernel that will not load) to unbenchmarked because the weights are a
  metadata stub.

Quick launch examples:

```bash
# Single-node (TP=1)
sparkrun run ./recipes/qwen/qwen3.8-27b-stock-nvfp4-tp1.yaml --cluster dgx-pair --tp 1 --dry-run
# Multi-node (TP=2) — needs the pair, and weights on both nodes
sparkrun run ./recipes/deepseek/deepseek-v4-flash-0731-stock-tp2.yaml --cluster dgx-pair --tp 2 --dry-run
# SGLang
sparkrun run ./recipes/qwen/qwen3.8-27b-stock-nvfp4-radix-tp1-sglang.yaml --cluster dgx-pair --tp 1 --dry-run
```

### Two-node layout

Independent replicas beat TP=2 on GB10 for anything that fits on one node:

- **Spark A (head):** `diffusiongemma` (interactive) or `qwen36-27b` (flagship quality)
- **Spark B (worker):** `nemotron-3-nano-omni-aeon-ultimate-uncensored-nvfp4-tp1` or `qwen3.6-35b-a3b-abliterated-batch-nvfp4-tp1` (fleet lane) — `--hosts 10.10.20.11`
- **Or**, for a model too large for a single node: both nodes → `minimax-m2.7-stock-nvfp4-tp2` TP=2 (verified 2026-09-29 at full 196k context)

INDEX lists the current two-node recipes (DeepSeek, GLM-5.3, Flash-Next,
Inkling, Step-3.7, Hy3, Leanstral, MiniMax, Nemotron Super). Read the row
before launching: several need `--cluster dgx-pair-ep`, several have no worker
copy of the weights, and Step-3.7 TP=2 is documented as **do not put this in a
serving rotation**.

## Conventions

> [!WARNING]
> `gpu_memory_utilization` above ~0.82 NVRM-OOMs at boot on GB10's unified
> memory — stay in the 0.70–0.82 range.

- Containers use **immutable tags** (dated or digest), not `:latest`. Digest
  pins failed to ship to the worker on sparkrun 0.3.10; a dated tag is usually
  the right form. See [`IMAGE-POLICY.md`](IMAGE-POLICY.md).
- `executor_config: {entrypoint: ""}` is required when the image bakes
  `ENTRYPOINT ["vllm","serve"]`.
- `VLLM_CACHE_ROOT=/cache/huggingface/.vllm_cache` persists the FlashInfer
  autotune cache across runs.
- DFlash recipes need **BF16 KV** (never pair `--kv-cache-dtype` with a
  drafter) and the drafter **pre-cached** in the head node's Hugging Face cache
  — serve containers run `HF_HUB_OFFLINE=1`.
- Qwen recipes use `--reasoning-parser qwen3 --tool-call-parser qwen3_coder`
  (verified live; `qwen3_xml` also works, `hermes` does not).
- Never enable NCCL symmetric memory on SM121.
- Two-node comm pins live in the `dgx-pair` cluster definition, not in recipes.

## Benchmarks

Measurements in this repo were taken live on this pair.
[`benchmarks/README.md`](benchmarks/README.md) indexes every report plus the
raw per-recipe `results_*.json` and `mem_*.txt` data:

| Date | Report | Contents |
|---|---|---|
| 2026-07-18 | [BENCHMARKS-2026-07-18.md](benchmarks/BENCHMARKS-2026-07-18.md) | First head-to-head of the 8 original recipes: speed, memory, KV capacity, quality probes |
| 2026-07-18 | [AEON-FINDINGS-2026-07-18.md](benchmarks/AEON-FINDINGS-2026-07-18.md) | Root-cause analysis from the AEON-7 GitHub repos, with a per-recipe fix table |
| 2026-07-25 | [VALIDATION-2026-07-25.md](benchmarks/VALIDATION-2026-07-25.md) | Fixes applied and re-validated (27B 9.5→23.7 tok/s, 35B 43→82, 31B unbootable→31.3), plus the new DiffusionGemma recipe |
| 2026-07-25 | [GITHUB-RECIPES-COMPARE-2026-07-25.md](benchmarks/GITHUB-RECIPES-COMPARE-2026-07-25.md) | Comparison against community recipe repos (eugr, spark-arena) and what was adopted from each |
| 2026-09-27 | [FLEET-2026-09-27.md](benchmarks/FLEET-2026-09-27.md) | Fleet sweep of every on-disk recipe (c=1/8 × depth 0/8k/32k), two sparkrun 0.3.10 defects, and the recipes that serve but fail coherence |
| 2026-10-01 | [redteam/RESULTS-qwen3.8-27b-uncensored-2026-10-01.md](benchmarks/redteam/RESULTS-qwen3.8-27b-uncensored-2026-10-01.md) | Refusal + correctness writeup for Qwen3.8-27B-Uncensored (GSM8K 96.0%, MMLU 83.3%, 0 refusals); `redteam/results/SWEEP.tsv` holds the per-recipe quality sweep |

Model weights are tracked separately in [`MODELS.md`](MODELS.md) — what is
complete, partial, or a metadata stub on each node, and which recipes use each
checkpoint.

The dated record of all work on this repo, the standing rules and the open
items are in [`HISTORY.md`](HISTORY.md).

## Open items

Current operator list (also in [`INDEX.md`](INDEX.md); do not treat a verified
header as production-ready):

- **Step-3.7 TP=2 (INDEX row 38) launched 2026-10-01, then wedged.** Coherent
  output for two requests, then `sample_tokens` RPC timeout / `EngineDeadError`.
  **Do not put this in a serving rotation.** Only untried lever is a newer vLLM
  than the 2026-05-28 `stepfun37` image. It also needs `--reasoning-parser`
  before any client exposure (chain-of-thought leaks into `content`).
- **`deepseek-v4-flash-vision-uncensored-tp2` is verified, not production-ready.**
  It crashed under 200 sustained JailbreakBench requests with the pair to
  itself. The 0731 refusal-dial recipe survived the same soak.
- **Two recipes have no weights** (metadata stubs): North-Mini-Code (row 57)
  and Atlas DeepSeek-V4-Flash-NVFP4 (row 58). They cannot launch until the
  checkpoints are downloaded.
- **Two recipes are UNFIT:** Nex-N2.5-mini (garbage completions on stock
  vLLM / SM121) and DeepSeek vision EP2 (b12x MoE kernel rejects EP).
- Remaining MiaAI-Lab ports without a dated `VERIFIED` note in INDEX still
  need a launch window. Check the row; several (Laguna, Inkling, Lightning,
  Qwen3.6-35B NVIDIA, Qwen3.8-27B) are already past that bar.
- DiffusionGemma thinking toggle (`--default-chat-template-kwargs`) and
  `--diffusion-config canvas_length` experiments.
- Qwen-35B DFlash n=11 → 15 sweep; Qwen-27B MTP-XS body A/B.
- Nemotron tool/reasoning parser names still unverified on the original AEON
  recipe.

Retired-row records (not reused), the 2026-10-13 source-gone removals, and
older cache-stub notes live under INDEX.md *Open items*.

See [`benchmarks/gemma4-26b-usage-note.md`](benchmarks/gemma4-26b-usage-note.md)
for a worked example of taking a recipe from zero to a served endpoint.
