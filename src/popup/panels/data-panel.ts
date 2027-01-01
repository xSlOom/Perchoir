import type { StoredRecord, UserSettings } from '../../shared/types.ts';
import { byId, inputById, showStatus } from '../popup-dom.ts';
import * as PopupState from '../popup-state.ts';
import * as Dom from '../../shared/dom.ts';
import * as Handles from '../../shared/handles.ts';
import * as Notes from '../../shared/notes.ts';
import * as Settings from '../../shared/settings.ts';
import * as Store from '../../shared/store.ts';
import * as Values from '../../shared/values.ts';

const FORMAT_VERSION = 1;
const MAX_FILE_SIZE = 3_000_000;
function saveFile(name: string, content: string): void {
    const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
    Dom.create('a', { href: url, download: name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
}

async function exportData() {
    const notes = Store.notesIn(await Store.readAll());
    const data = { perchoir: FORMAT_VERSION, settings: PopupState.settings, notes };
    saveFile('perchoir.json', JSON.stringify(data, null, 2));
}

function parseImport(text: string): { settings: UserSettings; notes: StoredRecord } {
    const data = Values.asObject(JSON.parse(text));
    if (data.perchoir !== FORMAT_VERSION || !Values.isObject(data.settings)) {
        throw new Error('Unknown format');
    }
    const notes = Object.entries(Values.asObject(data.notes))
        .map(([handle, note]) => ({
            handle: Handles.normalize(handle),
            note: Notes.sanitize(note)
        }))
        .flatMap(({ handle, note }) => (handle && note ? [[Store.noteKey(handle), note]] : []));
    return { settings: Settings.sanitize(data.settings), notes: Object.fromEntries(notes) };
}

async function importFile(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    if (!file) return;
    try {
        if (file.size > MAX_FILE_SIZE) throw new Error('File too large');
        const { settings, notes } = parseImport(await file.text());
        await Store.write(notes);
        PopupState.update(settings);
        showStatus('Import complete');
    } catch {
        showStatus('Invalid Perchoir file');
    } finally {
        input.value = '';
    }
}

function resetSettings() {
    PopupState.update(Settings.DEFAULTS);
    showStatus('Settings restored');
}

export function init(): void {
    byId('export').addEventListener('click', exportData);
    byId('import').addEventListener('click', () => byId('file').click());
    const file = inputById('file');
    file.addEventListener('change', () => importFile(file));
    byId('reset').addEventListener('click', resetSettings);
}
