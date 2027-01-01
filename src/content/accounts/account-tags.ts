import type { Country, Note } from '../../shared/types.ts';
import * as Values from '../../shared/values.ts';
import type { AccountRow } from '../x/x-page.ts';
import * as CountryLookup from './country-lookup.ts';
import * as NoteEditor from '../overlay/note-editor.ts';
import * as State from '../state.ts';
import * as Selectors from '../x/selectors.ts';
import * as XPage from '../x/x-page.ts';
import * as Countries from '../../shared/countries.ts';
import * as Dom from '../../shared/dom.ts';

interface ButtonOptions {
    className: string;
    title: string;
    content: (Node | string)[];
    run: (button: HTMLButtonElement) => void;
}

const FLAG_ICON = 'M3 14V2.5M3 3h9l-2 3 2 3H3';
const PENCIL_ICON = 'M3 13l.7-3L10.5 3.2l2.3 2.3L6 12.3z';
const EVENTS_HIDDEN_FROM_X = ['pointerdown', 'mousedown', 'keydown', 'auxclick'];

function createButton({ className, title, content, run }: ButtonOptions): HTMLButtonElement {
    const button = Dom.create(
        'button',
        { type: 'button', className, title, ariaLabel: title },
        ...content
    );
    button.addEventListener('click', event => {
        event.preventDefault();
        event.stopPropagation();
        if (event.isTrusted) run(button);
    });
    for (const type of EVENTS_HIDDEN_FROM_X) {
        button.addEventListener(type, event => event.stopPropagation());
    }
    return button;
}

function createFlag(code: string | null): HTMLImageElement {
    const flag = Dom.create('img', {
        alt: code ?? '',
        src: code ? Countries.flagUrl(code) : Countries.GLOBE_URL
    });
    flag.addEventListener('error', () => flag.replaceWith(code ?? ''));
    return flag;
}

function countryContent(country: Country | undefined): (Node | string)[] {
    if (!country) return [Dom.createIcon(FLAG_ICON)];
    if (!country.place) return ['–'];
    const code = Countries.codeOf(country.place);
    return [
        createFlag(code),
        ...(code ? [] : [country.place]),
        ...(country.accurate ? [] : ['⚠'])
    ];
}

function createCountryButton(handle: string): HTMLButtonElement {
    const country = State.countryOf(handle);
    const button = createButton({
        className: 'perchoir-country',
        title: country
            ? CountryLookup.describe(handle, country)
            : `Show the country of @${handle}`,
        content: countryContent(country),
        run: () => CountryLookup.showOrRequest(handle)
    });
    if (country) button.dataset.known = '';
    button.ariaBusy = String(CountryLookup.isInProgress(handle));
    return button;
}

function createLabelButton(handle: string, note: Note): HTMLButtonElement {
    const button = createButton({
        className: 'perchoir-label',
        title: note.text ? `Note: ${note.text}` : `Edit the note on @${handle}`,
        content: [Dom.create('span', { textContent: note.label || 'Note' })],
        run: anchor => NoteEditor.open(handle, anchor)
    });
    button.style.setProperty('--label-color', note.color);
    return button;
}

function createEditButton(handle: string): HTMLButtonElement {
    return createButton({
        className: 'perchoir-edit',
        title: `Add a note on @${handle}`,
        content: [Dom.createIcon(PENCIL_ICON)],
        run: anchor => NoteEditor.open(handle, anchor)
    });
}

function createButtons(handle: string): HTMLButtonElement[] {
    const { country, notes } = State.settings;
    const note = State.noteOf(handle);
    return [
        notes && note && createLabelButton(handle, note),
        country && createCountryButton(handle),
        notes && !note && createEditButton(handle)
    ].filter(Values.isPresent);
}

function replaceKeepingFocus(tag: HTMLElement, buttons: HTMLButtonElement[]): void {
    const { activeElement } = document;
    const focusedClass = tag.contains(activeElement) ? activeElement?.className : null;
    tag.replaceChildren(...buttons);
    if (!focusedClass) return;
    const sameButton = buttons.find(button => button.className === focusedClass);
    (sameButton ?? buttons[0])?.focus({ preventScroll: true });
}

function findOrCreateTag(row: Element): HTMLElement {
    const existing = row.querySelector<HTMLElement>(`:scope > ${Selectors.ACCOUNT_TAG}`);
    if (existing) return existing;
    const tag = Dom.create('span', { className: 'perchoir-tag' });
    row.append(tag);
    return tag;
}

function alignWithHandle(row: HTMLElement): void {
    if (!getComputedStyle(row).flexDirection.startsWith('column')) {
        delete row.dataset.perchoirStacked;
        return;
    }
    row.dataset.perchoirStacked = '';
    row.style.setProperty('--perchoir-handle-line', String(XPage.handleLineOf(row)));
}

function updateTag({ row, handle }: AccountRow): HTMLElement {
    const tag = findOrCreateTag(row);
    const revision = String(State.revision);
    if (tag.dataset.handle === handle && tag.dataset.revision === revision) return tag;
    if (row instanceof HTMLElement) alignWithHandle(row);
    replaceKeepingFocus(tag, createButtons(handle));
    tag.dataset.handle = handle;
    tag.dataset.revision = revision;
    return tag;
}

export function update() {
    const activeTags = new Set<Element>(XPage.accountRows().map(updateTag));
    for (const tag of document.querySelectorAll(Selectors.ACCOUNT_TAG)) {
        if (!activeTags.has(tag)) tag.remove();
    }
}
