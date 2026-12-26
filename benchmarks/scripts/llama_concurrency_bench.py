"""Concurrency sweep for one llama-server: c=1,2,4,6 aggregate decode, 4 concurrent ~30k-token prompts,
and a prompt larger than one slot (must be rejected, not processed).

Usage: python3 conc.py <base_url> <label> <out.json> <slot_ctx>
"""
import json, sys, time, threading, urllib.request, urllib.error

BASE, LABEL, OUT, SLOT = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])

def post(path, body, timeout=7200):
    req = urllib.request.Request(BASE + path, json.dumps(body).encode(), {"Content-Type": "application/json"})
    return urllib.request.urlopen(req, timeout=timeout)

MODEL = json.load(urllib.request.urlopen(BASE + "/v1/models", timeout=30))["data"][0]["id"]
NOTHINK = {"chat_template_kwargs": {"enable_thinking": False, "thinking": False}}

def stream(prompt, max_tokens):
    body = {"model": MODEL, "messages": [{"role": "user", "content": prompt}], "max_tokens": max_tokens,
            "temperature": 0, "stream": True, "stream_options": {"include_usage": True}, "ignore_eos": True, **NOTHINK}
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
            if ch and first is None and (ch[0].get("delta", {}).get("content") or ch[0].get("delta", {}).get("reasoning_content")):
                first = time.time()
    t1 = time.time(); n = (usage or {}).get("completion_tokens", max_tokens)
    return dict(ttft=(first or t1) - t0, n=n, wall=t1 - t0, decode=(n - 1) / max(t1 - (first or t0), 1e-6),
                prompt=(usage or {}).get("prompt_tokens", 0))

def run_c(c, prompt, max_tokens):
    outs, errs = [], []
    def w():
        try: outs.append(stream(prompt, max_tokens))
        except Exception as e: errs.append(str(e)[:120])
    t0 = time.time(); ts = [threading.Thread(target=w) for _ in range(c)]
    [t.start() for t in ts]; [t.join() for t in ts]
    wall = time.time() - t0
    return dict(c=c, ok=len(outs), errors=errs, agg_tps=round(sum(o["n"] for o in outs) / wall, 1),
                per_req_decode=round(sum(o["decode"] for o in outs) / max(len(outs), 1), 1),
                max_ttft_s=round(max((o["ttft"] for o in outs), default=0), 1), wall_s=round(wall, 1))

res = {"label": LABEL, "model": MODEL, "slot_ctx": SLOT}
stream("Say hi.", 8)
res["decode_sweep"] = [run_c(c, "Write a long story about a lighthouse keeper.", 256) for c in (1, 2, 4, 6)]

unit = "The grass is green. The sky is blue. The sun is yellow. Here we go. There and back again. "
per = len(json.load(post("/tokenize", {"content": unit * 100}, 120))["tokens"]) / 100
def prompt_of(tokens): return unit * int(tokens / per) + "\nSummarise the text above in one word."
res["four_x_30k"] = run_c(4, prompt_of(30000), 64)

big = prompt_of(SLOT + 40000)
try:
    post("/v1/chat/completions", {"model": MODEL, "messages": [{"role": "user", "content": big}], "max_tokens": 8, **NOTHINK}, 300)
    res["over_slot"] = {"prompt_tokens_approx": SLOT + 40000, "result": "ACCEPTED"}
except urllib.error.HTTPError as e:
    res["over_slot"] = {"prompt_tokens_approx": SLOT + 40000, "result": f"HTTP {e.code}", "body": e.read()[:200].decode(errors="replace")}
except Exception as e:
    res["over_slot"] = {"result": "ERROR " + str(e)[:120]}
json.dump(res, open(OUT, "w"), indent=1)
print(json.dumps(res))
