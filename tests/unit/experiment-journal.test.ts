import test from 'node:test';
import assert from 'node:assert/strict';
import * as ExperimentJournal from '../../src/shared/experiment-journal.ts';

test('records additions and changes, not the first list', () => {
    assert.deepEqual(ExperimentJournal.compare({}, { a: true }, 5), []);
    assert.deepEqual(
        ExperimentJournal.compare({ a: false, b: 1 }, { a: true, b: 1, c: 'x' }, 5),
        [
            { at: 5, name: 'a', before: false, after: true },
            { at: 5, name: 'c', before: null, after: 'x' }
        ]
    );
});

test('ignores additions when the list comes from another design', () => {
    const others = Object.fromEntries(
        Array.from({ length: 60 }, (_, i) => [`flag_${i}`, true])
    );
    const entries = ExperimentJournal.compare({ a: false }, { a: true, ...others }, 5);
    assert.deepEqual(entries, [{ at: 5, name: 'a', before: false, after: true }]);
});

test('cleans, sorts and deduplicates the journal', () => {
    const entry = { at: 5, name: 'a', before: null, after: true };
    const later = { at: 9, name: 'b', before: true, after: false };
    const journal = ExperimentJournal.sanitize([
        entry,
        { ...entry, at: 6 },
        later,
        { at: 'x' },
        3
    ]);
    assert.deepEqual(
        journal.map(({ at, name }) => [at, name]),
        [
            [9, 'b'],
            [6, 'a']
        ]
    );
});
