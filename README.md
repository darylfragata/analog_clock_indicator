# Analog Clock Indicator

A lightweight GNOME Shell extension that adds a small clock icon to the
top status bar, separate from your normal digital clock. Click it to pop
open a live analog clock face.

Two clock face styles are available, switchable from the extension's
preferences:

- **Ticks** — a plain face with hour/minute tick marks (default)
- **Numbers** — a face with hour numbers 1-12

The clock updates once per second while the popup is open, and is idle
(no timer running) the rest of the time.

## Requirements

- GNOME Shell 45–50 (uses the modern ESM extension API)
- No sudo, no system packages — this installs entirely within your
  home directory as a per-user extension

## Installation

### Option A: install script

```bash
git clone https://github.com/darylfragata/analog_clock_indicator.git
cd analog_clock_indicator
./install.sh
```

The script copies the extension into
`~/.local/share/gnome-shell/extensions/analog-clock-indicator@daryl.local/`
and compiles its settings schema. It will **refuse to run** if that
folder already exists, so it never overwrites an existing install.

### Option B: manual install

```bash
git clone https://github.com/darylfragata/analog_clock_indicator.git
cd analog_clock_indicator

UUID=analog-clock-indicator@daryl.local
DEST=~/.local/share/gnome-shell/extensions/$UUID

mkdir -p "$DEST/schemas"
cp metadata.json extension.js prefs.js "$DEST/"
cp schemas/*.xml "$DEST/schemas/"
glib-compile-schemas "$DEST/schemas/"
```

### After installing (either option)

1. **Log out and back in** (on Wayland this is required for GNOME Shell
   to pick up a newly installed extension; a full reboot also works
   since it starts a fresh session).
2. Enable it:
   ```bash
   gnome-extensions enable analog-clock-indicator@daryl.local
   ```
3. Confirm it's active:
   ```bash
   gnome-extensions info analog-clock-indicator@daryl.local
   # Enabled: Yes
   # State: ACTIVE
   ```

If `State` shows `ERROR` instead, check the logs:

```bash
journalctl --user -b 0 -o cat /usr/bin/gnome-shell | grep -i analog-clock-indicator
```

## Choosing a clock face

Open the extension's preferences and pick **Ticks** or **Numbers** from
the Style dropdown:

```bash
gnome-extensions prefs analog-clock-indicator@daryl.local
```

(or find it in the GNOME **Extensions** app under this extension's
settings icon). The change applies immediately — no restart needed.

## Updating

Since GNOME Shell caches extension code for the session, changes to
`extension.js` only take effect after another log out/in (or reboot).
Preference/style changes made after that point apply live.

```bash
cd analog_clock_indicator
git pull
DEST=~/.local/share/gnome-shell/extensions/analog-clock-indicator@daryl.local
cp metadata.json extension.js prefs.js "$DEST/"
cp schemas/*.xml "$DEST/schemas/"
glib-compile-schemas "$DEST/schemas/"
# then log out and back in
```

## Uninstalling

```bash
gnome-extensions disable analog-clock-indicator@daryl.local
rm -rf ~/.local/share/gnome-shell/extensions/analog-clock-indicator@daryl.local
```

## License

MIT — see [LICENSE](LICENSE).
