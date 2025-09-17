#!/usr/bin/env bash
###############################################################################
# Model Fitness Framework — Full Launch Script
# Kills previous runs, wipes data, rebuilds dashboard, launches everything.
#
# Usage:
#   ./run-source-linux.sh                          # Run all ZAI models sequentially
#   ./run-source-linux.sh glm-5.1 glm-4.5-air     # Run specific models sequentially
#   ./run-source-linux.sh --parallel               # Run all models in parallel
#   ./run-source-linux.sh --parallel glm-5.1       # Run specific models in parallel
#   ./run-source-linux.sh --dashboard-only         # Just restart dashboard
###############################################################################
set -euo pipefail
cd "$(dirname "$0")"

PROJECT_DIR="$(pwd)"
DASHBOARD_DIR="$PROJECT_DIR/dashboard"
DB_PATH="$PROJECT_DIR/results/fitness.db"
SCHEMA_PATH="$PROJECT_DIR/results/schema.sql"
DASHBOARD_PORT=5175

# All known ZAI models
ALL_MODELS=(glm-4.5 glm-4.5-air glm-4.6 glm-4.7 glm-5 glm-5-turbo glm-5.1)
PROVIDER="zai"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

log()  { echo -e "${CYAN}[$(date +%H:%M:%S)]${NC} $*"; }
ok()   { echo -e "${GREEN}[$(date +%H:%M:%S)] OK${NC} $*"; }
warn() { echo -e "${YELLOW}[$(date +%H:%M:%S)] WARN${NC} $*"; }
err()  { echo -e "${RED}[$(date +%H:%M:%S)] ERROR${NC} $*"; }

###############################################################################
# Step 1: Kill everything
###############################################################################
kill_all() {
    log "Killing all fitness-related processes..."

    # Kill runner python processes
    pids=$(ps aux | grep "runner\.runner" | grep -v grep | awk '{print $2}' || true)
    for pid in $pids; do kill -9 "$pid" 2>/dev/null && echo "  Killed runner $pid"; done

    # Kill claude-x/bun test processes (only -p mode, not interactive sessions)
    pids=$(ps aux | grep "bun.*cli.*-p --model" | grep -v grep | awk '{print $2}' || true)
    for pid in $pids; do kill -9 "$pid" 2>/dev/null && echo "  Killed claude-x $pid"; done

    # Kill orphan server processes in fitness workdirs
    pids=$(ps aux | grep -E "next dev|flask run|node.*server" | grep "fitness-" | grep -v grep | awk '{print $2}' || true)
    for pid in $pids; do kill -9 "$pid" 2>/dev/null && echo "  Killed orphan $pid"; done

    # Kill dashboard
    fuser -k ${DASHBOARD_PORT}/tcp 2>/dev/null || true

    sleep 2

    remaining=$(ps aux | grep -E "runner\.runner|bun.*cli.*-p --model" | grep -v grep | wc -l || echo 0)
    if [ "$remaining" -gt 0 ]; then
        warn "$remaining processes still alive, force killing..."
        ps aux | grep -E "runner\.runner|bun.*cli.*-p --model" | grep -v grep | awk '{print $2}' | xargs kill -9 2>/dev/null || true
        sleep 1
    fi

    ok "All processes killed"
}

###############################################################################
# Step 2: Wipe data
###############################################################################
wipe_data() {
    log "Wiping previous run data..."

    rm -f "$DB_PATH" "${DB_PATH}-shm" "${DB_PATH}-wal"
    rm -f /tmp/fitness-*.log
    rm -rf /tmp/fitness-*/

    sqlite3 "$DB_PATH" < "$SCHEMA_PATH"

    ok "DB created, logs cleared, temp dirs removed"
}

###############################################################################
# Step 3: Rebuild dashboard
###############################################################################
rebuild_dashboard() {
    log "Rebuilding dashboard..."

    cd "$DASHBOARD_DIR"
    rm -rf build .svelte-kit
    npm run build --silent 2>&1 | tail -1
    cd "$PROJECT_DIR"

    ok "Dashboard built"
}

###############################################################################
# Step 4: Launch dashboard
###############################################################################
launch_dashboard() {
    log "Launching dashboard on port $DASHBOARD_PORT..."

    cd "$DASHBOARD_DIR"
    PORT=$DASHBOARD_PORT HOST=0.0.0.0 node build/index.js > /tmp/dashboard.log 2>&1 &
    disown
    cd "$PROJECT_DIR"

    sleep 2
    status=$(curl -s -o /dev/null -w "%{http_code}" "http://localhost:${DASHBOARD_PORT}/" 2>/dev/null || echo "000")
    if [ "$status" = "200" ]; then
        ok "Dashboard live at http://0.0.0.0:${DASHBOARD_PORT}/"
    else
        err "Dashboard failed to start (HTTP $status). Check /tmp/dashboard.log"
        return 1
    fi
}

###############################################################################
# Step 5: Launch model tests
###############################################################################
launch_tests() {
    local models=("$@")
    local count=${#models[@]}

    if [ "${PARALLEL:-0}" -eq 1 ]; then
        log "Launching $count model tests in PARALLEL..."
        for model in "${models[@]}"; do
            safe=$(echo "$model" | sed 's/[^a-zA-Z0-9]//g')
            logfile="/tmp/fitness-${safe}.log"

            cd "$PROJECT_DIR"
            python3 -u -m runner.runner --model "$model" --provider "$PROVIDER" --verbose > "$logfile" 2>&1 &
            disown

            ok "  $model -> $logfile (PID $!)"
            sleep 1
        done

        sleep 5
        running=$(ps aux | grep "python3 -u -m runner.runner" | grep -v grep | wc -l || echo 0)
        if [ "$running" -eq "$count" ]; then
            ok "All $count runners alive"
        else
            warn "Expected $count runners, found $running"
        fi
    else
        log "Running $count model tests SEQUENTIALLY..."
        local completed=0
        for model in "${models[@]}"; do
            completed=$((completed + 1))
            safe=$(echo "$model" | sed 's/[^a-zA-Z0-9]//g')
            logfile="/tmp/fitness-${safe}.log"

            log "  [$completed/$count] Starting: $model"
            cd "$PROJECT_DIR"
            python3 -u -m runner.runner --model "$model" --provider "$PROVIDER" --verbose > "$logfile" 2>&1
            exit_code=$?

            if [ $exit_code -eq 0 ]; then
                ok "  [$completed/$count] $model completed successfully"
            else
                warn "  [$completed/$count] $model finished with exit code $exit_code"
            fi

            # Brief pause between models to let API rate limits reset
            if [ $completed -lt $count ]; then
                sleep 5
            fi
        done

        ok "All $count model runs completed"
    fi
}

###############################################################################
# Main
###############################################################################

echo ""
echo -e "${CYAN}╔══════════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║       Model Fitness Framework v2.0           ║${NC}"
echo -e "${CYAN}╚══════════════════════════════════════════════╝${NC}"
echo ""

# Parse args
if [ "${1:-}" = "--dashboard-only" ]; then
    kill_all
    launch_dashboard
    echo ""
    log "Dashboard-only mode. No tests launched."
    exit 0
fi

if [ "${1:-}" = "--parallel" ]; then
    PARALLEL=1
    shift
fi

# Determine which models to run
if [ $# -gt 0 ]; then
    MODELS=("$@")
else
    MODELS=("${ALL_MODELS[@]}")
fi

kill_all
wipe_data
rebuild_dashboard
launch_dashboard
launch_tests "${MODELS[@]}"

echo ""
echo -e "${CYAN}══════════════════════════════════════════════${NC}"
echo -e "  Dashboard:  ${GREEN}http://0.0.0.0:${DASHBOARD_PORT}/${NC}"
echo -e "  Dev:        ${GREEN}http://0.0.0.0:${DASHBOARD_PORT}/dev${NC}"
echo -e "  Findings:   ${GREEN}http://0.0.0.0:${DASHBOARD_PORT}/findings${NC}"
echo -e "  Models:     ${#MODELS[@]} running (${MODELS[*]})"
echo -e "  Tasks:      90 per model"
echo -e "  Timeout:    30 min/task"
echo -e "  Logs:       /tmp/fitness-*.log"
echo -e "${CYAN}══════════════════════════════════════════════${NC}"
echo ""
