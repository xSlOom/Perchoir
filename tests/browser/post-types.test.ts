import type { Page } from 'playwright';
import test from 'node:test';
import assert from 'node:assert/strict';
import { withX, openPage, takeScreenshot } from '../support/browser.ts';
import { DESIGNS } from '../support/x-pages.ts';

const AUTHORS = ['reposted', 'pinned', 'quoter', 'silent', 'verified'];

async function visibleAuthors(page: Page): Promise<string[]> {
    const visible: string[] = [];
    for (const author of AUTHORS) {
        const post = page.locator(`article:has(a[href="/${author}"])`);
        if (await post.isVisible()) visible.push(author);
    }
    return visible;
}

for (const design of DESIGNS) {
    const html = design.typesHtml;

    test(`hides each chosen post type, ${design.name}`, async () => {
        await withX({ html }, async ({ page, popup, errors }) => {
            assert.deepEqual(await visibleAuthors(page), AUTHORS);
            await openPage(popup, 'Filters');
            const choose = (label: string) => popup.getByLabel(label, { exact: true });

            await choose('Reposts').check();
            await page.getByText('Post hidden (repost)').waitFor();
            assert.deepEqual(await visibleAuthors(page), [
                'pinned',
                'quoter',
                'silent',
                'verified'
            ]);
            await choose('Quotes').check();
            await page.getByText('Post hidden (quote)').waitFor();
            await choose('Media without text').check();
            await page.getByText('Post hidden (media without text)').waitFor();
            await choose('Verified replies').check();
            await page.waitForTimeout(400);
            assert.deepEqual(await visibleAuthors(page), ['pinned', 'verified']);
            await takeScreenshot(popup, 'popup-filters');

            await page.getByText('Post hidden (quote)').click();
            await page.waitForTimeout(400);
            assert.deepEqual(await visibleAuthors(page), ['pinned', 'quoter', 'verified']);

            await choose('Hide without leaving a bar').check();
            await page.waitForTimeout(400);
            assert.equal(await page.locator('.perchoir-bar').count(), 0);
            assert.deepEqual(await visibleAuthors(page), ['pinned', 'quoter', 'verified']);
            assert.deepEqual(errors, []);
        });
    });

    test(`hides verified replies under a post, ${design.name}`, async () => {
        const settings = {
            ui: { hideVerifiedReplies: true, hideQuotes: true, hideReposts: true }
        };
        await withX({ html, settings }, async ({ page, errors }) => {
            await page.goto(`https://x.com/${design.handles[0]}/status/${design.postId}`);
            await page.getByText('Post hidden (verified reply)').waitFor();
            assert.deepEqual(await visibleAuthors(page), [
                'reposted',
                'pinned',
                'quoter',
                'silent'
            ]);
            await page.goto(`https://x.com/verified/status/${design.postId}`);
            await page.waitForSelector('.perchoir-tag button');
            await page.waitForTimeout(400);
            assert.deepEqual(await visibleAuthors(page), AUTHORS);
            assert.deepEqual(errors, []);
        });
    });

    test(`keeps reposts from accounts to always show, ${design.name}`, async () => {
        const settings = { allow: ['friend'], ui: { hideReposts: true, hideQuotes: true } };
        await withX({ html, settings }, async ({ page, errors }) => {
            await page.getByText('Post hidden (quote)').waitFor();
            assert.deepEqual(await visibleAuthors(page), [
                'reposted',
                'pinned',
                'silent',
                'verified'
            ]);
            assert.deepEqual(errors, []);
        });
    });
}
