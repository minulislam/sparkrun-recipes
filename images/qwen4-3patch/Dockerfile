# Bakes the three SHA-256-verified vLLM patches from
# github.com/Djordje-Stojanovic/dgx-spark-inferencetune (MIT, commit b3db9795) into the
# upstream base image, so boots need no network (the base has no git; upstream's
# apply.sh would apt-get it on every start).
FROM myllmbox/qwen4-35b-a3b-vllm@sha256:0ce8fa44f839e35f36d061eac777957f6a6a112efb13aace53304572237e6b34
RUN apt-get update -qq && apt-get install -y -qq --no-install-recommends git >/dev/null \
 && rm -rf /var/lib/apt/lists/*
COPY patches /opt/qwen4-3patch/patches
RUN bash /opt/qwen4-3patch/patches/apply.sh \
 && find /usr/local/lib/python3.14/dist-packages/vllm -name '__pycache__' -path '*qwen4_exp*' -prune -exec rm -rf {} + || true
LABEL dev.spark-forge.source="https://github.com/Djordje-Stojanovic/dgx-spark-inferencetune" \
      dev.spark-forge.source-commit="b3db9795fae3293d647140df766f657002dffdfe" \
      dev.spark-forge.base="myllmbox/qwen4-35b-a3b-vllm@sha256:0ce8fa44f839e35f36d061eac777957f6a6a112efb13aace53304572237e6b34"
