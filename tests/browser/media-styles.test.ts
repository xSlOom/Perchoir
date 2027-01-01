import test from 'node:test';
import assert from 'node:assert/strict';
import { withX, styleOf } from '../support/browser.ts';
import { DESIGNS } from '../support/x-pages.ts';

for (const design of DESIGNS) {
    test(`limits, rounds and blurs media, ${design.name}`, async () => {
        const settings = { ui: { mediaHeight: 200, mediaCorners: 'round', blurMedia: true } };
        await withX({ html: design.html, settings }, async ({ page, errors }) => {
            await page.locator('.photos[data-perchoir-media]').waitFor();
            await page.mouse.move(1390, 790);
            assert.equal(await styleOf(page, '.photo', 'filter'), 'blur(24px)');
            assert.equal(await styleOf(page, 'video', 'filter'), 'blur(24px)');
            assert.equal(await styleOf(page, '.avatar', 'filter'), 'none');
            assert.match(String(await styleOf(page, '.photos', 'clipPath')), /28px/);
            assert.match(String(await styleOf(page, '.photos', 'maxWidth')), /px$/);

            await page.locator('.photos').hover();
            assert.equal(await styleOf(page, '.photo', 'filter'), 'none');
            assert.equal(await styleOf(page, 'video', 'filter'), 'blur(24px)');
            assert.deepEqual(errors, []);
        });
    });
}
