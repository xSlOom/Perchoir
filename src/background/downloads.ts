import type { DownloadItem, DownloadReport } from '../shared/messages.ts';

const MEDIA_HOSTS = ['pbs.twimg.com', 'video.twimg.com'];
const FILE_NAME = /^[\w-]{1,80}\.(jpg|png|webp|mp4)$/;
const MAX_ITEMS = 10;
const PROGRESS_DELAY = 4000;
const SAVE_DIALOG_POLL_DELAY = 2000;

type Outcome = 'done' | 'started' | 'canceled' | 'refused-by-server' | 'failed';
type DownloadChange = chrome.downloads.DownloadDelta;

function isMediaUrl(text: string): boolean {
    try {
        const url = new URL(text);
        return url.protocol === 'https:' && MEDIA_HOSTS.includes(url.hostname);
    } catch {
        return false;
    }
}

function outcomeOfInterruption(reason = ''): Outcome {
    if (reason.startsWith('USER_')) return 'canceled';
    if (reason.startsWith('SERVER_')) return 'refused-by-server';
    return 'failed';
}

function outcomeOfChange(change: DownloadChange | undefined): Outcome | null {
    if (change?.state?.current === 'complete') return 'done';
    if (change?.state?.current === 'interrupted')
        return outcomeOfInterruption(change.error?.current);
    return null;
}

async function isWaitingForSaveDialog(id: number): Promise<boolean> {
    const [download] = await chrome.downloads.search({ id });
    return download?.state === 'in_progress' && !download.filename;
}

function download(url: string, filename: string): Promise<Outcome> {
    return new Promise(resolve => {
        const changesBeforeStart = new Map<number, DownloadChange>();
        let downloadId: number | null = null;
        let progressTimer: ReturnType<typeof setTimeout> | undefined;

        function finish(outcome: Outcome | null): void {
            if (!outcome) return;
            clearTimeout(progressTimer);
            chrome.downloads.onChanged.removeListener(handleChange);
            resolve(outcome);
        }

        function handleChange(change: DownloadChange): void {
            if (!change.state) return;
            if (downloadId === null) changesBeforeStart.set(change.id, change);
            else if (change.id === downloadId) finish(outcomeOfChange(change));
        }

        async function reportProgress(id: number): Promise<void> {
            if (await isWaitingForSaveDialog(id)) {
                progressTimer = setTimeout(reportProgress, SAVE_DIALOG_POLL_DELAY, id);
            } else {
                finish('started');
            }
        }

        function handleStart(id: number): void {
            downloadId = id;
            progressTimer = setTimeout(reportProgress, PROGRESS_DELAY, id);
            finish(outcomeOfChange(changesBeforeStart.get(id)));
        }

        function handleRejection(error: unknown): void {
            finish(/cancel/i.test(String(error)) ? 'canceled' : 'failed');
        }

        chrome.downloads.onChanged.addListener(handleChange);
        chrome.downloads
            .download({ url, filename, conflictAction: 'uniquify' })
            .then(handleStart, handleRejection);
    });
}

async function downloadBestAvailable(urls: string[], filename: string): Promise<Outcome> {
    for (const url of urls.filter(isMediaUrl)) {
        const outcome = await download(url, filename);
        if (outcome !== 'refused-by-server') return outcome;
    }
    return 'failed';
}

async function downloadAll(items: DownloadItem[]): Promise<DownloadReport> {
    const report: DownloadReport = { saved: 0, inProgress: false, canceled: false };
    for (const { urls, filename } of items) {
        if (!FILE_NAME.test(filename)) continue;
        const outcome = await downloadBestAvailable(urls, filename);
        if (outcome === 'canceled') return { ...report, canceled: true };
        if (outcome === 'started') report.inProgress = true;
        if (outcome === 'done' || outcome === 'started') report.saved++;
    }
    return report;
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
    const isDownloadRequest =
        sender.id === chrome.runtime.id &&
        message?.type === 'download' &&
        Array.isArray(message.items);
    if (!isDownloadRequest) return false;
    downloadAll(message.items.slice(0, MAX_ITEMS)).then(reply, () =>
        reply({ saved: 0, inProgress: false, canceled: false })
    );
    return true;
});
