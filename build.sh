#!/bin/bash
# Construit Azur Mac et l'installe dans /Applications (sans laisser de copie ailleurs).
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"
WORK="$(mktemp -d)"; trap 'rm -rf "$WORK"' EXIT
bash "$ROOT/scripts/build-app.sh" "$WORK" "$1" "$2"
echo "→ Installation dans Applications…"
pkill -x AzurMac 2>/dev/null || true
# On attend que l'ancienne version soit vraiment fermée avant de la remplacer.
for _ in $(seq 1 25); do pgrep -x AzurMac >/dev/null || break; sleep 0.2; done
rm -rf "/Applications/Azur Mac.app"
ditto "$WORK/Azur Mac.app" "/Applications/Azur Mac.app"
xattr -dr com.apple.quarantine "/Applications/Azur Mac.app" 2>/dev/null || true
touch "/Applications/Azur Mac.app"
echo "✅ Azur Mac est installé. Ouverture…"
sleep 1
open "/Applications/Azur Mac.app" 2>/dev/null || { sleep 2; open "/Applications/Azur Mac.app"; }
