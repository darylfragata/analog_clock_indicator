# Analog Clock Indicator

A lightweight GNOME Shell extension that shows a live analog clock face.
By default it adds a small clock icon of its own to the top status bar,
separate from your normal digital clock — click it to pop open the
analog face. It can also be embedded as an extra column inside GNOME's
built-in date & time popup (the one you get by clicking the clock in the
middle of the top bar), and each placement can be turned on or off
independently from the extension's preferences.

Two clock face styles are available, switchable from the extension's
preferences:

- **Ticks** — a plain face with hour/minute tick marks (default)
- **Numbers** — a face with hour numbers 1-12

The clock updates once per second while the popup is open, and is idle
(no timer running) the rest of the time.

## Requirements

- GNOME Shell 45–51 (uses the modern ESM extension API)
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
   to discover a newly installed extension; a full reboot also works
   since it starts a fresh session).
2. Open the **Extensions** app (search for "Extensions" in Activities —
   it's pre-installed on most GNOME setups; if it's missing, install the
   `gnome-extensions-app` package for your distro).
3. Find **Analog Clock Indicator** in the list and flip its switch on.

That's it — the clock icon should appear in the top status bar right
away. If the extension doesn't show up in the list at all, you likely
skipped step 1 (Wayland won't show it without a fresh session).

<details>
<summary>Prefer the command line?</summary>

```bash
gnome-extensions enable analog-clock-indicator@daryl.local
gnome-extensions info analog-clock-indicator@daryl.local
# Enabled: Yes
# State: ACTIVE
```

If `State` shows `ERROR` instead, check the logs:

```bash
journalctl --user -b 0 -o cat /usr/bin/gnome-shell | grep -i analog-clock-indicator
```

</details>

## Choosing a clock face and placement

In the **Extensions** app, click the settings (gear) icon next to
Analog Clock Indicator. From there you can:

- Pick **Ticks** or **Numbers** from the Style dropdown.
- Toggle **Show separate panel indicator** — the clock's own icon in the
  top status bar (on by default).
- Toggle **Show inside the date & time menu** — embeds the clock as an
  extra column in GNOME's built-in date/time popup, next to the calendar
  and world clocks (off by default; the extension doesn't touch that
  built-in popup unless you turn this on).
- Adjust **Size** — the diameter (in pixels) of the clock face embedded
  in the date & time menu, from 80 to 240px.
- Adjust **Position** — whether that embedded clock sits before or
  after the calendar column.

Both placements can be on, off, or either one alone. All changes apply
immediately — no restart needed.

<details>
<summary>Prefer the command line?</summary>

```bash
gnome-extensions prefs analog-clock-indicator@daryl.local
```

</details>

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

In the **Extensions** app, click Analog Clock Indicator's settings
(gear) icon and choose **Remove**, which deletes it from disk too.

<details>
<summary>Prefer the command line?</summary>

```bash
gnome-extensions disable analog-clock-indicator@daryl.local
rm -rf ~/.local/share/gnome-shell/extensions/analog-clock-indicator@daryl.local
```

</details>

## License

MIT — see [LICENSE](LICENSE).
