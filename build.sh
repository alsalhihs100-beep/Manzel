#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
BT="${BT:-${ANDROID_HOME:-}/build-tools/35.0.0}"
JAR="${JAR:-${ANDROID_HOME:-}/platforms/android-35/android.jar}"
out=build
mkdir -p "$out"
work=$(mktemp -d "$PWD/build/work.XXXXXXXX")
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/classes" "$work/dex"
"$BT/aapt2" compile --dir res -o "$work/res.zip"
"$BT/aapt2" link -I "$JAR" --manifest AndroidManifest.xml -A assets -o "$work/base.apk" "$work/res.zip"
if [[ -n "${ECJ:-}" ]]; then
 java -jar "$ECJ" -1.8 -proc:none -bootclasspath "$JAR:$BT/core-lambda-stubs.jar" -encoding UTF-8 -d "$work/classes" src/sa/manzel/studio/*.java
else
 javac -source 8 -target 8 -bootclasspath "$JAR:$BT/core-lambda-stubs.jar" -encoding UTF-8 -d "$work/classes" src/sa/manzel/studio/*.java
fi
"$BT/d8" --min-api 26 --lib "$JAR" --output "$work/dex" "$work"/classes/sa/manzel/studio/*.class
(cd "$work/dex" && zip -q -0 "$work/base.apk" classes.dex)
"$BT/zipalign" -f -p 4 "$work/base.apk" "$work/aligned.apk"
if [[ -z "${KEYSTORE:-}" ]]; then
 KEYSTORE="$work/test.p12"
 export KS_PASS=$(openssl rand -hex 20)
 keytool -genkeypair -keystore "$KEYSTORE" -alias manzel -storepass:env KS_PASS -keypass:env KS_PASS -dname 'CN=Manzel Test' -keyalg RSA -keysize 2048 -validity 3650
fi
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass env:KS_PASS --ks-key-alias manzel --out "$out/Manzel.apk" "$work/aligned.apk"
"$BT/apksigner" verify --verbose --print-certs "$out/Manzel.apk"
