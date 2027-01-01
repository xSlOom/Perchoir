import type { DownloadItem, DownloadReport, DownloadRequest } from '../../shared/messages.ts';
import * as Values from '../../shared/values.ts';
import type { Media } from './media-addresses.ts';
import * as Toast from '../overlay/toast.ts';
import * as PageBridge from '../page-bridge.ts';

const MAX_MEDIA = 10;

async function findUrls(media: Media): Promise<string[] | null> {
    if (media.urls) return media.urls;
    const url = media.videoId ? await PageBridge.findVideoUrl(media.videoId) : null;
    return url ? [url] : null;
}

async function createItem(
    media: Media,
    index: number,
    baseName: string
): Promise<DownloadItem | null> {
    const urls = await findUrls(media);
    return urls && { urls, filename: `${baseName}-${index + 1}.${media.extension}` };
}

function describeReport({ saved, inProgress }: DownloadReport, expected: number): string {
    if (!saved) return 'The download failed.';
    if (saved < expected) return `${saved} of ${expected} media downloaded.`;
    if (inProgress) return 'Download in progress.';
    return saved > 1 ? `${saved} media downloaded.` : 'Media downloaded.';
}

async function requestDownload(items: DownloadItem[]): Promise<DownloadReport> {
    if (!items.length) return { saved: 0, inProgress: false, canceled: false };
    const request: DownloadRequest = { type: 'download', items };
    return chrome.runtime.sendMessage<DownloadRequest, DownloadReport>(request);
}

export async function download(mediaList: Media[], baseName: string): Promise<void> {
    const selection = mediaList.slice(0, MAX_MEDIA);
    const items = await Promise.all(
        selection.map((media, index) => createItem(media, index, baseName))
    );
    const availableItems = items.filter(Values.isPresent);
    try {
        const report = await requestDownload(availableItems);
        if (report.canceled) return;
        Toast.show(
            availableItems.length < selection.length
                ? 'Video address not found. Open the post, reload the page and try again.'
                : describeReport(report, selection.length)
        );
    } catch {
        Toast.show('Perchoir was updated. Reload the page.');
    }
}
