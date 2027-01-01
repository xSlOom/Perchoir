import type { FavoriteEmoji } from '../../shared/types.ts';
import * as Selectors from '../x/selectors.ts';
import * as NativeWindow from './native-window.ts';

export interface EmojiWindow {
    root: HTMLElement;
    list: HTMLElement;
    search: HTMLInputElement;
}

const IMAGE_CODE = /\/emoji\/v2\/svg\/([0-9a-f-]+)\.svg$/;
const HOVER_EVENTS = ['pointerover', 'mouseover', 'pointermove', 'mousemove'];
const CHECK_INTERVAL = 50;
const MAX_CHECKS = 40;

export function find(): EmojiWindow | null {
    const list = document.querySelector<HTMLElement>(Selectors.EMOJI_LIST);
    const root = list?.parentElement;
    const search = root?.querySelector('input');
    return list && root && search ? { root, list, search } : null;
}

async function waitFor<T>(read: () => T | null): Promise<T | null> {
    for (let check = 0; check < MAX_CHECKS; check++) {
        const value = read();
        if (value) return value;
        await new Promise(resolve => setTimeout(resolve, CHECK_INTERVAL));
    }
    return null;
}

const findOption = ({ list }: EmojiWindow, name: string): HTMLElement | null =>
    list.querySelector(`${Selectors.EMOJI_OPTION}[aria-label="${CSS.escape(name)}"]`);

export async function insert(window: EmojiWindow, name: string): Promise<boolean> {
    const visibleOption = findOption(window, name);
    if (visibleOption) {
        visibleOption.click();
        return true;
    }
    const previousSearch = window.search.value;
    NativeWindow.search(window.search, name);
    const option = await waitFor(() => findOption(window, name));
    option?.click();
    NativeWindow.search(window.search, previousSearch);
    return option !== null;
}

function readPreviewedCode({ root }: EmojiWindow, name: string): string | null {
    const preview = root.lastElementChild?.querySelector('button[aria-label]');
    if (preview?.getAttribute('aria-label') !== name) return null;
    const address = preview.querySelector('img')?.src ?? '';
    return IMAGE_CODE.exec(address)?.[1] ?? null;
}

export async function identify(
    window: EmojiWindow,
    option: Element
): Promise<FavoriteEmoji | null> {
    const name = option.getAttribute('aria-label') ?? '';
    if (!readPreviewedCode(window, name)) {
        for (const type of HOVER_EVENTS) {
            option.dispatchEvent(new MouseEvent(type, { bubbles: true }));
        }
    }
    const code = await waitFor(() => readPreviewedCode(window, name));
    return code ? { name, code } : null;
}
