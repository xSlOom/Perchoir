import * as Dom from '../../shared/dom.ts';
import * as Notes from '../../shared/notes.ts';
import * as Store from '../../shared/store.ts';
import type { Note, StoredRecord, UserSettings } from '../../shared/types.ts';
import * as Controls from '../controls.ts';
import { byId, inputById, showStatus } from '../popup-dom.ts';
import * as PopupState from '../popup-state.ts';

let renderToggles: (ui: UserSettings['ui']) => void = () => {};

function createNoteItem([handle, { label, text }]: [string, Note]): HTMLElement {
    const summary = [label, text].filter(Boolean).join(' · ');
    const button = Dom.create('button', {
        type: 'button',
        textContent: 'Delete',
        ariaLabel: `Delete the note on @${handle}`
    });
    button.addEventListener('click', () => Store.remove(Store.noteKey(handle)));
    const description = Dom.create(
        'p',
        { title: text },
        `@${handle} `,
        Dom.create('span', { textContent: summary })
    );
    return Dom.create('li', {}, description, button);
}

function createEmptyNoteItem(): HTMLElement {
    return Dom.create('li', {
        className: 'empty',
        textContent: 'No notes. Hover over a post and click the pencil.'
    });
}

function describeCountryCount(count: number): string {
    if (count === 0) return 'No saved countries';
    return count === 1 ? '1 saved account country' : `${count} saved account countries`;
}

function renderNotes(rawNotes: StoredRecord): void {
    const notes = Object.entries(rawNotes)
        .map(([handle, note]) => [handle, Notes.sanitize(note)] as const)
        .filter((entry): entry is [string, Note] => entry[1] !== null)
        .sort(([first], [second]) => first.localeCompare(second));
    const items = notes.length ? notes.map(createNoteItem) : [createEmptyNoteItem()];
    byId('note-list').replaceChildren(...items);
}

async function renderStoredAccounts(): Promise<void> {
    const stored = await Store.readAll();
    const countryCount = Object.keys(Store.countriesIn(stored)).length;
    byId('known').textContent = describeCountryCount(countryCount);
    byId('clear').hidden = countryCount === 0;
    renderNotes(Store.notesIn(stored));
}

async function forgetCountries(): Promise<void> {
    const handles = Object.keys(Store.countriesIn(await Store.readAll()));
    await Store.remove(handles.map(Store.countryKey));
    showStatus('Countries cleared');
}

export function render({ ui, country, autoCountry, notes }: UserSettings): void {
    inputById('country').checked = country;
    const automatic = inputById('auto-country');
    automatic.checked = autoCountry;
    automatic.disabled = !country;
    byId('auto-country-hint').hidden = !autoCountry;
    inputById('notes').checked = notes;
    renderToggles(ui);
}

export function init(): void {
    renderToggles = Controls.addToggles('profile-options', { cleanProfile: 'Clean profiles' });
    Controls.bindCheckbox('country', country => PopupState.update({ country }));
    Controls.bindCheckbox('auto-country', autoCountry => PopupState.update({ autoCountry }));
    Controls.bindCheckbox('notes', notes => PopupState.update({ notes }));
    byId('clear').addEventListener('click', forgetCountries);
    Store.onChange(renderStoredAccounts);
    void renderStoredAccounts();
}
