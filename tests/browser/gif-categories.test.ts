import type { Page } from 'playwright';
import test from 'node:test';
import assert from 'node:assert/strict';
import { withX, openPage, styleOf, takeScreenshot } from '../support/browser.ts';
import { openGifWindow } from '../support/gif-window.ts';
import { LEGACY } from '../support/x-pages.ts';

const category = (page: Page, name: string) =>
    page.locator('.perchoir-gifs').getByRole('button', { name, exact: true });
const resultsOf = (page: Page) => page.locator('#gif-results').textContent();
const isPressed = (page: Page, name: string) =>
    category(page, name).getAttribute('aria-pressed');

test('searches for a category in the GIF window', async () => {
    await withX({ html: LEGACY.html, settings: { theme: 'ember' } }, async session => {
        const { page, errors } = session;
        await openGifWindow(page);
        await category(page, 'Trending').waitFor();
        assert.equal(await isPressed(page, 'Trending'), 'true');

        await page.locator('#gif-scroller').evaluate(element => element.scrollTo(0, 900));
        await takeScreenshot(page, 'gif-window');
        await category(page, 'Happy').click();
        assert.equal(await resultsOf(page), 'Happy');
        assert.equal(await isPressed(page, 'Happy'), 'true');
        assert.equal(await isPressed(page, 'Trending'), 'false');
        const scroll = await page
            .locator('#gif-scroller')
            .evaluate(({ scrollTop }) => scrollTop);
        assert.equal(scroll, 0);

        await page.getByPlaceholder('Rechercher des GIF').fill('sad');
        assert.equal(await resultsOf(page), 'sad');
        assert.equal(await isPressed(page, 'Sad'), 'true');

        await category(page, 'Trending').click();
        assert.equal(await resultsOf(page), 'trending');
        assert.notEqual(
            await styleOf(page, '.perchoir-gifs', 'backgroundColor'),
            'rgba(0, 0, 0, 0)'
        );
        assert.deepEqual(errors, []);
    });
});

test('changes the GIF categories from the popup', async () => {
    await withX({ html: LEGACY.html }, async ({ page, popup, readStore, errors }) => {
        await openGifWindow(page);
        await category(page, 'Happy').waitFor();
        await openPage(popup, 'Media and GIFs');
        await popup.getByText('Happy ×').click();
        await category(page, 'Happy').waitFor({ state: 'detached' });

        await popup.getByLabel('New GIF category').fill('facepalm');
        await popup.keyboard.press('Enter');
        await category(page, 'facepalm').click();
        assert.equal(await resultsOf(page), 'facepalm');
        await popup.getByLabel('New GIF category').fill('Facepalm');
        await popup.keyboard.press('Enter');
        await popup.getByText('Already in the list').waitFor();
        await takeScreenshot(popup, 'popup-gifs');

        await popup.getByText('Restore default categories').click();
        await category(page, 'Happy').waitFor();
        const { settings } = await readStore('settings');
        assert.equal(settings.gifCategories.includes('facepalm'), false);

        await popup.getByLabel('Favorite GIFs').uncheck();
        await popup.getByLabel('GIF categories', { exact: true }).uncheck();
        await page.locator('.perchoir-gifs').waitFor({ state: 'detached' });
        assert.deepEqual(errors, []);
    });
});
