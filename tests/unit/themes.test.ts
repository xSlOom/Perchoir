import test from 'node:test';
import assert from 'node:assert/strict';

import * as Themes from '../../src/shared/themes.ts';
import * as Colors from '../../src/shared/colors.ts';
import * as LegacyTheme from '../../src/content/styles/legacy-theme.ts';

test('keeps text readable in every theme', () => {
    for (const { name, colors } of Object.values(Themes.ALL)) {
        if (!colors) continue;
        assert.ok(Colors.contrast(colors.text, colors.bg) >= 7, name);
        assert.ok(Colors.contrast(colors.muted, colors.bg) >= 4.5, name);
        assert.ok(Colors.contrast(colors.muted, colors.surface) >= 4.5, name);
        assert.ok(Colors.contrast(colors.accent, colors.bg) >= 3, name);
    }
});

test('translates only the X colors to replace', () => {
    const colors = Themes.DARK_FALLBACK;
    const translate = (property: string, value: string) =>
        LegacyTheme.translateColor(property, value, 'dark', colors);
    assert.equal(translate('background-color', 'rgb(0, 0, 0)'), colors.bg);
    assert.equal(translate('background-color', 'rgba(0, 0, 0, 0)'), null);
    assert.equal(translate('color', 'rgb(15, 20, 25)'), null);
});
