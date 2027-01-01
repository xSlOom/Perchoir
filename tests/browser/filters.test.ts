import type { Page } from 'playwright';
import test from 'node:test';
import assert from 'node:assert/strict';
import { withX, countryButton, takeScreenshot, openPage } from '../support/browser.ts';
import { DESIGNS } from '../support/x-pages.ts';

const TOAST_BUTTON_ROW = 744;

async function clickToastButton(page: Page, isDone: () => Promise<boolean>): Promise<void> {
    for (let x = 980; x > 700 && !(await isDone()); x -= 30) {
        await page.mouse.click(x, TOAST_BUTTON_ROW);
        await page.waitForTimeout(350);
    }
}

for (const design of DESIGNS) {
    const [first, second] = design.handles;
    const isVisible = (page: Page, handle: string) =>
        page.locator(`article:has(a[href="/${handle}"])`).first().isVisible();

    test(`hides a word and lets the post be shown, ${design.name}`, async () => {
        const settings = { words: ['crypto'] };
        await withX({ html: design.html, settings }, async ({ page, errors }) => {
            assert.equal(await isVisible(page, second), false);
            await page.getByText('Post hidden (“crypto”)').click();
            await page.locator('article', { hasText: 'crypto' }).waitFor();
            assert.deepEqual(errors, []);
        });
    });

    test(`hides a country from the popup, ${design.name}`, async () => {
        const findProfile = () => ({ account_based_in: 'Japan' });
        await withX({ html: design.html, findProfile }, async session => {
            const { page, popup, accountRequests, errors } = session;
            const settle = () => page.waitForTimeout(500);
            await openPage(popup, 'Filters');
            await popup.locator('#place').fill('Narnia');
            await popup.locator('#place-form button').click();
            await popup.getByText('Country not recognized').waitFor();
            await popup.locator('#place').fill('japon');
            await popup.locator('#place-form button').click();
            await settle();
            assert.equal(await isVisible(page, first), true);
            assert.equal(accountRequests.length, 0);

            await countryButton(page, first).click();
            await page.getByText(`Post hidden (@${first}, Japan)`).click();
            await settle();
            assert.equal(await isVisible(page, first), true);
            await page.reload();
            await page.getByText('Post hidden').waitFor();

            await popup.getByText('Accounts to always show').click();
            await popup.locator('#allow').fill(`@${first.toUpperCase()}`);
            await settle();
            assert.equal(await isVisible(page, first), true);
            await popup.locator('#allow').fill('');
            await settle();
            assert.equal(await isVisible(page, first), false);

            await page.goto(`https://x.com/${first}`);
            await page.waitForSelector('.perchoir-tag button');
            await settle();
            assert.equal(await isVisible(page, first), true);

            await page.goto('https://x.com/home');
            await page.getByText('Post hidden').waitFor();
            await popup.getByText('Japan ×').click();
            await settle();
            assert.equal(await isVisible(page, first), true);
            assert.equal(accountRequests.length, 1);
            assert.deepEqual(errors, []);
        });
    });

    test(`hides a region from X, ${design.name}`, async () => {
        const findProfile = () => ({ account_based_in: 'South Asia' });
        await withX({ html: design.html, findProfile }, async ({ page, popup, errors }) => {
            await countryButton(page, second).click();
            await page.waitForSelector(`.perchoir-tag[data-handle="${second}"] [data-known]`);
            await countryButton(page, second).click();
            await page.waitForTimeout(200);
            await takeScreenshot(page, `country-${design.postId}`);
            await clickToastButton(page, async () => !(await isVisible(page, second)));
            await page.getByText(`Post hidden (@${second}, South Asia)`).waitFor();
            await openPage(popup, 'Filters');
            await popup.getByText('South Asia ×').waitFor();
            assert.deepEqual(errors, []);
        });
    });
}
