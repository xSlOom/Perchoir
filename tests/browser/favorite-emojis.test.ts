import type { Page } from 'playwright';
import test from 'node:test';
import assert from 'node:assert/strict';
import { withX, openPage, takeScreenshot } from '../support/browser.ts';
import { openEmojiWindow } from '../support/emoji-window.ts';
import { LEGACY } from '../support/x-pages.ts';

const PIZZA = { name: 'Pizza', code: '1f355' };
const postText = (page: Page) => page.locator('#post-text').textContent();
const button = (page: Page, name: string) =>
    page.locator('.perchoir-emojis').getByRole('button', { name, exact: true });

test('chooses favorite emojis without adding them to the post', async () => {
    await withX({ html: LEGACY.html }, async ({ page, readStore, errors }) => {
        await openEmojiWindow(page);
        await button(page, 'Add favorite emojis').click();
        await page.getByRole('option', { name: "Visage d'intello" }).click();
        await button(page, "Remove from favorites: Visage d'intello").waitFor();
        await page.getByRole('option', { name: 'Visage rigolard' }).click();
        await button(page, 'Remove from favorites: Visage rigolard').waitFor();
        await takeScreenshot(page, 'emoji-edit');
        assert.equal(await postText(page), '');

        await button(page, 'Remove from favorites: Visage rigolard').click();
        await button(page, 'Remove from favorites: Visage rigolard').waitFor({
            state: 'detached'
        });
        await button(page, 'Done').click();
        await button(page, "Visage d'intello").click();
        assert.equal(await postText(page), "[Visage d'intello]");
        const { settings } = await readStore('settings');
        assert.deepEqual(settings.favoriteEmojis, [
            { name: "Visage d'intello", code: '1f913' }
        ]);
        assert.deepEqual(errors, []);
    });
});

test('inserts a favorite emoji that X has not displayed yet', async () => {
    const settings = { favoriteEmojis: [PIZZA] };
    await withX({ html: LEGACY.html, settings }, async ({ page, popup, errors }) => {
        await openEmojiWindow(page);
        await button(page, 'Pizza').click();
        await button(page, 'Pizza').click();
        await page.getByText('[Pizza][Pizza]').waitFor();
        await takeScreenshot(page, 'emoji-window');
        assert.equal(await page.getByPlaceholder('Rechercher des émojis').inputValue(), '');

        await openPage(popup, 'Media and GIFs');
        await takeScreenshot(popup, 'popup-gifs');
        await popup.getByLabel('Favorite emojis').uncheck();
        await page.locator('.perchoir-emojis').waitFor({ state: 'detached' });
        assert.deepEqual(errors, []);
    });
});
