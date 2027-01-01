import * as Settings from '../shared/settings.ts';
import * as Store from '../shared/store.ts';
import type { InterfaceSettings, UserSettings } from '../shared/types.ts';

const SAVE_DELAY = 150;

interface UpdateOptions {
    delayed?: boolean;
}

type SettingsListener = (settings: UserSettings) => void;

const listeners: SettingsListener[] = [];
let saveTimer: number | null = null;

export let settings: UserSettings = Settings.DEFAULTS;

const notify = () => listeners.forEach(listener => listener(settings));

function cancelPendingWrite(): void {
    if (saveTimer !== null) window.clearTimeout(saveTimer);
    saveTimer = null;
}

function writeNow(): void {
    cancelPendingWrite();
    void Store.writeSettings(settings);
}

export function update(
    changes: Partial<UserSettings>,
    { delayed = false }: UpdateOptions = {}
): void {
    settings = Settings.sanitize({ ...settings, ...changes });
    cancelPendingWrite();
    if (delayed) saveTimer = window.setTimeout(writeNow, SAVE_DELAY);
    else writeNow();
    notify();
}

export function updateInterface(
    changes: Partial<InterfaceSettings>,
    options?: UpdateOptions
): void {
    update({ ui: { ...settings.ui, ...changes } }, options);
}

export function onChange(listener: SettingsListener): void {
    listeners.push(listener);
}

export async function load(): Promise<void> {
    settings = await Store.readSettings();
    Store.onChange(changes => {
        if (!changes.settings || saveTimer !== null) return;
        settings = Settings.sanitize(changes.settings);
        notify();
    });
    window.addEventListener('pagehide', () => {
        if (saveTimer !== null) writeNow();
    });
}
