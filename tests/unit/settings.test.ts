import test from 'node:test';
import assert from 'node:assert/strict';

import * as Settings from '../../src/shared/settings.ts';
import * as Notes from '../../src/shared/notes.ts';

test('uses default values without settings', () => {
    assert.deepEqual(Settings.sanitize(null), Settings.DEFAULTS);
});

test('replaces invalid values', () => {
    const settings = Settings.sanitize({
        theme: '__proto__',
        custom: { bg: 'red;}' },
        ui: { width: 9999, textSize: 999, ads: 'yes', avatars: true }
    });
    assert.equal(settings.theme, 'none');
    assert.equal(settings.custom.bg, Settings.DEFAULTS.custom.bg);
    assert.equal(settings.ui.width, 1000);
    assert.equal(settings.ui.textSize, 150);
    assert.equal(settings.ui.ads, true);
    assert.equal(settings.ui.avatars, 'default');
});

test('cleans and deduplicates lists', () => {
    const settings = Settings.sanitize({
        words: [' a ', 'a', 3, ''],
        places: ['Japan', 'JP', 'South Asia', 4],
        allow: ['@Bob', 'bob', 'not valid']
    });
    assert.deepEqual(settings.words, ['a']);
    assert.deepEqual(settings.places, ['JP', 'South Asia']);
    assert.deepEqual(settings.allow, ['bob']);
});

test('rejects empty notes and unknown colors', () => {
    assert.equal(Notes.sanitize({ label: ' ' }), null);
    assert.equal(Notes.sanitize({ label: 'friend', color: 'url(x)' })?.color, Notes.COLORS[0]);
});

test('migrates the former compact mode and cleans the new settings', () => {
    assert.equal(Settings.sanitize({ ui: { compact: true } }).ui.layout, 'compact');
    assert.equal(
        Settings.sanitize({ ui: { compact: true, layout: 'list' } }).ui.layout,
        'list'
    );
    const { ui } = Settings.sanitize({
        ui: { layout: 'x', mediaHeight: 5, mediaCorners: 3, hiddenMenu: ['jobs', 'home', 4] }
    });
    assert.equal(ui.layout, 'default');
    assert.equal(ui.mediaHeight, 200);
    assert.equal(ui.mediaCorners, 'default');
    assert.deepEqual(ui.hiddenMenu, ['jobs']);
});

test('keeps the chosen theme when its identifier was renamed', () => {
    assert.equal(Settings.sanitize({ theme: 'foret' }).theme, 'forest');
    assert.equal(Settings.sanitize({ theme: 'constructor' }).theme, 'none');
});

test('keeps an empty list of GIF categories and restores a missing one', () => {
    assert.deepEqual(Settings.sanitize({ gifCategories: [] }).gifCategories, []);
    assert.deepEqual(Settings.sanitize({ gifCategories: [' Cat ', 'Cat', 4] }).gifCategories, [
        'Cat'
    ]);
    assert.equal(Settings.sanitize({}).gifCategories.length, 9);
});

test('rejects invalid favorite emojis and duplicates', () => {
    const grin = { name: 'Grin', code: '1f601' };
    const favoriteEmojis = [grin, grin, { name: 'x', code: '../a' }, { code: '1f602' }, 4];
    assert.deepEqual(Settings.sanitize({ favoriteEmojis }).favoriteEmojis, [grin]);
});

test('rejects invalid favorite GIFs and duplicates', () => {
    const cat = { id: 'abc123', title: 'Cat' };
    const favoriteGifs = [cat, cat, { id: '../a', title: 'x' }, { title: 'x' }, null];
    assert.deepEqual(Settings.sanitize({ favoriteGifs }).favoriteGifs, [cat]);
});
