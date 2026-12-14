#!/usr/bin/env bash
set -euo pipefail

device=$(xcrun simctl list devices available --json | python3 -c '
import json, sys
devices = json.load(sys.stdin)["devices"]
print(next(d["udid"] for group in devices.values() for d in group if d["name"].startswith("iPhone")))
')
xcrun simctl bootstatus "$device" -b
xcrun simctl install "$device" "$RUNNER_TEMP/Lynx/Build/Products/Debug-iphonesimulator/App.app"
xcrun simctl launch "$device" com.waked.Lynx
for _ in {1..5}; do
  sleep 4
  xcrun simctl io "$device" screenshot ios-screen.png
  if node scripts/check-screen.mjs ios-screen.png; then exit 0; fi
done
exit 1
