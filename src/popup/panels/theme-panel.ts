import type {
    ColorName,
    FontName,
    Theme,
    ThemeColors,
    UserSettings
} from '../../shared/types.ts';
import { byId, selectById, setValueUnlessFocused, textAreaById } from '../popup-dom.ts';
import * as PopupState from '../popup-state.ts';
import * as Colors from '../../shared/colors.ts';
import * as Dom from '../../shared/dom.ts';
import * as Themes from '../../shared/themes.ts';

type PreviewColors = Omit<ThemeColors, 'surface'>;

const COLOR_LABELS: Record<ColorName, string> = {
    bg: 'Background',
    surface: 'Boxes',
    border: 'Borders',
    text: 'Text',
    muted: 'Muted text',
    accent: 'Accent'
};
const X_LIGHT: PreviewColors = {
    bg: '#ffffff',
    border: '#cfd9de',
    text: '#0f1419',
    muted: '#536471',
    accent: '#1d9bf0'
};
const X_DARK: PreviewColors = {
    bg: '#000000',
    border: '#2f3336',
    text: '#e7e9ea',
    muted: '#71767b',
    accent: '#1d9bf0'
};
const MIN_TEXT_CONTRAST = 4.5;
const MIN_MUTED_CONTRAST = 3;
function previewColors(id: string, settings: UserSettings): PreviewColors {
    if (id === Themes.CUSTOM) return settings.custom;
    const { colors } = Themes.ALL[id] ?? {};
    if (colors) return colors;
    return matchMedia('(prefers-color-scheme: dark)').matches ? X_DARK : X_LIGHT;
}

function createThemeChoice([id, { name }]: [string, Theme]): HTMLElement {
    const input = Dom.create('input', { type: 'radio', name: 'theme', value: id });
    input.addEventListener('change', () => {
        if (id === Themes.CUSTOM) byId('custom', HTMLDetailsElement).open = true;
        PopupState.update({ theme: id });
    });
    const preview = Dom.create(
        'div',
        {},
        Dom.create('b', { textContent: name }),
        Dom.create('i'),
        Dom.create('i')
    );
    return Dom.create('label', { className: 'theme' }, input, preview);
}

function createColorField(name: ColorName): HTMLElement {
    const input = Dom.create('input', { type: 'color', name });
    input.addEventListener('input', () => {
        const custom = { ...PopupState.settings.custom, [name]: input.value };
        PopupState.update({ custom, theme: Themes.CUSTOM }, { delayed: true });
    });
    return Dom.create('label', {}, COLOR_LABELS[name], input);
}

function renderPopupColors(settings: UserSettings): void {
    const colors = Themes.colorsForOwnInterface(settings);
    const { style } = document.documentElement;
    for (const name of Themes.COLOR_NAMES) style.setProperty(`--${name}`, colors[name]);
    style.colorScheme = Themes.schemeOf(colors);
}

function renderThemeChoices(settings: UserSettings): void {
    for (const input of byId('themes').querySelectorAll('input')) {
        input.checked = input.value === settings.theme;
        const colors = Object.entries(previewColors(input.value, settings));
        for (const [name, color] of colors) {
            input.parentElement?.style.setProperty(`--preview-${name}`, color);
        }
    }
}

function renderHints(settings: UserSettings): void {
    const colors = Themes.activeColors(settings);
    byId('mode-hint').hidden = !colors;
    if (colors) {
        const mode = Themes.schemeOf(colors) === 'light' ? 'light' : 'dark';
        byId('mode-hint').textContent = `Looks best with X set to ${mode} mode.`;
    }
    const { text, muted, bg } = settings.custom;
    byId('contrast').hidden =
        Colors.contrast(text, bg) >= MIN_TEXT_CONTRAST &&
        Colors.contrast(muted, bg) >= MIN_MUTED_CONTRAST;
}

export function render(settings: UserSettings): void {
    renderPopupColors(settings);
    renderThemeChoices(settings);
    renderHints(settings);
    for (const name of Themes.COLOR_NAMES) {
        const input = byId('colors').querySelector<HTMLInputElement>(`[name="${name}"]`);
        if (input) setValueUnlessFocused(input, settings.custom[name]);
    }
    selectById('font').value = settings.font;
    setValueUnlessFocused(textAreaById('css'), settings.css);
}

export function init(): void {
    byId('themes').append(...Object.entries(Themes.ALL).map(createThemeChoice));
    byId('colors').append(...Themes.COLOR_NAMES.map(createColorField));
    const font = selectById('font');
    font.addEventListener('change', () => {
        PopupState.update({ font: font.value as FontName });
    });
    const css = textAreaById('css');
    css.addEventListener('input', () => {
        PopupState.update({ css: css.value }, { delayed: true });
    });
}
