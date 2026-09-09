import Adw from 'gi://Adw';
import Gtk from 'gi://Gtk';

import { ExtensionPreferences } from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class AnalogClockPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();

        const page = new Adw.PreferencesPage();
        const group = new Adw.PreferencesGroup({
            title: 'Clock Face',
            description: 'Choose how the popup clock face is drawn.',
        });
        page.add(group);

        const row = new Adw.ComboRow({
            title: 'Style',
            subtitle: 'Plain hour ticks, or numbered hours (1-12)',
            model: Gtk.StringList.new(['Ticks', 'Numbers']),
        });

        const styles = ['ticks', 'numbers'];
        row.selected = styles.indexOf(settings.get_string('clock-style'));
        row.connect('notify::selected', () => {
            settings.set_string('clock-style', styles[row.selected]);
        });

        group.add(row);
        window.add(page);
    }
}
