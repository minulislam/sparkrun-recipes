# spark-forge/vllm-qwen4-3patch

Local image behind `recipes/qwen/qwen4-35b-a3b-stock-nvfp4-fp8-attn-tp1.yaml` and
`recipes/qwen/qwen4-35b-a3b-uncensored-nvfp4-dflash-tp1.yaml`. It is on both nodes (copied
to the worker with `docker save | docker load` on 2026-12-21) and in no registry.

| | |
|---|---|
| Tag | `spark-forge/vllm-qwen4-3patch:b3db9795` |
| Image ID | `da926184935d` (26.7 GB) |
| Built | 2026-12-20 on `gb10-spark` |
| Source | `github.com/Djordje-Stojanovic/dgx-spark-inferencetune` at commit `b3db9795fae3293d647140df766f657002dffdfe`, `qwen4-35b-a3b/patches/` (MIT, `LICENSE.dgx-spark-inferencetune`) |
| Base | `myllmbox/qwen4-35b-a3b-vllm@sha256:0ce8fa44f839e35f36d061eac777957f6a6a112efb13aace53304572237e6b34`, vLLM `0.1.dev26393+gf247de72b`, built on `vllm/vllm-openai:qwen4` (the same commit as `spark-forge/vllm-qwen4:f247de72`) |
| Patches | `s1-c` (QSA indexer ring alignment for K=7, quantized DFlash2 body), `w5-07-sync-fix` (no GPU-to-CPU sync when `MBX_DEPTH_MODE=off`), `w5-02-split128` (block-FP8 dense: Humming for M<=128, DeepGEMM above) |

The base image has no `git`, so upstream's `apply.sh` installs it with apt on every boot.
Baking the patches in keeps boots offline. `apply.sh` checks every file's SHA-256 before and
after, so a changed base fails the build instead of serving a half-patched vLLM.

## Rebuild

```bash
docker build -t spark-forge/vllm-qwen4-3patch:<upstream-commit> images/qwen4-3patch
docker run --rm --entrypoint bash spark-forge/vllm-qwen4-3patch:<upstream-commit> \
  -c 'bash /opt/qwen4-3patch/patches/apply.sh'   # prints "already applied" for each patch
```

To update the patches, copy `qwen4-35b-a3b/patches/` from a newer upstream commit over
`patches/` and rebuild. The image keeps `ENTRYPOINT ["vllm","serve"]`; the recipes clear it.
