#!/bin/bash
# Dashboard launcher script

# Navigate to dashboard directory
cd "$(dirname "$0")"

# Kill any existing processes on port 5173
echo "Cleaning up any existing processes..."
pkill -f "vite" 2>/dev/null || true
pkill -f "npm.*dev" 2>/dev/null || true
sleep 1

# Start the dev server
echo "Starting Model Fitness Dashboard on port 5173..."
npm run dev -- --port 5173 --host 0.0.0.0 > /tmp/dashboard.log 2>&1 &

# Get the PID
DASHBOARD_PID=$!
echo "Dashboard process started with PID: $DASHBOARD_PID"

# Wait for server to start
echo "Waiting for server to start..."
sleep 5

# Check if server is running
if curl -s http://localhost:5173 > /dev/null; then
    echo "✓ Dashboard is running at http://localhost:5173"
    echo "  Log file: /tmp/dashboard.log"
    echo "  Process PID: $DASHBOARD_PID"
    echo ""
    echo "To stop the server:"
    echo "  kill $DASHBOARD_PID"
    echo "  pkill -f 'vite'"
    echo ""
    echo "Dashboard will continue running in the background..."
else
    echo "✗ Failed to start dashboard"
    echo "Check log: /tmp/dashboard.log"
    exit 1
fi