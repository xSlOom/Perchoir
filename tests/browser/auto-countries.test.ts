import test from 'node:test';
import assert from 'node:assert/strict';
import { withX, countryButton, openPage, takeScreenshot } from '../support/browser.ts';
import { LEGACY, MODERN } from '../support/x-pages.ts';

const HOUR = 60 * 60 * 1000;

test('requests displayed countries by itself, slowly, and hides the posts', async () => {
    const settings = { autoCountry: true, places: ['JP'] };
    const requestTimes: number[] = [];
    const findProfile = () => {
        requestTimes.push(Date.now());
        return { account_based_in: 'Japan' };
    };
    await withX({ html: MODERN.html, settings, findProfile }, async session => {
        const { page, accountRequests, errors, readStore } = session;
        await page.getByText('Post hidden (@dave, Japan)').waitFor();
        assert.equal(accountRequests.length, 1);
        await page.getByText('Post hidden (@erin, Japan)').waitFor({ timeout: 15000 });
        assert.equal(accountRequests.length, 2);
        const [first = 0, second = 0] = requestTimes;
        assert.ok(second - first >= 7900, `${second - first} ms`);
        assert.equal((await readStore('quota')).quota.automaticCalls, 2);
        assert.deepEqual(errors, []);
    });
});

test('suspends automatic requests the first time X refuses', async () => {
    const settings = { autoCountry: true };
    await withX({ html: LEGACY.html, settings, findProfile: () => 429 }, async session => {
        const { page, accountRequests, errors, readStore } = session;
        await page.waitForTimeout(4500);
        await takeScreenshot(page, 'auto-suspended');
        const { quota } = await readStore('quota');
        assert.ok(quota.automaticUntil > Date.now() + 23 * HOUR);
        assert.ok(quota.until > Date.now());
        await page.waitForTimeout(9000);
        assert.equal(accountRequests.length, 1);
        assert.deepEqual(errors, []);
    });
});

test('keeps requests for clicks and respects the daily limit', async () => {
    const settings = { autoCountry: false };
    const findProfile = () => ({ account_based_in: 'France' });
    await withX({ html: MODERN.html, settings, findProfile }, async session => {
        const { page, popup, accountRequests, errors } = session;
        await popup.evaluate(day => {
            const quota = { calls: [], until: 0, automaticDay: day, automaticCalls: 300 };
            return chrome.storage.local.set({ quota });
        }, new Date().toDateString());
        await openPage(popup, 'Accounts and profiles');
        await popup.getByLabel('Automatic').check();
        await takeScreenshot(popup, 'popup-auto');
        await page.waitForTimeout(4500);
        assert.equal(accountRequests.length, 0);
        await countryButton(page, 'dave').click();
        await page.waitForSelector('.perchoir-tag[data-handle="dave"] [data-known]');
        assert.equal(accountRequests.length, 1);
        assert.deepEqual(errors, []);
    });
});
