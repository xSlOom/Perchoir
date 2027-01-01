import test from 'node:test';
import assert from 'node:assert/strict';
import { withX, homeButton, openPage, styleOf, takeScreenshot } from '../support/browser.ts';
import { DEFAULT_VALUES } from '../../src/shared/known-experiments.ts';
import { LEGACY, MODERN } from '../support/x-pages.ts';

const VIDEO = 'responsive_web_immersive_v2_enabled';
const VIEWS = 'responsive_web_grok_replaces_view_count_enabled';
const PRIVATE = 'subscriptions_sign_up_enabled';

const withScript = (html: string, script: string) =>
    html.replace('<head>', `<head><script>${script}</script>`);

const modernHtml = withScript(
    MODERN.html,
    `window.__INITIAL_DATA__ = { appMetadata: { isTwoffice: false }, featureSwitchPayload: {
    features: { ${VIDEO}: false, ${VIEWS}: true, ${PRIVATE}: false, liste: ['a', 'b'] } } };
  window.flagsSeenByX = [__INITIAL_DATA__.featureSwitchPayload.features.${VIDEO}];`
);
const legacyHtml = withScript(
    LEGACY.html,
    `window.__INITIAL_STATE__ = { featureSwitch: {
    defaultConfig: { ancien_flag: { value: 3 } }, user: { config: {
      ${VIEWS}: { value: true }, nombre: { value: 5 } } } } };
  window.flagsSeenByX = [__INITIAL_STATE__.featureSwitch.user.config.${VIEWS}.value];`
);

test('lists the flags and changes none without a choice', async () => {
    await withX({ html: modernHtml }, async ({ page, popup, errors }) => {
        assert.deepEqual(await page.evaluate(() => window.flagsSeenByX), [false]);
        await popup.setViewportSize({ width: 700, height: 600 });
        await openPage(popup, 'Lab');
        assert.equal(await styleOf(popup, 'body', 'width'), '700px');
        await takeScreenshot(popup, 'popup-lab');
        const count = Object.keys({ ...DEFAULT_VALUES, [VIDEO]: false, liste: '' }).length;
        await popup.getByText(`Flags (${count})`).click();
        await takeScreenshot(popup, 'popup-lab-list');
        await popup.locator('#experiment-search').fill('liste');
        await popup.locator('#experiment-values li', { hasText: 'a, b' }).waitFor();
        assert.equal(await popup.locator('#experiment-values select').count(), 0);
        await popup.locator('#experiment-search').fill('SUBSCRIPTIONS_SIGN');
        assert.equal(await popup.locator('#experiment-values li').count(), 1);
        await popup.locator('#back').click();
        assert.equal(await styleOf(popup, 'body', 'width'), '372px');
        assert.deepEqual(errors, []);
    });
});

test('changes a flag on the next load, then restores it', async () => {
    await withX({ html: modernHtml }, async ({ page, popup, errors, readStore }) => {
        await openPage(popup, 'Lab');
        await popup.locator('#experiments').getByLabel('New video player').selectOption('on');
        await popup
            .locator('#experiments')
            .getByLabel('Grok instead of view counts')
            .selectOption('off');
        await popup.getByText(/^Flags/).click();
        await popup.locator('#experiment-search').fill(PRIVATE);
        await popup.getByLabel(PRIVATE, { exact: true }).selectOption('on');
        await page.waitForFunction(() =>
            localStorage.getItem('perchoir:experiments')?.includes('subscriptions')
        );
        await page.reload();
        await page.waitForSelector('.perchoir-tag button');
        const data = await page.evaluate(() => window.__INITIAL_DATA__);
        assert.equal(data?.featureSwitchPayload.features[VIDEO], true);
        assert.equal(data?.featureSwitchPayload.features[VIEWS], false);
        assert.equal(data?.featureSwitchPayload.features[PRIVATE], true);
        const { experimentValues } = await readStore('experimentValues');
        assert.equal(experimentValues[VIDEO], false);

        await page.route('**/1.1/help/settings.json*', route =>
            route.fulfill({
                headers: { 'access-control-allow-origin': 'https://x.com' },
                json: {
                    config: { [VIDEO]: { value: false }, [PRIVATE]: { value: false } },
                    versions: {}
                }
            })
        );
        const config = await page.evaluate(async () => {
            const response = await fetch('https://api.x.com/1.1/help/settings.json?a=1');
            return (await response.json()).config;
        });
        assert.deepEqual(config[VIDEO], { value: true });
        assert.deepEqual(config[PRIVATE], { value: true });

        await popup.setViewportSize({ width: 700, height: 600 });
        await popup.getByText('Changed (3)').click();
        const changedFlags = popup.locator('#experiment-values li');
        assert.equal(await changedFlags.count(), 3);
        await takeScreenshot(popup, 'popup-lab-changed');
        await changedFlags.locator(`select[name="${VIEWS}"]`).selectOption('on');
        await popup.waitForTimeout(300);
        assert.equal(await changedFlags.count(), 3);
        await changedFlags.locator(`select[name="${VIEWS}"]`).selectOption('x');
        await popup.getByText('Changed (2)').waitFor();
        assert.equal(await changedFlags.count(), 2);

        await popup.getByText('Reset all to X’s values').click();
        await popup.getByText('No changed flags').waitFor();
        await page.waitForFunction(() => localStorage.getItem('perchoir:experiments') === null);
        await page.reload();
        assert.deepEqual(await page.evaluate(() => window.flagsSeenByX), [false]);
        await popup.locator('#back').click();
        await homeButton(popup, 'Lab').getByText('Hidden X features').waitFor();
        assert.deepEqual(errors, []);
    });
});

test('changes any yes/no flag in the old design, but not the others', async () => {
    const settings = { experiments: { [VIEWS]: false, [PRIVATE]: true, nombre: true } };
    await withX({ html: legacyHtml, settings }, async ({ page, errors, readStore }) => {
        assert.deepEqual(await page.evaluate(() => window.flagsSeenByX), [false]);
        const config = await page.evaluate(
            () => window.__INITIAL_STATE__?.featureSwitch.user.config
        );
        assert.deepEqual(config?.[PRIVATE], { value: true });
        assert.deepEqual(config?.nombre, { value: 5 });
        const { experimentValues } = await readStore('experimentValues');
        assert.deepEqual(experimentValues, {
            ancien_flag: 3,
            nombre: 5,
            [VIEWS]: true
        });
        assert.deepEqual(errors, []);
    });
});

test('reloads the visible X tab from the Lab', async () => {
    await withX({ html: modernHtml }, async ({ page, popup, errors }) => {
        await popup.setViewportSize({ width: 700, height: 600 });
        await openPage(popup, 'Lab');
        assert.equal(await popup.locator('#reload-notice').isVisible(), false);
        await popup.locator('#experiments').getByLabel('New video player').selectOption('on');
        await popup.locator('#reload-notice').waitFor();
        await takeScreenshot(popup, 'popup-lab-reload');

        await popup.bringToFront();
        await popup.locator('#reload-x').click();
        await popup.getByText('Open an X tab first').waitFor();

        await page.bringToFront();
        await Promise.all([
            page.waitForEvent('load'),
            popup.locator('#reload-x').evaluate((button: HTMLElement) => button.click())
        ]);
        const data = await page.evaluate(() => window.__INITIAL_DATA__);
        assert.equal(data?.featureSwitchPayload.features[VIDEO], true);
        await popup.locator('#reload-notice').waitFor({ state: 'hidden' });
        assert.deepEqual(errors, []);
    });
});

test('applies on opening a flag changed without an X tab', async () => {
    const settings = { experiments: { [VIDEO]: true } };
    await withX({ html: modernHtml, settings }, async ({ page, errors }) => {
        const loads: string[] = [];
        page.on('load', () => loads.push(page.url()));
        const data = await page.evaluate(() => window.__INITIAL_DATA__);
        assert.equal(data?.featureSwitchPayload.features[VIDEO], true);
        await page.waitForTimeout(1500);
        assert.ok(loads.length <= 1, 'X se recharge en boucle');
        assert.deepEqual(errors, []);
    });
});

test('keeps a journal of the flags X changes', async () => {
    const newHtml = modernHtml.replace(`${VIDEO}: false`, `${VIDEO}: true, brand_new: false`);
    await withX({ html: modernHtml }, async ({ page, popup, errors }) => {
        await popup.setViewportSize({ width: 700, height: 600 });
        await openPage(popup, 'Lab');
        await popup.getByText('Journal (0)').click();
        await popup.getByText('No changes yet').waitFor();
        await page.route('https://x.com/home', route =>
            route.fulfill({ contentType: 'text/html; charset=utf-8', body: newHtml })
        );
        await page.reload();
        await popup.getByText('Journal (2)').waitFor();
        await popup.getByText('no → yes').waitFor();
        await popup.getByText('New: no').waitFor();
        await takeScreenshot(popup, 'popup-lab-journal');
        await popup.getByText('Clear the journal').click();
        await popup.getByText('Journal (0)').waitFor();
        assert.deepEqual(errors, []);
    });
});
