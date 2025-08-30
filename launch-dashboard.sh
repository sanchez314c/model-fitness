#!/usr/bin/env bash
set -euo pipefail
cd /media/MasterControl-Share/model-fitness/dashboard
fuser -k 5175/tcp 2>/dev/null || true
sleep 1
PORT=5175 HOST=0.0.0.0 exec node build/index.js
