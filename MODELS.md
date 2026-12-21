# Model inventory — what is actually on disk, and which recipes use it

Measured live on both nodes **2026-11-17** with the script under *Regenerate*:
head `gb10-spark` (10.10.20.10) and worker `gx10-spark` (10.10.20.11; audited over
CX7 10.99.10.11), both GB10 / 121 GB unified memory. Free
space: head **508 GiB**, worker **1.9 TiB**. The previous pass was 2026-11-10; this
page replaces it.

> **Read first: five two-node recipes are ready on both nodes, ten are head-only.**
> Since 2026-11-10 the worker gained `deepseek-ai/DeepSeek-V4-Flash-0731`,
> `thinkingmachines/Inkling-Small-NVFP4`, `dealignai/Qwen3.8-Flash-Next-ABLITERATED-NVFP4`,
> `unsloth/Qwen3.8-27B-NVFP4`, `nvidia/Qwen3.6-35B-A3B-NVFP4` and
> `BAAI/bge-reranker-v2-m3`, so it now holds 12 repos. The ten head-only two-node
> recipes (both MiniMax routes, the three DeepSeek-V4-Vision recipes, GLM-5.3 NVFP4 and
> EXL3, Nemotron Super, Step-3.7, Flash-Next NVFP4) must copy or download their weights
> to the worker before a two-node launch.

A repo counts as **complete** only when every shard named in
`model.safetensors.index.json` resolves to a real file *and* the byte sum reaches
`metadata.total_size`. Repos with no weight files at all are **stubs**. Sizes are GiB
of weight files only (`.safetensors` / `.gguf` / `.bin`), not the cache directory.

> - Do not use `du -sh` on a `models--*` directory. Repo blobs on the head are hardlinks
>   (and, for `Qwen/Qwen3-Reranker-4B`, symlinks) into a shared content store at
>   `~/.cache/huggingface/hub/blobs/<2-char>/<sha256>`. `hf cache rm` removes the repo
>   side only, so no space comes back until the store copy goes too. Before deleting
>   from the store, exclude every file that a hardlink or a symlink still references.
> - **Never run `hf cache prune` here.** Its dry run on 2026-11-10 listed 1.2 TB,
>   including detached revisions that recipes pin
>   (`orcarouter/DeepSeek-V4-Flash-Vision-Uncensored` `2ef3d5c`,
>   `orcarouter/Qwen3.8-27B-Uncensored-NVFP4` `69d2134`).
> - Several repos keep 2–4 snapshot revisions. Most share the same weight files, but
>   three repos have a weightless `main` and keep their weights in an older revision:
>   `AEON-7/Qwen3.6-35B-A3B-heretic-NVFP4`, `orcarouter/DeepSeek-V4-Flash-Vision-Uncensored`
>   and `orcarouter/Qwen3.8-27B-Uncensored-NVFP4`. Their recipes pin that revision and
>   pass `--revision {model_revision}` to vLLM; a new recipe for them must do the same.
> - The script reports `local-inference-lab/Qwen3.8-Flash-Next-NVFP4` as SHORT (99.0 GiB
>   against a 102.5 GiB `total_size`). That is a false positive: all 40 shards match the
>   Hub byte for byte on 2026-11-10; the publisher's index overstates the total.

Legend: **H** = complete on head, **W** = complete on worker.

## Ready — weights on every node the recipe needs (31 recipes)

### Two-node recipes (5)

| Model | Nodes | GiB | Recipes |
|---|---|---|---|
| `thinkingmachines/Inkling-Small-NVFP4` | H W | 159.0 | `inkling-small-stock-nvfp4-tp2-sglang` (drafter `RadixArk/Inkling-Small-DSpark-Preview` is head-only) |
| `deepseek-ai/DeepSeek-V4-Flash-0731` | H W | 155.4 | `deepseek-v4-flash-0731-stock-tp2`, `deepseek-v4-flash-0731-refusal-dial-tp2` |
| `dealignai/Qwen3.8-Flash-Next-ABLITERATED-NVFP4` | H W | 125.9 | `qwen3.8-flash-next-abliterated-nvfp4-tp2` |

### Single-node recipes (24)

| Model | Nodes | GiB | Recipes |
|---|---|---|---|
| `0xSero/deepseek-v4-flash-0731-spark` | H (+ coalesced TP1 copy on W) | 99.5 | `deepseek-v4-flash-0731-abliterated-exl3-tp1` (rev `22f28d3`, pinned on H; derived TP1 + DSpark draft in `~/.cache/huggingface/derived/` on both nodes, 99 + 3 GiB; VERIFIED on W 2026-12-16) |
| `dealignai/Ornith-1.5-122B-UNCENSORED-NVFP4` | H W | 72.2 | `ornith-1.5-122b-uncensored-nvfp4-tp1` (rev `e6a1c17`, 50/50 shards; worker copy over CX7 2026-12-15; VERIFIED on W 2026-12-16) |
| `mradermacher/Laguna-S-2.1-Uncensored-Heretic-i1-GGUF` | H W | 66.3 | `laguna-s-2.1-abliterated-gguf-tp1-llama-cpp` (rev `4713bd9`, i1-Q4_K_M only; VERIFIED on W 2026-12-15) |
| `alesha-pro/GLM-5.3-Flash-abliterated-exl3-2.05bpw` | H W | 79.4 | `glm-5.3-flash-abliterated-exl3-tp1` (UNFIT: mul1 codebook; candidate for deletion, user's call) |
| `DevelopingDad/Qwen3.8-Flash-Next-FP4-Local-Abliterated` | W | 95.2 | `qwen3.8-flash-next-abliterated-fp4-tp1` (downloaded 2026-11-18, rev fe8c47f) |
| `jnjn/Qwen4-35B-A3B-Spark-UC-NVFP4` | H W | 41.8 | `qwen4-35b-a3b-uncensored-nvfp4-tp1`, `qwen4-35b-a3b-uncensored-nvfp4-dflash-tp1` (v0.2 rev `7eab17d`; VERIFIED 2026-12-11 and 2026-12-21; 11/11 shards also on NAS) |
| `kenwaylabs/Qwen4-35B-A3B-NVFP4-FP8-Attn` | H W | 43 | `qwen4-35b-a3b-stock-nvfp4-fp8-attn-tp1` (rev `629eca1`; worker copy over CX7 2026-12-21, SHA-256 checked; VERIFIED on W 2026-12-21; NAS copy 2026-12-21, SHA-256 checked) |
| `thinkingmachines/Inkling-2-Mini` | H | 18.8 | `inkling-2-mini-stock-nvfp4-tp1` (rev `5703cc2`; drafter included; VERIFIED 2026-12-21; NAS copy 2026-12-21, SHA-256 checked) |
| `RadixArk/Qwen4-35B-A3B-Dflash2` | H W | 0.75 | DFlash2 drafter for both Qwen4 DFlash recipes (rev `cb9d9b2`; NAS copy 2026-12-21, SHA-256 checked) |
| `poolside/Laguna-S-2.1-NVFP4` | H+W | 92.9 | `laguna-s-2.1-stock-nvfp4-tp1`, `laguna-s-2.1-stock-nvfp4-tp2` (worker copy over CX7 2026-12-10: 61 files match the head by path and size; pinned on the worker) |
| `AEON-7/Qwen3.6-27B-AEON-Ultimate-Uncensored-NVFP4` | H+W | 25.8 | `qwen3.6-27b-aeon-ultimate-uncensored-nvfp4-tp1`, `qwen3.6-27b-aeon-ultimate-uncensored-colocate-nvfp4-tp1` |
| `orcarouter/Qwen3.8-27B-Uncensored-NVFP4` | H | 23.0 | `qwen3.8-27b-uncensored-nvfp4-tp1` |
| `nvidia/NVIDIA-Nemotron-3.5-Bolt-74B-A9B-24GB` | H | 22.4 | `nemotron-3.5-bolt-74b-a9b-stock-24gb-tp1` (develop; VERIFIED 2026-11-26 on gb10-solo) |
| `orcarouter/Nex-N2.5-mini-Uncensored-NVFP4` | H | 22.3 | `nex-n2.5-mini-uncensored-nvfp4-tp1` (UNFIT 2026-10-16, garbage output) |
| `AEON-7/Qwen3.6-35B-A3B-heretic-NVFP4` | H W | 21.8 | `qwen3.6-35b-a3b-abliterated-nvfp4-tp1`, `qwen3.6-35b-a3b-abliterated-batch-nvfp4-tp1` |
| `nvidia/Qwen3.6-35B-A3B-NVFP4` | H W | 21.8 | `qwen3.6-35b-a3b-stock-nvfp4-tp1`, `qwen3.6-35b-a3b-stock-nvfp4-b12x-tp1` (repointed here on develop, 2026-11-17) |
| `unsloth/Qwen3.8-27B-NVFP4` | H W | 21.8 | `qwen3.8-27b-stock-nvfp4-tp1`, `qwen3.8-27b-instruct-refusal-dial-nvfp4-tp1` (directions repo head-only) |
| `AEON-7/Nemotron-3-Nano-Omni-AEON-Ultimate-Uncensored-NVFP4` | H | 20.4 | `nemotron-3-nano-omni-aeon-ultimate-uncensored-nvfp4-tp1` |
| `nvidia/NVIDIA-Nemotron-3.5-Lightning-30B-A3B-NVFP4` | H | 20.1 | `nemotron-3.5-lightning-30b-a3b-stock-nvfp4-tp1-sglang` (never launched) |
| `AEON-7/Gemma-4-31B-it-DECKARD-HERETIC-Uncensored-NVFP4` | H | 19.0 | `gemma-4-31b-deckard-abliterated-nvfp4-tp1` |
| `cyankiwi/GLM-4.7-Flash-AWQ-4bit` | H | 18.8 | `glm-4.7-flash-stock-awq-tp1` |
| `nvidia/NVIDIA-Nemotron-3-Nano-30B-A3B-NVFP4` | H W | 18.0 | `nemotron-3-nano-30b-a3b-stock-nvfp4-tp1` |
| `nvidia/diffusiongemma-26B-A4B-it-NVFP4` | H | 17.5 | `diffusiongemma-26b-a4b-stock-nvfp4-tp1` |
| `AEON-7/Gemma-4-26B-A4B-it-Uncensored-NVFP4` | H | 15.3 | `gemma-4-26b-a4b-uncensored-nvfp4-dflash-tp1`, `gemma-4-26b-a4b-uncensored-nvfp4-tp1` |
| `AEON-7/Gemma-4-12B-it-AEON-Abliterated-K4-NVFP4-FP8` | H+W | 8.7 | `gemma-4-12b-aeon-abliterated-k4-nvfp4-fp8-tp1` |
| `Qwen/Qwen3-Embedding-4B` | H W | 7.5 | `qwen3-embedding-4b-tp1` |
| `Qwen/Qwen3-Reranker-4B` | H W | 7.5 | `qwen3-reranker-4b-tp1` |

Single-node recipes can run on the worker (`gx10-solo`) only where the weights are
marked **W**.

## Two-node recipes with weights on the head only (10 recipes)

| Model | Nodes | GiB | Recipes |
|---|---|---|---|
| `bullerwins/GLM-5.3-Flash-exl3-4bpw-ablit` | H W | 163.6 | `glm-5.3-flash-abliterated-exl3-tp2` (worker copy made 2026-11-25, 120/120 shards; ready for two-node) |
| `orcarouter/DeepSeek-V4-Flash-Vision-Uncensored` | H | 156.3 | `deepseek-v4-flash-vision-uncensored-tp2`, `-coder-tp2`, `-ep2` (ep2 UNFIT) |
| `nvidia/MiniMax-M2.7-NVFP4` | H W | 130.3 | `minimax-m2.7-stock-nvfp4-tp2` (worker copy 2026-12-05) |
| `stepfun-ai/Step-3.7-Flash-NVFP4` | H | 120.4 | `step-3.7-flash-stock-nvfp4-tp2` |
| `local-inference-lab/Qwen3.8-Flash-Next-NVFP4` | H | 99.0 | `qwen3.8-flash-next-stock-nvfp4-tp2`, `qwen3.8-flash-next-stock-nvfp4-tp1` |
| `nvidia/NVIDIA-Nemotron-3-Super-120B-A12B-NVFP4` | H | 74.8 | `nemotron-3-super-120b-a12b-stock-nvfp4-tp2` |

The worker has 1.9 TiB free, so all of these fit there (about 1.03 TiB in total).
`local-inference-lab/Qwen3.8-Flash-Next-NVFP4` also documents a single-node profile
(`tp: 1` override in the lil catalog: one sequence, 64K context, PLE offload);
`qwen3.8-flash-next-stock-nvfp4-tp1` implements it (verified 2026-11-17 on gb10-solo).

## Auxiliary artifacts (drafters, ablation tensors)

Not servable on their own; each is pulled in by a recipe's `--speculative-config`
or equivalent. They must be **pre-cached** on every node that loads them — serve
containers run `HF_HUB_OFFLINE=1`.

| Artifact | Nodes | GiB | Used by |
|---|---|---|---|
| `z-lab/Qwen3.6-27B-DFlash` | H+W | 3.2 | `qwen3.6-27b-aeon-ultimate-uncensored-nvfp4-tp1` |
| `z-lab/gemma-4-31B-it-DFlash` | H | 2.9 | `gemma-4-31b-deckard-abliterated-nvfp4-tp1` |
| `RadixArk/Inkling-Small-DSpark-Preview` | H | 1.7 | `inkling-small-stock-nvfp4-tp2-sglang` |
| `nvidia/NVIDIA-Nemotron-3.5-Bolt-74B-A9B-24GB-LiLiCorr` | H | 0.9 | none at present (the Bolt recipe dropped DFlash 2026-11-26: no image has both LiLiCorr and IQ2_XXS) |
| `z-lab/gemma-4-26B-A4B-it-DFlash` | H | 0.8 | `gemma-4-26b-a4b-uncensored-nvfp4-dflash-tp1` |
| `z-lab/Qwen3.6-35B-A3B-DFlash` | H W | 0.7 | `qwen3.6-35b-a3b-abliterated-nvfp4-tp1` |
| `pocharlies/qwen38-27b-uncensored-abliterated-refusal-directions` | H | 0.003 | `qwen3.8-27b-instruct-refusal-dial-nvfp4-tp1` |

The refusal-direction tensor is complete at 2.8 MB by design — it is a rank-1
ablation, not a checkpoint.

## Downloaded but no recipe uses them

| Model | Nodes | GiB | Note |
|---|---|---|---|
| `openai/gpt-oss-20b` | H | 38.4 | The tp1 `gpt-oss-120b` attempts in `FLEET-2026-09-27.md` used a different checkpoint |
| `nvidia/Qwen3.8-27B-NVFP4` | H | 20.4 | Every Qwen3.8-27B recipe uses the `unsloth` or `orcarouter` repo |
| `sakamakismile/Huihui-Qwen3.6-27B-abliterated-NVFP4-MTP` | H | 19.1 | No recipe was ever written for it |
| `Qwen/Qwen3-VL-Embedding-8B` | H | 15.2 | `@official/qwen3-vl-embedding-8b-vllm` exists to copy |
| `google/gemma-4-E4B-it` | H | 14.9 | Base BF16, not a serving target here |
| `Qwen/Qwen2.5-3B-Instruct` | H | 5.7 | — |
| `BAAI/bge-reranker-v2-m3` | W | 2.1 | Worker only; new since 2026-11-10 |
| `Qwen/Qwen3-Embedding-0.6B` | H | 1.1 | Gateway embedding model, not a recipe target |

## Stubs and unfinished downloads on the head (5)

The head held none on 2026-11-10. None has a weight file yet; do not count any of them
as present.

| Repo | State | Last change | Note |
|---|---|---|---|
| `nvidia/Qwen3.8-Flash-Next-FP4-Local` | config + index only | 2026-11-17 | Model of the new `qwen3.8-flash-next-stock-fp4-b12x-tp1` (develop, not verified); download not started |
| `nvidia/magpie_tts_multilingual_357m` | empty snapshot | 2026-11-12 | TTS model; no recipe |
| `Qwen/Qwen3-1.7B` | `config.json` only | 2026-11-10 | No recipe |

## Recipes whose checkpoint is not cached on either node (14 recipes)

- **Deleted 2026-12-05, weights on the NAS only:** `glm-5.3-flash-instruct-abliterated-nvfp4-tp2`,
  `glm-5.3-flash-instruct-abliterated-long-nvfp4-tp2` and `minimax-m2.7-stock-nvfp4-ep2-atlas` (see below). Gateway bindings removed.
- **Stub only:** `qwen3.8-flash-next-stock-fp4-b12x-tp1` (`nvidia/Qwen3.8-Flash-Next-FP4-Local`, see above).
- **Deleted 2026-11-10** (only the FP8 was a complete checkpoint; the rest were stubs,
  which were removed from the NAS too): `qwen3.8-27b-stock-fp8-mtp-tp1` (`Qwen/Qwen3.8-27B-FP8`, 28.7 GiB, backup at
  `/mnt/nas/ai-models/model-backup/huggingface-hub/models--Qwen--Qwen3.8-27B-FP8`),
  `deepseek-v4-flash-stock-nvfp4-ep2-atlas`, `hy3-stock-nvfp4-w4a16-tp2`,
  `ling-3.0-flash-stock-int4-tp1-sglang`, `north-mini-code-1.0-stock-nvfp4-tp1`,
  `qwen3.8-27b-stock-nvfp4-radix-tp1`, `qwen3.8-27b-stock-nvfp4-radix-tp1-sglang`.
- **Never downloaded:** `leanstral-1.5-119b-a6b-stock-tp2`, `gemma-4-26b-a4b-stock-nvfp4-tp1`,
  `gemma-4-31b-stock-nvfp4-tp1`, `muse-glimmer-30b-stock-nvfp4-tp1`,
  `nemotron-labs-3-puzzle-75b-a9b-stock-nvfp4-tp1`, `qwen3.6-27b-stock-nvfp4-tp1`.

The `qwen3.8-27b-stock-fp8-mtp-tp1` binding was removed from the gateway when its weights
were deleted.

## Deleted on 2026-12-05 (user request: 1M-native models that cannot reach 1M here)

Every snapshot file was first checked present at the same path and size on the NAS
(`/mnt/nas/ai-models/model-backup/huggingface-hub/`; size only, not checksummed). Removed with
`sparkrun model-cache delete --cluster dgx-pair`, then the 17 shared-store files it left
unreferenced on the head (200 GB, no symlink to them). Free space after: head 403 GiB,
worker 1.5 TiB.

- `drowzeys/keys-GLM-5.3-Flash-NVFP4-ablit-l15-43-mtp-l45` and its `local/glm53-flash-ablit-topk2044`
  copy (184.3 GiB, both nodes): tops out at 368k here; `glm-5.3-flash-abliterated-exl3-tp2`
  is the 1M GLM. Its drafter `incoai/GLM-5.3-Flash-DFlash2` (2.2 GiB, head) went with it.
- `nvidia/NVIDIA-Nemotron-3.5-Lightning-30B-A3B-NVFP4-DSpark` (1.3 GiB, head): no recipe used it.
- `lukealonso/MiniMax-M2.7-NVFP4` (135.5 GiB, head only): the Atlas EP2 route serves 12k context;
  `nvidia/MiniMax-M2.7-NVFP4` (vLLM TP2, full 196k) is the one MiniMax kept. Head free space
  after: 538 GiB. The kept checkpoint was copied to the worker the same day (see HISTORY.md).
- Config-only stubs (head): `nvidia/DeepSeek-V4-Flash-NVFP4`, `deepseek-ai/DeepSeek-V4-Flash`,
  `deepseek-ai/DeepSeek-V4.1-Flash`, `deepseek-ai/DeepSeek-V4-Flash-Vision-Exp`,
  `turboderp/GLM-5.3-Flash-exl3`,
  `nvidia/GLM-5.3-Flash-FP4-Local`, `local-inference-lab/GLM-5.3-Flash-NVFP4`.

To restore the GLM NVFP4 recipes, copy both repos back from the NAS to both nodes, re-add the
two bindings in `~/.config/sparkrun/proxy.yaml`, and run `sparkrun proxy sync`.

## Deleted on 2026-11-10 (head unless noted)

- `Qwen/Qwen3.8-27B-FP8` (28.7 GiB), verified against the NAS copy first.
- Partial downloads: `mistralai/Mistral-Small-4-119B-2603-NVFP4` (2 of 13 shards),
  `local-inference-lab/{Qwen3.8-27B-NVFP4-QAD, GLM-5.3-Flash-NVFP4, GLM-5.3-Flash-NVFP4-Spark, GLM-5.3-NVFP4}`,
  `deepseek-ai/{DeepSeek-V4-Flash, DeepSeek-V4-Flash-Vision-Exp}`, `Qwen/Qwen3-VL-Reranker-8B`,
  `OptimizeLLM/Qwen3-VL-30B-A3B-Thinking-NVFP4`.
- Stubs, also removed from the NAS backup: `0xSero/deepseek-v4-flash-0731-spark`,
  `dealignai/GLM-5.3-Flash-UNCENSORED-NVFP4`, `inclusionAI/Ling-3.0-flash-int4`,
  `kodelow/Hy3-NVFP4-W4A16`, `mistralai/Mistral-Small-4-119B-2603`,
  `nvidia/DeepSeek-V4-Flash-NVFP4`, `nvidia/Qwen3.8-Flash-Next-NVFP4`,
  `RadixArk/Qwen3.8-27B-NVFP4`, `Sebesky/MiniMax-M3-W4A16-GPTQ`,
  `XanuNetworks/North-Mini-Code-1.0-NVFP4`.
- The superseded revision `7c4f1bc` of `local-inference-lab/Qwen3.8-Flash-Next-NVFP4`
  (36 shards, 103 GB; NAS copy verified), plus its 650 files in the shared blob store.
- `~/.cache/huggingface/spark-forge-local/` on both nodes: its one checkpoint moved to
  `hub/models--local--glm53-flash-ablit-topk2044/snapshots/local` (NAS backup at
  `model-backup/huggingface-hub/spark-forge-local/glm53-flash-ablit-topk2044/`).

That left the head with no stubs or partial downloads on 2026-11-10; the five above
appeared since. Earlier deletions (2026-10-13/14)
are recorded in `HISTORY.md`.

## Regenerate

```bash
# run on each node; the worker needs the script copied over first
python3 - <<'PY'
import os,glob,json
hub=os.path.expanduser("~/.cache/huggingface/hub")
WEXT=(".safetensors",".gguf",".bin",".pt",".pth",".engine",".npz")
for d in sorted(glob.glob(hub+"/models--*")):
    repo="/".join(os.path.basename(d)[len("models--"):].split("--"))
    best=(0,0,0,0,0)
    for s in glob.glob(d+"/snapshots/*"):          # scan EVERY revision
        tot=n=0
        for root,_,fs in os.walk(s):
            for f in fs:
                if f.endswith(WEXT):
                    try: tot+=os.stat(os.path.join(root,f)).st_size; n+=1
                    except OSError: pass
        exp=miss=decl=0
        idx=os.path.join(s,"model.safetensors.index.json")
        if os.path.exists(idx):
            j=json.load(open(idx)); exp=j.get("metadata",{}).get("total_size",0)
            sh=sorted(set(j.get("weight_map",{}).values())); decl=len(sh)
            miss=sum(1 for x in sh if not os.path.isfile(os.path.join(s,x)))
        if tot>best[0]: best=(tot,n,exp,miss,decl)
    tot,n,exp,miss,decl=best
    st="STUB" if tot==0 else (f"PARTIAL {decl-miss}/{decl}" if miss else
        ("SHORT" if exp and tot<exp*0.999 else "COMPLETE"))
    print(f"{repo:62} {st:16} {tot/2**30:8.1f} GiB")
PY
```

Then map models to recipes with `grep -l '^model: <repo>' recipes/*/*.yaml`. One recipe
loads from a local path instead: `glm-5.3-flash-instruct-abliterated-long-nvfp4-tp2` sets
`model_path` to the `local/glm53-flash-ablit-topk2044` snapshot.
