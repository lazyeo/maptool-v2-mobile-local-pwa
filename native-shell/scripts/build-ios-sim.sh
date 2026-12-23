#!/usr/bin/env bash
set -euo pipefail

export PATH="/opt/homebrew/opt/ruby/bin:/opt/homebrew/lib/ruby/gems/4.0.0/bin:$PATH"
POD_BIN="${POD_BIN:-$(command -v pod || true)}"
[[ -n "$POD_BIN" ]] || { echo 'pod not found on PATH. Run npm run verify:ios-env first.' >&2; exit 1; }

pushd ios/App >/dev/null
"$POD_BIN" install
xcodebuild -workspace App.xcworkspace -scheme App -configuration Debug -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build
popd >/dev/null
