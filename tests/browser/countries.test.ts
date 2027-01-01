import type { Page } from 'playwright';
import test from 'node:test';
import assert from 'node:assert/strict';
import { withX, countryButton } from '../support/browser.ts';
import { LEGACY, MODERN } from '../support/x-pages.ts';

const MINUTE = 60 * 1000;
const waitForCountry = (page: Page, handle: string) =>
    page.waitForSelector(`.perchoir-tag[data-handle="${handle}"] [data-known]`);

test('requests a country only on click, only once', async () => {
    const findProfile = (handle: string) =>
        handle === 'alice'
            ? { account_based_in: 'France', location_accurate: false }
            : { account_based_in: 'South Asia' };
    await withX({ html: LEGACY.html, findProfile }, async session => {
        const { page, accountRequests, errors } = session;
        const alice = countryButton(page, 'alice');
        assert.equal(accountRequests.length, 0);

        await alice.evaluate((button: HTMLElement) => button.click());
        await page.waitForTimeout(300);
        assert.equal(accountRequests.length, 0);

        await alice.dblclick();
        await waitForCountry(page, 'alice');
        assert.equal(accountRequests.length, 1);
        assert.equal(accountRequests[0]?.handle, 'alice');
        assert.equal(accountRequests[0]?.headers['x-csrf-token'], 'csrf123');
        assert.equal(accountRequests[0]?.headers.authorization, 'Bearer test');
        assert.equal(await alice.locator('img').getAttribute('alt'), 'FR');
        assert.match(await alice.innerText(), /⚠/);

        await countryButton(page, 'bob').click();
        await waitForCountry(page, 'bob');
        assert.match(await countryButton(page, 'bob').innerText(), /South Asia/);
        assert.equal(await page.evaluate(() => window.openedPosts), 0);

        await page.reload();
        await waitForCountry(page, 'alice');
        await alice.click();
        await page.waitForTimeout(300);
        assert.equal(accountRequests.length, 2);
        assert.deepEqual(errors, []);
    });
});

test('learns from X’s responses and pauses when X limits requests', async () => {
    let isLimited = false;
    const findProfile = () => (isLimited ? 429 : { account_based_in: 'Japan' });
    await withX({ html: MODERN.html, findProfile }, async session => {
        const { page, accountRequests, errors, readStore } = session;
        await page.evaluate(() => window.callApi('AboutAccountQuery', 'erin').then(() => null));
        await waitForCountry(page, 'erin');
        const stored = await readStore(['c:erin', 'aboutUrl']);
        assert.equal(stored['c:erin']?.place, 'Japan');
        assert.match(stored.aboutUrl, /^https:\/\/api\.x\.com\//);

        isLimited = true;
        await countryButton(page, 'dave').click();
        await page.waitForTimeout(600);
        assert.equal(accountRequests.length, 2);
        assert.match(accountRequests[1]?.url ?? '', /abcdefghijkl/);
        const { quota } = await readStore('quota');
        assert.ok(quota.until > Date.now() + 14 * MINUTE);

        await countryButton(page, 'dave').click();
        await page.waitForTimeout(600);
        assert.equal(accountRequests.length, 2);
        assert.deepEqual(errors, []);
    });
});
