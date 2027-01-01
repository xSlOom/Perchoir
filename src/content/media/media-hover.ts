import type { DownloadAction } from '../overlay/download-bar.ts';
import type { Media, MediaKind } from './media-addresses.ts';
import * as MediaDownloads from './media-downloads.ts';
import * as MediaFinder from './media-finder.ts';
import * as DownloadBar from '../overlay/download-bar.ts';
import * as Overlay from '../overlay/overlay.ts';
import * as State from '../state.ts';
import * as Selectors from '../x/selectors.ts';

const TITLES: Record<MediaKind, string> = {
    image: 'Download image',
    gif: 'Download GIF',
    video: 'Download video'
};
let hoveredElement: Element | null = null;

function hide() {
    if (!hoveredElement) return;
    hoveredElement = null;
    DownloadBar.hide();
}

function createActions(element: Element, media: Media): DownloadAction[] {
    const baseName = MediaFinder.fileNameFor(element);
    const post = element.closest(Selectors.POST);
    const allMedia = post ? MediaFinder.findInPost(post) : [];
    const downloadOne = {
        text: '',
        title: TITLES[media.kind],
        run: () => MediaDownloads.download([media], baseName)
    };
    const downloadAll = {
        text: `All (${allMedia.length})`,
        title: 'Download all media in this post',
        run: () => MediaDownloads.download(allMedia, baseName)
    };
    return allMedia.length > 1 ? [downloadOne, downloadAll] : [downloadOne];
}

function handlePointer(event: PointerEvent): void {
    if (!State.settings.media || Overlay.contains(event.target)) return;
    const found = MediaFinder.findAt(event.clientX, event.clientY);
    if (!found) {
        hide();
        return;
    }
    if (found.element === hoveredElement) return;
    hoveredElement = found.element;
    DownloadBar.show(
        found.element.getBoundingClientRect(),
        createActions(found.element, found.media)
    );
}

export function watch() {
    window.addEventListener('pointerover', handlePointer, true);
    window.addEventListener('scroll', hide, true);
    document.documentElement.addEventListener('pointerleave', hide);
}
