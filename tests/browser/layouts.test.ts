import type { Page } from 'playwright';
import test from 'node:test';
import assert from 'node:assert/strict';
import { withX, styleOf, takeScreenshot } from '../support/browser.ts';
import { DESIGNS } from '../support/x-pages.ts';

const POST_TEXT = '[data-testid="tweetText"],.whitespace-pre-wrap';
const isVisible = (page: Page, selector: string) => page.locator(selector).first().isVisible();

for (const design of DESIGNS) {
    test(`shows the feed as a magazine, ${design.name}`, async () => {
        const settings = { ui: { layout: 'magazine' } };
        await withX({ html: design.html, settings }, async ({ page, errors }) => {
            assert.equal(await styleOf(page, POST_TEXT, 'fontSize'), '18px');
            assert.equal(await isVisible(page, '.avatar'), false);
            assert.equal(await isVisible(page, '.photo'), true);
            await takeScreenshot(page, `magazine-${design.postId}`);
            assert.deepEqual(errors, []);
        });
    });

    test(`shows the feed as a list without media, ${design.name}`, async () => {
        const settings = { ui: { layout: 'list' } };
        await withX({ html: design.html, settings }, async ({ page, errors }) => {
            await page.locator('.photo').first().waitFor({ state: 'hidden' });
            assert.equal(await styleOf(page, POST_TEXT, 'fontSize'), '14px');
            assert.equal(await isVisible(page, 'video'), false);
            assert.equal(await isVisible(page, '.avatar'), false);
            assert.equal(await isVisible(page, design.actions), true);
            await takeScreenshot(page, `liste-${design.postId}`);
            assert.deepEqual(errors, []);
        });
    });
}
