#!/usr/bin/env bash
set -euo pipefail

device=$(xcrun simctl list devices available --json | python3 -c '
import json, sys
devices = json.load(sys.stdin)["devices"]
phones = [d for runtime,group in sorted(devices.items(),reverse=True)
          if ".iOS-" in runtime for d in group if d["name"].startswith("iPhone")]
print(next((d for d in phones if d["name"] == "iPhone 17e"),phones[0])["udid"])
')
xcrun simctl boot "$device"
# A fresh runtime migrates unrelated system apps during first boot. Wait
# for the app service and SpringBoard directly instead of every migration.
app="$RUNNER_TEMP/Lynx/Build/Products/Debug-iphonesimulator/App.app"
for _ in {1..30}; do
  if xcrun simctl install "$device" "$app"; then break; fi
  sleep 4
done
for _ in {1..30}; do
  if xcrun simctl launch "$device" com.waked.Lynx; then break; fi
  sleep 4
done
for _ in {1..12}; do
  sleep 5
  if xcrun simctl io "$device" screenshot ios-screen.png && node scripts/check-screen.mjs ios-screen.png; then exit 0; fi
done
exit 1
