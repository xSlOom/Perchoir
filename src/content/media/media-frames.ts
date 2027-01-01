import * as Selectors from '../x/selectors.ts';
import * as MediaFinder from './media-finder.ts';
import type { MediaElement } from './media-finder.ts';

const OTHER_POST_PARTS = [
    Selectors.POST_TEXT,
    Selectors.AUTHOR_ROW,
    Selectors.POST_AVATAR,
    Selectors.LEGACY_ACTIONS,
    Selectors.MODERN_ACTIONS
].join(',');

const containsOnlyMedia = (element: Element): boolean =>
    !element.matches(OTHER_POST_PARTS) && !element.querySelector(OTHER_POST_PARTS);

function findFrame(media: MediaElement): HTMLElement | null {
    let frame: HTMLElement | null = null;
    let parent = media.parentElement;
    while (parent && parent.tagName !== 'ARTICLE' && containsOnlyMedia(parent)) {
        frame = parent;
        parent = parent.parentElement;
    }
    return frame;
}

function markFrame(frame: HTMLElement, key: string): void {
    if (frame.dataset.perchoirMedia === key) return;
    const { width, height } = frame.getBoundingClientRect();
    if (!width || !height) return;
    frame.style.setProperty('--perchoir-media-ratio', (width / height).toFixed(3));
    frame.dataset.perchoirMedia = key;
}

export function update(): void {
    const keysByFrame = new Map<HTMLElement, string[]>();
    for (const media of document.querySelectorAll<MediaElement>('article img,article video')) {
        const description = MediaFinder.describe(media);
        const frame = description && findFrame(media);
        if (!frame) continue;
        const key = description.key ?? 'video';
        keysByFrame.set(frame, [...(keysByFrame.get(frame) ?? []), key]);
    }
    for (const [frame, keys] of keysByFrame) markFrame(frame, keys.join(' '));
}
