#!/usr/bin/env bash
set -euo pipefail
logs="$GITHUB_WORKSPACE/Test Results/Logs"
adb install -r "$APK_PATH"
cd tests/mobile-appium
pnpm exec appium server --address 127.0.0.1 --port 4723 > "$logs/appium.log" 2>&1 &
pid=$!
trap 'kill "$pid" || true' EXIT
curl -fsS --retry 30 --retry-connrefused --retry-delay 2 http://127.0.0.1:4723/status
pnpm test 2>&1 | tee "$logs/wdio.log"
