import test from 'node:test';
import assert from 'node:assert/strict';
import { withX, tagOf, takeScreenshot } from '../support/browser.ts';
import { DESIGNS } from '../support/x-pages.ts';

const STACKED_AUTHOR = `<style>
  [data-testid="User-Name"], .x-middot-group {
    flex-direction: column; align-items: flex-start; width: fit-content;
  }
</style>`;

for (const design of DESIGNS) {
    test(`keeps the icons next to the handle on a post page, ${design.name}`, async () => {
        const html = design.html.replace('</head>', `${STACKED_AUTHOR}</head>`);
        await withX({ html }, async ({ page, errors }) => {
            const [handle] = design.handles;
            const tag = await tagOf(page, handle).boundingBox();
            const text = await page
                .getByText(`@${handle}`, { exact: true })
                .first()
                .boundingBox();
            assert.ok(tag && text);
            const distance = tag.y + tag.height / 2 - (text.y + text.height / 2);
            assert.ok(Math.abs(distance) < 4, `vertical offset: ${distance} px`);
            assert.ok(tag.x >= text.x + text.width, 'the icons follow the handle');
            assert.ok(tag.x < text.x + text.width + 60, 'the icons stay close');
            await takeScreenshot(page, `post-${design.postId}`);
            assert.deepEqual(errors, []);
        });
    });
}
