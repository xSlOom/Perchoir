import * as Countries from '../../shared/countries.ts';
import * as Dom from '../../shared/dom.ts';
import * as Store from '../../shared/store.ts';
import type { UserSettings } from '../../shared/types.ts';
import * as Values from '../../shared/values.ts';
import * as Controls from '../controls.ts';
import {
    byId,
    inputById,
    setValueUnlessFocused,
    showStatus,
    splitLines,
    textAreaById
} from '../popup-dom.ts';
import * as PopupState from '../popup-state.ts';

let knownRegions: string[] = [];
const toggleRenderers: ((ui: UserSettings['ui']) => void)[] = [];

function createHiddenPlace(key: string): HTMLElement {
    const name = Countries.placeName(key);
    const button = Dom.create('button', {
        type: 'button',
        textContent: `${name} ×`,
        ariaLabel: `Stop hiding: ${name}`
    });
    button.addEventListener('click', () => {
        const places = PopupState.settings.places.filter(other => other !== key);
        PopupState.update({ places });
        byId('place').focus();
    });
    return Dom.create('li', {}, button);
}

function findPlaceKey(text: string): string | undefined {
    const isSameRegion = (region: string) => region.toLowerCase() === text.toLowerCase();
    return Countries.codeOf(text) ?? knownRegions.find(isSameRegion);
}

function addPlace(event: Event): void {
    event.preventDefault();
    const field = inputById('place');
    const text = field.value.trim();
    if (!text) return;
    const key = findPlaceKey(text);
    if (!key) {
        showStatus('Country not recognized');
        return;
    }
    field.value = '';
    PopupState.update({ places: [...PopupState.settings.places, key] });
}

async function renderSuggestions(): Promise<void> {
    const countries = Object.values(Store.countriesIn(await Store.readAll()));
    const places = countries.map(country =>
        Values.trimmedText(Values.asObject(country).place, 80)
    );
    knownRegions = [...new Set(places)].filter(place => place && !Countries.codeOf(place));
    const suggestions = [...Countries.listNames(), ...knownRegions];
    byId('place-list').replaceChildren(
        ...suggestions.map(value => Dom.create('option', { value }))
    );
}

export function render({ ui, words, places, allow }: UserSettings): void {
    toggleRenderers.forEach(renderToggles => renderToggles(ui));
    setValueUnlessFocused(textAreaById('words'), words.join('\n'));
    setValueUnlessFocused(textAreaById('allow'), allow.map(handle => `@${handle}`).join('\n'));
    byId('places').replaceChildren(...places.map(createHiddenPlace));
}

export function init(): void {
    toggleRenderers.push(
        Controls.addToggles('filter-options', {
            ads: 'Ads',
            hideReposts: 'Reposts',
            hideQuotes: 'Quotes',
            hideTextless: 'Media without text',
            hideVerifiedReplies: 'Verified replies'
        }),
        Controls.addToggles('silent-option', { silentFilters: 'Hide without leaving a bar' })
    );
    const words = textAreaById('words');
    words.addEventListener('input', () => {
        PopupState.update({ words: splitLines(words.value) }, { delayed: true });
    });
    const allow = textAreaById('allow');
    allow.addEventListener('input', () => {
        PopupState.update({ allow: splitLines(allow.value) }, { delayed: true });
    });
    byId('place-form').addEventListener('submit', addPlace);
    Store.onChange(renderSuggestions);
    void renderSuggestions();
}
