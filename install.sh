#!/usr/bin/env bash
# Installs Analog Clock Indicator as a per-user GNOME Shell extension.
# Safe by design: never uses sudo, never touches anything outside
# ~/.local/share/gnome-shell/extensions/<uuid>/, and refuses to overwrite
# an existing install.
set -euo pipefail

SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
UUID="$(python3 -c "import json,sys; print(json.load(open(sys.argv[1]))['uuid'])" "$SRC_DIR/metadata.json" 2>/dev/null \
    || grep -oP '"uuid"\s*:\s*"\K[^"]+' "$SRC_DIR/metadata.json")"
DEST_DIR="$HOME/.local/share/gnome-shell/extensions/$UUID"

if [ -z "$UUID" ]; then
    echo "Could not read uuid from $SRC_DIR/metadata.json" >&2
    exit 1
fi

if [ -d "$DEST_DIR" ]; then
    echo "Extension already installed at: $DEST_DIR"
    echo "Refusing to overwrite. Remove it yourself first if you want a clean reinstall:"
    echo "  rm -rf \"$DEST_DIR\""
    exit 1
fi

mkdir -p "$DEST_DIR"
cp "$SRC_DIR/metadata.json" "$SRC_DIR/extension.js" "$SRC_DIR/prefs.js" "$DEST_DIR/"
mkdir -p "$DEST_DIR/schemas"
cp "$SRC_DIR/schemas/"*.xml "$DEST_DIR/schemas/"

if command -v glib-compile-schemas >/dev/null 2>&1; then
    glib-compile-schemas "$DEST_DIR/schemas/"
elif [ -f "$SRC_DIR/schemas/gschemas.compiled" ]; then
    cp "$SRC_DIR/schemas/gschemas.compiled" "$DEST_DIR/schemas/"
else
    echo "Warning: glib-compile-schemas not found and no precompiled schema shipped." >&2
    echo "Install glib2 dev tools, then run: glib-compile-schemas \"$DEST_DIR/schemas/\"" >&2
fi

echo "Installed to: $DEST_DIR"
echo
echo "Next steps:"
echo "  1. Log out and back in (Wayland requires a fresh session to load new extensions)."
echo "  2. Open the Extensions app and switch on 'Analog Clock Indicator'."
echo "     (or from a terminal: gnome-extensions enable $UUID)"
