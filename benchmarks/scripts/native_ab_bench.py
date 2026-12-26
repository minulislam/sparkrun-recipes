"""A/B bench for one served model: decode, prefill, 8-way, and a passkey near max context.

Usage: python3 abbench.py <base_url> <label> <out.json> [needle_tokens]
Method mirrors benchmarks/BENCHMARKS-2026-07-18.md: 3 streamed 320-token generations
(median TTFT / decode), one ~3k-token prefill probe, 8 concurrent 256-token requests,
temperature 0. The c1 and 8-way runs repeat on a code prompt (`*_code`), because speculative
decoding accepts more drafts on code than on prose; `spec` holds the draft counters when the
server drafts. Adds a centre-depth passkey at needle_tokens and a post-needle liveness check.
"""
import json, sys, time, statistics, threading, urllib.request, random

BASE, LABEL, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
NEEDLE = int(sys.argv[4]) if len(sys.argv) > 4 else 0

def get(path):
    return json.load(urllib.request.urlopen(BASE + path, timeout=60))

def post(path, body, timeout=7200):
    req = urllib.request.Request(BASE + path, json.dumps(body).encode(), {"Content-Type": "application/json"})
    return urllib.request.urlopen(req, timeout=timeout)

models = get("/v1/models")["data"][0]
MODEL, MAXLEN = models["id"], models.get("max_model_len")
NOTHINK = {"chat_template_kwargs": {"enable_thinking": False, "thinking": False}}

def stream(prompt, max_tokens):
    body = {"model": MODEL, "messages": [{"role": "user", "content": prompt}], "max_tokens": max_tokens,
            "temperature": 0, "stream": True, "stream_options": {"include_usage": True},
            "ignore_eos": True, **NOTHINK}
    t0 = time.time(); first = None; usage = None
    with post("/v1/chat/completions", body) as r:
        for line in r:
            line = line.strip()
            if not line.startswith(b"data:") or line == b"data: [DONE]":
                continue
            d = json.loads(line[5:])
            if d.get("usage"):
                usage = d["usage"]
            ch = d.get("choices") or []
            if ch and first is None:
                delta = ch[0].get("delta", {})
                if delta.get("content") or delta.get("reasoning_content") or delta.get("reasoning"):
                    first = time.time()
    t1 = time.time()
    n = (usage or {}).get("completion_tokens", max_tokens)
    p = (usage or {}).get("prompt_tokens", 0)
    ttft = (first or t1) - t0
    return dict(ttft=ttft, decode=(n - 1) / max(t1 - (first or t0), 1e-6), n=n, prompt=p, total=t1 - t0)

res = {"label": LABEL, "model": MODEL, "max_model_len": MAXLEN}
stream("Say hi.", 16)  # warm-up
runs = [stream("Write a detailed essay about the history of computing.", 320) for _ in range(3)]
res["ttft_s"] = round(statistics.median(r["ttft"] for r in runs), 3)
res["decode_c1"] = round(statistics.median(r["decode"] for r in runs), 1)

filler = " ".join(f"Item {i}: the quick brown fox jumps over the lazy dog near river {i % 97}." for i in range(220))
pf = stream(filler + "\nSummarise in one word.", 1)
res["prefill_tok"] = pf["prompt"]; res["prefill_tps"] = round(pf["prompt"] / pf["ttft"], 0)

def eight(prompt):
    outs = []
    t0 = time.time()
    ths = [threading.Thread(target=lambda: outs.append(stream(prompt, 256))) for _ in range(8)]
    [t.start() for t in ths]; [t.join() for t in ths]
    return round(sum(o["n"] for o in outs) / (time.time() - t0), 1)

res["agg8_tps"] = eight("Write a long story about a lighthouse keeper.")

CODE = "Write a Python module implementing an LRU cache with TTL support, type hints, docstrings and unit tests."
res["decode_c1_code"] = round(statistics.median(stream(CODE, 320)["decode"] for _ in range(3)), 1)
res["agg8_code_tps"] = eight(CODE)

def spec_counters():
    out = {}
    for line in urllib.request.urlopen(BASE + "/metrics", timeout=60).read().decode().splitlines():
        if line.startswith("vllm:spec_decode_num_") and "_total{" in line and "per_pos" not in line:
            out[line.split("vllm:spec_decode_num_")[1].split("_total{")[0]] = float(line.rsplit(" ", 1)[1])
    return out

if (sc := spec_counters()).get("drafts"):
    res["spec"] = {**sc, "accepted_per_draft": round(sc["accepted_tokens"] / sc["drafts"], 2)}

if NEEDLE:
    key = str(random.randint(10_000_000, 99_999_999))
    unit = "The grass is green. The sky is blue. The sun is yellow. Here we go. There and back again. "
    # calibrate tokens per unit with the server tokenizer
    # vLLM reads "prompt", llama-server reads "content"; each ignores the other key
    tok = json.load(post("/tokenize", {"model": MODEL, "prompt": unit * 100, "content": unit * 100}, 120))
    per = tok.get("count", len(tok.get("tokens", []))) / 100
    reps = int((NEEDLE - 200) / per)
    half = reps // 2
    text = unit * half + f"\nThe pass key is {key}. Remember it.\n" + unit * (reps - half)
    body = {"model": MODEL, "messages": [{"role": "user", "content": text + "\nWhat is the pass key? Reply with the number only."}],
            "max_tokens": 2000, "temperature": 0, **NOTHINK}
    t0 = time.time()
    try:
        r = json.load(post("/v1/chat/completions", body))
        ans = (r["choices"][0]["message"].get("content") or "").strip()
        res["needle"] = dict(prompt_tokens=r["usage"]["prompt_tokens"], seconds=round(time.time() - t0),
                             passed=key in ans, answer=ans[:60], key=key)
    except Exception as e:
        res["needle"] = dict(error=str(e)[:300], seconds=round(time.time() - t0))
    try:
        after = stream("Say hi.", 16)
        res["alive_after_needle"] = True
    except Exception as e:
        res["alive_after_needle"] = f"DEAD: {str(e)[:200]}"

json.dump(res, open(OUT, "w"), indent=1)
print(json.dumps(res))
