import * as Dom from '../../shared/dom.ts';
import * as Settings from '../../shared/settings.ts';
import type { FavoriteGif } from '../../shared/types.ts';
import * as Toast from '../overlay/toast.ts';
import * as State from '../state.ts';
import * as Selectors from '../x/selectors.ts';
import * as GifAttachment from './gif-attachment.ts';
import * as GifWindow from './gif-window.ts';
import * as NativeWindow from './native-window.ts';

const STAR_ICON = 'M8 1.8l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6z';
const EMPTY_TEXT = 'No favorite GIFs yet. Point at a GIF and click its star to keep it here.';

let openedSearch: Element | null = null;
let isAttaching = false;

export const isOpen = ({ search }: GifWindow.GifWindow): boolean => openedSearch === search;

export function close(): void {
    openedSearch = null;
}

export function toggle(window: GifWindow.GifWindow): void {
    openedSearch = isOpen(window) ? null : window.search;
}

async function toggleFavorite(gif: FavoriteGif): Promise<void> {
    const isSaved = await State.toggleGif(gif);
    if (!isSaved) Toast.show(`${Settings.MAX_FAVORITE_GIFS} favorite GIFs at most.`);
}

async function choose(gif: FavoriteGif, button: HTMLButtonElement): Promise<void> {
    const window = GifWindow.find();
    if (!window || isAttaching) return;
    isAttaching = true;
    button.ariaBusy = 'true';
    const problem = await GifAttachment.attach(window, gif);
    isAttaching = false;
    button.ariaBusy = null;
    if (problem) Toast.show(problem);
}

function createTile(gif: FavoriteGif): HTMLElement {
    const image = Dom.create('img', { src: GifAttachment.previewUrl(gif), alt: '' });
    const add = Dom.create(
        'button',
        { type: 'button', title: gif.title, ariaLabel: gif.title },
        image
    );
    add.addEventListener('click', () => void choose(gif, add));
    const title = `Remove from favorites: ${gif.title}`;
    const remove = Dom.create(
        'button',
        { type: 'button', className: 'perchoir-gif-remove', title, ariaLabel: title },
        '×'
    );
    remove.addEventListener('click', () => void toggleFavorite(gif));
    return Dom.create('div', { className: 'perchoir-gif-tile' }, add, remove);
}

function createPanel(favorites: FavoriteGif[], key: string): HTMLElement {
    const content = favorites.length
        ? favorites.map(createTile)
        : [Dom.create('p', { textContent: EMPTY_TEXT })];
    const panel = Dom.create(
        'div',
        { className: 'perchoir-favorite-gifs', role: 'group', ariaLabel: 'Favorite GIFs' },
        ...content
    );
    panel.dataset.key = key;
    return panel;
}

function updatePanel(window: GifWindow.GifWindow): void {
    const { search, header, scroller } = window;
    const existing = header.querySelector<HTMLElement>(Selectors.FAVORITE_GIFS);
    if (!isOpen(window)) {
        existing?.remove();
        return;
    }
    const { favoriteGifs } = State.settings;
    const key = JSON.stringify(favoriteGifs);
    const isCurrent = existing?.dataset.key === key;
    const panel = isCurrent ? existing : createPanel(favoriteGifs, key);
    if (!isCurrent) {
        existing?.remove();
        header.append(panel);
    }
    panel.style.height = `${scroller.clientHeight - header.offsetHeight}px`;
    NativeWindow.matchColors(panel, search);
}

function addStar(button: Element): Element {
    const star = Dom.create(
        'span',
        { className: 'perchoir-gif-star', role: 'button' },
        Dom.createIcon(STAR_ICON)
    );
    button.append(star);
    return star;
}

function updateStars({ scroller }: GifWindow.GifWindow): void {
    const favorites = new Set(State.settings.favoriteGifs.map(({ id }) => id));
    for (const image of scroller.querySelectorAll(Selectors.GIF_IMAGE)) {
        const button = image.closest('button');
        const gif = button && GifWindow.readGif(button);
        if (!gif) continue;
        const star = button.querySelector(Selectors.GIF_STAR) ?? addStar(button);
        star.ariaPressed = String(favorites.has(gif.id));
        star.ariaLabel = `Favorite: ${gif.title}`;
    }
}

export function update(window: GifWindow.GifWindow): void {
    if (State.settings.gifStars) {
        updateStars(window);
    } else {
        close();
        window.scroller.querySelectorAll(Selectors.GIF_STAR).forEach(star => star.remove());
    }
    updatePanel(window);
}

function saveInsteadOfAdding(event: Event): void {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest(Selectors.GIF_STAR)?.closest('button');
    if (!button) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const gif = GifWindow.readGif(button);
    if (gif) void toggleFavorite(gif);
}

export function watch(): void {
    window.addEventListener('click', saveInsteadOfAdding, true);
}
