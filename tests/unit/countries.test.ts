import test from 'node:test';
import assert from 'node:assert/strict';

import * as Countries from '../../src/shared/countries.ts';

test('recognizes countries in English, in French and by their variants', () => {
    const expectedCodes = {
        France: 'FR',
        'United States': 'US',
        USA: 'US',
        'United Kingdom': 'GB',
        Germany: 'DE',
        Allemagne: 'DE',
        Russia: 'RU',
        'Russian Federation': 'RU',
        Turkey: 'TR',
        Türkiye: 'TR',
        'Hong Kong': 'HK',
        'Viet Nam': 'VN',
        Korea: 'KR',
        "Côte d'Ivoire": 'CI',
        'The Netherlands': 'NL',
        'Bosnia and Herzegovina': 'BA'
    };
    for (const [name, code] of Object.entries(expectedCodes)) {
        assert.equal(Countries.codeOf(name), code, name);
    }
});

test('gives no code to regions', () => {
    for (const name of ['South Asia', 'Europe', '', null]) {
        assert.equal(Countries.codeOf(name), null);
    }
});

test('builds the flag address', () => {
    assert.match(Countries.flagUrl('FR'), /\/1f1eb-1f1f7\.svg$/);
});

test('offers a list of countries that are all recognizable', () => {
    const names = Countries.listNames();
    assert.ok(names.length > 190);
    assert.ok(names.includes('Japan'));
    for (const name of names) assert.ok(Countries.codeOf(name), name);
});
