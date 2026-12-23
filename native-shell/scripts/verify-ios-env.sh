#!/usr/bin/env bash
set -euo pipefail

export PATH="/opt/homebrew/opt/ruby/bin:/opt/homebrew/lib/ruby/gems/4.0.0/bin:$PATH"

command -v xcodebuild >/dev/null || { echo 'xcodebuild not found on PATH' >&2; exit 1; }

xcodebuild -version

echo '---'
if command -v pod >/dev/null; then
  pod --version
else
  echo 'CocoaPods (pod) is not installed or not on PATH.' >&2
  exit 1
fi

echo 'iOS build env looks available.'
