#!/usr/bin/env bash
set -euo pipefail

DEFAULT_JAVA_HOME='/Applications/Android Studio.app/Contents/jbr/Contents/Home'
DEFAULT_ANDROID_HOME="$HOME/Library/Android/sdk"

printf 'Ambient java:\n'
java -version 2>&1 | head -n 2 || true

echo '---'
echo "Preferred JAVA_HOME (Capacitor 7 / Android Studio JBR 21): $DEFAULT_JAVA_HOME"
echo "Preferred ANDROID_HOME: $DEFAULT_ANDROID_HOME"

[[ -d "$DEFAULT_JAVA_HOME" ]] || { echo "Missing Android Studio JBR at $DEFAULT_JAVA_HOME" >&2; exit 1; }
[[ -d "$DEFAULT_ANDROID_HOME" ]] || { echo "Missing Android SDK at $DEFAULT_ANDROID_HOME" >&2; exit 1; }
command -v adb >/dev/null || { echo 'adb not found on PATH' >&2; exit 1; }

echo 'Android build env looks available.'
