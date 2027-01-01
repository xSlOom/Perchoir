import test from 'node:test';
import assert from 'node:assert/strict';

import * as WordMatcher from '../../src/content/posts/word-matcher.ts';
const match = WordMatcher.create(['art', 'c++', 'été']);

test('finds a word regardless of case', () => {
    assert.equal(match('Art deco'), 'Art');
    assert.equal(match('some C++!'), 'C++');
    assert.equal(match('this ÉTÉ'), 'ÉTÉ');
});

test('ignores a word contained in another', () => {
    assert.equal(match('time to start'), null);
    assert.equal(match('répétées'), null);
});

test('finds nothing without words to filter', () => {
    assert.equal(WordMatcher.create([])('text'), null);
});
