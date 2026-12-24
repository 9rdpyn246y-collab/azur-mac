#!/bin/bash
# Construit Azur Mac et l'installe dans /Applications (sans laisser de copie ailleurs).
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"
WORK="$(mktemp -d)"; trap 'rm -rf "$WORK"' EXIT
bash "$ROOT/scripts/build-app.sh" "$WORK" "$1" "$2"
echo "→ Installation dans Applications…"
pkill -x AzurMac 2>/dev/null || true
rm -rf "/Applications/Azur Mac.app"
ditto "$WORK/Azur Mac.app" "/Applications/Azur Mac.app"
xattr -dr com.apple.quarantine "/Applications/Azur Mac.app" 2>/dev/null || true
touch "/Applications/Azur Mac.app"
echo "✅ Azur Mac est installé. Ouverture…"
open "/Applications/Azur Mac.app"
