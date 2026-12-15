# Naming standard

Every recipe has **one name**. The filename stem, `@spark-forge/<name>`,
`defaults.served_model_name`, the spark-loader catalog `name`, and the `model`
field clients send are all the same string. Two recipes never share a name, so
every variant (quantizer, engine, tp1 vs tp2) stays reachable by name through
the gateway.

## Grammar

```
<model>[-<codename>][-<mode>]-<alignment>[-<profile>][-<quant>][-<build>]-<placement>[-<engine>]
```

Example: `deepseek-v4-flash-0731-refusal-dial-tp2`.

## Tokens

| Token | Required | Values | Rule |
|---|---|---|---|
| `model` | yes | `qwen3.8-27b`, `gemma-4-26b-a4b`, `deepseek-v4-flash-0731`, `nemotron-3.5-bolt-74b-a9b` | The base model's name as its publisher writes it, lowercased, keeping the publisher's separators and version dots (`Qwen3.8` → `qwen3.8`, `Gemma-4` → `gemma-4`). Drop a repeated vendor prefix (`NVIDIA-Nemotron-3-Nano` → `nemotron-3-nano`). Keep size tokens only if the publisher's name has them (`27b`, `35b-a3b`). |
| `codename` | when the checkpoint has one | `aeon-ultimate`, `deckard` | The fine-tune's own name, taken from the checkpoint repo name. Not the uploader's org, not a tool name. |
| `mode` | only when not hybrid | `instruct`, `reasoning` | Omit for hybrid models where thinking toggles per request (most current chat models). `instruct`: the checkpoint cannot think, or the recipe turns thinking off by default (`enable_thinking: false`). `reasoning`: thinking cannot be turned off. |
| `alignment` | yes, except embedding/rerank | `stock`, `uncensored`, `abliterated`, `refusal-dial` | Describes the **weights**, never the image. `stock`: the publisher's safety behaviour, including third-party quants of it. `uncensored`: a fine-tune that removes refusals. `abliterated`: refusal direction removed from the weights (Heretic is an abliteration tool, so a `heretic` checkpoint is `abliterated`). `refusal-dial`: stock weights plus a runtime refusal projection that can be changed over HTTP without a restart (lambda 0 = stock). |
| `profile` | when needed | `long`, `coder`, `batch`, `colocate` | A tuning of the same weights: longer context, task config, throughput, or a smaller memory share for co-residency. |
| `quant` | when the repo name has one | `nvfp4`, `fp8`, `fp4`, `awq`, `int4`, `exl3`, `nvfp4-w4a16`, `k4-nvfp4-fp8` | The dtype word in the checkpoint repo name, lowercased. None when the repo name has none (DeepSeek's own release). |
| `build` | only to tell two recipes apart | `dflash`, `mtp`, `b12x`, `radix` | The kernel path, drafter, or quantizer that separates two recipes that would otherwise get the same name. |
| `placement` | yes | `tp1`, `tp2`, `ep2` | `tp2`/`ep2` need both nodes and their weights on both. Always written, `tp1` included. |
| `engine` | when not vLLM | `sglang`, `atlas` | vLLM (including `vllm-ray`) is the default and is omitted. |

## Rules

- Lowercase `a-z`, `0-9`, `-`, and `.` only inside version numbers (`qwen3.8`, `m2.7`).
- No `/`. Never serve under a Hugging Face repo id; always set `defaults.served_model_name` to the recipe name.
- vLLM and SGLang recipes pass `--served-model-name {served_model_name}` in `command:`. The Atlas runtime maps `served_model_name` to `--model-name` itself.
- A recipe may add extra served aliases after its name (`gemma-4-26b-a4b-uncensored-nvfp4-dflash-tp1 gemma4-fast gemma4-deep`); the first name is always the recipe name.
- Alignment words describe weights. A recipe that runs an uncensored checkpoint on a stock vLLM image is still `uncensored`.
- `sparkrun recipe validate` plus `sparkrun recipe show ./<file>` must render `served_model_name` equal to the filename stem.

## Renaming a recipe

A rename touches the recipe file and its `served_model_name`, `INDEX.md`,
`MODELS.md`, the loader catalog (`~/.config/spark-loader/catalog.yaml` and
`catalog.example.yaml` in spark-loader), `~/.config/sparkrun/proxy.yaml`
bindings and aliases, and any running workload, which keeps its old name until
it is relaunched. Log it in `HISTORY.md`. Benchmark results keep the name they
were measured under.

## Renames applied 2026-12-15

All 56 recipes. "Mode" was not checked against the model card for diffusiongemma,
gemma-4-26b-a4b stock, gemma-4-31b stock, hy3, laguna, leanstral, ling, muse-glimmer,
nemotron-3.5-lightning, nemotron-labs-3-puzzle and nex; their names omit `mode`.

| Old recipe | Old served name | New name (recipe = served) |
|---|---|---|
| deepseek-v4-flash-0731-refusal-dial-tp2 | deepseek-v4-flash-0731-refusal-dial | (unchanged) |
| deepseek-v4-flash-0731-tp2 | deepseek-v4-flash-0731 | deepseek-v4-flash-0731-stock-tp2 |
| deepseek-v4-flash-nvfp4-atlas-ep2 | (HF repo id) | deepseek-v4-flash-stock-nvfp4-ep2-atlas |
| deepseek-v4-flash-vision-uncensored-coder-tp2 | deepseek-v4-coder | (unchanged) |
| deepseek-v4-flash-vision-uncensored-ep2 | deepseek-v4-flash-vision-uncensored | (unchanged) |
| deepseek-v4-flash-vision-uncensored-tp2 | deepseek-v4-flash-vision-uncensored | (unchanged) |
| diffusiongemma-26b-a4b-nvfp4 | diffusiongemma-26b | diffusiongemma-26b-a4b-stock-nvfp4-tp1 |
| gemma4-12b-k4-nvfp4-fp8 | gemma4-12b-k4 | gemma-4-12b-aeon-abliterated-k4-nvfp4-fp8-tp1 |
| gemma-4-26b-a4b-nvfp4-tp1 | gemma-4-26b-a4b | gemma-4-26b-a4b-stock-nvfp4-tp1 |
| gemma4-26b-aeon-vllm | gemma4-aeon-uncensored | gemma-4-26b-a4b-uncensored-nvfp4-dflash-tp1 |
| gemma4-26b-stock-vllm | gemma4-aeon-uncensored | gemma-4-26b-a4b-uncensored-nvfp4-tp1 |
| gemma4-31b-deckard-heretic-nvfp4 | gemma4-31b-deckard | gemma-4-31b-deckard-abliterated-nvfp4-tp1 |
| gemma-4-31b-it-nvfp4-tp1 | gemma-4-31b-it | gemma-4-31b-stock-nvfp4-tp1 |
| glm-4.7-flash-awq-tp1 | (HF repo id) | glm-4.7-flash-stock-awq-tp1 |
| glm-5.3-flash-abliterated-nvfp4kv-long-tp2 | glm-5.3-flash-abliterated-long | glm-5.3-flash-instruct-abliterated-long-nvfp4-tp2 |
| glm-5.3-flash-abliterated-nvfp4-tp2 | glm-5.3-flash-abliterated | glm-5.3-flash-instruct-abliterated-nvfp4-tp2 |
| glm-5.3-flash-exl3-abliterated-tp2 | bullerwins/GLM-5.3-Flash-exl3-4bpw-ablit | glm-5.3-flash-abliterated-exl3-tp2 |
| hy3-295b-nvfp4-tp2 | hy3-295b | hy3-stock-nvfp4-w4a16-tp2 |
| inkling-small-nvfp4-tp2-sglang | inkling-small | inkling-small-stock-nvfp4-tp2-sglang |
| laguna-s-2.1-nvfp4-tp1 | laguna-s-2.1-nvfp4 | laguna-s-2.1-stock-nvfp4-tp1 |
| laguna-s-2.1-nvfp4-tp2 | laguna-s-2.1-nvfp4 | laguna-s-2.1-stock-nvfp4-tp2 |
| leanstral-1.5-119b-a6b-tp2 | leanstral-1.5-119b | leanstral-1.5-119b-a6b-stock-tp2 |
| ling-3.0-flash-int4-tp1-sglang | ling-3.0-flash | ling-3.0-flash-stock-int4-tp1-sglang |
| minimax-m2.7-nvfp4-atlas-ep2 | (HF repo id) | minimax-m2.7-stock-nvfp4-ep2-atlas |
| minimax-m2.7-nvfp4-vllm-tp2 | (HF repo id) | minimax-m2.7-stock-nvfp4-tp2 |
| muse-glimmer-30b-nvfp4-tp1 | muse-glimmer-30b | muse-glimmer-30b-stock-nvfp4-tp1 |
| nemotron-3.5-bolt-74b-a9b-24gb-tp1 | nemotron-3.5-bolt | nemotron-3.5-bolt-74b-a9b-stock-24gb-tp1 |
| nemotron-3.5-lightning-30b-a3b-nvfp4-tp1-sglang | nemotron-3.5-lightning | nemotron-3.5-lightning-30b-a3b-stock-nvfp4-tp1-sglang |
| nemotron-3-nano-30b-nvfp4-tp1 | (HF repo id) | nemotron-3-nano-30b-a3b-stock-nvfp4-tp1 |
| nemotron3-nano-omni-aeon-nvfp4 | nemotron3-omni | nemotron-3-nano-omni-aeon-ultimate-uncensored-nvfp4-tp1 |
| nemotron-3-super-120b-nvfp4-tp2 | (HF repo id) | nemotron-3-super-120b-a12b-stock-nvfp4-tp2 |
| nemotron-labs-3-puzzle-75b-nvfp4-tp1 | nemotron-labs-3-puzzle-75b | nemotron-labs-3-puzzle-75b-a9b-stock-nvfp4-tp1 |
| nex-n2.5-mini-uncensored-nvfp4-tp1 | nex-n2.5-mini-uncensored | (unchanged) |
| north-mini-code-1.0-nvfp4-tp1 | north-mini-code-nvfp4 | north-mini-code-1.0-stock-nvfp4-tp1 |
| qwen36-27b-aeon-colocate | qwen36-27b-aeon | qwen3.6-27b-aeon-ultimate-uncensored-colocate-nvfp4-tp1 |
| qwen36-27b-aeon-ultimate-nvfp4 | qwen36-27b-aeon | qwen3.6-27b-aeon-ultimate-uncensored-nvfp4-tp1 |
| qwen3.6-27b-nvfp4-tp1 | qwen3.6-27b-nvfp4 | qwen3.6-27b-stock-nvfp4-tp1 |
| qwen36-35b-a3b-heretic-nvfp4-batch | qwen36-35b-a3b-batch | qwen3.6-35b-a3b-abliterated-batch-nvfp4-tp1 |
| qwen36-35b-a3b-heretic-nvfp4 | qwen36-35b-a3b | qwen3.6-35b-a3b-abliterated-nvfp4-tp1 |
| qwen3.6-35b-a3b-nvfp4-tp1 | qwen3.6-35b-a3b-nvfp4 | qwen3.6-35b-a3b-stock-nvfp4-tp1 |
| qwen3.6-35b-a3b-nvfp4-unofficial-tp1 | qwen3.6-35b-b12x | qwen3.6-35b-a3b-stock-nvfp4-b12x-tp1 |
| qwen3.8-27b-fp8-mtp-tp1 | (HF repo id) | qwen3.8-27b-stock-fp8-mtp-tp1 |
| qwen38-27b-nvfp4-refusal-dial | qwen38-27b | qwen3.8-27b-instruct-refusal-dial-nvfp4-tp1 |
| qwen3.8-27b-nvfp4-tp1-alt | qwen3.8-27b-nvfp4-radix | qwen3.8-27b-stock-nvfp4-radix-tp1 |
| qwen3.8-27b-nvfp4-tp1-sglang | qwen3.8-27b-sglang | qwen3.8-27b-stock-nvfp4-radix-tp1-sglang |
| qwen3.8-27b-nvfp4-tp1 | qwen3.8-27b-nvfp4 | qwen3.8-27b-stock-nvfp4-tp1 |
| qwen3.8-27b-uncensored-nvfp4-tp1 | qwen3.8-27b-uncensored | (unchanged) |
| qwen3.8-flash-next-abliterated-nvfp4-tp2 | qwen3.8-flash-next-abliterated | (unchanged) |
| qwen3.8-flash-next-fp4-abliterated-tp1 | qwen3.8-flash-next-abliterated-tp1 | qwen3.8-flash-next-abliterated-fp4-tp1 |
| qwen3.8-flash-next-fp4-b12x-tp1 | (HF repo id) | qwen3.8-flash-next-stock-fp4-b12x-tp1 |
| qwen3.8-flash-next-nvfp4-lil-tp1 | qwen3.8-flash-next-tp1 | qwen3.8-flash-next-stock-nvfp4-tp1 |
| qwen3.8-flash-next-nvfp4-tp2 | qwen3.8-flash-next | qwen3.8-flash-next-stock-nvfp4-tp2 |
| qwen3-embedding-4b-tp1 | (HF repo id) | (unchanged) |
| qwen3-reranker-4b-tp1 | (HF repo id) | (unchanged) |
| qwen4-35b-a3b-uncensored-nvfp4-tp1 | qwen4-35b-a3b-uncensored | (unchanged) |
| step-3.7-flash-nvfp4-tp2-miaai | step-3.7-flash | step-3.7-flash-stock-nvfp4-tp2 |

## Why this shape

Surveyed 2026-12-15 across the seven registries cached in
`~/.cache/sparkrun/registries/` (atlas, coldsnap, community, eugr, experimental,
miaai-lab, sparkrun-testing). They agree on lowercase
`<family><version>-<size>-<quant>-<variant>-tp<N>[-<engine>]` with dotted
versions; MiaAI-Lab always writes the `tpN` suffix. Before this change the repo
mixed `qwen36` with `qwen3.6` and `gemma4` with `gemma-4`, 11 recipes had no
`tpN`, ten served under a Hugging Face id (one with a `/`), and two Gemma
recipes served the same name while the "stock" one ran the uncensored
checkpoint. A first draft gave alternative deployments one shared served name;
that hid variants from clients, so served name and recipe name are now the
same string.
