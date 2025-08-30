#!/usr/bin/env bash
set -euo pipefail
cd /media/MasterControl-Share/model-fitness

MODEL="$1"
PROVIDER="$2"
SAFE_NAME=$(echo "$MODEL" | tr '/' '_' | tr ':' '_' | tr '.' '')
LOG="/tmp/fitness-${SAFE_NAME}.log"

echo "Starting fitness test: model=$MODEL provider=$PROVIDER log=$LOG"
exec python3 -u -m runner.runner --model "$MODEL" --provider "$PROVIDER" --verbose 2>&1 | tee "$LOG"
