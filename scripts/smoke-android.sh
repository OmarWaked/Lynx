#!/usr/bin/env bash
set -euo pipefail

export PATH="$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$PATH"
image="system-images;android-35;google_apis;x86_64"
sdkmanager "emulator" "$image"
echo no | avdmanager create avd -n lynx -k "$image" --device pixel_6
emulator -avd lynx -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect >"$RUNNER_TEMP/emulator.log" 2>&1 &
trap 'adb emu kill || true' EXIT
timeout 120 adb wait-for-device
for _ in {1..90}; do
  if adb shell getprop sys.boot_completed | grep -q 1; then break; fi
  sleep 2
done
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
adb install android/app/build/outputs/apk/debug/app-debug.apk
adb shell am start -W -n com.waked.Lynx/.MainActivity
for _ in {1..6}; do
  sleep 5
  adb exec-out screencap -p > android-screen.png
  if node scripts/check-screen.mjs android-screen.png; then exit 0; fi
done
exit 1
