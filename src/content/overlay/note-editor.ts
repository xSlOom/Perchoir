import type { Note } from '../../shared/types.ts';
import * as Overlay from './overlay.ts';
import * as State from '../state.ts';
import * as Dom from '../../shared/dom.ts';
import * as Notes from '../../shared/notes.ts';

type SaveNote = (note: Note | null) => void;

const SCREEN_MARGIN = 8;
const ANCHOR_GAP = 6;
let current: { form: HTMLFormElement; anchor: HTMLElement } | null = null;

function close() {
    if (!current) return;
    const { form, anchor } = current;
    current = null;
    form.remove();
    if (anchor.isConnected) anchor.focus({ preventScroll: true });
}

function createColorPicker(selectedColor: string): HTMLElement {
    const picker = Dom.create('div', {
        className: 'colors',
        role: 'radiogroup',
        ariaLabel: 'Label color'
    });
    Notes.COLORS.forEach((color, index) => {
        const choice = Dom.create('input', {
            type: 'radio',
            name: 'color',
            value: color,
            checked: color === selectedColor,
            ariaLabel: `Color ${index + 1}`
        });
        choice.style.setProperty('--label-color', color);
        picker.append(choice);
    });
    return picker;
}

function createButtons(note: Note | undefined, save: SaveNote): HTMLElement {
    const buttons = [
        Dom.create('button', {
            type: 'submit',
            className: 'primary',
            textContent: 'Save'
        }),
        Dom.create('button', { type: 'button', textContent: 'Cancel', onclick: close })
    ];
    if (note) {
        const onclick = () => {
            save(null);
            close();
        };
        buttons.push(
            Dom.create('button', {
                type: 'button',
                className: 'delete',
                textContent: 'Delete',
                onclick
            })
        );
    }
    return Dom.create('div', { className: 'buttons' }, ...buttons);
}

function createForm(handle: string, note: Note | undefined, save: SaveNote): HTMLFormElement {
    const form = Dom.create(
        'form',
        { className: 'note-editor' },
        Dom.create('h2', { textContent: `Note on @${handle}` }),
        Dom.create('label', {
            htmlFor: 'label',
            textContent: 'Label shown next to the handle'
        }),
        Dom.create('input', {
            type: 'text',
            id: 'label',
            name: 'label',
            maxLength: Notes.MAX_LABEL_LENGTH,
            value: note?.label ?? '',
            placeholder: 'e.g. journalist'
        }),
        createColorPicker(note?.color ?? Notes.DEFAULT_COLOR),
        Dom.create('label', { htmlFor: 'text', textContent: 'Private note' }),
        Dom.create('textarea', {
            id: 'text',
            name: 'text',
            maxLength: Notes.MAX_TEXT_LENGTH,
            value: note?.text ?? ''
        }),
        createButtons(note, save)
    );
    form.addEventListener('submit', event => {
        event.preventDefault();
        save(Notes.sanitize(Object.fromEntries(new FormData(form))));
        close();
    });
    return form;
}

function placeNear(form: HTMLElement, anchor: HTMLElement): void {
    const target = anchor.getBoundingClientRect();
    const { width, height } = form.getBoundingClientRect();
    const fitsBelow = target.bottom + ANCHOR_GAP + height <= innerHeight;
    const left = Math.min(target.left, innerWidth - width - SCREEN_MARGIN);
    const top = fitsBelow ? target.bottom + ANCHOR_GAP : target.top - height - ANCHOR_GAP;
    form.style.left = `${Math.max(SCREEN_MARGIN, left)}px`;
    form.style.top = `${Math.max(SCREEN_MARGIN, top)}px`;
}

export function open(handle: string, anchor: HTMLElement): void {
    close();
    const form = createForm(handle, State.noteOf(handle), note => State.saveNote(handle, note));
    current = { form, anchor };
    Overlay.show(form);
    placeNear(form, anchor);
    form.querySelector('input')?.focus();
}

Overlay.onEscape(close);
window.addEventListener(
    'pointerdown',
    event => {
        if (!Overlay.contains(event.target)) close();
    },
    true
);
