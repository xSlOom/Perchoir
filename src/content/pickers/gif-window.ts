import type { FavoriteGif } from '../../shared/types.ts';
import * as Selectors from '../x/selectors.ts';
import * as NativeWindow from './native-window.ts';

export interface GifWindow {
    search: HTMLInputElement;
    header: HTMLElement;
    scroller: HTMLElement;
}

const GIF_ID = /giphy\.com\/media\/(?:v1\.[^/]+\/)?(\w+)\//;

export function find(): GifWindow | null {
    const search = document.querySelector<HTMLInputElement>(Selectors.GIF_SEARCH);
    const header =
        search && NativeWindow.findAncestor(search, style => style.position === 'sticky');
    const scroller = header?.parentElement;
    return search && header && scroller ? { search, header, scroller } : null;
}

export function searchFor({ search, scroller }: GifWindow, query: string): void {
    NativeWindow.search(search, query);
    scroller.scrollTo({ top: 0 });
}

export const close = ({ header }: GifWindow): void =>
    header.querySelector<HTMLElement>(Selectors.GIF_WINDOW_CLOSE)?.click();

export function readGif(button: Element): FavoriteGif | null {
    const id = GIF_ID.exec(button.querySelector('img')?.src ?? '')?.[1];
    const title = button.querySelector(Selectors.GIF_IMAGE)?.getAttribute('aria-label');
    return id ? { id, title: title || 'GIF' } : null;
}
