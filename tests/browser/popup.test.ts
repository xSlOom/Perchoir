import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { withX, homeButton, openPage, takeScreenshot } from '../support/browser.ts';
import { MODERN } from '../support/x-pages.ts';

const jsonFile = (content: unknown) => ({
    name: 'perchoir.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(content))
});

test('applies settings to the open page', async () => {
    await withX({ html: MODERN.html }, async ({ page, popup, errors, readStore }) => {
        await takeScreenshot(popup, 'popup-home');
        await openPage(popup, 'Theme');
        await popup.locator('.theme', { hasText: 'Forest' }).click();
        await page.waitForFunction(
            () => getComputedStyle(document.body).backgroundColor === 'rgb(15, 26, 21)'
        );
        await takeScreenshot(popup, 'popup-theme');

        await openPage(popup, 'Feed');
        await popup.getByLabel('Avatars').selectOption('square');
        await popup.getByText('Magazine', { exact: true }).click();
        await popup.locator('#avatars:disabled').waitFor();
        await takeScreenshot(popup, 'popup-feed');

        await openPage(popup, 'Images and videos');
        await popup.getByLabel('Blur').check();
        await takeScreenshot(popup, 'popup-media');

        await openPage(popup, 'Menu and columns');
        await popup.getByLabel('Grok', { exact: true }).check();
        await popup.getByLabel('Jobs').check();
        await takeScreenshot(popup, 'popup-menu');
        await page.locator('a[href="/i/grok"]').waitFor({ state: 'hidden' });
        await page.locator('a[href="/jobs"]').waitFor({ state: 'hidden' });

        await openPage(popup, 'Filters');
        await popup.locator('#words').fill('Hi\n\nfoo');
        await page.getByText('Post hidden').waitFor();
        const { settings } = await readStore('settings');
        assert.deepEqual(settings.words, ['Hi', 'foo']);
        assert.equal(settings.ui.grok, true);
        assert.equal(settings.ui.avatars, 'square');
        assert.equal(settings.ui.layout, 'magazine');
        assert.equal(settings.ui.blurMedia, true);
        assert.deepEqual(settings.ui.hiddenMenu, ['jobs']);
        await takeScreenshot(popup, 'popup-filters');

        await openPage(popup, 'Accounts and profiles');
        await popup.getByLabel('Clean profiles').check();
        await takeScreenshot(popup, 'popup-accounts');
        assert.deepEqual(errors, []);
    });
});

test('exports, imports and restores settings', async () => {
    const settings = { theme: 'forest', words: ['foo'] };
    await withX({ html: MODERN.html, settings }, async ({ popup, errors, readStore }) => {
        await openPage(popup, 'Data');
        const [download] = await Promise.all([
            popup.waitForEvent('download'),
            popup.locator('#export').click()
        ]);
        const exported = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
        assert.equal(exported.settings.theme, 'forest');

        exported.settings.theme = 'plum';
        exported.notes = { zoe: { label: 'friend' }, 'not valid': { label: 'x' } };
        await popup.locator('#file').setInputFiles(jsonFile(exported));
        await popup.getByText('Import complete').waitFor();
        const stored = await readStore(null);
        assert.equal(stored.settings.theme, 'plum');
        assert.deepEqual(
            Object.keys(stored).filter(key => key.startsWith('n:')),
            ['n:zoe']
        );

        await popup.locator('#file').setInputFiles(jsonFile({}));
        await popup.getByText('Invalid Perchoir file').waitFor();
        await popup.locator('#reset').click();
        await popup.getByText('Settings restored').waitFor();
        assert.equal((await readStore('settings')).settings.theme, 'none');
        assert.ok((await readStore('n:zoe'))['n:zoe']);
        assert.deepEqual(errors, []);
    });
});

test('summarizes settings in the overview and returns focus on back', async () => {
    const settings = { theme: 'forest', ui: { layout: 'list', hiddenMenu: ['jobs', 'lists'] } };
    await withX({ html: MODERN.html, settings }, async ({ popup, errors }) => {
        const summaryOf = (title: string) =>
            homeButton(popup, title).locator('small').textContent();
        assert.equal(await summaryOf('Theme'), 'Forest');
        assert.equal(await summaryOf('Feed'), 'List');
        assert.match((await summaryOf('Menu and columns')) ?? '', /^\d+ hidden items$/);

        await openPage(popup, 'Feed');
        assert.equal(await popup.locator('#home').isVisible(), false);
        assert.equal(await popup.locator('#title').textContent(), 'Feed');
        await popup.locator('#back').click();
        assert.equal(await popup.locator('#page-feed').isVisible(), false);
        const focusedText = await popup.evaluate(() => document.activeElement?.textContent);
        assert.match(focusedText ?? '', /^Feed/);
        assert.deepEqual(errors, []);
    });
});
