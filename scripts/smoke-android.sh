#!/usr/bin/env bash
set -euo pipefail

export PATH="$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$PATH"
export ANDROID_AVD_HOME="$RUNNER_TEMP/lynx-avd"
mkdir -p "$ANDROID_AVD_HOME"
image="system-images;android-35;google_apis;x86_64"
sdkmanager "emulator" "$image" >/dev/null
echo no | avdmanager create avd -n lynx -k "$image" --device pixel_6
# Constrain the writable partition on hosted runners. The default Pixel
# profile can reserve more space than remains after installing the SDK.
cat >> "$ANDROID_AVD_HOME/lynx.avd/config.ini" <<'CONFIG'

disk.dataPartition.size=2048M
hw.ramSize=2048
hw.cpu.ncore=2
CONFIG
df -h "$ANDROID_AVD_HOME"
emulator -list-avds
adb start-server
emulator -avd lynx -port 5554 -no-window -noaudio -no-boot-anim -no-snapshot -gpu swiftshader -camera-back none -camera-front none &
pid=$!
trap 'adb emu kill || true' EXIT
for _ in {1..120}; do
  kill -0 "$pid" || exit 1
  if adb -s emulator-5554 shell getprop sys.boot_completed 2>/dev/null | grep -q 1; then break; fi
  sleep 2
done
adb shell input keyevent 82
adb shell wm dismiss-keyguard
adb install android/app/build/outputs/apk/debug/app-debug.apk
adb shell am start -W -n com.waked.Lynx/.MainActivity
for _ in {1..6}; do
  sleep 5
  adb exec-out screencap -p > android-screen.png
  if node scripts/check-screen.mjs android-screen.png; then exit 0; fi
done
exit 1
