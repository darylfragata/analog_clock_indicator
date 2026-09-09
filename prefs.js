import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import GObject from 'gi://GObject';
import Gtk from 'gi://Gtk';

import { ExtensionPreferences } from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class AnalogClockPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();

        const page = new Adw.PreferencesPage();

        const faceGroup = new Adw.PreferencesGroup({
            title: 'Clock Face',
            description: 'Choose how the analog clock face is drawn.',
        });
        page.add(faceGroup);

        const styleRow = new Adw.ComboRow({
            title: 'Style',
            subtitle: 'Plain hour ticks, or numbered hours (1-12)',
            model: Gtk.StringList.new(['Ticks', 'Numbers']),
        });

        const styles = ['ticks', 'numbers'];
        styleRow.selected = styles.indexOf(settings.get_string('clock-style'));
        styleRow.connect('notify::selected', () => {
            settings.set_string('clock-style', styles[styleRow.selected]);
        });

        faceGroup.add(styleRow);

        const placementGroup = new Adw.PreferencesGroup({
            title: 'Placement',
            description: 'Choose where the live analog clock shows up.',
        });
        page.add(placementGroup);

        const panelIndicatorRow = new Adw.SwitchRow({
            title: 'Show separate panel indicator',
            subtitle: 'A small clock icon of its own in the top status bar',
        });
        settings.bind('show-panel-indicator', panelIndicatorRow, 'active', Gio.SettingsBindFlags.DEFAULT);
        placementGroup.add(panelIndicatorRow);

        const embedRow = new Adw.SwitchRow({
            title: 'Show inside the date & time menu',
            subtitle: "Add it as an extra column in GNOME's built-in date/time popup (click the clock in the middle of the top bar)",
        });
        settings.bind('embed-in-date-menu', embedRow, 'active', Gio.SettingsBindFlags.DEFAULT);
        placementGroup.add(embedRow);

        const embedSizeRow = new Adw.SpinRow({
            title: 'Size',
            subtitle: 'Diameter of the embedded clock face, in pixels',
            adjustment: new Gtk.Adjustment({
                lower: 80,
                upper: 240,
                step_increment: 10,
                page_increment: 20,
            }),
        });
        settings.bind('embed-clock-size', embedSizeRow, 'value', Gio.SettingsBindFlags.DEFAULT);
        placementGroup.add(embedSizeRow);

        const embedPositionRow = new Adw.ComboRow({
            title: 'Position',
            subtitle: 'Where the clock sits relative to the calendar column',
            model: Gtk.StringList.new(['Before the calendar (start)', 'After the calendar (end)']),
        });
        const positions = ['start', 'end'];
        embedPositionRow.selected = positions.indexOf(settings.get_string('embed-clock-position'));
        embedPositionRow.connect('notify::selected', () => {
            settings.set_string('embed-clock-position', positions[embedPositionRow.selected]);
        });
        placementGroup.add(embedPositionRow);

        embedRow.bind_property('active', embedSizeRow, 'sensitive', GObject.BindingFlags.SYNC_CREATE);
        embedRow.bind_property('active', embedPositionRow, 'sensitive', GObject.BindingFlags.SYNC_CREATE);

        window.add(page);
    }
}
