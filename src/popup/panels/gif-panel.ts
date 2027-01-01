import * as Dom from '../../shared/dom.ts';
import * as Settings from '../../shared/settings.ts';
import type { UserSettings } from '../../shared/types.ts';
import * as Controls from '../controls.ts';
import { byId, inputById, showStatus } from '../popup-dom.ts';
import * as PopupState from '../popup-state.ts';

function createCategory(name: string): HTMLElement {
    const button = Dom.create('button', {
        type: 'button',
        textContent: `${name} ×`,
        ariaLabel: `Remove the category: ${name}`
    });
    button.addEventListener('click', () => {
        const others = PopupState.settings.gifCategories.filter(other => other !== name);
        PopupState.update({ gifCategories: others });
        byId('gif-category').focus();
    });
    return Dom.create('li', {}, button);
}

function addCategory(event: Event): void {
    event.preventDefault();
    const field = inputById('gif-category');
    const name = field.value.trim();
    const { gifCategories } = PopupState.settings;
    if (!name) return;
    if (gifCategories.some(other => other.toLowerCase() === name.toLowerCase())) {
        showStatus('Already in the list');
        return;
    }
    if (gifCategories.length >= Settings.MAX_GIF_CATEGORIES) {
        showStatus(`${Settings.MAX_GIF_CATEGORIES} categories at most`);
        return;
    }
    field.value = '';
    PopupState.update({ gifCategories: [...gifCategories, name] });
}

export function render({ ui, gifs, gifStars, gifCategories, emojis }: UserSettings): void {
    inputById('large-gifs').checked = ui.largeGifs;
    inputById('gif-stars').checked = gifStars;
    inputById('gifs').checked = gifs;
    inputById('emojis').checked = emojis;
    byId('gif-options').hidden = !gifs;
    byId('gif-categories').replaceChildren(...gifCategories.map(createCategory));
    byId('gif-restore').hidden =
        gifCategories.join() === Settings.DEFAULTS.gifCategories.join();
}

export function init(): void {
    Controls.bindCheckbox('large-gifs', largeGifs => PopupState.updateInterface({ largeGifs }));
    Controls.bindCheckbox('gif-stars', gifStars => PopupState.update({ gifStars }));
    Controls.bindCheckbox('gifs', gifs => PopupState.update({ gifs }));
    Controls.bindCheckbox('emojis', emojis => PopupState.update({ emojis }));
    byId('gif-form').addEventListener('submit', addCategory);
    byId('gif-restore').addEventListener('click', () =>
        PopupState.update({ gifCategories: Settings.DEFAULTS.gifCategories })
    );
}
