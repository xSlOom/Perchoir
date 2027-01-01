export type MediaKind = 'image' | 'gif' | 'video';

export interface Media {
    kind: MediaKind;
    key: string | null;
    extension: 'jpg' | 'png' | 'mp4';
    urls?: string[];
    videoId?: string;
}

const IMAGE_PATH = /^\/media\/([\w-]+)(?:\.(\w+))?(?::\w+)?$/;
const IMAGE_SIZES = ['orig', 'large', 'small'];
const GIF_URL =
    /^https:\/\/(?:video\.twimg\.com\/tweet_video|pbs\.twimg\.com\/tweet_video_thumb)\/([\w-]+)/;
const VIDEO_URL =
    /^https:\/\/(?:pbs\.twimg\.com\/(?:ext_tw_video_thumb|amplify_video_thumb)|video\.twimg\.com\/(?:ext_tw_video|amplify_video))\/(\d+)\//;

export function parseImage(text: string): Media | null {
    if (!URL.canParse(text)) return null;
    const url = new URL(text);
    const match = url.hostname === 'pbs.twimg.com' ? IMAGE_PATH.exec(url.pathname) : null;
    const [, id, pathExtension] = match ?? [];
    if (!id) return null;
    const displayedFormat = url.searchParams.get('format') ?? pathExtension;
    const extension = displayedFormat === 'png' ? 'png' : 'jpg';
    const urls = IMAGE_SIZES.map(
        size => `https://pbs.twimg.com/media/${id}?format=${extension}&name=${size}`
    );
    return { kind: 'image', key: id, urls, extension };
}

export function parseVideo(text = ''): Media | null {
    const gifId = GIF_URL.exec(text)?.[1];
    if (gifId) {
        const url = `https://video.twimg.com/tweet_video/${gifId}.mp4`;
        return { kind: 'gif', key: gifId, urls: [url], extension: 'mp4' };
    }
    const videoId = VIDEO_URL.exec(text)?.[1];
    return videoId ? { kind: 'video', key: videoId, videoId, extension: 'mp4' } : null;
}
