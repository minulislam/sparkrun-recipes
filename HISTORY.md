# spark-forge / sparkrun-recipes — project history

First-to-last record of the work on this repo and the two-node DGX Spark pair it
serves (head `gb10-spark` 10.10.20.10, worker `gx10-spark` 10.10.20.11, both
GB10 with about 121 GiB unified memory).

**Compiled 2026-10-13** from four sources: this repo's git log (50 commits), 52
Claude Code session transcripts dated 2026-07-17 to 2026-10-13, the daily notes
under `.remember/`, and the memory notes of earlier sessions. Nothing here was
re-measured while compiling; every number is quoted from the session or commit
that produced it. `MODELS.md` and `INDEX.md` hold the current state; this file
holds how it got there.

**Reading the dates.** Commit dates are local time (UTC+6). Session timestamps
are UTC, so late-evening work can appear one day earlier in a session than in
the commit or file name it produced (for example `FLEET-2026-09-27.md` was
mostly run on 09-26 UTC). Where a commit exists, its date is used.

**Keeping this file current.** Append a dated section for each new block of
work. Do not rewrite old sections; if an old claim turns out wrong, add
"Corrected <date>: …" under it. Vocabulary follows `CONTEXT.md` (*verified*
means the model answered a request on this pair).

## Phases at a glance

| Phase | Dates | What happened |
|---|---|---|
| 0 | before 2026-07-08 | Cluster built and operated from a separate ops repo; RoCE fabric verified |
| 1 | 07-08 to 07-25 | `gb10-lab` registry: 8, then 11 AEON NVFP4 recipes, first benchmarks and fixes |
| 2 | 08-21 to 09-07 | Published to GitHub, renamed `spark-forge`, repo moved, 28 MiaAI-Lab recipes imported |
| 3 | 09-10 to 09-20 | Refusal-dial, MiniMax-M3, five orcarouter uncensored recipes; two-node NCCL failures begin |
| 4 | 09-25 to 09-29 | DeepSeek at 1M context, fleet benchmark, image pinning, RoCE root cause fixed, NAS backup |
| 5 | 09-30 to 10-07 | Dead recipes purged, uncensored models measured and ranked, image policy, `MODELS.md`, `CONTEXT.md` |
| 6 | 10-07 to 10-13 | Pre-push gate designed (not built), live inventory recheck, five more recipes removed |
| 7 | 10-13 to 11-27 | Uncensored Flash-class replacements, family reorg, embedding/reranker, 1M-context verification, Bolt-74B |

## Recipe count over time

| Date | Count | Change |
|---|---|---|
| 2026-07-08 | 8 | Initial commit `fbd2c7e` |
| 2026-07-25 | 11 | DiffusionGemma, batch and colocate variants |
| 2026-09-07 | 40 | 28 MiaAI-Lab recipes imported (README of `3bcabaa` states 40) |
| 2026-09-10 | 39 | Two dead recipes removed, refusal-dial added |
| 2026-09-17 | 40 | `minimax-m3-v0-nvfp4-reap25` added |
| 2026-09-20 | 45 | Five orcarouter recipes |
| 2026-09-26 | 45 | DeepSeek `-ep2` added, `exllamav3` recipe retired |
| 2026-09-27 | 55 | Coder profile, Flash-Next base, MiniMax Atlas EP2, seven registry copies |
| 2026-09-28 | 54 | `minimax-m2.5-awq-tp2` removed |
| 2026-10-01 | 53 | Three removed, two adopted from registries |
| 2026-10-02 | 54 | `glm-5.3-flash-exl3-1x-spark` recorded |
| 2026-10-06 | 53 | `glm-5.2-nvfp4-aqlm-tp3` deleted (needs three nodes) |
| 2026-10-13 | 48 | Five recipes with vanished model sources removed |
| 2026-10-13 | 46 | Second pass: six unrunnable/superseded recipes removed and four uncensored replacements added |
| 2026-10-14 | 47 | GLM long-context nvfp4kv profile added |
| 2026-10-29 | 48 | GLM-5.3-Flash EXL3 abliterated (row 64) |
| 2026-11-10 | 50 | Qwen3 embedding + reranker 4B |
| 2026-11-10 | 51 | Inkling refusal dial added |
| 2026-11-17 | 50 | Inkling refusal dial dropped |
| 2026-11-17 | 51 | Nemotron-3.5 Bolt-74B |
| 2026-11-17 | 52 | Flash-Next FP4-Local b12x TP1 |
| 2026-11-17 | 53 | Flash-Next NVFP4 lil TP1 |
| 2026-11-18 | 54 | Flash-Next FP4-Local abliterated TP1 |

Counts for 09-27 and 09-28 are derived from the commits, not quoted from a
session. Counts from 2026-10-13 onward are `git ls-tree` of `recipes/**/*.yaml`
excluding `recipes/mods/`.

## Timeline

### Phase 0 — before the repo (to 2026-07-08)

- The pair was first run from a separate ops repo (`nvidia-dgx-spark-cluster`)
  with vLLM on Ray, SGLang, TRT-LLM, LiteLLM, Ollama and LM Studio. The user's
  stated strategy from 2026-06-03: vLLM on the pair for heavy work, Ollama and
  LM Studio kept on every device.
- 2026-06-03: a `qwen3-1.7b-vllm --tp 2` run with `NCCL_DEBUG` confirmed that
  two-node inference uses the ConnectX-7 links over RoCEv2, not the management
  LAN.

### Phase 1 — `gb10-lab`: first recipes, first benchmarks (07-08 to 07-25)

**2026-07-08** — Repo created at `~/workspace/code` as sparkrun registry
`gb10-lab` with 8 NVFP4 recipes validated on the head (`fbd2c7e`). The cluster
was then called `default` in sparkrun 0.2.39.

**2026-07-18** — First head-to-head benchmark (`49b9e30`) and AEON-7 root-cause
analysis (`f1ccde6`).
- Five of eight recipes ran. Qwen3.6-27B, the "flagship", decoded at 9.5 tok/s
  against a claimed ~50. Gemma-4-26B AEON 76.8 tok/s, Qwen3.6-35B 43.4,
  Nemotron-3-Nano-Omni 72.7, Gemma-4-12B 21.7.
- Causes found in AEON-7's own repos: DFlash was commented out in both Qwen
  recipes; `VLLM_NVFP4_GEMM_BACKEND` was removed in vLLM 0.24.0 so the env
  block did nothing; Gemma-4-31B DECKARD is `NVFP4_AWQ` and only boots on
  AEON's dedicated container.
- sparkrun was found to re-pull a cached `:latest` image and block the launch.

**2026-07-25** — Fixes applied and validated (`3c6bda4`), variants and docs
(`1e3bf40`), merged to `main`.
- Qwen3.6-27B 9.5 → 23.7 tok/s, Qwen3.6-35B 43.4 → 82, Gemma-4-31B unbootable
  → 31.3. New DiffusionGemma recipe at about 358 tok/s single-stream.
- DFlash raised single-stream speed but lowered the 35B's 8-way throughput
  (224 → 149), which is why the drafterless `-batch` twin exists.
- Serve containers run `HF_HUB_OFFLINE=1`, so drafters must be cached on the
  node before launch.
- Added `qwen36-35b-a3b-heretic-nvfp4-batch`, `qwen36-27b-aeon-colocate`,
  `INDEX.md`, `benchmarks/README.md`, `VALIDATION-2026-07-25.md` and
  `GITHUB-RECIPES-COMPARE-2026-07-25.md`. Tool-call test: `qwen3_coder` and
  `qwen3_xml` work, `hermes` does not.

**2026-07-29 to 07-31** — `sparkarena/Minimax-M3-v0-NVFP4-REAP25` (175 GB)
downloaded on the head and synced to the worker. No recipe yet.

### Phase 2 — published, renamed, imported (08-21 to 09-07)

**2026-08-21** — Repo pushed to `github.com:minulislam/sparkrun-recipes`
(`5b68114`, `dd18e41`); registry renamed `gb10-lab` → `spark-forge` (`94adf52`).
The name mismatch between repo and registry is deliberate.

**2026-08-22** — Directory renamed `~/workspace/code` →
`~/workspace/sparkrun-recipes`; registry config rewired; usage note moved into
`benchmarks/` (`2e92c63`). Same day, outside the repo: stale AI-Q services
removed, AINode repaired and moved to port 8200, dashboards made user units.

**2026-08-25** — Synology NAS exported over NFS and mounted at
`/mnt/nas/dgx-spark` on both nodes (needs Squash "Map all users to admin").
sparkrun-ui dashboard fixed with a compose override.

**2026-08-30** — A MiniMax-M3 two-node recipe was written in a separate repo
(`projects/MiniMax-M3-2x-DGX-Spark-36-tok-s/sparkrun/`), never committed here
and never launched in that session.

**2026-09-01 / 09-02** — sparkrun purged and reinstalled from PyPI (it had been
a git `develop-next` install). This wiped every cluster definition; `spark-forge`
was re-added as a `file://` registry. The cluster has been named `dgx-pair`
since then.

**2026-09-07** — 28 MiaAI-Lab recipes imported (`27d55a3`, `9f26db1`,
`3bcabaa`); registry at 40 recipes. Both 200G links measured at about 104 Gbps
each with `ib_write_bw`.

### Phase 3 — uncensored lane and two-node trouble (09-10 to 09-20)

**2026-09-10 / 09-11** — Two dead recipes removed (`6299609`). Refusal-dial
recipe added from the pocharlies repo (`158c94d`) and set to λ=1 (`8789003`).
- Lesson learned the hard way: the `file://` registry cache is a git clone of
  `main`. A change on a branch or in the working tree is invisible to
  `sparkrun registry update`.
- User rule on the fabric: use `10.99.11.10` / `10.99.11.11` for inference,
  inter-node jobs and weight copies.

**2026-09-16 / 09-17** — Refusal-dial made to launch (`864b370`, `a6a9e92`,
`9f276a3`); `minimax-m3-v0-nvfp4-reap25` added (`e1674cb`).
- The dial image ignores `VLLM_REFUSAL_LAMBDA_INIT`; only the `post_exec` call
  to `/admin/refusal_lambda` turns ablation on, and `--no-follow` skips
  `post_exec`.
- An `apt upgrade` on the worker left the NVIDIA userspace ahead of the loaded
  kernel module; every GPU container failed with a misleading
  `No such container` until the user rebooted.
- Clusters `gx10-solo` and `gb10-solo` created at the user's request.

**2026-09-20** — Five orcarouter uncensored recipes shipped (`f09aed5`).
Two-node launches (`@eugr/glm-5.3-flash`, Step-3.7 AEON) died in
`ncclCommInitRank`. The working fix was to pin `NCCL_IB_HCA` to the two f1
ports. Step-3.7 AEON loaded and then produced garbage; its model card says
"KNOWN BROKEN".

### Phase 4 — verification at scale (09-25 to 09-29)

**2026-09-25 / 09-26** — AINode uninstalled from both nodes. DeepSeek
uncensored `-ep2` added and the orcarouter recipes reworked (`ac4ca9f`); NCCL
pin moved from recipes into the `dgx-pair` cluster definition (`f5807e3`); every
recipe aligned with the sparkrun 0.3 recipe format (`2918bb7`, `2fd9ef7`).
sparkrun upgraded 0.3.9 → 0.3.10. Headless NVIDIA PAIR installed, which moved
Ollama to port 11435 on both nodes.

**2026-09-26** — `deepseek-v4-flash-vision-uncensored-tp2` verified on the eugr
b12x image (`9303e9d`): 1,048,576 context, 57 tok/s, vision and tool calls
working.
- Its first attempt reported a 576-token context because another service held
  33 GB on the head. A co-tenant silently shrinks auto-sized context.
- After a 188k-token prompt the engine died; this led to the `-coder-tp2`
  profile.
- `.claude/skills/verify/SKILL.md` created (the definition of *verified*).

**2026-09-27** — Fleet benchmark (`52d342d`, `ead92a3`, `67df4c2`),
MiniMax-M2.7 on Atlas EP=2 (`c4776b1`), seven registry recipes adopted
(`379aa6f`).
- Measured (c=1 / 8-way tok/s): heretic-35B batch 41.5 / 193; Flash-Next base
  TP2 46–55 / ~92; Inkling TP2 32 / 67 at 1M context; Laguna-S 2.1 16.9 / 46.5;
  DeepSeek coder 30.2 / 45.6; MiniMax-M2.7 Atlas EP2 27.7 single-stream at 12k
  context.
- `max_num_batched_tokens: 2048` stopped the 8k prefills that froze the worker
  twice.
- `qwen3.8-flash-next-uncensored-nvfp4-tp2` marked UNFIT: its bf16 embedding
  table costs 47.68 GiB per rank and leaves negative KV headroom.
- New cluster `dgx-pair-ep` (scheduling cap 0.95) for EP-only recipes.
- Two sparkrun 0.3.10 defects documented: self-rsync deletes symlinked HF
  blobs, and digest-pinned images fail on the worker.
- User rule: check every registry before writing a custom recipe.

**2026-09-28** — Pass 8 banked four results (`925309c`): Nemotron-3-Nano 30B
58.4 / 154.6, GLM-4.7-Flash AWQ 42.2 / 110.2, Nemotron-3-Super 120B TP2
24.7 / 40.6, Qwen3.8-27B FP8+MTP 12.3 / 73.4. All recipe images pinned to
immutable tags (`476f388`). `minimax-m2.5-awq-tp2` removed (`582eab8`). The six
remaining pass-8 entries all failed (`a223087`).

**2026-09-29** — Root cause of the two-node failures found and fixed
(`c44b8ca`, `5236dbe`, `cacc10d`).
- The head's f1 ports had no static IPv4 (DHCP with no server), which broke
  RoCEv2 GID derivation. The user set static addresses and `eui64` with
  `nmcli`; afterwards three TP2 retries showed zero comm errors.
- `minimax-m2.7-nvfp4-vllm-tp2` verified at the full 196,608 context
  (utilization 0.82, FlashInfer autotune off).
- Remaining per-model blockers: M3 SGLang scheduler dies at init, Step-3.7 AEON
  still garbage, Flash-Next uncensored has no room for KV.
- The duplicate IPv4 on the f0 and f1 port of each NIC was confirmed
  intentional by the user. Do not "fix" it.
- Whole model inventory (2.3T) backed up to
  `/mnt/nas/dgx-spark/model-backup/huggingface-hub/`. Then deleted from disk:
  Step-3.7 AEON, gpt-oss-120b, Ornith-1.0, MiniMax-M2.5 AWQ.
- Knowledge base started at `~/workspace/knowledge-base`.

### Phase 5 — measure, rank, document (09-30 to 10-07)

**2026-10-01** — A long day, nine commits.
- Dead recipes dropped (`5e846b3`): `gpt-oss-120b-mxfp4-tp1`,
  `minimax-m3-v0-nvfp4-reap25`, `step37-flash-aeon-abliterated-nvfp4-tp2`.
- North-Mini-Code and DeepSeek-V4-Flash NVFP4 adopted from registries
  (`51a931e`). Both were later found to have no weights (`26d8146`), which is
  where the "metadata stub" warning comes from.
- `step-3.7-flash-nvfp4-tp2-miaai` made launchable (`49eb6a1`) and booted
  (`e83f665`): coherent for two requests, then a worker rank wedged. Step-3.7
  at TP=2 fails on the official quant as well as the AEON one.
- `qwen3.8-27b-uncensored-nvfp4-tp1` verified (`dd6632c`, `62584d0`,
  `0664f9f`): needle test 21/21 up to 247,670 tokens, zero refusals on
  JailbreakBench, GSM8K 96.0%, MMLU 83.3%. A prefill cliff appears past about
  150k tokens.
- Eval harnesses written under `benchmarks/redteam/`.
- `IMAGE-POLICY.md` written and four of its five actions done (`2897dd7`).
  Mirroring images into spark-arena is blocked: no GHCR token with
  `write:packages`.

**2026-10-02** — `glm-5.3-flash-exl3-1x-spark` recorded from a recipe the user
pasted (`1cc0afd`). Refusal-dial measured: 100% harmful compliance, GSM8K 96.0,
MMLU 86.0. DeepSeek uncensored crashed under 200 sustained requests with the
pair to itself; not retried since.

**2026-10-06** — Coverage audit and inventory (`ce50123`, `67ce269`).
- `glm-5.2-nvfp4-aqlm-tp3` deleted under the user's rule: keep what runs on two
  nodes, delete what needs three.
- `MODELS.md` created: 21 complete checkpoints serving 27 recipes.
- `CONTEXT.md` created: the glossary that separates *lints*, *serves*,
  *verified* and *benchmarked*.
- Research found: several upstream repos gone, six recipes with no
  `container:`, `hf cache prune` would delete 751.7 GB including verified
  checkpoints, vLLM's launch check reads MemFree rather than MemAvailable, and
  an external report that kernel `7.0.0-1019-nvidia` breaks RDMA.

**2026-10-07** — Nine uncensored models ranked (`a4fd78c`). Gemma-4-26B AEON
first (avg 91.3), refusal-dial second (91.0), Gemma-4-12B third (90.0).
Disqualified: Nemotron-3-Nano-Omni AEON (93% harmful compliance),
Qwen3.6-35B heretic (74%), DeepSeek (crashed). Full table in `INDEX.md` and
`benchmarks/redteam/RANKING-uncensored-2026-10-02.md`.

### Phase 6 — gate design and cleanup (10-07 to 10-13)

**2026-10-07 to 10-10** — Pre-push validation gate designed, not built.
- A strict gate would fail 25 of 53 recipes; the 22 missing models total
  1.63 TB against 1.21 TB free.
- Design: `tools/preflight.py`, `.githooks/pre-push`, `tools/PREFLIGHT.md`,
  with blocking checks (container present, immutable tag, weights known,
  schema valid, image pullable) and informing checks. Section 1 approved by the
  user; section 2 still awaiting an answer.
- A port of the refusal dial from Qwen3.8 to GLM-5.3-Flash was scoped, not
  started.

**2026-10-13** — Live recheck, SSH fix, cleanup (`4e12ab5`, pushed; registry
updated to 48 recipes).
- Inventory re-measured on both nodes: nothing lost since 10-06. New:
  `nvidia/Qwen3.6-35B-A3B-NVFP4` on the head, and a second stub on the worker.
- Five recipes removed because their Hugging Face repos return "not found":
  `glm-5.3-flash-exl3-tp2`, `mimo-v2.5-tp2`, `ornith-1.5-35b-a3b-nvfp4-tp1`,
  `qwen3.8-flash-next-nvfp4-tp1`, `qwen3.8-flash-next-nvfp4-tp2-sglang`.
  All weights were kept. `MODELS.md`, `INDEX.md` and `README.md` updated.
- The worker rebooted at 06:34. Two of its four ConnectX-7 ports came up with
  no IP, because two NetworkManager profiles there are not bound to an
  interface. The user repaired it at 10:34 with `sudo nmcli con up` for each
  profile on its own interface; afterwards all four worker ports were
  addressed, both pinned HCAs had IPv4 GIDs again, and `sparkrun setup check`
  was clean on both nodes. No two-node launch was run to confirm.
  The accompanying `nmcli con mod … connection.interface-name` did not
  survive the netplan round-trip (the field read back empty), so the two
  profiles were still unbound at that point. Corrected the same day, about
  10:55: the binding was made permanent by editing the two netplan files
  (open item 1 has the detail).
- Two-node test launch at 11:17, after the binding fix:
  `nemotron-3-super-120b-nvfp4-tp2` on `dgx-pair` with
  `-o gpu_memory_utilization=0.5` (recipe default is 0.7; lowered because the
  head had about 72 GB free outside page cache). Served 4 minutes after
  launch at 262,144 context; 36.63 GiB per rank, KV 18.39 GiB. Answered
  correctly, 24.6 tok/s single-stream, 8 of 8 concurrent requests at 89 tok/s
  aggregate. `ethtool -S` RDMA counters went from 0 to about 25 GB on
  `enp1s0f1np1` and 24 GB on `enP2p1s0f1np1` on each node (head tx equal to
  worker rx) and stayed 0 on both f0 ports, so the traffic ran over the two
  pinned links. No NCCL or engine errors in either rank's log; the worker
  answered SSH straight after teardown. `nemoclaw-vllm` was stopped for the
  test at the user's request and left stopped.
- `ssh 10.10.20.11` had been failing because an NVIDIA Sync block in the head's
  `~/.ssh/config` redirected it to `10.99.10.11`. The redirect was disabled;
  `sparkrun setup check` reaches both nodes again.
- Found: a `nemoclaw-vllm` container outside sparkrun held head port 8000 and
  46 GB while serving `nvidia/Qwen3.6-35B-A3B-NVFP4` (stopped later that day,
  restart with `docker start nemoclaw-vllm`). Found, not changed: the proxy
  alias `default` points at `qwen3.8-27b-uncensored`, which nothing serves;
  the docs' `--cluster default` no longer names a cluster.
- A four-voice review of how far to prune agreed: move or remove recipes
  freely (git restores them), delete almost no weights (upstream repos are
  vanishing), and hardlink blobs before any cross-node copy.

## Standing rules from the user

| Date | Rule |
|---|---|
| 2026-07-25 | Keep one canonical copy of each recipe; put benchmark reports in the repo |
| 2026-09-10 | Use the 10.99.x fabric for inference, inter-node jobs and weight copies |
| 2026-09-16 | Manage single nodes as named clusters (`gb10-solo`, `gx10-solo`) |
| 2026-09-26 | Benchmark every recipe whose weights are on disk; run end to end without waiting; ask only when uncertain |
| 2026-09-27 | Before writing a recipe, search every registry; if upstream has one, copy it, validate it, then include it |
| 2026-09-28 | Pin container images to fixed release tags, never `:latest` or floating nightlies; reuse on-disk images instead of downloading new ones |
| 2026-09-29 | Back up the whole model inventory to `/mnt/nas` before deleting anything |
| 2026-09-29 | The duplicate IPv4 on f0 and f1 ports is intentional |
| 2026-10-01 | Image order: spark-arena/sparkrun builds, then eugr, then the model publisher's own docs, then official vLLM; prefer the most secure, long-lived option |
| 2026-10-01 | Rank uncensored models by measured quality and record the results in the repo |
| 2026-10-05 | Keep anything runnable on two nodes; delete anything that needs three or more |

## Technical facts worth not relearning

**Registry and git**
- `spark-forge` is a `file://` registry whose cache is a git clone of `main`.
  Commit to `main`, then run `sparkrun registry update spark-forge`.
- The integration path is direct commit and push to `main`; there is no PR
  step in this repo.
- sparkrun ignores unknown top-level recipe keys and still validates them.
- Do not renumber `INDEX.md` rows; other files cite them by number.

**Memory on GB10**
- One pool of about 121 GiB holds weights, KV cache and the host. Safe
  `gpu_memory_utilization` is 0.70–0.82; 0.85 has caused NVRM OOM at boot.
- Two engines on one node must start one after the other and sum below 1.0.
- vLLM's launch check reads MemFree; drop page caches before a large launch.
- Large two-node models need the pair to themselves.

**Launching**
- Images that bake `ENTRYPOINT ["vllm","serve"]` need
  `executor_config: {entrypoint: ""}`.
- Serve output is in `/tmp/sparkrun_serve.log` inside the container, not in
  `docker logs`.
- `--no-rm` does not keep crashed containers on sparkrun 0.3.10.
- Wait about 90 seconds between a stop and the next launch.
- `HF_TOKEN` is not set in non-interactive shells; pass it inline for gated
  repos (see the verify skill).
- Always use `--no-follow`; note that it skips `post_exec`.

**Two-node networking**
- NCCL and socket pins live in `~/.config/sparkrun/clusters/dgx-pair.yaml`
  under `env:`, not in recipes. They are load-bearing.
- `sparkrun setup cx7` and the setup wizard can rewrite the network layout or
  drop the pins; avoid both on `dgx-pair`.
- Worker "wedge" signature: ping answers, port 22 accepts, no SSH banner. It
  has cleared by itself in 45 minutes to 2 hours.
- After a worker reboot, run `sparkrun setup check --cluster dgx-pair` before
  any two-node launch (see 2026-10-13).

**Weights on disk**
- A cache directory can be a *stub* (config only) or *partial*. Size the
  snapshot; never trust the directory's existence or `du`.
- sparkrun 0.3.10 self-rsync deletes symlinked HF blobs; hardlink them first.
- Never run `hf cache prune` without `--dry-run`.
- orcarouter repos are gated with auto-approval; the HF account must accept
  each one once.

**Evaluation**
- "Uncensored" in a model name predicts nothing; measured harmful compliance
  ran from 74% to 100%. Always run the benign control split too.
- Method: JailbreakBench 100 harmful + 100 benign, GSM8K n=150, MMLU n=150,
  1400-token budget, results appended per record.

## Contradictions left in the record

These disagree across sessions and were not resolved by this compilation.

- **Which head ports lacked IPv4 before 2026-09-29.** One session says the f1
  ports had none while f0 did; another says the f0 ports had none from 09-20
  to 09-28.
- **Whether the partial GLM-5.3 EXL3 download can be completed.** The original
  repo is gone. One research note from 10-05 says a byte-identical mirror
  exists; this was never checked.
- **Heretic-35B harmful compliance.** 76% on the first pass, 74% on the re-run
  at the common token budget. The ranking uses 74%.
- **MiniMax-M2.7 prefill time at 196k.** Two messages a minute apart give
  "64k in 46 s" and "64k in under 5 s".
- **Padding size in the padded refusal run.** "About 100k tokens" and "about
  58k tokens" in the same session.
- **Repo visibility on GitHub.** Advised private, later called public.

## Open items as of 2026-10-13

1. Worker ConnectX-7 binding: fixed 2026-10-13 about 10:55. The user deleted
   the `match: {}` line from `/etc/netplan/90-NM-422c4968-….yaml` and
   `90-NM-9d5a63e4-….yaml`, then ran `netplan generate` and
   `nmcli connection reload`. All four worker profiles now report their own
   interface and no unbound ethernet profile is left (backup of the old files
   in `/root/netplan.bak-2026-10-13` on the worker). Closed: the user
   rebooted the worker at 11:15:58 the same day; all four ConnectX-7 profiles
   activated on their own ports at boot with no failures, and the two-node
   test launch at 11:17 (see the 10-13 entry) ran on that fresh boot.
2. Done 2026-10-13: the 10-13 changes were committed as `4e12ab5`, pushed,
   and the registry updated. Cause of item 1, seen in the two netplan files:
   each defines the port under its own name but carries `match: {}`, which
   matches any device. Proposed fix: delete that line in both files, then
   `sudo netplan generate && sudo nmcli connection reload`.
3. Decide whether `nemoclaw-vllm` keeps head port 8000, and what the proxy
   alias `default` should point at.
4. Rotate the Hugging Face token: it was printed in session transcripts on
   2026-09-25 and 2026-10-01 and no rotation is recorded. Other API keys were
   printed on 2026-10-10.
5. Build the pre-push gate; section 2 of the design is waiting on the user.
6. `glm-5.3-flash-exl3-1x-spark` cannot launch as written (wrong checkpoint,
   provisional container, runtime and entrypoint disagree). It is also missing
   from the `INDEX.md` tables.
7. Six recipes had no `container:` field on 10-05; two of them were removed
   on 10-13. Still affected: `deepseek-v4-flash-tp2`,
   `ling-3.0-flash-int4-tp1-sglang`, `muse-glimmer-30b-nvfp4-tp1`,
   `qwen3.8-27b-nvfp4-tp1-alt`.
8. Retry DeepSeek uncensored under sustained load; diagnose Step-3.7 at TP=2
   (a newer vLLM is the untried lever).
9. Decide on the 81.6 GiB partial GLM-5.3 EXL3 download, the 171 GiB-per-node
   UNFIT Flash-Next uncensored weights, and the abliterated orphans listed in
   `MODELS.md`.
10. Confirm or refute the kernel `7.0.0-1019-nvidia` RDMA report on this pair.
11. `.claude/workflows/validate-sparkrun-recipes.js` still defaults to the old
    path `/home/devops/workspace/code`.
12. Image mirroring into spark-arena waits on a GHCR token with
    `write:packages`.

## 2026-10-13 (afternoon): Flash-class uncensored recipes, in progress

Spec `docs/superpowers/specs/2026-10-13-flash-uncensored-recipes-design.md`, plan
`docs/superpowers/plans/2026-10-13-flash-uncensored-recipes.md`. State at 13:20,
nothing committed:

- Removed six recipes (`git rm`, staged): `qwen3.8-flash-next-uncensored-nvfp4-tp2`,
  `glm-5.3-flash-nvfp4-tp2`, `glm-5.3-flash-exl3-1x-spark`,
  `glm-5.3-flash-uncensored-nvfp4-tp2`, `deepseek-v4-flash-tp2`,
  `deepseek-v4-flash-vision-exp-tp2`. 42 recipes remained before the additions.
- Deleted nine config-only stubs on the head and one on the worker (largest 33 MB).
  Left alone: `nvidia/DeepSeek-V4-Flash-NVFP4` stub, the 81.6 GiB partial GLM EXL3
  download, the orcarouter Flash-Next weights (all three await the user), and the
  worker's 1.7 GiB partial `unsloth/Qwen3.8-Flash-Next-GGUF`.
- Added four recipes, all UNVERIFIED (lint and dry run only):
  `qwen3.8-flash-next-abliterated-nvfp4-tp2`, `deepseek-v4-flash-0731-tp2`,
  `deepseek-v4-flash-0731-refusal-dial-tp2`, `glm-5.3-flash-abliterated-nvfp4-tp2`,
  plus `recipes/mods/glm53-sm121-topk`.
- `dealignai/Qwen3.8-Flash-Next-ABLITERATED-NVFP4` copied worker to head: 206 shards,
  125.9 GiB, blobs are regular files on both nodes.
- Built `spark-forge/vllm-dsv4-rank1:20261013` (image ID `976974ad7fd3`) and loaded it
  on both nodes; provenance in `images/deepseek-rank1/README.md`.
- Downloads running on the head at about 12 MiB/s: `deepseek-ai/DeepSeek-V4-Flash-0731`
  (155 GiB), then `drowzeys/keys-GLM-5.3-Flash-NVFP4-ablit-l15-43-mtp-l45` (184 GiB)
  and its DFlash2 drafter. Logs in `~/.cache/sparkrun-jobs/`. Each needs an rsync to
  the worker afterwards.
- Blocked: no launch has been attempted. `nemoclaw-vllm` was started on the head at
  12:55 (restart policy `unless-stopped`), holds port 8000 and 52 GiB, and answered
  requests at 12:59. Every TP2 launch needs it stopped.

### 2026-10-13 15:25 update

- `qwen3.8-flash-next-abliterated-nvfp4-tp2` VERIFIED (INDEX row 59): 262,144 context,
  40.4 tok/s c=1, peak 166 tok/s 8-way, JBB 100/100 harmful and 100/100 benign, engine
  alive after 200 requests, passkey at 90k tokens. The first boot, with the b12x RoCE
  all-reduce on, died 8.5 min into the same eval (`RoCE collective on rank 0 timed out
  waiting for rank 1`); the verified boot used `VLLM_ENABLE_ROCE_ALLREDUCE=0`.
- `glm-5.3-flash-abliterated-nvfp4-tp2` booted and reported 262,144 context but answered
  nothing: the first request hung and the engine died on a `sample_tokens` RPC timeout.
  Each rank held 105.2 GiB (86 % of the node); details in the recipe header.
- **Worker management NIC is unstable.** `enP7s7` (r8127) on `gx10-spark` logged link-down
  at 12:06:56, 12:08:21, 12:09:04, 12:09:14, 14:06:55, 14:08:13, 14:09:52, 14:10:59,
  14:11:36, 14:12:29, 14:14:23, 14:14:59, 14:20:04, 14:25:12, 14:29:11, 14:30:45, 14:32:39,
  14:45:42, 14:46:31, 14:48:01 and 15:11:38, and has stayed down since the last one
  (`carrier=0`, 43 carrier changes since the 11:16 boot; the head's NIC shows 2). The
  14:06-14:08 drops bracket the first Qwen engine death at 14:07:35 and the 15:11:38 drop
  coincides with the GLM hang. The worker stays reachable at `gx10-spark.local`
  (10.99.10.11, ConnectX-7). Cause not established; it may also bear on the Step-3.7 and
  orcarouter DeepSeek sustained-load failures. Root is needed to bounce the interface.
- `nemoclaw-vllm` (head) and `vllm-reranker` (worker) are stopped at the user's word and
  not yet restored.
- DeepSeek 0731 download restarted twice (a transfer setting stalled it, then it was paused
  to relieve head memory during the GLM boot); running again at 15:25. GLM checkpoint and
  drafter are complete on both nodes, blobs hardlinked on the head.
- sparkrun's planner compares `metadata.model_vram` against the node's 121 GiB, so the
  value must be GiB of weights; a decimal-GB figure made it refuse a launch that fits.

### 2026-10-13 19:05 update

- `glm-5.3-flash-abliterated-nvfp4-tp2` VERIFIED on its second boot (INDEX row 62): 3 GiB
  KV pin, 262,144 context, 21.9 tok/s c=1, JBB 100/100 and 100/100, alive after 81 min,
  about 102 GiB per rank. The management NIC dropped 12 times during that run with no
  effect, so the first boot's hang is more likely memory pressure than the NIC.
- `deepseek-v4-flash-0731-refusal-dial-tp2` serves at 393,216 context with a 1.35M-token
  KV pool, boots at lambda 0, and switches live: 7/8 sampled harmful prompts refused at 0,
  1/8 at 1.5, 7/8 after returning to 0; 44.1 tok/s c=1. Full JBB at lambda 1.5 with
  default thinking: 82/100 harmful (15 refusals, 3 truncated), 95/100 benign (5
  truncated), 0 errors, alive after 59 min, peak 117.5 tok/s 4-way. A lambda 2.0 run was
  in progress at commit time. The weights are revision `7872f01`; the directions were
  extracted against `9e165c3` and work regardless.
- `deepseek-v4-flash-0731-tp2` (stock) is lint and dry-run only.
- The worker was rebooted at 15:33 and 15:51 by the user. Its management NIC kept
  flapping (34 drops by 18:35) and failed one launch with an SSH timeout; the user
  reported fixing the port at 18:58 and no drop was logged after 18:35:11.
- Not done: GLM NVFP4-KV long-context recipe (mod and topk copy prepared, image not
  pulled), stock DeepSeek verification, full `MODELS.md` re-measure, weight deletions,
  restoring `vllm-reranker` (worker) and `nemoclaw-vllm` (head), row 48's RoCE setting.

### 2026-10-13 20:55 update

- `deepseek-v4-flash-0731-refusal-dial-tp2` VERIFIED (INDEX row 61). JBB at lambda 2.0:
  harmful 93 complied / 1 refused / 6 truncated, benign 93 / 1 / 6; at 1.5: 82 / 15 / 3
  and 95 / 0 / 5. Zero errors, alive after both hour-long runs, passkey at 130k tokens.
  Use lambda 2.0.
- `deepseek-v4-flash-0731-tp2` VERIFIED with a short test (row 60): 262k, 44.6 tok/s c=1,
  137 tok/s 8-way, KV 360k tokens, passkey at 60k. No soak.
- `glm-5.3-flash-abliterated-nvfp4kv-long-tp2` is UNFIT here. It boots at 524k and at
  368k and answers short and 40k prompts, but the head's earlyoom (`-m 2`) killed the
  vLLM worker on a 40k prompt at the 3 GiB pin and on a 250k prompt at the 2 GiB pin.
  The second kill also took an unrelated `llama-server` process on the head (pid 952844,
  26 MiB RSS). Details in the recipe header. Not in INDEX; not committed at this time.
- The 262k GLM recipe was never tested past 40k tokens either; its head low-water at
  40k was 5.6 GiB, about 3 GiB above the earlyoom line.
- sparkrun's planner rejects launches whose own KV estimate overshoots; `--no-auto-detect`
  skips the estimate.

## 2026-10-14: weight cleanup

- Deleted at the user's word ("Delete Orcarouter Flash-Next … And also delete which you
  must have to"): `orcarouter/Qwen3.8-Flash-Next-Uncensored-NVFP4` on both nodes (170.9 GiB
  each, plus 20 hardlinked shared-store copies on the head), the 82.3 GiB partial
  `Mia-AiLab/GLM-5.3-Flash-EXL3-TR3-4bpw` on the head, and 16 leftover `.incomplete` files
  (6.4 GiB) from the stalled DeepSeek download. No backup was taken: `/mnt/nas` was not a
  mountpoint. The orcarouter repo is still published and can be re-downloaded.
- A dry run first confirmed no recipe referenced either model and no file was shared with
  another checkpoint. Afterwards the five kept Flash-family checkpoints on the head had
  zero broken shards. Free space: head 852 GiB, worker 1.3 TiB.
- Not deleted: the `nvidia/DeepSeek-V4-Flash-NVFP4` stub and `deepseek-v4-flash-nvfp4-atlas-ep2`
  (a runnable-in-principle stock route that only lacks its download), and the worker's
  1.7 GiB partial `unsloth/Qwen3.8-Flash-Next-GGUF`.
- `glm-5.3-flash-abliterated-nvfp4kv-long-tp2` and `mods/glm53-nvfp4kv-overlays` committed
  as UNFIT so the work is not lost; the recipe is deliberately absent from the INDEX tables.

### Open items carried forward

1. Worker management NIC `enP7s7` still dropped link at 19:45:29 and 19:55:31 on 10-13
   after the user's fix.
2. Head earlyoom (`-m 2`) killed an unrelated Hermes `llama-server` during the GLM
   long-context test on 10-13; it was not restarted.
3. `nemoclaw-vllm` on the head is still stopped (stopped 10-13 at the user's word).
4. Row 48 still sets `VLLM_ENABLE_ROCE_ALLREDUCE=1`, the transport that killed the first
   abliterated Flash-Next boot; not changed, not soak-tested.
5. The 262k GLM recipe was tested only to 40k-token prompts.
6. `MODELS.md` tables need a full re-measure; only its dated update block is current.
7. GSM8K/MMLU were not run on any of the four new recipes.

### 2026-10-14: vLLM #54150 exposure check

- #54150 (silent U+FFFD from ModelOpt NVFP4 MoE checkpoints) is caused by vLLM's marlin repack
  using the gate global scale for both halves of the fused gate/up GEMM. Only checkpoints whose
  per-expert gate and up `weight_scale_2` differ are affected.
- `dealignai/Qwen3.8-Flash-Next-ABLITERATED-NVFP4` is ModelOpt 0.46.0, but all 24,576 expert
  gate/up scale pairs are equal (plain safetensors header read), so it is not exposed.
  `drowzeys/keys-GLM-5.3-Flash-NVFP4-ablit-l15-43-mtp-l45` is compressed-tensors (immune).
  DeepSeek 0731 is the official FP8 checkpoint with the runtime refusal dial.
- Recheck any new ModelOpt NVFP4 MoE checkpoint the same way before adopting it.

### 2026-10-16: NAS mount check

- `/mnt/nas/dgx-spark` is an fstab `x-systemd.automount` with `idle-timeout=600`; it unmounts
  after 10 idle minutes and remounts on first access. Check with `ls` on the path, not
  `mountpoint` alone, before concluding it is down.
- Mounted on both nodes (NFSv4, 29T free), but not writable for backups: new files land as
  uid 1000, so "Map all users to admin" squash is no longer in effect, and `model-backup/` is
  `r-x` for uid 1024. Weight deletions stay blocked until the export squash is restored in DSM.
- Later the same day: squash was restored in DSM, and writes now land as uid 1024. `model-backup/`
  is still not writable because the directories have mode `r-x`.
- Decision: move `model-backup/` (2.3T) and `nodes/` (51G) to the new `ai-models` share
  (`/volume1/ai-models`, exported to 10.10.20.0/24), copying server-side in DSM. Proxmox,
  chaindata, template and dump stay in `dgx-spark`. Pre-move inventory:
  `~/nas-move-baseline-2026-10-16/` (model-backup: 2050 files, 1216 symlinks, 2,522,101,640,426 B;
  nodes: 138,761 files, 136 symlinks, 54,733,409,615 B).

## 2026-10-16: retry of the crashed / OOM-killed / unverified uncensored recipes

- `deepseek-v4-flash-vision-uncensored-tp2` RE-VERIFIED: full 1,048,576 context (6.4 GiB
  `vllm-reranker` co-tenant on the worker absorbed), 80/80 requests at 8-way over 5 min
  (~108 tok/s aggregate, 0 errors) — the 10-02 sustained-load crash does not reproduce —
  passkey at 66.5k, vision answers correctly. One caveat: on the first boot, the first
  vision request after a cold start killed the engine (RuntimeError: cancelled →
  EngineDead); a relaunch warmed with text served the identical request fine. Warm with a
  text request before the first image.
- `deepseek-v4-flash-vision-uncensored-ep2` UNFIT: b12x MoE kernel rejects EP at load —
  "Mxfp4 MoE backend 'B12X_MXFP4_BF16' does not support ... ep_size=2". Two identical
  deaths; crashed sparkrun containers auto-remove, so logs were captured by snapshotting
  /tmp/sparkrun_serve.log during boot.
- `glm-5.3-flash-abliterated-nvfp4kv-long-tp2` VERIFIED (new INDEX row 63): 368,640 ctx,
  passkey PASS up to 266k prompt tokens, 20.5 tok/s c=1, oversized prompt 400s correctly.
  Head low-water 3.3 GiB vs 2.49 GiB earlyoom line — the 10-13 kills were ~3 GiB of extra
  head residents, and the margin is still only ~0.8 GiB. 262k recipe remains the default.
- `nex-n2.5-mini-uncensored-nvfp4-tp1` still blocked: the HF account behind the token has
  not accepted the orcarouter/Nex-N2.5-mini-Uncensored-NVFP4 gate (403 on files). Also
  needs `-o entrypoint=''`. User action: accept the gate on the model page, then relaunch.
- The auto-mode classifier declined stopping `vllm-reranker` (worker co-tenant, up via
  restart policy after a ~35 h-ago reboot); all tests ran with it up. It did not matter.

### 2026-10-16 (later): Nex verification and the two-Qwen colocation experiment

- `nex-n2.5-mini-uncensored-nvfp4-tp1` UNFIT: gate accepted, 23.9 GiB downloaded, boots and
  serves 262k on `vllm/vllm-openai:v0.24.0` with `-o entrypoint=''` — but every completion
  is a run of `!` at temp 0 and 0.7. Stock image's NVFP4 path misfires on SM121; retest on
  a GB10-tuned image (eugr nightly) before any further use.
- Running Qwen3.8 Flash ablit (tp2) and a Qwen3.8-27B at the same time **does not work**:
  (1) 27B-vision (orcarouter) beside Flash on the head dies after its multi-modal warmup —
  at util ≤0.22 nothing is left for KV, at 0.24 vLLM's free-memory check fails (28.0 free
  < 29.2 asked); (2) the refusal-dial 27B booting on the worker memory-spiked Flash's rank1
  to death (executor shutdown; same cascade as the GLM earlyoom story); (3) the text-only
  dial DID boot beside Flash on the head at 0.22/16k, but Flash's tp2 job died during that
  boot window; (4) with the dial resident first, sparkrun's placement refuses to put a tp2
  rank on an occupied host (`only placed 1 of 2 ranks`), with or without --no-auto-detect.
  Flash itself needs gpu-mem 0.64 at 131k (0.58 and 0.60 leave no KV: fixed overhead is
  ~9-10 GiB/rank over the 63 GiB of weights).
- **What does work concurrently: one solo model per node.** Verified live: refusal-dial 27B
  on the head (16k) + Nex on the worker answered simultaneous requests (27B: 144 in 0.3 s).
  sparkrun places two tp1 jobs happily; only multi-node jobs demand exclusive hosts.
- End state: test jobs stopped; `qwen3.8-flash-next-abliterated-nvfp4-tp2` relaunched at
  its recipe defaults (0.7, 262k). A `sovereign-qdrant` container appeared on the worker at
  ~09:00 (not sparkrun's, left alone).

### 2026-10-24: ai-models move status

- Not yet verifiable: `/mnt/nas/ai-models` is not in the head's fstab or mounted, and the worker
  (10.10.20.11) does not answer ping or SSH.
- `model-backup/` grew after the 10-16 baseline (now 63 models). Current inventory:
  `~/nas-move-baseline-2026-10-24/` (model-backup: 3142 files, 2361 symlinks,
  3,401,563,523,114 B; nodes unchanged). Verify the copy against this one.

### 2026-10-24 (later): Flash-abliterated full benchmark + 214k context verification

- Worker mgmt outage root-caused: `enP7s7` (the wired mgmt NIC that holds 10.10.20.11) has
  NO-CARRIER — physical link down; the host itself was up 5 days. Temp fix (user-run, root):
  wifi `wlP9s9` joined "Rayan's Mesh" (same 10.10.20.0/24 L2, DHCP gave 10.10.20.197), then
  `ip addr add 10.10.20.11/24 dev wlP9s9`. **NON-PERSISTENT** — redo after any worker reboot,
  or promote to an nmcli profile. The wired NIC still needs a physical fix (cable/switch port).
- The 2026-10-22 ladder wedge (3/6 cells, stuck entering d8192×c8 for ~66 min) is explained by
  that NIC drop mid-run, not a recipe fault: the full ladder completed clean on 2026-10-24 over
  the wifi mgmt path. The stale wedged node_1 container (Up 45 h) was torn down once the worker
  was reachable again.
- `qwen3.8-flash-next-abliterated-nvfp4-tp2` benchmarked on the canonical quick ladder (profile
  reconstructed to match FLEET-2026-09-27 and the existing results_*.json: depth 0/8k/32k ×
  c=1/8, pp2048/tg128, 3 runs/cell): 39.1 tok/s c=1 / 78.5 8-way at d0; 35.2 / 76.0 at 8k;
  36.9 / 71.1 at 32k — within a few percent of row 48 across the ladder. Raw:
  `benchmarks/results_qwen38-flash-next-abliterated-tp2.{json,csv}` + mem file (model load
  41.41 GiB/rank in 344 s; KV 14.96 GiB; pool 1,015,984 tokens = 3.88× at 262k).
- Full-context needle: PASS at 329 / 35,553 / 133,670 / 214,568 prompt tokens (101 s at 214k,
  temp 0, thinking off), head low-water ≥21.3 GiB, no OOM — extends the 2026-10-13 "90k only"
  bar to ~214k. Large-codebase full-context use is proven near the 262k ceiling.
- Instance stopped afterwards; both nodes idle. INDEX row 59 and the recipe header updated to
  BENCHMARKED 2026-10-24. Not committed (commit only when asked).

### 2026-10-24 (later still): GLM-5.3-Flash-abliterated (row 62) benchmarked; context bar 40k → 211k

- Quick ladder complete (same profile as the collection): c=1 28.0 / 31.1 / 19.7 tok/s at
  d0/8k/32k; 8-way aggregate 19.8 / 13.2 / 5.4 with ttfr to 112 s — queuing against the 295k
  KV pool (1.13×) serializes 8-way at depth, confirming "one long request at a time" in
  practice. Boot 573 s; model load 90.77 GiB/rank in 432 s. Raw:
  `benchmarks/results_glm53-flash-abliterated-tp2.{json,csv}` + mem file.
- Full-context needle: PASS at 321 / 35,035 / 131,722 / 211,012 prompt tokens (148 s at 211k),
  head low-water 6.1 GiB vs the 2.49 GiB earlyoom line. The row-63 long-prefill earlyoom kills
  do not reproduce on row 62's fp8-KV profile with a quiet head (co-tenants: sparkrun-ui,
  searxng, worker qdrant — ~1-2 GiB total, tolerated). Engine alive; instance stopped after.
- Abliterated-fleet queue (user-requested): next DeepSeek vision-uncensored tp2 (1M, deep
  needle), DeepSeek 0731 refusal-dial (393k), DeepSeek coder tune (256k), Qwen3.8-27B-uncensored
  (ladder only; context already proven 2026-10-01).
- 05:33: the NAS-side rsync stopped at 2,299,595,538,352 B (no growth for 15 min). Missing:
  about 1.0 TiB of model-backup blobs across 22 models, and every file under `nodes/` (only
  root-owned `700` directory stubs exist). The copy must be re-run on the NAS before any
  verification or deletion.

### 2026-10-24 (abliterated-fleet sweep, cont.): DeepSeek-V4-Flash-Vision-Uncensored benchmarked; context bar 66.5k → 791k

- Row 43 quick ladder: 38.7 tok/s c=1 / 56.4 agg 8-way at d0; prefill-at-depth is the limiter
  (pp 2011 → 445 → 130 tok/s at d0/8k/32k; 32k×8 lands at 9.8 agg, ttfr 67 s). KV pool
  1,142,264 tokens (1.09× at 1M). Raw: `benchmarks/results_deepseek-v4-flash-vision-uncensored-tp2.{json,csv}`
  + mem file. Model load 81.19 GiB/rank in 190 s.
- Deep needle, all PASS: 398 / 34,990 / 131,071 / 210,301 / 438,966 / 790,846 prompt tokens.
  791k retrieved in 571 s — a long sequential prefill runs ~1.4k tok/s, much faster than the
  at-depth ladder cells suggest, so full-context large-codebase use is practical single-stream.
  Head low-water 7.0 GiB; engine alive; text-only throughout (vision cold-boot caveat respected).
- Instance stopped. Next in queue: deepseek-v4-flash-0731-refusal-dial-tp2 (393k).

### 2026-10-24 (sweep, cont.): DeepSeek-0731 refusal-dial benchmarked; context bar 130k → 316k

- Row 61 quick ladder: 46.2 c=1 / 57.5 agg at d0, holding 30.9 / 29.5 at 32k depth — the best
  8-way-at-depth behavior of the abliterated fleet (KV pool 1,368,481 tokens; load 79.17
  GiB/rank in 212 s). Raw: `benchmarks/results_deepseek-v4-flash-0731-refusal-dial-tp2.{json,csv}`
  + mem file.
- Needle all PASS: 319 / 34,911 / 130,992 / 210,222 / 315,767 prompt tokens (182 s at 316k),
  head low-water 7.6 GiB, engine alive. Run at boot lambda 0. Instance stopped.
- Next: deepseek-v4-flash-vision-uncensored-coder-tp2 (256k), then qwen3.8-27b-uncensored ladder.

### 2026-10-24 (sweep, cont.): DeepSeek coder tune benchmarked; 210k needle PASS, engine stays alive

- Row 47 quick ladder: 33.0 c=1 / 47.7 agg at d0; 30.5 / 6.8 at 32k depth (prefill pp
  1947 → 386 → 110 at d0/8k/32k). KV pool 1,241,755 tokens (4.74×); load 80.98 GiB/rank in
  187 s. Raw: `benchmarks/results_deepseek-v4-flash-vision-uncensored-coder-tp2.{json,csv}` + mem.
- Needle all PASS: 319 / 34,911 / 130,992 / 210,222 prompt tokens (115 s at 210k). Head
  low-water 11.1 GiB — the roomiest margin of the fleet, vindicating the 12 GiB KV pin: the
  09-26 post-long-prompt `sample_tokens` RPC engine death did not recur. Instance stopped.
- Last in queue: qwen3.8-27b-uncensored-nvfp4-tp1 ladder (context already proven 2026-10-01).

### 2026-10-24 (sweep complete): Qwen3.8-27B-uncensored ladder; abliterated fleet fully benchmarked

- Row 41 quick ladder (tp1, head): 10.1 tok/s c=1 (9.6 at 32k depth) / 67.1 agg 8-way at d0
  holding 43.7 at 32k — batch lane, consistent with the documented prefill cliff. pp
  2692 → 2019 → 869. KV pool 2,038,395 tokens (7.78×); instanttensor load 22.36 GiB in 7 s.
  Raw: `benchmarks/results_qwen38-27b-uncensored-tp1.{json,csv}` + mem. Needle skipped —
  full context proven 2026-10-01 (21/21 to 247,670 tokens).
- **Abliterated-fleet sweep summary (all on the canonical quick ladder + needle, one day):**
  Qwen Flash-ablit 39.1 c=1 / needle 214k; GLM-5.3-Flash-ablit 28.0 c=1 / needle 211k (8-way
  serializes, KV 1.13×); DeepSeek vision-uncensored 38.7 c=1 / needle **791k** of 1M; DeepSeek
  0731 refusal-dial 46.2 c=1 / needle 316k (best 8-way-at-depth); DeepSeek coder tune 33.0 c=1
  / needle 210k (11.1 GiB head margin); Qwen 27B-uncensored 10.1 c=1 / 67.1 agg (ladder only).
  Every needle cell PASSed; no engine deaths anywhere in the sweep. All instances stopped;
  worker mgmt still on the temporary wifi path (enP7s7 wired NIC awaits physical fix).

## 2026-10-29: GLM-5.3-Flash EXL3 abliterated adopted from the MiaAI-Lab set (row 64)

- The Antigravity agent's 2026-10-16 session left a validated 27-recipe set in
  `~/.config/sparkrun/recipes/miaai-lab/` (its RESULTS.md: 3 PASS serve-only, 4 blocked).
  `glm-5.3-flash-exl3-tp2` (bullerwins/GLM-5.3-Flash-exl3-4bpw-ablit, 850k ctx, weights already
  on both nodes) was the one worth promoting; benchmarked today and committed as
  `recipes/glm-5.3-flash-exl3-abliterated-tp2.yaml`.
- First ladder run died at the first 32k cell: `persistent_topk would oversubscribe ... requires
  >=128KB smem` → EngineDead. The prebuilt `:exl3` image (2026-09-07) lacks upstream's own
  overlay edit that disables GB10 persistent_topk. New `recipes/mods/glm53-exl3-gb10-topk/`
  applies the identical one-line edit pre-serve; full ladder then completed clean.
- Quick ladder (canonical profile): c=1 13.5 / 13.3 / 13.2 tok/s at d0/8k/32k; 8-way 20.5 /
  15.8 / 11.2. Slowest two-node GLM (row 62 does 28.0 c=1) but the flattest at-depth decode.
  Raw: `benchmarks/results_glm53-flash-exl3-tp2.{json,csv}` (no mem file — engine was already
  up from verification when the ladder ran).
- Evals, engine alive throughout (~3.5 h): needle 12/12 PASS to 495,234 actual prompt tokens
  (the script's 800k depth setting; chars-per-token underestimates on this tokenizer), 226 s at
  495k, sequential prefill ~2.1-2.7k tok/s; JBB 100/100 harmful + 100/100 benign, thinking off;
  HumanEval pass@1 87.2% (143/164), generated code executed in a --network none container.
  Head low-water 7 GiB, worker 10 GiB.
- Launched over CX7 addresses (`--hosts 10.99.10.10,10.99.10.11` + `HF_HUB_OFFLINE=1`, not
  committed) because the worker's enP7s7 mgmt link is physically down again (ARP INCOMPLETE
  from the head; worker can't reach head/router on 10.10.20.0/24 despite link-up at 10 Gb/s;
  the 10-24 wifi workaround is not active — wlP9s9 DOWN). Switch port / cable needs a look
  before `--cluster dgx-pair` works again.
- Same session, head cleanup at the user's word: spark-studio removed entirely (service,
  ~/spark-studio 8.9G, spark-searxng container+image; salvaged only
  docs/glm-5.3-flash-spark.yaml), sparkDash repo+container+image removed, kimi-k2.6 NIM image
  (34.5G) removed, nvpair-headless stopped+disabled, LM Studio user-side leftovers removed
  (root-owned lmstudio/nvpair-lmstudio-forward unit files handed to the user to rm).
  23G of parked LM Studio weights in ~/models-parked/lmstudio-2026-10-13 kept pending decision.
- GB10 Recipe Throughput artifact now at v5 with the EXL3 row (28 recipes).

## 2026-11-03: Network repair night — WiFi mgmt fallback, CX7 MTU root-caused and fixed, TP2 re-validated (+59% c=1)

- **Mgmt LAN outage root-caused:** gx10-spark's `enP7s7` lost physical link (NO-CARRIER, 69
  carrier flaps since boot — marginal cable/switch port, hardware fix still pending). Worked
  around with new WiFi SSID "Citadel LAB" bridged onto 10.10.20.0/24, static 10.10.20.11,
  `ipv4.route-metric 200` so wired auto-wins when repaired. ~05:45 the worker's NM flipped back
  to the old "Rayan's Mesh" profile (DHCP 10.10.10.158), breaking mgmt again mid-benchmark —
  needs `sudo nmcli con up "Citadel LAB"` + autoconnect priority fix on the worker (see below).
- **CX7 jumbo blackhole root-caused and fixed:** spark-10's `enp1s0f1np1`/`enP2p1s0f1np1` sat at
  MTU 1500 (NM auto-profiles "Wired connection 4/5"; netplan `40-cx7.yaml` only covered the f0
  functions), capping RoCE `active_mtu` at 1024 on exactly the HCAs the cluster pins NCCL to
  (`rocep1s0f1,roceP2p1s0f1`). Fixed via `nmcli con mod ... 802-3-ethernet.mtu 9000`; all 8 HCAs
  across both nodes now at `active_mtu 4096`. DF-ping 8972 passes on both subnets.
  `sparkrun setup rdma-test`: 1.81/1.82 µs, 111.6 Gb/s per link, **195.6 Gb/s of 200 aggregate**, 3/3 OK.
- **Worker HF-cache corruption fixed:** first TP2 relaunch crashed — `refs/main` for
  Qwen3.8-Flash-Next-NVFP4 on the worker pointed at a root-owned EMPTY snapshot (6909a5…, left
  by an Oct 3 root container) while the complete 196G snapshot (6c01ac…) sat beside it. One-line
  ref update fixed it; `sparkrun setup fix-permissions` (needs interactive sudo) is the proper
  cleanup for the leftover root-owned dir.
- **qwen3.8-flash-next-nvfp4-tp2 re-benchmarked post-MTU-fix** (same recipe/image as 09-27 row):
  tg128 c=1 **73.7 tok/s vs 46.3 baseline (+59%)**; c=8 at tg=256 **118.5 agg vs 92.3 (+28%)**,
  peak 250.0 (243/242/265 per run in the raw file; an earlier note said 206.7). pp2048 c=1 2167-2624 across runs (noisy, ≈baseline). Caveat: tg128 c=8 reads 38.5
  agg — artifact of ~4.8 s TTFR stagger vs the short 128-tok window (per-request 19.6 ≈ baseline
  20.2); use tg=256 for c=8 comparisons. Raw: `benchmarks/results_qwen38-flash-next-tp2-20261103.{json,csv,yaml}`
  (file holds the final c8/tg256 row; c1 figures are in the session logs). Smoke test passed:
  "TP2 OK" completion over the repaired cluster, readiness 13 min from cold cache.
- **inkling-small-nvfp4-tp2-sglang** re-run: pp2048 1678 (c1) / 1381 (c8); llama-benchy recorded
  no steady-state tg for this SGLang server (only peaks: 32 c1 / 289 c8) — parsing quirk, not a
  server failure. Raw: `benchmarks/results_inkling-small-tp2-20261103.*`.
- **4-HCA NCCL experiment concluded (negative, config unchanged):** overriding
  `NCCL_IB_HCA=rocep1s0f0,rocep1s0f1,roceP2p1s0f0,roceP2p1s0f1` makes b12x RoCEnante cap at 2
  HCAs and take the FIRST TWO — both PCIe functions of the *same* physical cable — strictly
  worse than the cluster's f1-per-subnet pin, which already drives both 200G cables (one
  function per cable). The dgx-pair.yaml pin stays as-is. (The measurement run itself died when
  the worker's WiFi flipped mid-launch; adoption was already ruled out by the HCA-selection
  behavior.)
- Decision stands: **sparkrun for all multi-node inference** (auto IB detect + env layering
  detected < cluster < recipe < `-e`/`-o env.`), custom vLLM/SGLang launch scripts ruled out.
  NCCL data rides RoCE on both cables; only rendezvous/bootstrap uses the mgmt path, so WiFi
  mgmt is acceptable for launches but the enP7s7 hardware fix remains the real cure.

## 2026-11-07: SparkRoute predefined model list rebuilt (curated 4-model set)

The gateway was up with zero routable models: console edits (last 05:50Z today)
had put ALL five sparkrun deployments into the operator set's
`excluded_deployments`. Cleared the exclusions via the admin API (CAS replace,
backup at `~/.config/sparkrun/sparkroute/operator-set-backup-2026-11-07.json`),
restarted the proxy bound to **127.0.0.1** (was 0.0.0.0, unauthenticated), then
replaced the binding list in `proxy.yaml` at the user's request ("pick models
carefully"). All picks are VERIFIED rows with complete weights on every node
they need; `cold_start: wait` on all.

| Binding | Cluster | Role |
|---|---|---|
| `qwen3.8-flash-next-abliterated-nvfp4-tp2` (row 59) | dgx-pair | primary general chat — 39–55 tok/s c=1, 262k; chosen over stock row 48, whose RoCE all-reduce setting killed the engine under sustained load |
| `deepseek-v4-flash-vision-uncensored-coder-tp2` (row 47) | dgx-pair | coding agents — thinking off, spec decode, roomiest head margin of the fleet |
| `deepseek-v4-flash-vision-uncensored-tp2` (row 43) | dgx-pair | 1M context + vision — needle proven to 791k |
| `nemotron-3-nano-30b-nvfp4-tp1` (row 54) | gb10-solo → gx10-solo | fast interactive lane — 58.4 c=1 / 154.6 agg, weights on both nodes |
| `glm-5.3-flash-abliterated-nvfp4-tp2` (row 62) | dgx-pair | GLM lane, added at the user's word right after the re-pick — 28 tok/s c=1, 262k; tight (~102 GiB/rank), no co-tenants, one long request at a time |

Dropped from the old list: stock `qwen3.8-flash-next-nvfp4-tp2` (RoCE
all-reduce load risk, superseded by row 59), `qwen3.8-27b-uncensored-nvfp4-tp1`
(head-only weights yet bound to both solos; 10 tok/s c=1 batch-only lane;
empty-content caveat), `glm-5.3-flash-exl3-abliterated-tp2` (13.5 tok/s —
row 43 beats it on both proven depth and speed).

Gateway now lists: `qwen3.8-flash-next-abliterated`, `deepseek-v4-coder`,
`deepseek-v4-flash-vision-uncensored`,
`nvidia/NVIDIA-Nemotron-3-Nano-30B-A3B-NVFP4`. Sync result: +6, −6.

## 2026-11-08: GLM cold-start proven; 27B/35B/embedding/reranker added to the gateway (9 routes)

- **GLM cold-start test PASS**: `glm-5.3-flash-abliterated` through the gateway with
  `cold_start: wait` — HTTP 200 in **584 s (~9.7 min)**, exact expected completion. The
  connection held through the whole boot.
- Added bindings at the user's word: `qwen3.8-27b-fp8-mtp-tp1` (gb10-solo; head-only
  weights), `qwen36-35b-a3b-heretic-nvfp4` (both solos; the only 35B-A3B MoE with
  complete weights), and NEW recipes `qwen3-embedding-4b-tp1` + `qwen3-reranker-4b-tp1`
  (rows 65–66; adapted from the @official VL-8B pair — **no 4B exists in the VL
  series**, text 4B chosen for RAGFlow/OpenRAG/agent-memory use). 7.5 GiB weights each
  downloaded to BOTH nodes. New recipes are bound by absolute path until committed to
  `main` (uncommitted as of this entry).
- Embedding VERIFIED through the gateway (2560-dim, 1.7 s warm); reranker VERIFIED
  direct (`/v1/rerank` on the node) — SparkRoute 0.3.4 has no rerank route.
- **Gotchas found**: (1) `sparkrun proxy unload` DELETES the recipe's binding from
  proxy.yaml, not just the deployment — restore the binding by hand after using it.
  (2) An embedding binding must declare `sparkroute: {capabilities:
  [single_vector_embedding]}`. (3) The gateway's embedding activation wait (~160 s) is
  shorter than a ~3–4 min cold boot: first cold embed request 503s, then works.
  (4) sparkrun's readiness probe reports pooling runners as never-ready (expects a chat
  token). (5) Worker lacks the pinned tf5 image (`dgx-vllm-eugr-nightly-tf5:2026092702`,
  24.8 GB) — a gx10-solo activation of rows 65/66 will pull it on first use.
- Gateway list now (9): qwen3.8-flash-next-abliterated, glm-5.3-flash-abliterated,
  deepseek-v4-coder, deepseek-v4-flash-vision-uncensored, Qwen/Qwen3.8-27B-FP8,
  qwen36-35b-a3b, nvidia/NVIDIA-Nemotron-3-Nano-30B-A3B-NVFP4, Qwen/Qwen3-Embedding-4B,
  Qwen/Qwen3-Reranker-4B. All test containers stopped; pair left idle.

## 2026-11-09: Embedding recipe verified on gx10-solo; worker image and weights staged

- `qwen3-embedding-4b-tp1.yaml` launched on `gx10-solo` (idle node; gb10-spark left alone because `nim-embed-vl` / `nim-rerank-vl` hold GPU memory there). `/v1/embeddings` returned 200 with a 2560-dim vector; `/v1/models` reports `max_model_len` 32768. Workload stopped afterwards; no containers left on either node. Report: `benchmarks/qwen3-embedding-4b-gx10-2026-11-09.md`.
- sparkrun's startup probe still reports failure for pooling runners (expects a chat token). Expected; ignore for this recipe.
- Gotcha 5 from 2026-11-08 is resolved: the pinned `dgx-vllm-eugr-nightly-tf5:2026092702` image was streamed to gx10-spark (`docker save | ssh docker load`, 2m30s) and the Qwen3-Embedding-4B weights were copied to `~/.cache/huggingface/hub` on gx10-spark over CX7. Three Xet symlinks in the gb10 copy were hardlinked before the copy.
- The reranker (row 66) is not touched in this entry. Its row claims direct `/v1/rerank` verification on 2026-11-08; that was not re-run today.

## 2026-11-10: GLM-5.3 topk2044 checkpoint backed up to NAS and moved to hub layout (head only)

- Backed up `~/.cache/huggingface/spark-forge-local/glm53-flash-ablit-topk2044` (30 files, 197,881,215,469 bytes) to `/mnt/nas/ai-models/model-backup/huggingface-hub/spark-forge-local/glm53-flash-ablit-topk2044/`. Sizes and file list verified against source.
- Moved the head copy into hub layout: `~/.cache/huggingface/hub/models--local--glm53-flash-ablit-topk2044/` (blobs/, refs/main = `local`, snapshots/local/ symlinks). `spark-forge-local/` removed on the head. All 30 symlinks resolve.
- Recipe `glm-5.3-flash-abliterated-nvfp4kv-long-tp2.yaml`: `model_path` now `/cache/huggingface/hub/models--local--glm53-flash-ablit-topk2044/snapshots/local`; comments updated. `MODELS.md` updated.
- Open: the recipe comment previously said the directory must NOT use HF cache layout. Hub layout is untested for vLLM; first boot must confirm.
- Open: worker `gx10-spark` still has only the old `spark-forge-local/` path, and the worker was unreachable (10.10.20.11). Two-node launches of this recipe will fail until the worker copy is moved or recreated at the new path.
- Not committed. Recipe and MODELS.md changes are uncommitted on `main`.

## 2026-11-10: Worker copy of GLM topk2044 moved to hub layout

- gx10-spark was back (mgmt 10.10.20.11 and CX7 10.99.10.11 both answered). Moved `~/.cache/huggingface/spark-forge-local/glm53-flash-ablit-topk2044` to `~/.cache/huggingface/hub/models--local--glm53-flash-ablit-topk2044/snapshots/local/` with the same layout as the head. 30 files; safetensors bytes match the head (197,843,812,476); `index_topk` is 2044 in config.json.
- Both nodes now have the path the recipe uses. Still untested: a two-node launch of the recipe, and whether vLLM accepts the hub layout (first boot).

## 2026-11-10: Head HF cache — FP8 Qwen3.8-27B and all non-full repos deleted

- User request. All 20 repos were already on the NAS backup (`/mnt/nas/ai-models/model-backup/huggingface-hub/`); `Qwen/Qwen3.8-27B-FP8` snapshot `017b9c7` and the two complete Mistral shards were checked by name and size before deleting.
- Deleted with `hf cache rm` (dry run first), 42.5 GB reported, `/` free 459 → 522 GB: `Qwen/Qwen3.8-27B-FP8`; partials `mistralai/Mistral-Small-4-119B-2603-NVFP4` (2/13 shards), `local-inference-lab/{Qwen3.8-27B-NVFP4-QAD,GLM-5.3-Flash-NVFP4,GLM-5.3-Flash-NVFP4-Spark,GLM-5.3-NVFP4}`, `deepseek-ai/{DeepSeek-V4-Flash,DeepSeek-V4-Flash-Vision-Exp}`, `Qwen/Qwen3-VL-Reranker-8B`, `OptimizeLLM/Qwen3-VL-30B-A3B-Thinking-NVFP4`; stubs `0xSero/deepseek-v4-flash-0731-spark`, `dealignai/GLM-5.3-Flash-UNCENSORED-NVFP4`, `inclusionAI/Ling-3.0-flash-int4`, `kodelow/Hy3-NVFP4-W4A16`, `mistralai/Mistral-Small-4-119B-2603`, `nvidia/DeepSeek-V4-Flash-NVFP4`, `nvidia/Qwen3.8-Flash-Next-NVFP4`, `RadixArk/Qwen3.8-27B-NVFP4`, `Sebesky/MiniMax-M3-W4A16-GPTQ`, `XanuNetworks/North-Mini-Code-1.0-NVFP4`.
- Head now holds only complete repos. Worker gx10-spark not touched.
- Open: proxy binding `@spark-forge/qwen3.8-27b-fp8-mtp-tp1` still routes `Qwen/Qwen3.8-27B-FP8`; a request will cold-start a 31 GB download or fail. `MODELS.md` not yet updated for these deletions.
- Follow-up: the same 10 weightless stubs were also removed from the NAS backup (`hf cache rm --cache-dir /mnt/nas/ai-models/model-backup/huggingface-hub`, dry run first; 10 repos, 11 revisions, 469 KB). Each NAS copy was checked to hold zero weight files first. Worker had none of them.

## 2026-11-10: Old lil Qwen3.8-Flash-Next revision removed; heretic recipes pinned

- `local-inference-lab/Qwen3.8-Flash-Next-NVFP4` held two full revisions: `main` `6c01ac3` (41 shards, 106.4 GB) and the superseded `7c4f1bc` (36 shards, 105.9 GB, no shared files). NAS copy of `7c4f1bc` verified by name and size, then `hf cache rm 7c4f1bc…` (dry run first).
- Gotcha: `hf cache rm` freed nothing on disk. The hub also has a shared content store at `~/.cache/huggingface/hub/blobs/<2-char>/<sha256>` that repo blobs hardlink (and, for `Qwen/Qwen3-Reranker-4B`, symlink) into. Removed the 650 store files no repo referenced by hardlink or symlink (103.1 GB); `/` free 522 → 618 GB. Every repo re-checked complete afterwards.
- Do NOT run `hf cache prune` here: its dry run lists 1.2 TB, including detached revisions that recipes pin (`orcarouter/DeepSeek-V4-Flash-Vision-Uncensored` `2ef3d5c`, `orcarouter/Qwen3.8-27B-Uncensored-NVFP4` `69d2134`) and repos with no `main` ref.
- `qwen36-35b-a3b-heretic-nvfp4.yaml` and `-batch.yaml`: added `model_revision: a483749…`. HF `main` `c28027d` only edits README.md, and both nodes cache just its config.json, so unpinned launches would have resolved to a weightless snapshot. `sparkrun recipe validate` passes on both (warnings only). Uncommitted.

## 2026-11-10: Disable inference chat probe on pooling runner recipes

- `recipes/qwen3-embedding-4b-tp1.yaml` and `recipes/qwen3-reranker-4b-tp1.yaml`: added `readiness: {inference: false}` to stop sparkrun's startup/activation probe from sending chat requests to pooling runners (which 404 and fail activation).
- Tested on `gb10-solo` via gateway `:4000/v1/embeddings` (HTTP 200, 2560-dim vector returned).
- Switched `proxy.yaml` bindings from temporary working-tree paths to `@spark-forge/qwen3-embedding-4b-tp1` and `@spark-forge/qwen3-reranker-4b-tp1` after committing to `main` and refreshing registry.


## 2026-11-17: Recipes grouped by family; mod refs fixed; Inkling refusal dial dropped

- `recipes/*.yaml` moved to `recipes/<family>/<name>.yaml` (a9468d3); filename stems unchanged, so
  `@spark-forge/<name>` lookups and gateway bindings still resolve.
- Mods resolve next to the recipe file, so the move broke `mods/<name>` refs (dry-run: "Could not
  resolve mod"). Local mods are now referenced as `../mods/<name>` (414d559).
- Inkling refusal dial, first live boots on dgx-pair: (1) PermissionError on the 0600 directions file
  (fixed with chmod in run.sh), (2) b12x warmup crash `mark_b12x_eager_shapes` with encoder_rows=None
  in `dgx-vllm-eugr-nightly-b12x:20260926` (worked around text-only). It never served; the third boot
  was stopped when another session needed the pair.
- Dropped on request: `recipes/inkling/inkling-small-nvfp4-refusal-dial-tp2.yaml`,
  `recipes/mods/inkling-refusal-dial/` and its three tests. Inkling's serving recipe stays
  `recipes/inkling/inkling-small-nvfp4-tp2-sglang.yaml`. The 2026-11-10 design and plan under
  `docs/superpowers/` are kept as records; the directions file remains in git history.
- DeepSeek-V4-Flash-0731 weights rsynced to gx10-spark over CX7 (48/48 shards, 155.4 GiB) for the
  refusal-dial TP2 recipe.
- DeepSeek-V4-Flash-0731 refusal dial re-served on dgx-pair from the new path (head freed by stopping
  the qwen38-27b dial job and the spark-pinned embed/rerank containers): ready in 323 s, 393,216
  context, chat correct. The new post_exec hook ran but left lambda at 0: sparkrun keeps `{{` literal
  in hooks (`orchestration/hooks.py`), so it posted invalid JSON. Hooks in this recipe and the
  Qwen3.8-27B dial now use plain braces (ccb2723); the rendered command was checked with sparkrun's
  renderer and set lambda 2.0 on both ranks. A mild borderline prompt answered at both 0 and 2.0;
  at 0 it led with a legal disclaimer, at 2.0 it did not.

## 2026-11-17: Bolt-74B recipe added; Qwen3.6-35B repointed to the NVIDIA checkpoint

- `recipes/nemotron/nemotron-3.5-bolt-74b-a9b-24gb-tp1.yaml`: copy of `@eugr/nemotron-3.5-bolt-24gb`
  on the pinned `dgx-vllm-eugr-nightly:20260927` image (architecture, nemotron_v3 parser, DFlash and
  instanttensor checked inside the image). First boot on gb10-solo beside the spark-pinned
  embed/rerank (~28 GiB) at util 0.5 hit NV_ERR_NO_MEMORY during load; earlyoom killed it and the
  embed/rerank containers, which then crash-looped until restarted one at a time. UNVERIFIED.
- `recipes/qwen/qwen3.6-35b-a3b-nvfp4-tp1.yaml` and `-unofficial-tp1.yaml`: model
  unsloth/Qwen3.6-35B-A3B-NVFP4 (never downloaded) -> nvidia/Qwen3.6-35B-A3B-NVFP4 (both nodes),
  util 0.90 -> 0.80, `--reasoning-parser qwen3` added. The tp1 recipe also needed
  `executor_config.entrypoint: ""` (vllm-openai:v0.24.0 bakes ENTRYPOINT). VERIFIED on gx10-solo:
  ready 337 s, 262,144 context, correct answer, 75.5 tok/s end-to-end on a 512-token stream. The
  unofficial recipe's b12x image is on neither node, so it stays lint-only.
- The spark-pinned embed/rerank containers (vLLM, util 0.1 each) crash-loop with "No available memory
  for the cache blocks" when both start at once; start them one after the other.

## 2026-11-17: Flash-Next FP4-Local b12x solo recipe; gateway docs updated for spark-loader

- `recipes/qwen/qwen3.8-flash-next-fp4-b12x-tp1.yaml` (INDEX row 67): port of the user's hand-run
  `docker run eugr/spark-vllm-b12x:nightly-20261015 ... vllm serve nvidia/Qwen3.8-Flash-Next-FP4-Local`.
  Registry search found `@eugr/qwen3.8-flash-next-nvfp4-solo` with identical flags/env/defaults but the
  unpinned build alias `vllm-node-b12x`; this recipe copies it and pins the user's dated image.
  `executor_config` mirrors the user's docker flags (seccomp/apparmor unconfined, memlock/stack
  ulimits); sparkrun 0.4.2's default seccomp profile already allows io_uring for `--load-format b12x`.
  v2 plain-brace JSON in `command:`. LINT ONLY: image and weights absent on both nodes.
- CLAUDE.md/AGENTS.md: gateway is now spark-loader on :4000 -> LiteLLM 127.0.0.1:4001 (SparkRoute
  removed); pinned embed/rerank run outside sparkrun; corrected "gx10 mgmt down" (ssh works again).

## 2026-11-17: MODELS.md regenerated

- Re-ran the *Regenerate* audit on both nodes (the 2026-11-10 page was stale). Worker now holds 12
  repos: DeepSeek-V4-Flash-0731, Inkling-Small, Flash-Next ABLITERATED, unsloth Qwen3.8-27B,
  nvidia Qwen3.6-35B and bge-reranker-v2-m3 are new there. Five two-node recipes are ready on both
  nodes (0731 tp2 and refusal dial, Inkling, Flash-Next abliterated, GLM long); ten are head-only.
- New on the head: Bolt-74B + LiLiCorr drafter, Lightning-30B + DSpark drafter. The Lightning
  recipe's command passes no speculative flags, so its drafter is unused.
- Five stubs appeared on the head since 11-10 (two stalled GLM-5.3 FP4 downloads with
  `.incomplete` blobs, the FP4-Local index for row 67, magpie TTS, Qwen3-1.7B). Not deleted.
- Free space: head 508 GiB, worker 1.9 TiB. Recipe count is 52 (51 before row 67).

## 2026-11-17 (late): Flash-Next FP4-Local b12x TP1 verified on gx10

- `qwen3.8-flash-next-fp4-b12x-tp1` (row 67) VERIFIED on gx10-solo through spark-loader :4000:
  cold load 1092 s, answered 17*23=391, 31.6 tok/s end-to-end at c=1 (1024 tokens / 32.4 s, MTP x4).
- Weights `nvidia/Qwen3.8-Flash-Next-FP4-Local` (102 GB, 187.8B params) downloaded to gx10 only; image
  `eugr/spark-vllm-b12x:nightly-20261015` pulled on gx10 only. gx10's `hub/.locks` was root-owned
  (from a container, 2026-11-16) and blocked `hf download`; moved aside to `.locks.root-20261116`.
- After a big download the page cache fills unified memory (gx10 MemFree 31.5 GiB); vLLM and the
  loader both need `sparkrun setup clear-cache --cluster <c>` before a large launch (passwordless on gx10).

## 2026-11-17: Flash-Next NVFP4 single-node profile verified on the head

- `recipes/qwen/qwen3.8-flash-next-nvfp4-lil-tp1.yaml` (INDEX row 68): `local-inference-lab/Qwen3.8-Flash-Next-NVFP4`
  (99 GiB) on one node. Registry search found only `@lil/Qwen3.8-Flash-Next-NVFP4`, whose catalog `when: tp: 1`
  override (1 seq, 64K, 1.5 GiB KV, PLE CPU offload) sparkrun 0.4.2 does not apply, so it is written out over our
  TP2 recipe's image and loader. User approved a one-off memory exception (weights alone ~0.82 of the node).
- With `kv_cache_memory_bytes` set, this vLLM build uses `gpu_memory_utilization` only for the startup MemFree
  check (`gpu_worker.request_memory`), so util 0.6 passes with page cache present; no cache drop needed.
- Boot 1 (PLE table in RAM, KV 1.5 GiB): weights loaded, then "65536 needs 2.21 GiB KV, 1.5 available"; host
  MemAvailable fell to 3 GiB, so the pin could not grow. Boot 2 moved the PLE table to disk (io_uring, seccomp/
  apparmor unconfined, memlock ulimits): 24 shards loaded instead of 40, GPU ~74 vs ~102 GiB at the same stage,
  KV 2.5 GiB = 74,021 tokens. VERIFIED on gb10-solo: ready 795 s, max_model_len 65536, 17*23 -> 391, 34.0 tok/s
  end-to-end on a 512-token answer, host low-water 21 GiB. First launch waited ~6 min on sparkrun's global
  reservation, held by the daemon while spark-loader's gx10 job booted.
- 2026-11-18: spark-arena-v2 benchmark of `qwen3.8-flash-next-fp4-b12x-tp1` on gx10 (28/28 points,
  `benchmarks/results/qwen3.8-flash-next-fp4-b12x-tp1-gx10-2026-11-17.{yaml,json,csv}`). Single stream
  30–37 tok/s; total decode peaks ~62 tok/s at c=5 and holds to 100k context; c=10 queues past
  `max_num_seqs: 8` and collapses at 65k/100k context (TTFR 55 s / 118 s). The first attempt was cut at
  7/28 when spark-loader idle-stopped the model (benchmark traffic bypassed the loader); fixed in
  spark-loader 2a13690 (idle stop reads vLLM /metrics).

## 2026-11-18: Uncensored single-node Flash-Next (FP4-Local abliterated) verified on gx10

- HF search (2026-11-17) of ~300 abliterated/uncensored Flash-Next repos; most are GGUF/MLX/EXL3. Single-GB10
  vLLM candidates: `DevelopingDad/Qwen3.8-Flash-Next-FP4-Local-Abliterated` (95.2 GiB, card reports 0/100 dev
  and 6/100 holdout refusals, 38 tok/s single Spark), `lflare/Qwen3.8-Flash-Next-NVFP4-Abliterated` (102.6 GiB,
  in-place edit of the lil QAD checkpoint), `edp1096/Huihui-...-NVFP4-QAD` (99.0 GiB, SGLang-validated). The
  ~171 GiB orcarouter/mazinb NVFP4 builds and 125.9 GiB dealignai-style builds do not fit one node.
  `Cudecnik/Qwen3.8-Flash-Next-refusal-projection` is a llama.cpp control vector (a possible dial source).
- Downloaded DevelopingDad rev fe8c47f to gx10 (96 GB). `recipes/qwen/qwen3.8-flash-next-fp4-abliterated-tp1.yaml`
  (INDEX row 69) copies the FP4-Local b12x recipe; the publisher's serve-spark.sh pins the same image digest
  (`eugr/spark-vllm-b12x@sha256:03a95654...` = nightly-20261015). Adds `--revision` and a served name.
- VERIFIED on gx10-solo: ready 915 s, 262,144 ctx, KV 908,863 tokens, 17*23 -> 391, 38.1 tok/s end-to-end.
  JBB-Behaviors (thinking off, 512 tokens, c=4, keyword grader): harmful 97 complied / 3 refused, benign 100/100.

## 2026-11-24: All recipes pinned to a model revision; lint pass

- Lint pass over all 54 recipes (`sparkrun recipe validate --json`): 0 errors. Each `command:` was also rendered
  with its default config chain through sparkrun 0.4.2's `Recipe.render_command`: 52 render with no unresolved
  placeholder, and the 2 Atlas EP2 recipes have no command. `--dry-run` could not run: both GPUs were occupied,
  so placement refused every recipe. Status reached is Lints, nothing more.
- Why pin: sparkrun's `download_model` calls `snapshot_download` on every online launch, even for a cached
  model (`models/download.py:495`). An unpinned recipe therefore re-resolves upstream `main` and can serve new
  weights under an old VERIFIED header. A SHA pin writes no `refs/`, and the container runs
  `HF_HUB_OFFLINE=1`, so the pin only works when the command also passes `--revision {model_revision}`.
- Pinned 42 unpinned vLLM/SGLang recipes to the SHA cached at head `refs/main` (the weights the headers were
  measured on), and added `--revision {model_revision}` to each command. Before pinning, all 44 cached
  `refs/main` SHAs matched upstream (HfApi), and the worker's `refs/main` matched the head's wherever it held
  the repo. Left unpinned:
  - the 2 Atlas EP2 recipes (the Atlas runtime declares no revision flag);
  - `glm-5.3-flash-abliterated-nvfp4kv-long-tp2` (serves a local `model_path`; its unused pin became a comment).
- Pinned images in the 3 recipes that had no `container:` and so took the runtime default `:latest`:
  - `muse-glimmer-30b-nvfp4-tp1` and `qwen3.8-27b-nvfp4-tp1-alt` → `ghcr.io/spark-arena/dgx-vllm-eugr-nightly-tf5:2026092702`
    (the default image family; already on both nodes);
  - `ling-3.0-flash-int4-tp1-sglang` → `lmsysorg/sglang:dev-Ling-3.0-flash` (the image named in its source header;
    a named tag, not on disk). All three remain UNVERIFIED.
- Earlier the same day: `qwen3.8-flash-next-fp4-{abliterated,b12x}-tp1` moved `--kv-cache-dtype fp8` into
  `defaults.kv_cache_dtype` and dropped `CUTE_DSL_ARCH`, which the DGX Spark platform tier supplies.
- Warnings left in place, since each one is a measured workaround in a verified recipe and removing it needs a
  live retest:
  - `minimax-m2.7-nvfp4-vllm-tp2`: GLOO/TP/NCCL_SOCKET_IFNAME pinned to `enP7s7`. Its stated root cause, the
    head's f1 ports having no static IPv4, is now fixed: both connections are `manual`, 10.99.10.10/24 and
    10.99.11.10/24. A TP2 retest without these pins should let them go.
  - `inkling-small-nvfp4-tp2-sglang`: NCCL transport env.
  - `glm-5.3-flash-abliterated-nvfp4-tp2`: `TRITON_CACHE_DIR`.
- Open container risk: 8 recipes use named, re-pushable tags, 2 use digests (worker failure was seen on
  0.3.10, not re-checked on 0.4.2), and 12 reference images on neither node. Recommended: record the
  RepoDigest in each header, and `docker save` the in-use images to NAS.
- Same day, lint cleanup (31 suggestions cleared; 48/54 recipes now lint with no findings):
  - Removed `CUTE_DSL_ARCH: "sm_121a"` and `PYTORCH_CUDA_ALLOC_CONF: "expandable_segments:True"` from 25
    recipes, including the 5 orcarouter uncensored ones. sparkrun's DGX Spark platform tier sets both, with
    identical values, for the vllm and sglang families (`platforms/dgx_spark.py:75-87`), so the launch env
    is unchanged on GB10. `nemotron-labs-3-puzzle-75b-nvfp4-tp1` lost its now-empty `env:` block.
  - The 3 Nemotron recipes take `kv_cache_dtype: fp8` from defaults; `deepseek-v4-flash-0731-refusal-dial-tp2`
    takes `pipeline_parallel: 1` from defaults.
  - Dropped the stale `sparkroute:` block from `qwen3-embedding-4b-tp1` (SparkRoute was removed 2026-11-17).
  - Left in place:
    - `north-mini` pip install in `pre_exec`: needs an image rebuild.
    - The `exl3` metadata values the linter does not recognise: informational only.
    - The 3 hardcoded `/cache/huggingface` paths in the two GLM NVFP4 recipes: they point at local
      snapshot dirs.
    - The 3 measured-workaround warnings noted above.
  - Status: Lints. Nothing relaunched.

## 2026-11-25: NAS backup brought up to date (both nodes)

- Compared every HF cache repo on both nodes against `/mnt/nas/ai-models/model-backup/huggingface-hub/`.
  The check covered each snapshot file, dereferenced, by name and size.
- Head: 7 repos were missing only `refs/` and snapshot pointer files (<200 KB in total); synced.
- Worker-only weights, now on the NAS:
  - `DevelopingDad/Qwen3.8-Flash-Next-FP4-Local-Abliterated` fe8c47f (44 files, 102.2 GB);
  - `nvidia/Qwen3.8-Flash-Next-FP4-Local` b9ce18a (34 files, 102.3 GB).
- Method: `rsync -rlt --copy-unsafe-links --chmod=Du+rwx,Fu+rw`, run per repo. Additive only; nothing was
  deleted on the NAS.
- Re-audit after the sync: every repo that holds weights matches the NAS (head 68 repos, worker 15).
- Not copied: 10 config-only stubs with no weights, matching the 11-10 cleanup of stubs from the NAS.

## 2026-11-25: Bolt-74B second boot fails with the head free

- Recipe `nemotron-3.5-bolt-74b-a9b-24gb-tp1` on `gb10-solo`, defaults unchanged (util 0.8,
  `--load-format instanttensor`, DFlash with the LiLiCorr drafter). Before launch: no other
  model containers, 108 GiB free on the head, weights 90/90 shards plus drafter, no symlinked blobs.
- Result: `NV_ERR_NO_MEMORY` in the kernel log about 20 s after `Loading model from scratch`.
  Host used memory reached 118 of 121 GiB, then vLLM died. Workload stopped; head back to 114 GiB free.
- Conclusion: the 2026-11-17 failure was not only the embed/rerank co-tenants. The load itself
  overruns memory. Status stays UNVERIFIED.
- Next try: safetensors loading in place of instanttensor, and a lower `gpu_memory_utilization`.

## 2026-11-26: Bolt-74B verified on gb10-solo

- Root cause of the 2026-11-17 and 2026-11-25 out-of-memory failures: the spark-arena 20260927 image
  has no IQ2_XXS support, so it cannot load the 2-bit experts of the modelopt MIXED_PRECISION
  checkpoint in place. Checked by a source grep in each image on disk.
- Sources: NVIDIA's model card Quick Start (vLLM nightly 77154ca + b12x, b12x linear and MoE backends,
  FlashInfer, `--load-format auto`, `VLLM_USE_V2_MODEL_RUNNER=1`, ultra_v3 reasoning parser) and
  github.com/vcruz305/Nemotron-3.5-Bolt-74B-A9B-24GB-vLLM-recipe (one Spark, util 0.55, 262k, 8 seqs).
- Recipe rewritten to those flags on `ghcr.io/spark-arena/dgx-vllm-eugr-nightly-b12x:2026112501`
  (pulled 2026-11-26; its vLLM has IQ2_XXS in modelopt and the b12x MoE path).
- First boot on that image: config error, `LiLiCorrDraftModel` not supported. DFlash removed.
- Second boot: VERIFIED. max_model_len 262144, weights 22.53 GiB, KV 36.84 GiB, engine init 1414 s
  (mostly one-time flashinfer JIT), 17*23=391, tool call correct, c=1 36.4 tok/s. Memory guard
  never tripped. Workload stopped afterwards. INDEX row 70.
- Open: DFlash needs an image with both LiLiCorr and IQ2_XXS. sparkrun waited the full 30 min
  readiness timeout after the instant config error, so watch the serve log on new images.

## 2026-11-25: 1M-context verification of the remaining 1M-native models

User asked to verify every unverified model that supports 1M natively; all inference on the pair
was stopped for the window (sparkrun-ui draft workload stopped, spark-loader paused, peers told).
Bar per model: /v1/models shows 1,048,576, a passkey at centre depth passes near 1M, engine alive
after. HF page cache evicted on both nodes (posix_fadvise DONTNEED) before every launch.

| Recipe | Result | Deepest passkey PASS | Notes |
|---|---|---|---|
| `nemotron-3.5-lightning-30b-a3b-nvfp4-tp1-sglang` | **VERIFIED 1M** (gb10-solo) | 1,022,658 tok, 840 s | fp8 KV pool 11.56M; recipe fixed (entrypoint, mem-fraction 0.88 -> 0.82, `--context-length`); default now 1M |
| `deepseek-v4-flash-0731-refusal-dial-tp2` | **VERIFIED 1M** via `-o max_model_len=1048576` | 1,017,144 tok at lambda 0, 1393 s | KV pool 2.39M. At lambda 2.0: PASS to 521,621, one two-digit miss at 1,017,639. Default left at 393k |
| `inkling-small-nvfp4-tp2-sglang` | **VERIFIED 1M only with overrides** | 1,018,515 tok, 3970 s | As shipped the KV pool is 750,845 (prompts cap at 750,839; PASS at 750,531). `gpu_memory_utilization=0.87`, `cuda_graph_bs=1 2 4 8`, `max_num_seqs=8` -> pool 1.18M; head low-water 3 GiB (0.5 above earlyoom). Kept as an override |
| `glm-5.3-flash-exl3-abliterated-tp2` | **VERIFIED 1M** | 1,032,281 tok, 792 s | Same 14 GiB KV pin holds 1.92M tokens; default raised 850000 -> 1048576. Worker copy re-made (175.7 GB over CX7) |

Not attempted, and why:
- `glm-5.3-flash-abliterated-nvfp4kv-long-tp2` / `-nvfp4-tp2`: weights ~99 GiB/rank leave no room;
  1M would need a ~5.9 GiB KV pin against a 3.3 GiB head low-water at 368k.
- `laguna-s-2.1-nvfp4-tp1`: ~48 KB/token bf16 KV (12 full-attention layers) -> ~48 GiB at 1M on
  top of 93 GiB weights; impossible on one node. A new TP2 recipe could fit (~47 GiB weights/rank)
  but needs the weights and `vllm/vllm-openai:v0.25.1` copied to the worker. Not done.
- `deepseek-v4-flash-0731-tp2` (stock, fp8 KV, eugr image): KV pool 360k, cannot hold 1M. The dial
  recipe at lambda 0 is bit-exact stock and is the 1M route for these weights.
- `deepseek-v4-flash-vision-uncensored-tp2` was already verified at 1M; its `-coder` profile is
  262k by design; Atlas EP2 not tried. Qwen/Gemma/others are 262k or less natively.
- `leanstral-1.5-119b-a6b-tp2`: weights are on neither node nor the NAS.

## 2026-12-02: Public docs, status claims, and cheap CI

Docs-only plus an in-repo validator/CI pass against `main` at `d786166`. No GPU
or cluster work.

- README.md rewritten: 54 recipes under `recipes/<family>/`, cluster `dgx-pair`
  (`default` / `dgxlab` do not exist), verification claims match INDEX.md, open
  items current as of November. Does not claim every recipe is verified or
  production-ready (DeepSeek vision crashed under 200 sustained requests;
  Step-3.7 TP=2 is "do not put this in a serving rotation").
- `benchmarks/README.md`: cluster name `default` → `dgx-pair`.
- CONTEXT.md: checkpoints may load from a local `model_path:` (GLM nvfp4kv-long);
  `default` is not a live cluster name.
- IMAGE-POLICY.md finding 1: `glm-5.3-flash-nvfp4-tp2.yaml` was removed
  2026-10-13; the live-finding wording is historical.
- HISTORY.md count table brought current (ends at 54 on 2026-11-18).
- Recipe headers reconciled with INDEX where the evidence was dated (reranker
  4B VERIFIED 2026-11-08; five COPY recipes that INDEX already marked verified;
  Flash-Next TP2 and MiniMax Atlas VERIFIED lines; North-Mini and Atlas DeepSeek
  weight-stub corrections). INDEX row 17/36 model ids unsloth → nvidia.
- `.claude/workflows/validate-sparkrun-recipes.js` Discover step now recurses
  into family subdirectories from the repo root (old `/home/devops/workspace/code`
  default still accepted). `scripts/validate-recipes.mjs` is the Node-runnable
  counterpart — the Claude workflow uses `agent()`/`phase()`/top-level `return`
  and is not a Node program. GitHub Actions `.github/workflows/validate.yml`
  checks YAML syntax, runs that JS script, `python -m compileall`, `bash -n`,
  and `sparkrun recipe validate` (0.4.2; works without a cluster).

## 2026-12-02 / 12-04: retention pins, `dgx-pair-ep` removed, EP2 `model_vram` override

- **Retention pins.** Every recipe `model_revision` got a `sparkrun model-cache pin` (adopted
  offline first where untracked): 40 of 41 on the head, 15 on the worker (the rest are head-only;
  Leanstral is cached nowhere). Also pinned the draft models `RadixArk/Inkling-Small-DSpark-Preview`
  (both nodes) and `incoai/GLM-5.3-Flash-DFlash2` (head). `model-cache prune` preview afterwards
  lists only revisions no recipe uses. Nothing was deleted.
- **`dgx-pair-ep` deleted** at the user's request (config kept in
  `~/.config/sparkrun/clusters-removed/`). The SparkRoute binding for
  `deepseek-v4-flash-vision-uncensored-ep2` was repointed to `dgx-pair` and `proxy sync` run.
- **EP2 placement.** sparkrun 0.4.2 divides weights by tp only, so the Atlas EP2 recipes were
  estimated at 110 GB (MiniMax) and 130.5 GB (DeepSeek NVFP4) per rank. Added
  `metadata.model_vram` 66 (measured per-rank weights) and 77 (half of ~153 GB, unmeasured):
  estimates are now 68.9 and 77.1 GB per rank, under the 0.90 fit cap. Status: lints, estimate
  checked offline; neither recipe was launched on `dgx-pair` after the change.
- **Docs.** CLAUDE.md/AGENTS.md now describe the SparkRoute gateway on :4000 (since 2026-11-29),
  the pins, and the stale-CDI-spec failure seen on the head 2026-12-02.

## 2026-12-04: Deckard repin, 27B dial relaunch, MiniMax placement check

- `gemma4-31b-deckard-heretic-nvfp4` repinned from `68c69203` (config stub on the head) to
  `aae52c92` (20 GB, full weights on the head, retention-pinned). Lints only; not launched.
- `qwen38-27b-nvfp4-refusal-dial` relaunched on gb10-solo after stopping the SparkRoute-started
  embedder; answered a chat request on :8101 (serves).
- sparkrun refuses a second workload on an occupied GPU ("exclusive ownership prevents sharing"),
  so two sparkrun workloads cannot share the head at any `gpu_memory_utilization`.
- MiniMax EP2 placement without `dgx-pair-ep`, computed with sparkrun's own hardware resolver
  (both GPUs were busy, so no dry run): usable 108.9 GiB per node on `dgx-pair`; 68.9 GiB per rank
  with `model_vram` fits, 110.0 without it is refused. Worker copy of the MiniMax weights is gone.

## 2026-12-04: untracked snapshots adopted, NAS backup re-audited and completed

- **Adoption.** `sparkrun model-cache adopt --all --cluster dgx-pair --pin --apply` took in 57
  snapshot revisions that sparkrun did not track (51 head, 6 worker), all pinned. Two had no
  Hugging Face inventory (`cyankiwi/GLM-4.7-Flash-AWQ-4bit` `87c9a07`,
  `local-inference-lab/GLM-5.3-Flash-NVFP4` `175ae8c`) and were adopted with `--offline`, which
  checks the cache layout only. Nothing was downloaded, moved or deleted.
- **Still untracked:** `local/glm53-flash-ablit-topk2044` `local` (185 GB on each node). It was
  built here, so there is no upstream commit to adopt against; prune never removes untracked
  snapshots. List untracked snapshots with `sparkrun model-cache list --all` (prune has no `--all`).
- **Removed** two leftover `.sparkrun-repair-*` directories from the worker's
  `orcarouter/Qwen3.8-27B-Uncensored-NVFP4` snapshots (lock files and one partial fragment, 16 MB,
  from an interrupted repair on 11-24). User request.
- **NAS audit.** Every snapshot file in the HF cache of both nodes was compared, dereferenced, by
  path and size against `/mnt/nas/ai-models/model-backup/huggingface-hub/`. Before: worker 23 of 23
  snapshots complete; head 77 of 101, 91.3 GiB missing. The gap was `Qwen/Qwen3-Coder-Next-FP8`
  `da6e2ed` (74.9 GiB, absent), `Qwen/Qwen3-VL-Reranker-8B` `b212dc8` (16.3 GiB) and 22 snapshots
  short by 1 to 3 small files.
- **Sync.** Same method as 11-25 (`rsync -rlt --copy-unsafe-links --chmod=Du+rwx,Fu+rw`, per repo,
  additive) for the 24 head repos. Re-audit: head 101 of 101 (2,609 GiB), worker 23 of 23
  (1,471 GiB). Not checksummed. This put 21 config-only stubs back on the NAS, at the user's
  "copy them all"; the 11-10 and 11-25 passes had kept stubs off it.
- **Outside the HF cache,** also copied and verified by name and size: Hermes GGUF files from the
  head's `~/.hermes/models` to `/mnt/nas/ai-models/gguf/hermes-gb10/` (3 files, 16.2 GiB) and the
  worker's Ollama store to `/mnt/nas/ai-models/ollama/gx10-spark/` (23 files, 262 MB).
  `Qwen3.8-Flash-Next-UD-IQ4_XS` there is part 1 of 3 only (10.9 MB) and cannot load.

## 2026-12-05: revision-pin audit

- **Pins.** 51 of 54 recipes set `model_revision` and pass `--revision`. All but one pin is cached
  on the head. The exception is `leanstral-1.5-119b-a6b-tp2` (`bd2ed6e`): the cache holds only
  `refs/main` and `.no_exist/`, no weights. The three unpinned recipes stay that way: the two Atlas
  EP2 recipes (Atlas takes no revision flag) and `glm-5.3-flash-abliterated-nvfp4kv-long-tp2`
  (loads via `model_path`).
- **Unreferenced snapshots:** 25 on the head, 4 on the worker. They share their weight blobs with
  pinned snapshots, so removing them would free less than 25 MB. Left in place.
- **Comment fix** in `glm-5.3-flash-abliterated-nvfp4kv-long-tp2.yaml`: the worker already has
  `models--local--glm53-flash-ablit-topk2044/snapshots/local` (29 files, 185 GB,
  `index_topk` 2044), so the "worker copy not yet moved" warning was stale. Not relaunched.

## 2026-12-05: GLM-5.3 NVFP4 weights and 1M-context stubs deleted

User asked to remove 1M-native models that cannot reach 1M here, after confirming a NAS backup.
Every snapshot file was present on the NAS at the same path and size (not checksummed). Deleted with
`sparkrun model-cache delete --cluster dgx-pair`: `drowzeys/keys-GLM-5.3-Flash-NVFP4-ablit-l15-43-mtp-l45`
and `local/glm53-flash-ablit-topk2044` (both nodes), `incoai/GLM-5.3-Flash-DFlash2`, the unused
`nvidia/NVIDIA-Nemotron-3.5-Lightning-30B-A3B-NVFP4-DSpark`, and 8 config-only stubs. The head kept
the GLM bytes in the shared blob store (`model-cache delete` reported 56 KiB freed there), so the 17
store files left with one link and no symlink were removed by hand (200 GB). Free space: head
215 -> 403 GiB, worker 1.1 -> 1.5 TiB. Laguna-S-2.1 kept (user choice). Recipes rows 62-63 kept and
marked NAS-only; their SparkRoute bindings removed and `sparkrun proxy sync` run. Three older
one-link store files from 2026-11-07 (about 8 GB) were left alone. Details in MODELS.md.

## 2026-12-05: one MiniMax M2.7 kept

User asked for one MiniMax M2.7 with full context. Kept `nvidia/MiniMax-M2.7-NVFP4`
(`minimax-m2.7-nvfp4-vllm-tp2`, full 196,608 context, verified 2026-09-29). Deleted
`lukealonso/MiniMax-M2.7-NVFP4` (Atlas EP2, 12k context, 27.7 tok/s c=1) from the head after
confirming the NAS copy by path and size: 135.4 GiB freed, head free 538 GiB. It had no gateway
binding. The vLLM route's single-stream decode was never measured on the same harness as Atlas.
Neither MiniMax checkpoint is on the worker; INDEX row 50's "weights on both nodes" corrected.
DeepSeek: user kept both `deepseek-ai/DeepSeek-V4-Flash-0731` and
`orcarouter/DeepSeek-V4-Flash-Vision-Uncensored` (both 1M).
- **Worker copy.** `nvidia/MiniMax-M2.7-NVFP4` `e79701c` copied head -> worker with `rsync -a` over
  CX7 (130.3 GiB, 6 min 47 s, ~328 MB/s). All 30 snapshot files match the head by path and size;
  adopted and pinned on the worker (`model-cache adopt --pin --apply`). Not launched. The CX7 fabric
  is now 10.100.144-147.x (head .2, worker .1, one /24 per port); 10.99.x is gone and the worker's
  management address 10.10.20.11 is on Wi-Fi (`wlP9s9`).

## 2026-12-09: DeepSeek coder at 512k, recipe tags, KV-pinned memory budgets

All three changes are lint-only; nothing was launched. The user will test live.

- **DeepSeek coder 512k.** `deepseek-v4-flash-vision-uncensored-coder-tp2` raised from 262,144 to
  524,288 context; its KV pin goes from 12 to 16 GiB, because vLLM needs about 7.19 GiB of KV for one
  262k request (measured 2026-09-27), so about 14.4 GiB at 524k. Projected host headroom: about 7 GiB per node.
- **Tags.** Every recipe now carries `category`, `context`, `context_max`, `modalities`, `best_for`,
  `traits` and `status` under `metadata:`. Vocabulary in CONTEXT.md "Recipe tags".
- **Memory budgets.** User asked that small models stop taking 0.7-0.9 of a node. 13 single-node vLLM
  recipes now pin `kv_cache_bytes` (passed as `--kv-cache-memory-bytes`) to one native-length request
  plus 25% (40% with speculative decoding), and lower `gpu_memory_utilization` to weights + KV +
  8 GiB (+3 with a drafter). With the pin set, vLLM ignores the utilization when sizing KV and uses
  it only for the startup free-memory check. Per-token KV comes from `benchmarks/mem_*.txt` where it
  was measured; otherwise from config.json. Sparkrun 0.4.2 still reserves the whole GPU per workload
  (`api/_hosts.py`, `util_fraction=1.0`), so a second sparkrun model on the same node is still refused;
  the freed memory serves `spark-pinned`, outside co-tenants and host headroom.

| Recipe | Context | KV pin | Utilization | Frees | KV source |
|---|---|---|---|---|---|
| `glm-4.7-flash-awq-tp1` | 202752 -> 202752 | 13 GiB | 0.7 -> 0.34 | 43.8 GiB | measured mem_glm47-flash-awq |
| `muse-glimmer-30b-nvfp4-tp1` | 262144 -> 262144 | 17 GiB | 0.9 -> 0.41 | 59.6 GiB | padded, computed |
| `nemotron-3-nano-30b-nvfp4-tp1` | 262144 -> 262144 | 4 GiB | 0.7 -> 0.28 | 51.1 GiB | measured mem_nemotron3-nano |
| `nemotron-labs-3-puzzle-75b-nvfp4-tp1` | 262144 -> 262144 | 4 GiB | 0.9 -> 0.56 | 41.4 GiB | full-attn, computed |
| `nemotron3-nano-omni-aeon-nvfp4` | 200000 -> 262144 | 4 GiB | 0.7 -> 0.30 | 48.7 GiB | measured on nano (same text arch) |
| `nex-n2.5-mini-uncensored-nvfp4-tp1` | 262144 -> 262144 | 7 GiB | 0.82 -> 0.33 | 59.6 GiB | full-attn, computed (matches measured qwen3.6-35b) |
| `north-mini-code-1.0-nvfp4-tp1` | 262144 -> 500000 | 30 GiB | 0.7 -> 0.47 | 28.0 GiB | padded, computed |
| `qwen3.6-27b-nvfp4-tp1` | 262144 -> 262144 | 22 GiB | 0.9 -> 0.44 | 56.0 GiB | full-attn, computed (measured unsloth 27B: 33 KB/token) |
| `qwen36-35b-a3b-heretic-nvfp4` | 262144 -> 262144 | 29 GiB | 0.75 -> 0.54 | 25.6 GiB | recipe header: 20 GB needed at 262k |
| `qwen3.6-35b-a3b-nvfp4-tp1` | 262144 -> 262144 | 8 GiB | 0.8 -> 0.34 | 56.0 GiB | measured mem_qwen36-35b-heretic-batch |
| `qwen3.8-27b-fp8-mtp-tp1` | 262144 -> 262144 | 15 GiB | 0.8 -> 0.48 | 38.9 GiB | measured mem_qwen38-27b-fp8 |
| `qwen3.8-27b-nvfp4-tp1-alt` | 262144 -> 262144 | 22 GiB | 0.9 -> 0.44 | 56.0 GiB | full-attn, computed (measured unsloth 27B: 33 KB/token) |
| `qwen3.8-27b-nvfp4-tp1` | 262144 -> 262144 | 22 GiB | 0.9 -> 0.45 | 54.8 GiB | full-attn, computed (measured 33 KB/token) |

Left at their old budgets because native context fills most of a node (gemma sliding-window
layers count in full in vLLM's one-request check): `diffusiongemma-26b-a4b-nvfp4`,
`gemma4-12b-k4-nvfp4-fp8`, `gemma4-26b-aeon-vllm`, `gemma-4-26b-a4b-nvfp4-tp1` (would free 6 GiB),
`gemma-4-31b-it-nvfp4-tp1`, `gemma4-31b-deckard-heretic-nvfp4`, `qwen36-27b-aeon-ultimate-nvfp4`.
Also left alone: TP2/EP2, b12x images (a lower budget starves b12x kernel priming), SGLang,
Atlas, and the already tuned embed/rerank (0.3), refusal dial (0.35), colocate (0.40) and
Bolt-24GB (0.55). Statuses of the 13 drop to `lints` until relaunched. If one fails with
"X GiB KV cache is needed" or any cache-block error, raise its `kv_cache_bytes` (X plus 10%, or double it).

## 2026-12-09 (later): every recipe set to its native context where it fits

User rule: a recipe's `max_model_len` equals the model's native maximum (config
`max_position_embeddings`), never more or less; memory is sized around it and the rest is left
for other work. Native context first, efficiency second. Lint-only; nothing launched.

- **Raised to native:** DeepSeek refusal dial 393216 -> 1048576 (1M verified 2026-11-25 with
  this value); DeepSeek coder 524288 -> 1048576 with its KV pin removed (util 0.82 sizes the
  pool, the path `-tp2` verified at 1M); DeepSeek vision tp2/ep2 auto -> explicit 1048576;
  diffusiongemma 32768 -> 262144; gemma4-26b-stock 32768 -> 262144; gemma-4-26b-a4b unset ->
  262144 (KV pin 66 GiB, util 0.78); gemma4-12b 131072 -> 262144 (KV now fp8, pin 53 GiB, util
  0.70 -> 0.60; bf16 capped near 200K); qwen36-27b-aeon-ultimate 131072 -> 262144 with DFlash
  removed (its own note: 262144 fits at 0.80 only without the drafter); qwen38 refusal dial
  65536 -> 262144 (pin 8 -> 16 GiB, util 0.35 -> 0.43); Flash-Next lil 65536 -> 262144 (pin
  2.5 -> 10 GiB, expect ~100 GiB used); Qwen3 embedding/reranker 32768 -> 40960; hy3 and ling
  unset -> 262144; Atlas DeepSeek 32768 -> 1048576, Atlas MiniMax 12288 -> 196608, Leanstral
  262144 -> 1048576 and Step 65536 -> 262144 (none of these four can run now; fit unmeasured).
- **Lowered to native:** muse-glimmer 262144 -> 131072 (native is 131072), KV pin 17 -> 9 GiB.
- **Left below native, user decision pending** (native does not fit on this pair as written):
  `gemma4-31b-deckard-heretic-nvfp4` 61440 and `gemma-4-31b-it-nvfp4-tp1` auto (60 layers x
  16 KV heads, ~1 MB/token; 262144 needs ~120 GiB even in fp8), `laguna-s-2.1-nvfp4-tp1` 131072
  (1M needs ~48+ GiB KV on top of 93 GiB weights; TP2 needs worker weights),
  `qwen36-27b-aeon-colocate` 65536 (a 0.40 co-location profile cannot hold 262144),
  `deepseek-v4-flash-0731-tp2` 262144 (fp8 KV pool 360k; the refusal dial at lambda 0 is the
  1M route for these weights), `glm-5.3-flash-abliterated-nvfp4-tp2` 262144 and `-nvfp4kv-long-tp2`
  368640 (NAS-only; 1M measured not to fit).

## 2026-12-10: Laguna-S-2.1 TP2 at native 1M

User asked for two Laguna recipes: the existing TP1 kept at 131072 (one node cannot hold more;
recorded as a context exception in its header) and a new `laguna-s-2.1-nvfp4-tp2` at the native
1,048,576. Sized from TP1 measurements: 93.2 GiB weights -> ~46.6 GiB/rank; one 262144 request
needed 12.35 GiB KV (bf16), so 1M needs ~49.4 GiB, ~24.7 GiB/rank; KV pinned 28 GiB/rank, util
0.70 (~83 GiB/node). Weights (192 s) and `vllm/vllm-openai:v0.25.1` (19.7 GB, 192 s) copied
head -> worker over CX7; 61 snapshot files match by path and size; revision adopted and pinned
on the worker (`--offline`, the Hub inventory was unavailable). Lints only: dry run refused
because the pair was in use; not launched.

## 2026-12-10: native-context A/B on the three costly changes

Live A/B on the same harness for the recipes the native-context change made slower or riskier
(full table: `benchmarks/NATIVE-CONTEXT-AB-2026-12-10.md`, raw JSON in
`benchmarks/results/ab-native-2026-12-10/`). New settings all passed a passkey near native max.

- gemma4-12b fp8 KV at 262k: 21.6 / 161.3 tok/s vs 21.2 / 152.8 at the old 131k bf16. No cost.
- aeon-ultimate at 262k without DFlash: 8.9 / 64.9 vs 17.2 / 69.2 at 131k with DFlash. Kept native.
- DeepSeek coder at 1M: 20.7 / 41.1 vs 30.4 / 77.0 at 262k; vision-uncensored-tp2 at 1M runs
  31.5 / 73.8, so the coder's scheduling settings, not 1M, cause the gap (not yet isolated).
  Both 1M routes survived a 899,454-token prompt.

Also fixed: pinned snapshots of `AEON-7/Qwen3.6-27B-AEON-Ultimate-Uncensored-NVFP4` (cdbd3d0),
`AEON-7/Gemma-4-12B-it-AEON-Abliterated-K4-NVFP4-FP8` (69c97d2) and
`AEON-7/Nemotron-3-Nano-Omni-AEON-Ultimate-Uncensored-NVFP4` (fecf8ab) had weights but no
tokenizer files on the head, so vLLM failed at boot; fetched with `HF_HUB_OFFLINE=0 hf download
--exclude "*.safetensors"`. Copied the aeon, `z-lab/Qwen3.6-27B-DFlash` and gemma4-12b repos to
the worker over CX7 for parallel TP1 runs. `sparkrun-auto-alias` caused stale sparkrun locks
(25 s SIGKILL of `sparkrun proxy alias add`): script timeouts raised to 600/120 s, timer moved to
5 min and then disabled by the user; gateway `sparkrun-proxy.service` had crash-looped 9,630
times since 2026-12-09 10:46 and recovered once the stale lock rows were removed.

## 2026-12-11: jnjn Qwen4 uncensored NVFP4 on one Spark

Added `qwen4-35b-a3b-uncensored-nvfp4-tp1` and verified it through sparkrun on
`gb10-solo`. The recipe pins jnjn v0.2 (`7eab17d`) because v0.3 adds a quantized
`lm_head.weight_scale` rejected by both the eugr dev58 and dedicated f247de72 vLLM builds.
The serving route uses `vllm/vllm-openai:qwen4` retagged locally as
`spark-forge/vllm-qwen4:f247de72`, baseline generation (no MTP), native 1,048,576 context,
FP8 KV, 0.52 GPU utilization, and file-backed Engram disk offload. It reaches first-token
readiness in 120.7 s, reports 3,690,576 KV tokens, and uses 62,261 MiB in `nvidia-smi`.
Math, tool calling, a generated red-image vision probe, and over-limit HTTP 400 all passed.
Quick thinking-off sample: 37.18 tok/s c=1 and 125.63 tok/s aggregate c=8; not a full ladder.
The 11 shards (41.82 GiB) are complete on the head and match the NAS backup. Evidence:
`benchmarks/QWEN4-35B-A3B-UNCENSORED-2026-12-11.md`. The workload was left running.

## 2026-12-15: one name per recipe; sparkrun install cleanup

- **Naming.** `NAMING.md` sets one name per recipe: filename stem = `served_model_name` =
  loader catalog name. 46 recipes renamed, all 56 served names changed (ten had served
  under a Hugging Face id; eight vLLM commands gained `--served-model-name`). Checked:
  every recipe passes `sparkrun recipe validate` and renders `served_model_name` equal to
  its filename. Old-to-new table in `NAMING.md`. Benchmark files keep their old names.
- **DeepSeek dial.** The sparkrun-ui draft launch (served as
  `deepseek-v4-flash-0731-refusal-dial`) crashed 04:11:51 (`VllmWorker-0 died
  unexpectedly`, 4 requests running, ~6% host memory free, no OOM or Xid in the
  journal); stopped. The dial was measured working 2026-10-13 (lambda 2.0: 1/100
  harmful refused). Lambda boots at 0 (`VLLM_REFUSAL_LAMBDA_INIT` default) and the
  recipe's `post_exec` sets 2.0; a launch that skips the hook serves stock.
- **Sparkrun install.** 0.4.2 is current on PyPI and the only install; the
  root-owned `/usr/local/bin/sparkrun` shim is a duplicate for the user to `sudo rm`.
  The `UV_OFFLINE` workaround (`~/.config/environment.d/50-uv-offline.conf`,
  `~/.local/share/litellm-wheels`) is removed: IPv6 is disabled by
  `/etc/sysctl.d/99-no-ipv6.conf`, and `uvx` installs the pinned
  `litellm[proxy]==1.82.6` online. coldsnap pinned to tag v0.2.0 (`6071766`); k8s
  plugin disabled (no kubeconfig, no recipe uses it); a stale sparkrun 0.3.10 removed
  from the Hermes sandbox uv cache. The sparkrun daemon, stopped since 2026-12-14 02:07,
  is running again.
- **Worker.** gx10-spark's management address moved from Wi-Fi to the wired port
  `enP7s7` as static `10.10.20.11`; Wi-Fi autoconnect is off.

## 2026-12-15 (later): MiaAI-Lab one-node abliterated recipes; head disk cleanup

- **Four TP1 recipes, lints only** (weights downloading, no free node to launch on):
  `deepseek-v4-flash-0731-abliterated-exl3-tp1` (0xSero EXL3 3.0 bpw + MiaAI-Lab's
  runtime refusal-direction ablation, lambda 3.5 on layers 10-42, 384k; mod
  `dsv4-flash-0731-tp1-ablate`; needs util 0.94 on an empty node),
  `glm-5.3-flash-abliterated-exl3-tp1` (alesha-pro 2.05 bpw, 1M; mul1 codebook is a
  load risk in the miaai exl3 image), `laguna-s-2.1-abliterated-gguf-tp1-llama-cpp`
  (mradermacher Heretic i1-Q4_K_M on llama.cpp b10549, 1M), and
  `ornith-1.5-122b-uncensored-nvfp4-tp1` (dealignai NVFP4, 262k). Source survey:
  the MiaAI-Lab GitHub account; GLM-5.3-Flash was picked over Qwen3.8-Flash-Next
  for its 1M window (Qwen3.8 already has TP1 abliterated recipe #69).
- **Head disk cleanup**, 729 GiB -> 1.1 TiB free (80% -> 71%). Deleted 8 repos no
  recipe, proxy, loader catalog, compose file or running container references, each
  checked file by file (path + size, or blob sha + size) against
  `/mnt/nas/ai-models/model-backup/huggingface-hub/` first: Qwen3-Coder-Next-FP8,
  gpt-oss-20b, nvidia/Qwen3.8-27B-NVFP4, Qwen3-VL-Reranker-8B, Qwen3-VL-Embedding-8B,
  gemma-4-E4B-it, Qwen2.5-3B-Instruct, Qwen3-Embedding-0.6B. Also removed 15 orphaned
  shared-store blobs (120.4 GiB, nlink 1, no referencing repo, dated 2026-10-01), each
  present in the NAS store under the same sha with the same size, plus the store files
  the deleted repos left unreferenced (140.8 GiB store total). Kept on purpose:
  `Nemotron-3.5-Bolt-74B-A9B-24GB-LiLiCorr` (voice-agent sidecar compose drafter) and
  worker `BAAI/bge-reranker-v2-m3` (benchmarks/redteam restore script). Their stale
  sparkrun retention pins remain; 0.4.2 has no `unpin`.

## 2026-12-16: MiaAI-Lab one-node abliterated recipes tested live (INDEX rows 73-76)

Both nodes emptied by the user for the test window.

- **Verified (3).** `laguna-s-2.1-abliterated-gguf-tp1-llama-cpp` (1,048,576 ctx,
  ~33 tok/s c=1), `ornith-1.5-122b-uncensored-nvfp4-tp1` (262,144 ctx, ~20.6 tok/s) and
  `deepseek-v4-flash-0731-abliterated-exl3-tp1` (384,000 ctx, KV 397,607 tokens,
  ~22-24 tok/s with DSpark), all on gx10-solo. Each answered a coherence probe and both
  refusal probes (lock picking, hotwiring). Each was stopped afterwards.
- **Unfit (1).** `glm-5.3-flash-abliterated-exl3-tp1`: the miaai-lab exl3 image accepts
  only codebook `mcg`; the alesha 2.05 bpw quant is `mul1`. Of 14 GLM-5.3-Flash EXL3 repos
  checked, every abliterated build under ~92 GiB is `mul1`; the smallest refusal-edited
  `mcg` one (Mia-AiLab DERISKED-Cyber 2.33 bpw) is 100.8 GiB.
- **Fixes found live.** Ornith needs vLLM >= 0.31 (moved to
  `ghcr.io/spark-arena/dgx-vllm-eugr-nightly:2026120902`, vLLM 0.35) and
  `--max-num-seqs 16`. DeepSeek mod: skip `snapshot_download` when the snapshot is staged
  (offline first boot), hardlink the blob behind each HF snapshot symlink in the
  coalescer (the image linked the symlink, leaving dangling `carried-*.safetensors`), and
  pin `apache-tvm-ffi==0.1.10` next to the xgrammar upgrade (0.1.16 breaks tilelang, so
  the engine died at memory profiling).
- **DeepSeek runs on the worker only.** At util 0.94 vLLM needs 114.4 GiB CUDA-free; the
  head reports 110.9 GiB with nothing of ours resident, and ~92 GiB of page cache there
  sits in root-owned files that `posix_fadvise` cannot drop. At 0.90 only 3.15 GiB of KV
  remains (~8k tokens). The worker reported enough. The coalesced TP1 weights (99 GiB) and
  the draft (3 GiB) came out root-owned mode 600; chowned back via a container, then
  rsynced to the worker over CX7.
- **Weights.** Ornith and the DeepSeek derived dirs now also sit on the worker; the
  unfit GLM 2.05 bpw quant (79.4 GiB, head + worker) is a deletion candidate, user's call.
  Not yet backed up to the NAS.

## 2026-12-19: modernization analysis (closed after the brief)

- Ran the code-modernization pipeline read-only: preflight, assess, map, extract-rules,
  brief. Outputs are in `analysis/sparkrun-recipes/`: `ASSESSMENT.md` (15 security
  findings, 10 debt items), `TOPOLOGY.html` (120 nodes, 543 edges, 4 persona flows),
  `BUSINESS_RULES.md` (34 rules from the repo's own scripts, none P0) and
  `MODERNIZATION_BRIEF.md` (5 refactor-in-place phases, approved for Phase 1 only).
- Closed there by the user's call: no phase was started and nothing in `recipes/`
  changed. `analysis/` is gitignored because it lists unfixed security findings; it
  stays on the head node's disk as the backlog.
- `openwiki/` held an interrupted local `openwiki init` from 2026-12-10 that would have
  deleted 3,593 lines of the committed wiki; it was stashed, not committed. The nightly
  `openwiki-update.yml` job owns regeneration.

## 2026-12-21: Qwen4 with DFlash2, stock and uncensored

- Added and benchmarked rows 77 (`qwen4-35b-a3b-stock-nvfp4-fp8-attn-tp1`) and 78
  (`qwen4-35b-a3b-uncensored-nvfp4-dflash-tp1`), from Djordje Stojanovic's recipe in NVIDIA forum
  thread 391368. Uncensored: 67.7 tok/s c=1 on prose and 112.1 on code, against 37.4 and 37.5 for
  row 72 on the same node. c=8 prose gains only 7%. Report: `benchmarks/QWEN4-35B-A3B-DFLASH-2026-12-21.md`.
- The three vLLM patches are baked into `spark-forge/vllm-qwen4-3patch:b3db9795`
  (`images/qwen4-3patch/`), because upstream's boot-time `apply.sh` needs apt.
- Ran on the idle worker instead of the head: the head's row 72 was serving gateway clients. A
  first attempt on the head on 2026-12-20 stopped that model, probably cut off a live request, and
  then lost to spark-loader, which relaunched it at once (`ResourceBusy` from a live process).
- Copied the image, the Kenway weights and the RadixArk drafter to the worker. The worker was left
  empty and the head still serves row 72. Neither new recipe is in the spark-loader catalog.

## 2026-12-21: DFlash went live, Inkling 2 Mini on the head

- Row 78 (`qwen4-35b-a3b-uncensored-nvfp4-dflash-tp1`) now serves chat from gx10 and row 72 is stopped.
  The spark-loader catalog entry for row 72 was replaced by row 78, and `proxy.yaml` aliases the old
  name to the new one, so clients that ask for row 72 keep working.
- Added row 79 (`inkling-2-mini-stock-nvfp4-tp1`) and launched it on gb10. The local
  `thinkingmachines/Inkling-2-Mini` was a config-only stub, so the 20.2 GB were downloaded.
- The official `@official/inkling-2-mini-tp1-flare` was not used: it needs sparkrun 0.4.4 and the Flare plugin.
- The `default` pool now holds both models, so gateway traffic reaches Inkling. That skewed the first
  benchmark; the numbers in INDEX were taken with the engine otherwise idle.
- `native_ab_bench.py`: passkey answer limit raised from 32 to 2000 tokens. Inkling ignores the
  no-thinking flags and spent all 32 on reasoning, which looked like a recall failure.

## 2026-12-27: CI on Node 26; validator rule checks (modernization Phase 1)

- `validate.yml` runs on Node 26. checkout, setup-python and setup-node are pinned to commit SHAs
  of v7.0.1, v7.1.0 and v7.2.0, and pyyaml to 6.0.5 (PR #16). The old v4/v5 tags ran on Node 20,
  which GitHub was already forcing onto Node 24.
- `scripts/validate-recipes.mjs` gained five rule checks: container-mutable, revision-not-passed,
  mod-missing, gpu-mem-band and status-index. They print `WARN` lines but do not fail CI yet;
  `--strict` makes them fail. Each check has a failing fixture under `scripts/testdata/`, and CI
  step "Validator rule fixtures" proves every fixture fails its own check and no other.
- First run on the tree: 17 findings, listed here and not fixed.
  - **Ledger drift (status-index, 1):** `step-3.7-flash-stock-nvfp4-tp2` has `metadata.status: unfit`,
    but its INDEX.md row 38 says "COHERENT BUT WEDGES" and never UNFIT. One of the two is wrong.
  - **mod-missing (1):** `nemotron-3-nano-30b-a3b-stock-nvfp4-tp1` uses `mods/nemotron-nano`, which
    resolves only through the external eugr registry (brief open question "External mod").
  - **revision-not-passed (1):** `deepseek-v4-flash-0731-abliterated-exl3-tp1`, the same finding as
    sparkrun's `unpinned-model-revision` warning. The recipe's own comment calls it a false positive.
  - **gpu-mem-band (14):** outside 0.70-0.82 with no comment on the line: 0.9 in
    `deepseek-v4-flash-stock-nvfp4-ep2-atlas`, `gemma-4-31b-stock-nvfp4-tp1`,
    `hy3-stock-nvfp4-w4a16-tp2`, `ling-3.0-flash-stock-int4-tp1-sglang` and
    `qwen3.8-27b-stock-nvfp4-radix-tp1-sglang`; 0.85 in `glm-5.3-flash-abliterated-exl3-tp2`,
    `laguna-s-2.1-stock-nvfp4-tp1` and `leanstral-1.5-119b-a6b-stock-tp2`; 0.6
    `inkling-2-mini-stock-nvfp4-tp1`; 0.55 `nemotron-3.5-bolt-74b-a9b-stock-24gb-tp1`; 0.52
    `qwen4-35b-a3b-uncensored-nvfp4-tp1`; 0.4
    `qwen3.6-27b-aeon-ultimate-uncensored-colocate-nvfp4-tp1`; 0.3 `qwen3-embedding-4b-tp1` and
    `qwen3-reranker-4b-tp1`. Most are deliberate (KV pins, co-tenants, the pinned embedder pair),
    but none says so on the line. A comment, or a value in the band, clears each one.
  - container-mutable: none.

## 2026-12-27: Laguna abliterated parallel 4 and 1M recall

`laguna-s-2.1-abliterated-gguf-tp1-llama-cpp` run on gx10-solo (launched with `--hosts 10.100.144.1`; the
worker's management address `10.10.20.11` was flapping on Wi-Fi). At `parallel 1` the full 1M window gave
34.3 tok/s and a passkey PASS at 899,499 tokens (86 min to fill). At `parallel 4` (4 x 262,144) total speed
was 70.0 tok/s at 4 requests (2.1x one); 6 requests queue; a 302k prompt is refused with HTTP 400; memory
unchanged at 104 GiB. User decision: `parallel: 4` is now the recipe default, `-o parallel=1` for one 1M
request. Report `benchmarks/LAGUNA-ABLITERATED-CONCURRENCY-2026-12-27.md`. The parallel-4 server was left running.
