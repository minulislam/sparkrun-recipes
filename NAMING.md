# Naming standard

Every recipe has two names:

| Name | Where it lives | Who uses it | Says |
|---|---|---|---|
| **Served name** | `defaults.served_model_name`; the spark-loader catalog `name`; the `model` field in API calls | clients | *what model behaviour you get* |
| **Recipe name** | the filename stem; `@spark-forge/<name>` | operators, sparkrun | *how it is deployed* (quant, build, nodes, engine) |

The recipe name is the served name plus deployment tokens. Several recipes may
share one served name when they are alternative deployments of the same model
behaviour (tp1 vs tp2, DFlash vs none, two NVFP4 quantizers). Only one of them
runs at a time; the loader catalog points the served name at the default one.

## Grammar

```
served:  <model>[-<codename>][-<mode>]-<alignment>[-<profile>]
recipe:  <served>[-<deploy-profile>][-<quant>][-<build>]-<placement>[-<engine>]
```

Example (the DeepSeek refusal dial, 2026-12-15):

```
served:  deepseek-v4-flash-0731-refusal-dial
recipe:  deepseek-v4-flash-0731-refusal-dial-tp2
```

## Tokens

| Token | Required | Values | Rule |
|---|---|---|---|
| `model` | yes | `qwen3.8-27b`, `gemma-4-26b-a4b`, `deepseek-v4-flash-0731`, `nemotron-3.5-bolt-74b-a9b` | The base model's name as its publisher writes it, lowercased, keeping the publisher's separators and version dots (`Qwen3.8` → `qwen3.8`, `Gemma-4` → `gemma-4`). Drop a repeated vendor prefix (`NVIDIA-Nemotron-3-Nano` → `nemotron-3-nano`). Keep size tokens only if the publisher's name has them (`27b`, `35b-a3b`). |
| `codename` | when the checkpoint has one | `aeon-ultimate`, `deckard` | The fine-tune's own name, taken from the checkpoint repo name. Not the uploader's org, not a tool name. |
| `mode` | only when not hybrid | `instruct`, `reasoning` | Omit for hybrid models where thinking toggles per request (most current chat models). `instruct`: the checkpoint cannot think, or the recipe turns thinking off by default (`enable_thinking: false`). `reasoning`: thinking cannot be turned off. |
| `alignment` | yes, except embedding/rerank | `stock`, `uncensored`, `abliterated`, `refusal-dial` | Describes the **weights**, never the image. `stock`: the publisher's safety behaviour, including third-party quants of it. `uncensored`: a fine-tune that removes refusals. `abliterated`: refusal direction removed from the weights (Heretic is an abliteration tool, so a `heretic` checkpoint is `abliterated`). `refusal-dial`: stock weights plus a runtime refusal projection that can be changed over HTTP without a restart (lambda 0 = stock). |
| `profile` | when it changes what a client gets | `long`, `coder` | Behaviour a client would choose on purpose: a longer context, a task-tuned config. Goes in both names. |
| `deploy-profile` | when needed | `batch`, `colocate` | Tuning that changes throughput or memory but not answers. Recipe name only. |
| `quant` | when the repo name has one | `nvfp4`, `fp8`, `fp4`, `awq`, `int4`, `exl3`, `nvfp4-w4a16`, `k4-nvfp4-fp8` | The dtype word in the checkpoint repo name, lowercased. None when the repo name has none (DeepSeek's own release). |
| `build` | only to tell two recipes apart | `dflash`, `mtp`, `b12x`, `radix` | The kernel path, drafter, or quantizer that separates two recipes that would otherwise get the same name. |
| `placement` | yes | `tp1`, `tp2`, `ep2` | `tp2`/`ep2` need both nodes and their weights on both. Always written, `tp1` included. |
| `engine` | when not vLLM | `sglang`, `atlas`, `llamacpp` | vLLM (including `vllm-ray`) is the default and is omitted. |

## Character rules

- Lowercase `a-z`, `0-9`, `-`, and `.` only inside version numbers (`qwen3.8`, `m2.7`).
- No `/`. A served name is never a Hugging Face repo id; always set `served_model_name`.
- Recipe names stay unique across all families; never `recipe.yaml`.
- Alignment words describe weights. A recipe that runs an uncensored checkpoint on a stock vLLM image is still `uncensored`.

## Renaming an existing recipe

A rename touches the recipe file, `INDEX.md`, the loader catalog
(`~/.config/spark-loader/catalog.yaml` and `catalog.example.yaml` in
spark-loader), gateway aliases (`sparkrun proxy alias`), and any running
workload, which keeps its old served name until it is relaunched. Do one recipe
per commit, update the loader catalog in the same change, and log it in
`HISTORY.md`. Benchmark results keep the name they were measured under.

## Current recipes against the standard (2026-12-15)

Proposed names for review; only the DeepSeek refusal dial has been changed.
"check card" means the recipe has no reasoning parser, so read the model card
before choosing `instruct` or omitting `mode`.

| Recipe today | Served today | Proposed served | Proposed recipe |
|---|---|---|---|
| deepseek-v4-flash-0731-refusal-dial-tp2 | deepseek-v4-flash-0731-refusal-dial | (done) | (unchanged) |
| deepseek-v4-flash-0731-tp2 | deepseek-v4-flash-0731 | deepseek-v4-flash-0731-stock | deepseek-v4-flash-0731-stock-tp2 |
| deepseek-v4-flash-nvfp4-atlas-ep2 | (HF id) | deepseek-v4-flash-stock | deepseek-v4-flash-stock-nvfp4-ep2-atlas |
| deepseek-v4-flash-vision-uncensored-coder-tp2 | deepseek-v4-coder | deepseek-v4-flash-vision-uncensored-coder | (unchanged) |
| deepseek-v4-flash-vision-uncensored-ep2 | deepseek-v4-flash-vision-uncensored | (unchanged) | (unchanged) |
| deepseek-v4-flash-vision-uncensored-tp2 | deepseek-v4-flash-vision-uncensored | (unchanged) | (unchanged) |
| diffusiongemma-26b-a4b-nvfp4 | diffusiongemma-26b | diffusiongemma-26b-a4b-stock (check card) | diffusiongemma-26b-a4b-stock-nvfp4-tp1 |
| gemma4-12b-k4-nvfp4-fp8 | gemma4-12b-k4 | gemma-4-12b-aeon-abliterated | gemma-4-12b-aeon-abliterated-k4-nvfp4-fp8-tp1 |
| gemma-4-26b-a4b-nvfp4-tp1 | gemma-4-26b-a4b | gemma-4-26b-a4b-stock (check card) | gemma-4-26b-a4b-stock-nvfp4-tp1 |
| gemma4-26b-aeon-vllm | gemma4-aeon-uncensored | gemma-4-26b-a4b-uncensored | gemma-4-26b-a4b-uncensored-nvfp4-dflash-tp1 |
| gemma4-26b-stock-vllm | gemma4-aeon-uncensored | gemma-4-26b-a4b-uncensored | gemma-4-26b-a4b-uncensored-nvfp4-tp1 |
| gemma4-31b-deckard-heretic-nvfp4 | gemma4-31b-deckard | gemma-4-31b-deckard-abliterated | gemma-4-31b-deckard-abliterated-nvfp4-tp1 |
| gemma-4-31b-it-nvfp4-tp1 | gemma-4-31b-it | gemma-4-31b-stock (check card) | gemma-4-31b-stock-nvfp4-tp1 |
| glm-4.7-flash-awq-tp1 | (HF id) | glm-4.7-flash-stock | glm-4.7-flash-stock-awq-tp1 |
| glm-5.3-flash-abliterated-nvfp4kv-long-tp2 | glm-5.3-flash-abliterated-long | glm-5.3-flash-instruct-abliterated-long | glm-5.3-flash-instruct-abliterated-long-nvfp4-tp2 |
| glm-5.3-flash-abliterated-nvfp4-tp2 | glm-5.3-flash-abliterated | glm-5.3-flash-instruct-abliterated | glm-5.3-flash-instruct-abliterated-nvfp4-tp2 |
| glm-5.3-flash-exl3-abliterated-tp2 | bullerwins/GLM-5.3-Flash-exl3-4bpw-ablit | glm-5.3-flash-abliterated | glm-5.3-flash-abliterated-exl3-tp2 |
| hy3-295b-nvfp4-tp2 | hy3-295b | hy3-stock (check card) | hy3-stock-nvfp4-w4a16-tp2 |
| inkling-small-nvfp4-tp2-sglang | inkling-small | inkling-small-stock | inkling-small-stock-nvfp4-tp2-sglang |
| laguna-s-2.1-nvfp4-tp1 | laguna-s-2.1-nvfp4 | laguna-s-2.1-stock (check card) | laguna-s-2.1-stock-nvfp4-tp1 |
| laguna-s-2.1-nvfp4-tp2 | laguna-s-2.1-nvfp4 | laguna-s-2.1-stock (check card) | laguna-s-2.1-stock-nvfp4-tp2 |
| leanstral-1.5-119b-a6b-tp2 | leanstral-1.5-119b | leanstral-1.5-119b-a6b-stock (check card) | leanstral-1.5-119b-a6b-stock-tp2 |
| ling-3.0-flash-int4-tp1-sglang | ling-3.0-flash | ling-3.0-flash-stock (check card) | ling-3.0-flash-stock-int4-tp1-sglang |
| minimax-m2.7-nvfp4-atlas-ep2 | (HF id) | minimax-m2.7-stock | minimax-m2.7-stock-nvfp4-ep2-atlas |
| minimax-m2.7-nvfp4-vllm-tp2 | (HF id) | minimax-m2.7-stock | minimax-m2.7-stock-nvfp4-tp2 |
| muse-glimmer-30b-nvfp4-tp1 | muse-glimmer-30b | muse-glimmer-30b-stock (check card) | muse-glimmer-30b-stock-nvfp4-tp1 |
| nemotron-3.5-bolt-74b-a9b-24gb-tp1 | nemotron-3.5-bolt | nemotron-3.5-bolt-74b-a9b-stock | nemotron-3.5-bolt-74b-a9b-stock-24gb-tp1 |
| nemotron-3.5-lightning-30b-a3b-nvfp4-tp1-sglang | nemotron-3.5-lightning | nemotron-3.5-lightning-30b-a3b-stock (check card) | nemotron-3.5-lightning-30b-a3b-stock-nvfp4-tp1-sglang |
| nemotron-3-nano-30b-nvfp4-tp1 | (HF id) | nemotron-3-nano-30b-a3b-stock | nemotron-3-nano-30b-a3b-stock-nvfp4-tp1 |
| nemotron3-nano-omni-aeon-nvfp4 | nemotron3-omni | nemotron-3-nano-omni-aeon-ultimate-uncensored | nemotron-3-nano-omni-aeon-ultimate-uncensored-nvfp4-tp1 |
| nemotron-3-super-120b-nvfp4-tp2 | (HF id) | nemotron-3-super-120b-a12b-stock | nemotron-3-super-120b-a12b-stock-nvfp4-tp2 |
| nemotron-labs-3-puzzle-75b-nvfp4-tp1 | nemotron-labs-3-puzzle-75b | nemotron-labs-3-puzzle-75b-a9b-stock (check card) | nemotron-labs-3-puzzle-75b-a9b-stock-nvfp4-tp1 |
| nex-n2.5-mini-uncensored-nvfp4-tp1 | nex-n2.5-mini-uncensored | (unchanged, check card) | (unchanged) |
| north-mini-code-1.0-nvfp4-tp1 | north-mini-code-nvfp4 | north-mini-code-1.0-stock | north-mini-code-1.0-stock-nvfp4-tp1 |
| qwen36-27b-aeon-colocate | qwen36-27b-aeon | qwen3.6-27b-aeon-ultimate-uncensored | qwen3.6-27b-aeon-ultimate-uncensored-colocate-nvfp4-tp1 |
| qwen36-27b-aeon-ultimate-nvfp4 | qwen36-27b-aeon | qwen3.6-27b-aeon-ultimate-uncensored | qwen3.6-27b-aeon-ultimate-uncensored-nvfp4-tp1 |
| qwen3.6-27b-nvfp4-tp1 | qwen3.6-27b-nvfp4 | qwen3.6-27b-stock | qwen3.6-27b-stock-nvfp4-tp1 |
| qwen36-35b-a3b-heretic-nvfp4-batch | qwen36-35b-a3b-batch | qwen3.6-35b-a3b-abliterated | qwen3.6-35b-a3b-abliterated-batch-nvfp4-tp1 |
| qwen36-35b-a3b-heretic-nvfp4 | qwen36-35b-a3b | qwen3.6-35b-a3b-abliterated | qwen3.6-35b-a3b-abliterated-nvfp4-tp1 |
| qwen3.6-35b-a3b-nvfp4-tp1 | qwen3.6-35b-a3b-nvfp4 | qwen3.6-35b-a3b-stock | qwen3.6-35b-a3b-stock-nvfp4-tp1 |
| qwen3.6-35b-a3b-nvfp4-unofficial-tp1 | qwen3.6-35b-b12x | qwen3.6-35b-a3b-stock | qwen3.6-35b-a3b-stock-nvfp4-b12x-tp1 |
| qwen3.8-27b-fp8-mtp-tp1 | (HF id) | qwen3.8-27b-stock | qwen3.8-27b-stock-fp8-mtp-tp1 |
| qwen38-27b-nvfp4-refusal-dial | qwen38-27b | qwen3.8-27b-instruct-refusal-dial | qwen3.8-27b-instruct-refusal-dial-nvfp4-tp1 |
| qwen3.8-27b-nvfp4-tp1-alt | qwen3.8-27b-nvfp4-radix | qwen3.8-27b-stock | qwen3.8-27b-stock-nvfp4-radix-tp1 |
| qwen3.8-27b-nvfp4-tp1-sglang | qwen3.8-27b-sglang | qwen3.8-27b-stock | qwen3.8-27b-stock-nvfp4-radix-tp1-sglang |
| qwen3.8-27b-nvfp4-tp1 | qwen3.8-27b-nvfp4 | qwen3.8-27b-stock | qwen3.8-27b-stock-nvfp4-tp1 |
| qwen3.8-27b-uncensored-nvfp4-tp1 | qwen3.8-27b-uncensored | (unchanged) | (unchanged) |
| qwen3.8-flash-next-abliterated-nvfp4-tp2 | qwen3.8-flash-next-abliterated | (unchanged) | (unchanged) |
| qwen3.8-flash-next-fp4-abliterated-tp1 | qwen3.8-flash-next-abliterated-tp1 | qwen3.8-flash-next-abliterated | qwen3.8-flash-next-abliterated-fp4-tp1 |
| qwen3.8-flash-next-fp4-b12x-tp1 | (HF id) | qwen3.8-flash-next-stock | qwen3.8-flash-next-stock-fp4-b12x-tp1 |
| qwen3.8-flash-next-nvfp4-lil-tp1 | qwen3.8-flash-next-tp1 | qwen3.8-flash-next-stock | qwen3.8-flash-next-stock-nvfp4-tp1 |
| qwen3.8-flash-next-nvfp4-tp2 | qwen3.8-flash-next | qwen3.8-flash-next-stock | qwen3.8-flash-next-stock-nvfp4-tp2 |
| qwen3-embedding-4b-tp1 | (HF id) | qwen3-embedding-4b | (unchanged) |
| qwen3-reranker-4b-tp1 | (HF id) | qwen3-reranker-4b | (unchanged) |
| qwen4-35b-a3b-uncensored-nvfp4-tp1 | qwen4-35b-a3b-uncensored | (unchanged) | (unchanged) |
| step-3.7-flash-nvfp4-tp2-miaai | step-3.7-flash | step-3.7-flash-stock | step-3.7-flash-stock-nvfp4-tp2 |

## Why this shape

Surveyed 2026-12-15 across the seven registries cached in
`~/.cache/sparkrun/registries/` (atlas, coldsnap, community, eugr, experimental,
miaai-lab, sparkrun-testing). They agree on lowercase
`<family><version>-<size>-<quant>-<variant>-tp<N>[-<engine>]` with dotted
versions; MiaAI-Lab always writes the `tpN` suffix. This repo had drifted from
that: `qwen36` beside `qwen3.6`, `gemma4` beside `gemma-4`, 11 recipes with no
`tpN`, served names that were Hugging Face ids (one with a `/`), and two
recipes (`gemma4-26b-aeon-vllm`, `gemma4-26b-stock-vllm`) serving the same
name while the "stock" one runs the uncensored checkpoint.
