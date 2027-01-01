import test from 'node:test';
import assert from 'node:assert/strict';
import { withX, styleOf, takeScreenshot } from '../support/browser.ts';
import { LEGACY, MODERN, DESIGNS } from '../support/x-pages.ts';

const SIMPLIFIED_INTERFACE = {
    ads: true,
    grok: true,
    premium: true,
    trends: true,
    suggestions: true,
    following: true,
    width: 800
};
const POST_STYLE = {
    cards: true,
    hoverActions: true,
    avatars: 'square',
    textSize: 120,
    metrics: true
};

for (const design of DESIGNS) {
    test(`lightens the interface, ${design.name}`, async () => {
        const settings = { ui: SIMPLIFIED_INTERFACE };
        await withX({ html: design.html, settings }, async ({ page, errors }) => {
            const hidden = ['a[href="/i/grok"]', '#trends', '#suggestions'];
            for (const selector of hidden) {
                assert.equal(await page.locator(selector).isVisible(), false, selector);
            }
            assert.equal(await page.locator(`${design.sidebar} input`).isVisible(), true);
            assert.equal(await page.getByText('Buy now').isVisible(), false);
            assert.equal((await page.locator(design.timeline).boundingBox())?.width, 800);
            assert.deepEqual(errors, []);
        });
    });

    test(`changes the post style, ${design.name}`, async () => {
        const settings = { theme: 'ink', ui: POST_STYLE };
        await withX({ html: design.html, settings }, async ({ page, errors }) => {
            assert.equal(await styleOf(page, 'article', 'borderTopLeftRadius'), '14px');
            assert.equal(await styleOf(page, 'article', 'backgroundColor'), 'rgb(24, 34, 58)');
            assert.equal(await styleOf(page, '.avatar', 'borderTopLeftRadius'), '22%');
            const text = '[data-testid="tweetText"],.whitespace-pre-wrap';
            assert.equal(await styleOf(page, text, 'fontSize'), '18px');
            assert.equal(await styleOf(page, '.counter', 'visibility'), 'hidden');
            assert.equal(await styleOf(page, '.media-content', 'visibility'), 'visible');

            await page.mouse.move(1390, 790);
            assert.equal(await styleOf(page, design.actions, 'opacity'), '0');
            await page
                .locator('article')
                .first()
                .hover({ position: { x: 5, y: 5 } });
            assert.equal(await styleOf(page, design.actions, 'opacity'), '1');
            await takeScreenshot(page, `style-${design.postId}`);
            assert.deepEqual(errors, []);
        });
    });
}

test('applies a theme to the old design', async () => {
    await withX({ html: LEGACY.html, settings: { theme: 'ink' } }, async ({ page }) => {
        assert.equal(await styleOf(page, 'body', 'backgroundColor'), 'rgb(15, 23, 41)');
        assert.equal(await styleOf(page, '.background', 'backgroundColor'), 'rgb(15, 23, 41)');
        assert.equal(await styleOf(page, 'b', 'color'), 'rgb(230, 235, 247)');
        assert.equal(await styleOf(page, '.link', 'color'), 'rgb(79, 134, 247)');
    });
});

test('applies a theme to the new design', async () => {
    await withX({ html: MODERN.html, settings: { theme: 'paper' } }, async ({ page }) => {
        assert.equal(await styleOf(page, 'body', 'backgroundColor'), 'rgb(246, 240, 226)');
        assert.equal(await styleOf(page, 'body', 'color'), 'rgb(47, 42, 32)');
    });
});

test('opens the following tab and keeps a post whose text is “Ad”', async () => {
    const settings = { ui: SIMPLIFIED_INTERFACE };
    await withX({ html: LEGACY.html, settings }, async ({ page }) => {
        assert.equal(await page.evaluate(() => window.isFollowingOpen), true);
        assert.equal(await page.locator('a[href="/i/premium_sign_up"]').isVisible(), false);
        assert.equal(await page.locator('article').nth(3).isVisible(), true);
    });
});
