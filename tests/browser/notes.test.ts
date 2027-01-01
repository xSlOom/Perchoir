import test from 'node:test';
import assert from 'node:assert/strict';
import { withX, tagOf, takeScreenshot, openPage } from '../support/browser.ts';
import { DESIGNS } from '../support/x-pages.ts';

for (const design of DESIGNS) {
    test(`adds a note without triggering X’s shortcuts, ${design.name}`, async () => {
        const [, handle] = design.handles;
        await withX({ html: design.html }, async ({ page, popup, errors, readStore }) => {
            const tag = tagOf(page, handle);
            await tag.hover();
            await tag.locator('.perchoir-edit').click();
            await page.keyboard.type('nl');
            await takeScreenshot(page, `note-${design.postId}`);
            await page.keyboard.press('Enter');
            await page.waitForSelector('.perchoir-label');
            assert.equal(await page.locator('.perchoir-label').innerText(), 'nl');
            assert.deepEqual(await page.evaluate(() => window.shortcuts), []);
            assert.equal((await readStore(`n:${handle}`))[`n:${handle}`]?.label, 'nl');

            await tag.locator('.perchoir-label').click();
            await page.keyboard.type('abandon');
            await page.keyboard.press('Escape');
            await page.waitForTimeout(300);
            assert.equal(await page.locator('.perchoir-label').innerText(), 'nl');

            await openPage(popup, 'Accounts and profiles');
            await popup.getByRole('button', { name: `Delete the note on @${handle}` }).click();
            await page.locator('.perchoir-label').waitFor({ state: 'detached' });
            assert.deepEqual(errors, []);
        });
    });
}
