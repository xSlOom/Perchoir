import * as Dom from '../../shared/dom.ts';
import * as State from '../state.ts';
import * as Selectors from '../x/selectors.ts';
import * as NativeWindow from './native-window.ts';

const TRENDING = { label: 'Trending', query: '' };

const findStickyHeader = (search: HTMLInputElement): HTMLElement | null =>
    NativeWindow.findAncestor(search, style => style.position === 'sticky');

function searchFor(query: string): void {
    const search = document.querySelector<HTMLInputElement>(Selectors.GIF_SEARCH);
    if (!search) return;
    NativeWindow.search(search, query);
    findStickyHeader(search)?.parentElement?.scrollTo({ top: 0 });
}

function createButton({ label, query }: typeof TRENDING): HTMLButtonElement {
    const button = Dom.create('button', { type: 'button', textContent: label, value: query });
    button.addEventListener('click', () => searchFor(query));
    return button;
}

function createBar(categories: string[]): HTMLElement {
    const buttons = categories.map(name => createButton({ label: name, query: name }));
    return Dom.create(
        'div',
        { className: 'perchoir-gifs', role: 'group', ariaLabel: 'GIF categories' },
        createButton(TRENDING),
        ...buttons
    );
}

const categoriesIn = (bar: Element): string[] =>
    [...bar.querySelectorAll('button')].slice(1).map(button => button.value);

function markActive(bar: Element, search: HTMLInputElement): void {
    const query = search.value.trim().toLowerCase();
    for (const button of bar.querySelectorAll('button')) {
        button.ariaPressed = String(button.value.toLowerCase() === query);
    }
}

export function update(): void {
    const search = document.querySelector<HTMLInputElement>(Selectors.GIF_SEARCH);
    const header = search && findStickyHeader(search);
    if (!header) return;
    const { gifs, gifCategories } = State.settings;
    const existing = header.querySelector<HTMLElement>(Selectors.GIF_CATEGORIES);
    if (!gifs || !gifCategories.length) {
        existing?.remove();
        return;
    }
    const isCurrent = existing && categoriesIn(existing).join() === gifCategories.join();
    const bar = isCurrent ? existing : createBar(gifCategories);
    if (!isCurrent) {
        existing?.remove();
        header.append(bar);
    }
    NativeWindow.matchColors(bar, search);
    markActive(bar, search);
}

export function watch(): void {
    document.addEventListener('input', ({ target }) => {
        if (target instanceof Element && target.matches(Selectors.GIF_SEARCH)) update();
    });
}
