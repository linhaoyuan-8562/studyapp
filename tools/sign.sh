#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
: "${SIGNING_DIR:?Set SIGNING_DIR to the private directory with study.p12 and pass}"
tools="$ANDROID_HOME/build-tools/35.0.0"
out="releases/Study-1.0.apk"
"$tools/zipalign" -f -p 4 android/build/outputs/apk/release/android-release-unsigned.apk android/build/aligned.apk
"$tools/apksigner" sign --ks "$SIGNING_DIR/study.p12" --ks-pass "file:$SIGNING_DIR/pass" --v4-signing-enabled false --out "$out" android/build/aligned.apk
"$tools/apksigner" verify --verbose --print-certs "$out"
"$tools/zipalign" -c -p 4 "$out"
"$tools/aapt" dump badging "$out" | head -8
