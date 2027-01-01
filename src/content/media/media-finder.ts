import * as Values from '../../shared/values.ts';
import type { Media } from './media-addresses.ts';
import * as MediaAddresses from './media-addresses.ts';
import * as Selectors from '../x/selectors.ts';

export type MediaElement = HTMLImageElement | HTMLVideoElement;

const MIN_WIDTH = 100;
const MIN_HEIGHT = 80;
const MAX_PARENTS_FOR_THUMBNAIL = 5;
const STATUS_PATH = /\/(\w{1,15})\/status\/(\d+)/;
const STATUS_LINK = 'a[href*="/status/"]';
const UNKNOWN_VIDEO: Media = { kind: 'video', key: null, extension: 'mp4' };
const { parseImage, parseVideo } = MediaAddresses;

function findThumbnailNear(video: HTMLVideoElement): Media | null {
    let container: Element | null = video.parentElement;
    for (let level = 0; level < MAX_PARENTS_FOR_THUMBNAIL; level++) {
        if (!container || container.tagName === 'ARTICLE') return null;
        const thumbnails = [...container.querySelectorAll('img')].map(img =>
            parseVideo(img.src)
        );
        const thumbnail = thumbnails.find(Boolean);
        if (thumbnail) return thumbnail;
        container = container.parentElement;
    }
    return null;
}

function describeVideo(video: HTMLVideoElement): Media {
    const source = video.querySelector('source')?.src;
    return (
        parseVideo(video.poster) ??
        parseVideo(video.currentSrc || video.src) ??
        parseVideo(source) ??
        findThumbnailNear(video) ??
        UNKNOWN_VIDEO
    );
}

export function describe(element: MediaElement): Media | null {
    if (element instanceof HTMLVideoElement) return describeVideo(element);
    return parseImage(element.currentSrc || element.src) ?? parseVideo(element.src);
}

const isMediaElement = (element: Element): element is MediaElement =>
    element instanceof HTMLImageElement || element instanceof HTMLVideoElement;

function isLargeEnough(element: Element): boolean {
    const { width, height } = element.getBoundingClientRect();
    return width >= MIN_WIDTH && height >= MIN_HEIGHT;
}

export function findAt(x: number, y: number): { element: MediaElement; media: Media } | null {
    const stack = document.elementsFromPoint(x, y);
    const openDialog = stack[0]?.closest(Selectors.DIALOG);
    const elements = stack
        .filter(element => !openDialog || openDialog.contains(element))
        .filter(isMediaElement)
        .filter(isLargeEnough);
    for (const element of elements) {
        const media = describe(element);
        if (media) return { element, media };
    }
    return null;
}

export function findInPost(post: Element): Media[] {
    const known = [...post.querySelectorAll<MediaElement>('img,video')]
        .map(describe)
        .filter(Values.isPresent)
        .filter(({ key }) => key !== null);
    return [...new Map(known.map(media => [media.key, media])).values()];
}

export function fileNameFor(element: Element): string {
    const path =
        element.closest(STATUS_LINK)?.getAttribute('href') ??
        element.closest(Selectors.POST)?.querySelector(STATUS_LINK)?.getAttribute('href') ??
        element.closest<HTMLElement>('[data-href*="/status/"]')?.dataset.href ??
        location.pathname;
    const [, handle, postId] = STATUS_PATH.exec(path) ?? [];
    return handle ? `${handle}-${postId}` : 'x-media';
}
