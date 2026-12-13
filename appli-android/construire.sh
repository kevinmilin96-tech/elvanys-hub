#!/usr/bin/env bash
# Fabrique l'appli « Elvanys » (APK signé) sans Gradle : aapt2 → javac → d8 → zipalign → apksigner (comme La Guilde et le Kiosque).
# Usage : ENTREPRISE=demo ./construire.sh   (demo par défaut ; blaye plus tard)  → sortie/elvanys-<version>.apk (demo) ou elvanys-<entreprise>-<version>.apk
# Clé de signature : ~/outils/secrets/elvanys-hub.jks (mot de passe dans elvanys-hub.pass, chmod 600), créée au 1er passage.
# GARDER CETTE CLÉ (Proton Pass) : sans elle, impossible de mettre à jour l'appli déjà installée sur un téléphone.
set -euo pipefail
cd "$(dirname "$0")"
ENT="${ENTREPRISE:-demo}"
case "$ENT" in
  demo)  ACCUEIL="https://demo-hub.elvanys.fr/" ;;
  blaye) ACCUEIL="https://blaye-hub.elvanys.fr/" ;;
  *) echo "Entreprise inconnue : $ENT (demo ou blaye ; ajouter la ligne ci-dessus pour une autre)"; exit 1 ;;
esac
SDK="${ANDROID_HOME:-$HOME/android-sdk}"
BT="$SDK/build-tools/35.0.0"
JAR="$SDK/platforms/android-35/android.jar"
SECRETS="$HOME/outils/secrets"
KS="$SECRETS/elvanys-hub.jks"
PASS="$SECRETS/elvanys-hub.pass"
VERSION=$(grep -o 'versionName="[^"]*"' AndroidManifest.xml | cut -d'"' -f2)

if [ ! -f "$KS" ]; then
  echo "Première fois : création de la clé de signature."
  mkdir -p "$SECRETS"; chmod 700 "$SECRETS"
  ( umask 077; head -c 24 /dev/urandom | base64 | tr -d '/+=' > "$PASS" )
  keytool -genkeypair -keystore "$KS" -storepass:file "$PASS" -keypass:file "$PASS" -alias elvanys-hub \
    -keyalg RSA -keysize 3072 -validity 18250 -dname "CN=Elvanys, O=Elvanys, C=FR" >/dev/null 2>&1
  chmod 600 "$KS"
fi

rm -rf build && mkdir -p build/res build/classes build/dex build/gen2/fr/elvanys/hub sortie
cat > build/gen2/fr/elvanys/hub/Config.java <<JAVA
package fr.elvanys.hub;
final class Config { static final String ACCUEIL = "$ACCUEIL"; static final String ENTREPRISE = "$ENT"; }
JAVA
"$BT/aapt2" compile --dir res -o build/res/
"$BT/aapt2" link -I "$JAR" --manifest AndroidManifest.xml --java build/gen \
  -o build/base.apk build/res/*.flat --min-sdk-version 26 --target-sdk-version 35
javac -source 17 -target 17 -encoding UTF-8 -Xlint:-options -classpath "$JAR" -d build/classes \
  $(find src build/gen build/gen2 -name '*.java')
"$BT/d8" --min-api 26 --lib "$JAR" --output build/dex $(find build/classes -name '*.class')
cp build/base.apk build/unsigned.apk
(cd build/dex && zip -q -j ../unsigned.apk classes.dex)
"$BT/zipalign" -f -p 4 build/unsigned.apk build/aligned.apk
if [ "$ENT" = demo ]; then OUT="sortie/elvanys-$VERSION.apk"; else OUT="sortie/elvanys-$ENT-$VERSION.apk"; fi
"$BT/apksigner" sign --ks "$KS" --ks-pass "file:$PASS" --out "$OUT" build/aligned.apk
"$BT/apksigner" verify "$OUT"
echo "Fait : $OUT ($(du -h "$OUT" | cut -f1))"
