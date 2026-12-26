# Laguna-S-2.1 abliterated (llama.cpp): concurrency and 1M recall, 2026-12-27

Recipe `laguna-s-2.1-abliterated-gguf-tp1-llama-cpp` (Heretic i1-Q4_K_M, q8_0 KV, image b10549) on gx10-solo
(worker), temperature 0, thinking off. Launched with `--hosts 10.100.144.1` because the worker's management
address was down. Raw JSON: `benchmarks/results/laguna-abliterated-2026-12-27/`. Drivers:
`benchmarks/scripts/native_ab_bench.py` (single request, 8-way, passkey) and
`benchmarks/scripts/llama_concurrency_bench.py` (concurrency sweep).

## One slot, full 1,048,576 window (`-o parallel=1`)

| Measure | Result |
|---|---|
| Time to first token (short prompt) | 0.118 s |
| Decode, one request | 34.3 tok/s |
| Prefill probe (4,529 tokens) | 803 tok/s |
| 8 requests at once | 33.9 tok/s total (they run one after another) |
| Passkey at 899,499 tokens, centre depth | PASS, 5,142 s (86 min) to fill, engine alive afterwards |

Prefill slows with depth: about 135 tok/s near 640k tokens, so a prompt near 1M takes well over an hour.

## Four slots, 262,144 tokens each (default since 2026-12-27)

| Requests at once | Total speed | Per request | Slowest first token |
|---|---|---|---|
| 1 | 32.2 tok/s | 33.9 tok/s | 0.4 s |
| 2 | 46.4 | 24.4 | 0.6 s |
| 4 | 70.0 | 18.6 | 0.6 s |
| 6 | 46.2 | 16.9 | 18.2 s (two queue) |

- Four ~30k-token prompts at once: all completed, slowest first token after 114.5 s (prefill is shared, about 1,000 tok/s in total).
- A ~302k-token prompt: HTTP 400, `request (302069 tokens) exceeds the available context size (262144 tokens)`.
- Memory: 104 GiB used, 14 GiB free, the same as with one slot. llama.cpp splits the one `--ctx-size`
  across slots, so the KV cache (about 26 GiB at q8_0) does not grow with `parallel`.

## Verdict

Four is the practical limit: best total speed (2.1x one request), and a fifth request waits in a queue
rather than failing. The cost of four slots is the per-request window (262k instead of 1M). Use `parallel=1`
only for a single very long prompt.
