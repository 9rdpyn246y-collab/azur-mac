#!/bin/bash
# Construit « Azur Mac.app » dans le dossier donné.
# Usage : scripts/build-app.sh <dossier-de-sortie> [version] [depot-github]
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$1"; VERSION="$2"; REPO="$3"
NAME="Azur Mac"; EXE="AzurMac"
APP="$OUT/$NAME.app"

if ! xcrun --find swiftc >/dev/null 2>&1; then
  echo "Les outils de développement Apple ne sont pas installés."
  echo "Une fenêtre va s'ouvrir : cliquez sur « Installer », puis relancez la commande."
  xcode-select --install || true
  exit 1
fi

rm -rf "$APP"; mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"

echo "→ Compilation…"
FW="-framework Cocoa -framework WebKit -framework AVFoundation -framework Speech -framework UserNotifications -framework Carbon -framework Vision -framework IOKit"
# On compile pour ce Mac, puis pour l'autre famille (Apple / Intel) si les outils savent encore le faire :
# les outils Apple récents ne fabriquent plus la version Intel.
ICI="$(uname -m)"; AUTRE=x86_64; [ "$ICI" = x86_64 ] && AUTRE=arm64
xcrun swiftc -O "$ROOT"/Sources/*.swift -o "$OUT/$EXE-$ICI" -target "$ICI-apple-macos12.0" $FW
if xcrun swiftc -O "$ROOT"/Sources/*.swift -o "$OUT/$EXE-$AUTRE" -target "$AUTRE-apple-macos12.0" $FW 2>"$OUT/autre.txt"; then
  lipo -create "$OUT/$EXE-$ICI" "$OUT/$EXE-$AUTRE" -output "$APP/Contents/MacOS/$EXE"
else
  echo "  (version pour ce type de Mac seulement : $ICI)"
  cp "$OUT/$EXE-$ICI" "$APP/Contents/MacOS/$EXE"
fi
rm -f "$OUT/$EXE-$ICI" "$OUT/$EXE-$AUTRE" "$OUT/autre.txt"

cp "$ROOT/Info.plist" "$APP/Contents/Info.plist"
cp -R "$ROOT/web" "$APP/Contents/Resources/web"
[ -n "$VERSION" ] && /usr/libexec/PlistBuddy -c "Set :CFBundleShortVersionString $VERSION" -c "Set :CFBundleVersion $VERSION" "$APP/Contents/Info.plist"
[ -n "$REPO" ] && /usr/libexec/PlistBuddy -c "Set :NAUpdateRepo $REPO" "$APP/Contents/Info.plist"
# Empreinte du commit : fournie par GitHub (BUILD_SHA), sinon celle du dépôt git local s'il y en a un.
SHA="${BUILD_SHA:-$(git -C "$ROOT" rev-parse HEAD 2>/dev/null || true)}"
[ -n "$SHA" ] && /usr/libexec/PlistBuddy -c "Set :NABuildSHA $SHA" "$APP/Contents/Info.plist"

echo "→ Icône…"
ICONSET="$OUT/AppIcon.iconset"; rm -rf "$ICONSET"; mkdir -p "$ICONSET"
for s in 16 32 128 256 512; do
  sips -z $s $s "$ROOT/icon.png" --out "$ICONSET/icon_${s}x${s}.png" >/dev/null
  sips -z $((s*2)) $((s*2)) "$ROOT/icon.png" --out "$ICONSET/icon_${s}x${s}@2x.png" >/dev/null
done
iconutil -c icns "$ICONSET" -o "$APP/Contents/Resources/AppIcon.icns"
rm -rf "$ICONSET"

echo "→ Signature locale…"
codesign --force --deep --sign - "$APP"
