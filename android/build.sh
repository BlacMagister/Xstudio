#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ANDROID_HOME:?Set the Android SDK root}"
: "${XSTUDIO_KEYSTORE:?Set a private signing keystore path}"
: "${XSTUDIO_PASSWORD_FILE:?Set a private password file path}"
tools="${BUILD_TOOLS:-$ANDROID_HOME/build-tools/35.0.0}"
platform="$ANDROID_HOME/platforms/android-35/android.jar"
npm run build
dir="$(mktemp -d)"
trap 'rm -rf "$dir"' EXIT
mkdir -p "$dir"/{assets,dex,classes}
cp dist/index.html THIRD_PARTY.md "$dir/assets/"
"$tools/aapt2" compile --dir android/res -o "$dir/resources.zip"
manifest=android/AndroidManifest.xml
# The release manifest is authoritative. Debug builds install separately.
case "${XSTUDIO_VARIANT:-release}" in
  release) ;;
  debug)
    sed -e 's/package="id.xstudio.android"/package="id.xstudio.android.debug"/' \
        -e 's/android:label="Xstudio"/android:label="Xstudio Debug"/' \
        "$manifest" > "$dir/AndroidManifest.xml"
    manifest="$dir/AndroidManifest.xml"
    ;;
  *) echo 'XSTUDIO_VARIANT must be release or debug' >&2; exit 1 ;;
esac
"$tools/aapt2" link -I "$platform" --manifest "$manifest" \
    -A "$dir/assets" -o "$dir/package.apk" "$dir/resources.zip"
javac -encoding UTF-8 -source 8 -target 8 -bootclasspath "$platform:$tools/core-lambda-stubs.jar" \
    -d "$dir/classes" android/src/id/xstudio/editor/*.java
jar cf "$dir/classes.jar" -C "$dir/classes" .
"$tools/d8" --release --lib "$platform" --min-api 26 --output "$dir/dex" "$dir/classes.jar"
(cd "$dir/dex" && zip -q -0 ../package.apk classes.dex)
"$tools/zipalign" -f -p 4 "$dir/package.apk" "$dir/aligned.apk"
"$tools/apksigner" sign --ks "$XSTUDIO_KEYSTORE" --ks-key-alias xstudio \
   --ks-pass "file:$XSTUDIO_PASSWORD_FILE" --v4-signing-enabled false \
   --out dist/Xstudio.apk "$dir/aligned.apk"
"$tools/zipalign" -c 4 dist/Xstudio.apk
"$tools/apksigner" verify --verbose --print-certs dist/Xstudio.apk
(cd dist && sha256sum Xstudio.apk > Xstudio.apk.sha256)
