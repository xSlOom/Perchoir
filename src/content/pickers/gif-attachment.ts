import type { FavoriteGif } from '../../shared/types.ts';
import * as Selectors from '../x/selectors.ts';
import * as GifWindow from './gif-window.ts';
import * as NativeWindow from './native-window.ts';

const BASE_URL = 'https://i.giphy.com/media/';
const FILES_BY_QUALITY = ['giphy.gif', '200.gif'];
const MAX_SIZE = 15 * 1024 * 1024;
const MAX_WAIT = 10000;
const GIF_TYPE = 'image/gif';

export const previewUrl = ({ id }: FavoriteGif): string => `${BASE_URL}${id}/200_d.gif`;

async function download({ id }: FavoriteGif): Promise<File | null> {
    for (const name of FILES_BY_QUALITY) {
        const response = await fetch(`${BASE_URL}${id}/${name}`);
        if (!response.ok) continue;
        const content = await response.blob();
        if (content.type === GIF_TYPE && content.size <= MAX_SIZE) {
            return new File([content], `${id}.gif`, { type: GIF_TYPE });
        }
    }
    return null;
}

const findFileInput = (): HTMLInputElement | null =>
    [...document.querySelectorAll<HTMLInputElement>(Selectors.POST_FILE_INPUT)].at(-1) ?? null;

export async function attach(
    window: GifWindow.GifWindow,
    gif: FavoriteGif
): Promise<string | null> {
    const file = await download(gif).catch(() => null);
    if (!window.search.isConnected) return null;
    if (!file) return 'This GIF could not be downloaded from GIPHY.';
    GifWindow.close(window);
    const isClosed = await NativeWindow.waitFor(() => !window.search.isConnected, MAX_WAIT);
    if (!isClosed) return 'X did not close its GIF window. Close it and try again.';
    const input = await NativeWindow.waitFor(findFileInput, MAX_WAIT);
    if (!input) return 'The post you are writing was not found. Try again from a new post.';
    const transfer = new DataTransfer();
    transfer.items.add(file);
    input.files = transfer.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    return null;
}
