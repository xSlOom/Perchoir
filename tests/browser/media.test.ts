import type { BrowserContext, Page, Worker } from 'playwright';
import type { XSession } from '../support/browser.ts';
import type { MediaServer } from '../support/media-server.ts';
import type { Design } from '../support/x-pages.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { withX, takeScreenshot } from '../support/browser.ts';
import { startMediaServer } from '../support/media-server.ts';
import { LEGACY, DESIGNS } from '../support/x-pages.ts';

interface Offset {
    x: number;
    y: number;
}

interface MediaSession extends XSession {
    server: MediaServer;
    worker: Worker;
}

const DOWNLOAD_ONE = { x: 24, y: 24 };
const DOWNLOAD_ALL = { x: 80, y: 24 };
const HIGH_QUALITY = '/1280x720/high.mp4';

async function recordDownloads(context: BrowserContext): Promise<Worker> {
    const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
    await worker.evaluate(() => {
        globalThis.fileNames = [];
        const download = chrome.downloads.download.bind(chrome.downloads);
        chrome.downloads.download = (options: chrome.downloads.DownloadOptions) => {
            globalThis.fileNames.push(options.filename ?? '');
            return download(options);
        };
    });
    return worker;
}

async function withMedia(
    design: Design,
    run: (session: MediaSession) => Promise<void>
): Promise<void> {
    const server = await startMediaServer();
    const options = { html: design.html, browserArgs: server.browserArgs };
    try {
        await withX(options, async session => {
            const worker = await recordDownloads(session.context);
            await run({ ...session, server, worker });
        });
    } finally {
        server.close();
    }
}

async function clickOverMedia(page: Page, selector: string, offset: Offset): Promise<void> {
    const box = await page.locator(selector).first().boundingBox();
    assert.ok(box);
    const { x, y } = box;
    await page.mouse.move(1390, 790);
    await page.mouse.move(x + 60, y + 70);
    await page.waitForTimeout(150);
    await page.mouse.click(x + offset.x, y + offset.y);
}

const readFileNames = (worker: Worker) => worker.evaluate(() => globalThis.fileNames);
const forgetFileNames = (worker: Worker) =>
    worker.evaluate(() => {
        globalThis.fileNames = [];
    });

async function waitForFileNames(page: Page, worker: Worker, count: number): Promise<string[]> {
    for (let attempt = 0; attempt < 40; attempt++) {
        if ((await readFileNames(worker)).length >= count) break;
        await page.waitForTimeout(100);
    }
    await page.waitForTimeout(300);
    return readFileNames(worker);
}

const sendVideoThroughApi = async (page: Page) => {
    const base = 'https://video.twimg.com/amplify_video/777/vid/avc1';
    const videos = [`${base}/1280x720/high.mp4?tag=14`, `${base}/320x180/low.mp4?tag=14`];
    await page.route('**/graphql/*/TweetDetail*', route => route.fulfill({ json: { videos } }));
    await page.evaluate(() => window.callApi('TweetDetail').then(() => null));
    await page.waitForTimeout(300);
};

for (const design of DESIGNS) {
    const baseName = `${design.handles[0]}-${design.postId}`;

    test(`downloads the media in a post, ${design.name}`, async () => {
        await withMedia(design, async ({ page, worker, server, errors }) => {
            await clickOverMedia(page, '.photo', DOWNLOAD_ONE);
            await waitForFileNames(page, worker, 1);
            const originals = server.requestedUrls.filter(url => url.includes('name=orig'));
            assert.deepEqual(originals, ['pbs.twimg.com/media/AAA?format=jpg&name=orig']);
            await takeScreenshot(page, `media-${design.postId}`);

            if (design === LEGACY) await sendVideoThroughApi(page);
            await forgetFileNames(worker);
            await clickOverMedia(page, '.photo', DOWNLOAD_ALL);
            assert.deepEqual(await waitForFileNames(page, worker, 4), [
                `${baseName}-1.jpg`,
                `${baseName}-2.png`,
                `${baseName}-2.png`,
                `${baseName}-3.mp4`
            ]);
            assert.ok(server.requestedUrls.some(url => url.includes(HIGH_QUALITY)));
            assert.equal(await page.evaluate(() => window.openedPosts), 0);
            assert.deepEqual(errors, []);
        });
    });

    test(`stops everything when the download is cancelled, ${design.name}`, async () => {
        await withMedia(design, async ({ page, worker, server }) => {
            server.slowDown();
            for (const button of [DOWNLOAD_ONE, DOWNLOAD_ALL]) {
                await forgetFileNames(worker);
                await clickOverMedia(page, '.photo', button);
                await waitForFileNames(page, worker, 1);
                await worker.evaluate(async () => {
                    const downloads = await chrome.downloads.search({ state: 'in_progress' });
                    for (const { id } of downloads) await chrome.downloads.cancel(id);
                });
                await page.waitForTimeout(700);
                assert.equal((await readFileNames(worker)).length, 1);
            }

            await worker.evaluate(() => {
                globalThis.fileNames = [];
                chrome.downloads.download = async ({
                    filename
                }: chrome.downloads.DownloadOptions) => {
                    globalThis.fileNames.push(filename ?? '');
                    throw new Error('Download canceled by the user');
                };
            });
            await clickOverMedia(page, '.photo', DOWNLOAD_ALL);
            await page.waitForTimeout(700);
            assert.equal((await readFileNames(worker)).length, 1);
        });
    });
}

test('does not download a video whose address is unknown', async () => {
    await withMedia(LEGACY, async ({ page, worker }) => {
        await clickOverMedia(page, 'video', DOWNLOAD_ONE);
        await page.waitForTimeout(500);
        assert.deepEqual(await readFileNames(worker), []);
    });
});
