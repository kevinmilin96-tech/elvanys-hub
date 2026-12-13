#!/usr/bin/env bash
# Elvanys 2.0 (TWA) : ENTREPRISE=demo|blaye ./construire.sh  → sortie/elvanys-2.0.apk (demo) ou elvanys-<entreprise>-2.0.apk
# Même clé que la 1.1 (~/outils/secrets/elvanys-hub.jks) : la 2.0 remplace la 1.1 sans désinstaller. La 1.1 (WebView) reste dans ../appli-android.
set -euo pipefail
cd "$(dirname "$0")"
ENT="${ENTREPRISE:-demo}"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/android-sdk}"
G="$HOME/outils/gradle/gradle-8.14.3/bin/gradle"
"$G" --no-daemon -q ":app:assemble${ENT^}Release"
VERSION=$(grep -o "versionName '[^']*'" app/build.gradle | cut -d"'" -f2)
mkdir -p sortie
if [ "$ENT" = demo ]; then OUT="sortie/elvanys-$VERSION.apk"; else OUT="sortie/elvanys-$ENT-$VERSION.apk"; fi
cp "app/build/outputs/apk/$ENT/release/app-$ENT-release.apk" "$OUT"
"$ANDROID_HOME/build-tools/35.0.0/apksigner" verify "$OUT" && echo "Fait : $OUT ($(du -h "$OUT" | cut -f1))"
