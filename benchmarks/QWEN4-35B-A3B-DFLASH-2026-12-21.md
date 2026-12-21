# Qwen4-35B-A3B with DFlash2 on one Spark, 2026-12-21

DFlash2 with Djordje Stojanovic's three vLLM patches makes our uncensored Qwen4 1.8 times as
fast for one request on prose and 3.0 times as fast on code. With eight requests at once it is
7% faster on prose and 2.2 times as fast on code.

All three rows ran on `gx10-solo` with nothing else on the node, with the same script.

| tok/s | Row 72: uncensored, no DFlash | Row 78: uncensored, DFlash | Row 77: stock Kenway, DFlash |
|---|---:|---:|---:|
| 1 request, prose | 37.4 | 67.7 | 70.3 |
| 1 request, code | 37.5 | 112.1 | 120.0 |
| 8 requests, prose (total) | 198.4 | 211.5 | 240.1 |
| 8 requests, code (total) | 192.5 | 429.9 | 414.1 |
| Prefill, 4,511 tokens | 5,493 | 5,644 | 5,569 |
| Time to first token | 0.067 s | 0.054 s | 0.081 s |
| Drafted tokens accepted per draft (of 7) | none | 1.69 | 1.63 |
| Passkey in 899,479 tokens | found, 218 s | found, 209 s | found, 200 s |
| KV cache | not read this run | 3,401,429 tokens | 3,425,216 tokens |
| Ready after container start | 84 s | 237 s | 341 s |
| Lowest MemAvailable during the run | 53.5 GB | 24.1 GB | 22.2 GB |
| `gpu_memory_utilization` | 0.52 | 0.75 | 0.75 |

Each recipe answered 17*23 = 391, wrote a correct Fibonacci function and called
`get_weather("Dhaka")`. The red-image probe passed on row 78 and was not run on row 77.
earlyoom killed nothing.

## Method

`benchmarks/scripts/native_ab_bench.py <url> <label> <out> 900000`: temperature 0, thinking off,
`ignore_eos`. Single-request figures are the median of three 320-token generations; the
eight-request figures are one round of 256 tokens each. The code prompt and the draft counters
were added to the script for this run.

Raw results: `benchmarks/results/qwen4-dflash-2026-12-20/`.

## Limits

- One run per recipe, so the smaller gaps (stock against uncensored, 8-request prose) may be noise.
- The recipes differ from row 72 in more than DFlash: vLLM patches, Marlin experts, Engram held in
  memory instead of on disk, batch limits and memory share. The gain belongs to the whole set.
- The passkey test sent one 899k-token request. Several long requests at once were not tested.
- Output quality was only probed, not evaluated. Upstream drafts with sampled verification
  (`draft_sample_method: probabilistic`), and sampling at the default temperature 1.0 was not timed.
- The author reports 100.2 tok/s for one request with a different prompt set, so that number is
  not directly comparable with ours.
- About five short requests per DFlash run came from an unidentified sender. The gateway sent no
  chat traffic to the node.
- `baseline-gb10-live-traffic.json` is row 72 measured on the head on 2026-12-20 while clients were
  using it (31.6 and 103.5 tok/s). Do not use it for comparison.
