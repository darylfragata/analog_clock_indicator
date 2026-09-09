import Clutter from 'gi://Clutter';
import GObject from 'gi://GObject';
import St from 'gi://St';
import GLib from 'gi://GLib';
import Cairo from 'gi://cairo';

import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

const INDICATOR_CLOCK_SIZE = 180;

function _drawHand(cr, cx, cy, angle, length, width, r, g, b, a) {
    const x = cx + length * Math.sin(angle);
    const y = cy - length * Math.cos(angle);
    cr.setSourceRGBA(r, g, b, a);
    cr.setLineWidth(width);
    cr.setLineCap(Cairo.LineCap.ROUND);
    cr.moveTo(cx, cy);
    cr.lineTo(x, y);
    cr.stroke();
}

function _drawTicks(cr, cx, cy, radius) {
    for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * 2 * Math.PI;
        const inner = radius - (i % 3 === 0 ? 14 : 8);
        const x1 = cx + inner * Math.sin(angle);
        const y1 = cy - inner * Math.cos(angle);
        const x2 = cx + radius * Math.sin(angle);
        const y2 = cy - radius * Math.cos(angle);
        cr.setSourceRGBA(1, 1, 1, 0.55);
        cr.setLineWidth(i % 3 === 0 ? 2.5 : 1.5);
        cr.moveTo(x1, y1);
        cr.lineTo(x2, y2);
        cr.stroke();
    }
}

function _drawNumbers(cr, cx, cy, radius) {
    cr.selectFontFace('Sans', Cairo.FontSlant.NORMAL, Cairo.FontWeight.BOLD);
    cr.setFontSize(16);
    cr.setSourceRGBA(1, 1, 1, 0.85);

    const numberRadius = radius - 20;
    for (let hour = 1; hour <= 12; hour++) {
        const angle = (hour / 12) * 2 * Math.PI;
        const label = String(hour);
        const extents = cr.textExtents(label);
        const x = cx + numberRadius * Math.sin(angle) - extents.width / 2 - extents.xBearing;
        const y = cy - numberRadius * Math.cos(angle) - extents.height / 2 - extents.yBearing;
        cr.moveTo(x, y);
        cr.showText(label);
    }

    // small minute ticks at each hour position, subtler than the numbered style's text
    for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * 2 * Math.PI;
        const inner = radius - 6;
        const x1 = cx + inner * Math.sin(angle);
        const y1 = cy - inner * Math.cos(angle);
        const x2 = cx + radius * Math.sin(angle);
        const y2 = cy - radius * Math.cos(angle);
        cr.setSourceRGBA(1, 1, 1, 0.4);
        cr.setLineWidth(1.5);
        cr.moveTo(x1, y1);
        cr.lineTo(x2, y2);
        cr.stroke();
    }
}

function _paintClockFace(area, settings) {
    const [width, height] = area.get_surface_size();
    const cr = area.get_context();
    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.min(width, height) / 2 - 8;

    // face
    cr.setSourceRGBA(1, 1, 1, 0.06);
    cr.arc(cx, cy, radius, 0, 2 * Math.PI);
    cr.fill();

    cr.setSourceRGBA(1, 1, 1, 0.75);
    cr.setLineWidth(2);
    cr.arc(cx, cy, radius, 0, 2 * Math.PI);
    cr.stroke();

    const style = settings.get_string('clock-style');
    if (style === 'numbers')
        _drawNumbers(cr, cx, cy, radius);
    else
        _drawTicks(cr, cx, cy, radius);

    const now = new Date();
    const hours = now.getHours() % 12;
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();

    const hourAngle = ((hours + minutes / 60) / 12) * 2 * Math.PI;
    _drawHand(cr, cx, cy, hourAngle, radius * 0.5, 4, 1, 1, 1, 0.9);

    const minuteAngle = ((minutes + seconds / 60) / 60) * 2 * Math.PI;
    _drawHand(cr, cx, cy, minuteAngle, radius * 0.75, 3, 1, 1, 1, 0.9);

    const secondAngle = (seconds / 60) * 2 * Math.PI;
    _drawHand(cr, cx, cy, secondAngle, radius * 0.85, 1, 0.9, 0.3, 0.3, 0.9);

    cr.setSourceRGBA(1, 1, 1, 0.9);
    cr.arc(cx, cy, 3, 0, 2 * Math.PI);
    cr.fill();

    cr.$dispose();
}

// A live-updating St.DrawingArea clock face, shared by the standalone panel
// indicator and the widget embedded in GNOME's built-in date/time menu.
// Ticks once per second while `active`, and idles the rest of the time.
class LiveClockFace {
    constructor(settings, size) {
        this._settings = settings;
        this._timeoutId = null;

        this.actor = new St.DrawingArea({
            width: size,
            height: size,
            style: 'margin: 14px;',
        });
        this.actor.connect('repaint', () => _paintClockFace(this.actor, this._settings));
        this.actor.connect('destroy', () => this._onDestroy());

        this._settingsChangedId = this._settings.connect('changed::clock-style', () => {
            this.actor.queue_repaint();
        });
    }

    setSize(size) {
        this.actor.set_size(size, size);
        this.actor.queue_repaint();
    }

    setActive(active) {
        if (active) {
            this.actor.queue_repaint();
            if (!this._timeoutId) {
                this._timeoutId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 1000, () => {
                    this.actor.queue_repaint();
                    return GLib.SOURCE_CONTINUE;
                });
            }
        } else if (this._timeoutId) {
            GLib.source_remove(this._timeoutId);
            this._timeoutId = null;
        }
    }

    _onDestroy() {
        this.setActive(false);
        if (this._settingsChangedId) {
            this._settings.disconnect(this._settingsChangedId);
            this._settingsChangedId = null;
        }
    }

    destroy() {
        this.actor.destroy();
    }
}

const AnalogClockIndicator = GObject.registerClass(
class AnalogClockIndicator extends PanelMenu.Button {
    _init(settings) {
        super._init(0.0, 'Analog Clock Indicator', false);

        const icon = new St.Icon({
            icon_name: 'preferences-system-time-symbolic',
            style_class: 'system-status-icon',
        });
        this.add_child(icon);

        this._clockFace = new LiveClockFace(settings, INDICATOR_CLOCK_SIZE);

        const menuItem = new PopupMenu.PopupBaseMenuItem({
            reactive: false,
            can_focus: false,
        });
        menuItem.add_child(this._clockFace.actor);
        this.menu.addMenuItem(menuItem);

        this.menu.connect('open-state-changed', (_menu, isOpen) => {
            this._clockFace.setActive(isOpen);
        });
    }
});

// Adds an extra column with a live analog clock face into GNOME's built-in
// date/time popup (the one you get from clicking the clock in the middle of
// the top bar), alongside the calendar/events/world-clocks/weather columns.
//
// GNOME Shell doesn't expose an API for this, so this walks the popup's
// actor tree: `dateMenu.menu.box` -> a bin widget -> a horizontal box named
// 'calendarArea' holding the message list and the calendar column. That
// structure has been stable across GNOME Shell 45-49; if it's ever changed
// upstream, embedding is skipped (with a warning) rather than breaking.
class DateMenuEmbed {
    constructor(settings) {
        this._settings = settings;
        this._container = null;
        this._clockFace = null;
        this._openStateId = null;

        this._settingsChangedId = settings.connect('changed::embed-in-date-menu', () => this._sync());
        this._sizeChangedId = settings.connect('changed::embed-clock-size', () => {
            this._clockFace?.setSize(this._settings.get_int('embed-clock-size'));
        });
        this._positionChangedId = settings.connect('changed::embed-clock-position', () => this._applyPosition());
        this._sync();
    }

    _findCalendarArea() {
        const dateMenu = Main.panel.statusArea.dateMenu;
        const bin = dateMenu?.menu?.box?.get_first_child();
        const hbox = bin?.get_first_child();
        if (!hbox || hbox.name !== 'calendarArea')
            return null;
        return hbox;
    }

    _sync() {
        const shouldShow = this._settings.get_boolean('embed-in-date-menu');
        if (shouldShow && !this._container)
            this._embed();
        else if (!shouldShow && this._container)
            this._remove();
    }

    _embed() {
        const calendarArea = this._findCalendarArea();
        if (!calendarArea) {
            console.warn('Analog Clock Indicator: could not find the date & time menu layout to embed into');
            return;
        }

        const size = this._settings.get_int('embed-clock-size');
        this._clockFace = new LiveClockFace(this._settings, size);

        this._container = new St.BoxLayout({
            vertical: true,
            y_align: Clutter.ActorAlign.CENTER,
            style: 'margin: 0 10px;',
        });
        this._container.add_child(this._clockFace.actor);
        this._applyPosition();

        const dateMenu = Main.panel.statusArea.dateMenu;
        this._openStateId = dateMenu.menu.connect('open-state-changed', (_menu, isOpen) => {
            this._clockFace.setActive(isOpen);
        });
        if (dateMenu.menu.isOpen)
            this._clockFace.setActive(true);
    }

    // Places (or re-places) the container at the start or end of the
    // calendar area's row, per the embed-clock-position setting.
    _applyPosition() {
        if (!this._container)
            return;
        const calendarArea = this._findCalendarArea();
        if (!calendarArea)
            return;

        if (this._container.get_parent() === calendarArea)
            calendarArea.remove_child(this._container);

        if (this._settings.get_string('embed-clock-position') === 'start')
            calendarArea.insert_child_at_index(this._container, 0);
        else
            calendarArea.add_child(this._container);
    }

    _remove() {
        if (this._openStateId) {
            Main.panel.statusArea.dateMenu?.menu?.disconnect(this._openStateId);
            this._openStateId = null;
        }
        // Destroying the container also destroys the LiveClockFace's actor,
        // which stops its timer and disconnects its settings signal.
        this._container?.destroy();
        this._container = null;
        this._clockFace = null;
    }

    destroy() {
        this._remove();
        if (this._settingsChangedId) {
            this._settings.disconnect(this._settingsChangedId);
            this._settingsChangedId = null;
        }
        if (this._sizeChangedId) {
            this._settings.disconnect(this._sizeChangedId);
            this._sizeChangedId = null;
        }
        if (this._positionChangedId) {
            this._settings.disconnect(this._positionChangedId);
            this._positionChangedId = null;
        }
    }
}

export default class AnalogClockExtension extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._indicator = null;

        this._panelIndicatorChangedId = this._settings.connect('changed::show-panel-indicator', () => {
            this._syncPanelIndicator();
        });
        this._syncPanelIndicator();

        this._dateMenuEmbed = new DateMenuEmbed(this._settings);
    }

    _syncPanelIndicator() {
        const shouldShow = this._settings.get_boolean('show-panel-indicator');
        if (shouldShow && !this._indicator) {
            this._indicator = new AnalogClockIndicator(this._settings);
            Main.panel.addToStatusArea(this.uuid, this._indicator, 1, 'right');
        } else if (!shouldShow && this._indicator) {
            this._indicator.destroy();
            this._indicator = null;
        }
    }

    disable() {
        if (this._panelIndicatorChangedId) {
            this._settings.disconnect(this._panelIndicatorChangedId);
            this._panelIndicatorChangedId = null;
        }
        this._indicator?.destroy();
        this._indicator = null;

        this._dateMenuEmbed?.destroy();
        this._dateMenuEmbed = null;

        this._settings = null;
    }
}
