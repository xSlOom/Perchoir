const VIDEO_URL =
    /https:\/\/video\.twimg\.com\/(?:ext_tw_video|amplify_video)\/(\d+)\/[\w/.-]+?\.mp4(?:\?tag=\d+)?/g;
const MAX_REMEMBERED = 3000;

interface Video {
    url: string;
    size: number;
}

const videos = new Map<string, Video>();

function sizeOf(url: string): number {
    const [, width, height] = /\/(\d+)x(\d+)\//.exec(url) ?? [];
    return Number(width ?? 0) * Number(height ?? 0);
}

function forgetOldest(): void {
    const [oldest] = videos.keys();
    if (oldest !== undefined) videos.delete(oldest);
}

function remember(id: string, url: string): void {
    const size = sizeOf(url);
    if (size < (videos.get(id)?.size ?? 0)) return;
    videos.delete(id);
    videos.set(id, { url, size });
    if (videos.size > MAX_REMEMBERED) forgetOldest();
}

export function collect(text: string): void {
    if (!text.includes('video.twimg.com')) return;
    const unescaped = text
        .replaceAll('\\/', '/')
        .replaceAll('\\u002F', '/')
        .replaceAll('\\u0026', '&');
    for (const [url, id] of unescaped.matchAll(VIDEO_URL)) if (id) remember(id, url);
}

function collectFromInlineScripts(): void {
    for (const script of document.scripts) if (!script.src) collect(script.textContent ?? '');
}

export function findUrl(id: string): string | null {
    if (!videos.has(id)) collectFromInlineScripts();
    return videos.get(id)?.url ?? null;
}
