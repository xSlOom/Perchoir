import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { withX, homeButton, openPage, takeScreenshot } from '../support/browser.ts';
import { MODERN } from '../support/x-pages.ts';

const REPOSITORY = 'https://github.com/xSlOom/Perchoir';
const PACKAGE = new URL('../../package.json', import.meta.url);

test('shows the installed version and the project links', async () => {
    const { version } = JSON.parse(fs.readFileSync(PACKAGE, 'utf8'));
    await withX({ html: MODERN.html }, async ({ popup, errors }) => {
        await homeButton(popup, 'About').getByText(`Version ${version}`).waitFor();
        await openPage(popup, 'About');
        await popup.locator('#page-about').getByText(`Version ${version}`).waitFor();
        const links = await popup
            .locator('#page-about a')
            .evaluateAll(elements => elements.map(element => element.getAttribute('href')));
        assert.deepEqual(links, [
            REPOSITORY,
            `${REPOSITORY}/releases`,
            `${REPOSITORY}/issues/new`,
            `${REPOSITORY}/blob/main/PRIVACY.md`
        ]);
        await takeScreenshot(popup, 'popup-about');
        assert.deepEqual(errors, []);
    });
});

test('says that Perchoir only works on X, except on X', async () => {
    await withX({ html: MODERN.html }, async ({ context, page, popup, errors }) => {
        const notice = popup.locator('#x-notice');
        await page.bringToFront();
        await popup.reload();
        await homeButton(popup, 'About').waitFor();
        await popup.waitForTimeout(300);
        assert.equal(await notice.isVisible(), false);

        const otherPage = await context.newPage();
        await otherPage.goto('https://example.com/');
        await otherPage.bringToFront();
        await popup.reload();
        await notice.waitFor();
        const height = await popup.evaluate(() => document.documentElement.scrollHeight);
        assert.ok(height <= 600, `the overview needs scrolling: ${height} px`);
        await takeScreenshot(popup, 'popup-outside-x');
        assert.equal(
            await notice.getByText('Open X').getAttribute('href'),
            'https://x.com/home'
        );
        await openPage(popup, 'Theme');
        assert.equal(await notice.isVisible(), false);
        await popup.locator('#back').click();
        assert.equal(await notice.isVisible(), true);
        assert.deepEqual(errors, []);
    });
});
