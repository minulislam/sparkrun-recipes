# Native-context A/B — 2026-12-10

Three recipes were changed on 2026-12-09 to run at their full native context. Each was launched
live at the new setting and at the previous one, on the same harness
(`benchmarks/scripts/native_ab_bench.py`), temperature 0, thinking off. Raw JSON:
`benchmarks/results/ab-native-2026-12-10/`.

Method: 3 streamed 320-token generations (median), one ~4k-token prefill probe, 8 concurrent
256-token requests, and on the new settings a centre-depth passkey near the native maximum
followed by a liveness request. TP1 pairs ran on separate nodes at the same time (head = new,
worker = old); the GB10 nodes are identical. "Free" is host memory available at ready.

| Recipe | Setting | Context | Decode c=1 | 8-way aggregate | Prefill | Passkey | Free |
|---|---|---|---|---|---|---|---|
| qwen36-27b-aeon-ultimate | new: DFlash removed | 262,144 | 8.9 tok/s | 64.9 tok/s | 1,956 tok/s | PASS at 249,716 (333 s), alive | 18 GiB |
| qwen36-27b-aeon-ultimate | old: DFlash n=10 | 131,072 | 17.2 tok/s | 69.2 tok/s | 1,840 tok/s | — | 21 GiB |
| gemma4-12b-k4-nvfp4-fp8 | new: fp8 KV, 53 GiB pin | 262,144 | 21.6 tok/s | 161.3 tok/s | 4,327 tok/s | PASS at 249,719 (468 s), alive | 42 GiB |
| gemma4-12b-k4-nvfp4-fp8 | old: bf16 KV, util 0.70 | 131,072 | 21.2 tok/s | 152.8 tok/s | 3,717 tok/s | — | 31 GiB |
| deepseek-…-coder-tp2 | new: no KV pin, util 0.82 | 1,048,576 | 20.7 tok/s | 41.1 tok/s | 1,668 tok/s | PASS at 899,454 (822 s), alive | 7 GiB/node |
| deepseek-…-coder-tp2 | old: 12 GiB KV pin | 262,144 | 30.4 tok/s | 77.0 tok/s | 1,857 tok/s | — | 11 GiB/node |
| deepseek-…-vision-uncensored-tp2 (reference) | util 0.82, no pin | 1,048,576 | 31.5 tok/s | 73.8 tok/s | (cache-inflated) | PASS at 899,454 (736 s), alive | — |

## Verdicts

- **gemma4-12b: worth it, no cost.** fp8 KV doubles the context at the same or better speed
  (21.6 vs 21.2 c=1, 161 vs 153 aggregate) and leaves 11 GiB more free memory. Quality on
  long prompts held (passkey at 250k).
- **aeon-ultimate: real trade-off.** Native 262k only fits without the DFlash drafter, which
  halves single-stream decode (17.2 -> 8.9 tok/s); aggregate throughput barely moves (69 -> 65).
  Kept native per the user's rule (native context first, speed second).
- **DeepSeek coder: 1M works but costs 32% single-stream and 47% aggregate on this profile.**
  The vision-uncensored-tp2 recipe serves the same weights at 1M at 31.5 / 73.8 tok/s, so 1M
  itself is not the cause; the coder's own scheduling settings (block_size 256,
  max_num_seqs 8, max_num_batched_tokens 2048) interact badly with the larger pool. Not yet
  isolated. Both 1M routes survived a 900k-token prompt, the failure seen on 2026-09-26.

## Incidents during the run

- Four AEON-7 snapshots on the head (aeon-ultimate, gemma4-12b, nemotron-omni) held weights but
  no tokenizer files at their pinned revisions; vLLM (offline) failed with "failed to tokenize
  reasoning strings". Missing small files were fetched with `HF_HUB_OFFLINE=0 hf download
  --exclude "*.safetensors"`.
- Stale sparkrun host locks (dead owner rows in `~/.config/sparkrun/operations.sqlite3`)
  blocked stops and launches twice; cause was `sparkrun-auto-alias` SIGKILLing
  `sparkrun proxy alias add` after 25 s. Script timeout raised; the user disabled the timer.
