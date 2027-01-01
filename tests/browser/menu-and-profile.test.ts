import type { Page } from 'playwright';
import test from 'node:test';
import assert from 'node:assert/strict';
import { withX, takeScreenshot } from '../support/browser.ts';
import { DESIGNS } from '../support/x-pages.ts';

const isVisible = (page: Page, selector: string) => page.locator(selector).first().isVisible();

for (const design of DESIGNS) {
    test(`hides the chosen menu items, ${design.name}`, async () => {
        const settings = { ui: { hiddenMenu: ['messages', 'jobs'] } };
        await withX({ html: design.html, settings }, async ({ page, errors }) => {
            assert.equal(await isVisible(page, 'nav a[href="/i/chat"]'), false);
            assert.equal(await isVisible(page, 'nav a[href="/jobs"]'), false);
            assert.equal(await isVisible(page, 'nav a[href="/explore"]'), true);
            assert.equal(await isVisible(page, 'nav a[href="/home"]'), true);
            assert.deepEqual(errors, []);
        });
    });

    test(`cleans profiles only if the option is on, ${design.name}`, async () => {
        const html = design.profileHtml;
        await withX({ html }, async ({ page, popup, errors }) => {
            await page.goto('https://x.com/zoe');
            await page.locator('html[data-perchoir-page="profile"]').waitFor();
            assert.equal(await isVisible(page, '.banner'), true);
            assert.equal(await isVisible(page, '.followers'), true);

            await popup.evaluate(() =>
                chrome.storage.local.set({ settings: { ui: { cleanProfile: true } } })
            );
            await page.locator('.followers').waitFor({ state: 'hidden' });
            assert.equal(await isVisible(page, '.banner'), false);
            assert.equal((await page.locator('.banner').boundingBox())?.height, 96);
            assert.equal(await isVisible(page, '.following'), false);
            assert.equal(await isVisible(page, '.perchoir-tag[data-handle="zoe"]'), true);
            await page.locator('#suggestions').waitFor({ state: 'hidden' });
            await takeScreenshot(page, `profile-${design.postId}`);

            await page.goto('https://x.com/home');
            await page.waitForSelector('.perchoir-tag button');
            assert.equal(await page.locator('#suggestions').isVisible(), true);
            assert.deepEqual(errors, []);
        });
    });
}
