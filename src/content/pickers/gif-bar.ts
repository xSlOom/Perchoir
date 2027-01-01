import * as Dom from '../../shared/dom.ts';
import * as State from '../state.ts';
import * as Selectors from '../x/selectors.ts';
import * as FavoriteGifs from './favorite-gifs.ts';
import * as GifWindow from './gif-window.ts';
import * as NativeWindow from './native-window.ts';

const TRENDING = 'Trending';
const FAVORITES = '★ Favorites';

function createButton(label: string, run: (window: GifWindow.GifWindow) => void) {
    const button = Dom.create('button', { type: 'button', textContent: label });
    button.addEventListener('click', () => {
        const window = GifWindow.find();
        if (window) run(window);
        update();
    });
    return button;
}

function createSearchButton(label: string, query: string): HTMLButtonElement {
    const button = createButton(label, window => {
        FavoriteGifs.close();
        GifWindow.searchFor(window, query);
    });
    button.dataset.query = query.toLowerCase();
    return button;
}

const createSearchButtons = (categories: string[]): HTMLButtonElement[] => [
    createSearchButton(TRENDING, ''),
    ...categories.map(name => createSearchButton(name, name))
];

function createBar(key: string): HTMLElement {
    const { gifs, gifStars, gifCategories } = State.settings;
    const bar = Dom.create(
        'div',
        { className: 'perchoir-gifs', role: 'group', ariaLabel: 'GIF categories' },
        ...(gifStars ? [createButton(FAVORITES, FavoriteGifs.toggle)] : []),
        ...(gifs ? createSearchButtons(gifCategories) : [])
    );
    bar.dataset.key = key;
    return bar;
}

function markActive(bar: Element, window: GifWindow.GifWindow): void {
    const query = window.search.value.trim().toLowerCase();
    const isShowingFavorites = FavoriteGifs.isOpen(window);
    for (const button of bar.querySelectorAll('button')) {
        const isActive =
            button.dataset.query === undefined
                ? isShowingFavorites
                : !isShowingFavorites && button.dataset.query === query;
        button.ariaPressed = String(isActive);
    }
}

function updateBar(window: GifWindow.GifWindow): void {
    const { gifs, gifStars, gifCategories } = State.settings;
    const existing = window.header.querySelector<HTMLElement>(Selectors.GIF_BAR);
    if (!gifs && !gifStars) {
        existing?.remove();
        return;
    }
    const key = JSON.stringify([gifStars, gifs, gifCategories]);
    const isCurrent = existing?.dataset.key === key;
    const bar = isCurrent ? existing : createBar(key);
    if (!isCurrent) {
        existing?.remove();
        window.header.append(bar);
    }
    NativeWindow.matchColors(bar, window.search);
    markActive(bar, window);
}

export function update(): void {
    const window = GifWindow.find();
    if (!window) {
        FavoriteGifs.close();
        return;
    }
    updateBar(window);
    FavoriteGifs.update(window);
}

export function watch(): void {
    document.addEventListener('input', ({ target }) => {
        if (!(target instanceof Element) || !target.matches(Selectors.GIF_SEARCH)) return;
        FavoriteGifs.close();
        update();
    });
    FavoriteGifs.watch();
}
