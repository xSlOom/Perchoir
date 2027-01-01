import type { Page } from 'playwright';
import test from 'node:test';
import assert from 'node:assert/strict';
import { withX, openPage, takeScreenshot } from '../support/browser.ts';
import { openGifWindow } from '../support/gif-window.ts';
import { LEGACY } from '../support/x-pages.ts';

const CAT = { id: 'Cat1', title: 'Cat' };
const star = (page: Page, title: string) =>
    page.getByRole('button', { name: `Favorite: ${title}`, exact: true });
const favorites = (page: Page) => page.locator('.perchoir-favorite-gifs');
const openFavorites = (page: Page) =>
    page.getByRole('button', { name: '★ Favorites', exact: true }).click();
const attachedText = (page: Page) => page.locator('#attached').textContent();

test('keeps a GIF with its star, then adds it to the post', async () => {
    await withX({ html: LEGACY.html }, async ({ page, readStore, errors }) => {
        await openGifWindow(page);
        await openFavorites(page);
        await favorites(page).getByText('No favorite GIFs yet').waitFor();
        await openFavorites(page);
        await favorites(page).waitFor({ state: 'detached' });

        await star(page, 'Cat').click();
        await page.locator('.perchoir-gif-star[aria-pressed="true"]').waitFor();
        await takeScreenshot(page, 'gif-star');
        assert.equal(await attachedText(page), '');
        const { settings } = await readStore('settings');
        assert.deepEqual(settings.favoriteGifs, [CAT]);

        await openFavorites(page);
        await takeScreenshot(page, 'gif-favorites');
        await favorites(page).getByRole('button', { name: 'Cat', exact: true }).click();
        await page.getByText('[Cat1.gif image/gif]').waitFor();
        assert.equal(await page.getByRole('dialog').count(), 0);
        assert.deepEqual(errors, []);
    });
});

test('removes a favorite GIF and leaves the favorites when searching', async () => {
    const settings = { favoriteGifs: [CAT] };
    await withX({ html: LEGACY.html, settings }, async ({ page, errors }) => {
        await openGifWindow(page);
        await openFavorites(page);
        await favorites(page)
            .getByRole('button', { name: 'Remove from favorites: Cat' })
            .click({ force: true });
        await favorites(page).getByText('No favorite GIFs yet').waitFor();
        await page.getByRole('button', { name: 'Happy', exact: true }).click();
        await favorites(page).waitFor({ state: 'detached' });
        assert.equal(await page.locator('#gif-results').textContent(), 'Happy');
        assert.deepEqual(errors, []);
    });
});

test('enlarges the GIF window and turns everything off from the popup', async () => {
    await withX({ html: LEGACY.html }, async ({ page, popup, errors }) => {
        await openGifWindow(page);
        await star(page, 'Cat').waitFor();
        const widthOf = async (selector: string) =>
            (await page.locator(selector).first().boundingBox())?.width;
        assert.equal(await widthOf('#gif-window'), 880);
        assert.equal(await widthOf('#gif-scroller'), 880);
        const left = (await page.locator('#gif-window').boundingBox())?.x;
        assert.equal(left, (1400 - 880) / 2);

        await openPage(popup, 'Media and GIFs');
        await takeScreenshot(popup, 'popup-gifs');
        await popup.getByLabel('Larger GIFs').uncheck();
        await popup.getByLabel('Favorite GIFs').uncheck();
        await star(page, 'Cat').waitFor({ state: 'detached' });
        assert.equal(await widthOf('#gif-window'), 600);
        await popup.getByLabel('GIF categories', { exact: true }).uncheck();
        await page.locator('.perchoir-gifs').waitFor({ state: 'detached' });
        assert.deepEqual(errors, []);
    });
});

test('waits for a slow page before adding a favorite GIF', async () => {
    const settings = { favoriteGifs: [CAT] };
    await withX({ html: LEGACY.html, settings }, async ({ page, errors }) => {
        await openGifWindow(page, { closeDelay: 3000 });
        await openFavorites(page);
        await favorites(page).getByRole('button', { name: 'Cat', exact: true }).click();
        await page.getByText('[Cat1.gif image/gif]').waitFor();
        assert.deepEqual(errors, []);
    });
});
