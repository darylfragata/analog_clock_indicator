import GObject from 'gi://GObject';
import St from 'gi://St';
import GLib from 'gi://GLib';
import Cairo from 'gi://cairo';

import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

const CLOCK_SIZE = 180;

const AnalogClockIndicator = GObject.registerClass(
class AnalogClockIndicator extends PanelMenu.Button {
    _init(settings) {
        super._init(0.0, 'Analog Clock Indicator', false);

        this._settings = settings;

        const icon = new St.Icon({
            icon_name: 'preferences-system-time-symbolic',
            style_class: 'system-status-icon',
        });
        this.add_child(icon);

        this._drawingArea = new St.DrawingArea({
            width: CLOCK_SIZE,
            height: CLOCK_SIZE,
            style: 'margin: 14px;',
        });
        this._drawingArea.connect('repaint', this._drawClock.bind(this));

        const menuItem = new PopupMenu.PopupBaseMenuItem({
            reactive: false,
            can_focus: false,
        });
        menuItem.add_child(this._drawingArea);
        this.menu.addMenuItem(menuItem);

        this._timeoutId = null;

        this._settingsChangedId = this._settings.connect('changed::clock-style', () => {
            this._drawingArea.queue_repaint();
        });

        this.menu.connect('open-state-changed', (menu, isOpen) => {
            if (isOpen) {
                this._drawingArea.queue_repaint();
                this._timeoutId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 1000, () => {
                    this._drawingArea.queue_repaint();
                    return GLib.SOURCE_CONTINUE;
                });
            } else if (this._timeoutId) {
                GLib.source_remove(this._timeoutId);
                this._timeoutId = null;
            }
        });
    }

    _drawHand(cr, cx, cy, angle, length, width, r, g, b, a) {
        const x = cx + length * Math.sin(angle);
        const y = cy - length * Math.cos(angle);
        cr.setSourceRGBA(r, g, b, a);
        cr.setLineWidth(width);
        cr.setLineCap(Cairo.LineCap.ROUND);
        cr.moveTo(cx, cy);
        cr.lineTo(x, y);
        cr.stroke();
    }

    _drawTicks(cr, cx, cy, radius) {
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

    _drawNumbers(cr, cx, cy, radius) {
        cr.selectFontFace('Sans', Cairo.FontSlant.NORMAL, Cairo.FontWeight.BOLD);
        cr.setFontSize(16);
        cr.setSourceRGBA(1, 1, 1, 0.85);

        const numberRadius = radius - 20;
        for (let hour = 1; hour <= 12; hour++) {
            const angle = (hour / 12) * 2 * Math.PI;
            const label = String(hour);
            const extents = cr.textExtents(label);
            const x = cx + numberRadius * Math.sin(angle) - extents.width / 2 - extents.x_bearing;
            const y = cy - numberRadius * Math.cos(angle) - extents.height / 2 - extents.y_bearing;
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

    _drawClock(area) {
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

        const style = this._settings.get_string('clock-style');
        if (style === 'numbers')
            this._drawNumbers(cr, cx, cy, radius);
        else
            this._drawTicks(cr, cx, cy, radius);

        const now = new Date();
        const hours = now.getHours() % 12;
        const minutes = now.getMinutes();
        const seconds = now.getSeconds();

        const hourAngle = ((hours + minutes / 60) / 12) * 2 * Math.PI;
        this._drawHand(cr, cx, cy, hourAngle, radius * 0.5, 4, 1, 1, 1, 0.9);

        const minuteAngle = ((minutes + seconds / 60) / 60) * 2 * Math.PI;
        this._drawHand(cr, cx, cy, minuteAngle, radius * 0.75, 3, 1, 1, 1, 0.9);

        const secondAngle = (seconds / 60) * 2 * Math.PI;
        this._drawHand(cr, cx, cy, secondAngle, radius * 0.85, 1, 0.9, 0.3, 0.3, 0.9);

        cr.setSourceRGBA(1, 1, 1, 0.9);
        cr.arc(cx, cy, 3, 0, 2 * Math.PI);
        cr.fill();

        cr.$dispose();
    }

    _onDestroy() {
        if (this._timeoutId) {
            GLib.source_remove(this._timeoutId);
            this._timeoutId = null;
        }
        if (this._settingsChangedId) {
            this._settings.disconnect(this._settingsChangedId);
            this._settingsChangedId = null;
        }
        super._onDestroy();
    }
});

export default class AnalogClockExtension extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._indicator = new AnalogClockIndicator(this._settings);
        Main.panel.addToStatusArea(this.uuid, this._indicator, 1, 'right');
    }

    disable() {
        this._indicator?.destroy();
        this._indicator = null;
        this._settings = null;
    }
}
