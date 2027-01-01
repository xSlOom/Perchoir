import * as Dom from '../../shared/dom.ts';
import * as ExperimentJournal from '../../shared/experiment-journal.ts';
import type { JournalEntry } from '../../shared/experiment-journal.ts';
import type { ExperimentValue } from '../../shared/experiments.ts';
import * as Store from '../../shared/store.ts';
import * as ExperimentSelect from '../experiment-select.ts';
import { byId } from '../popup-dom.ts';

const DAY_FORMAT = new Intl.DateTimeFormat('en', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
});

let entries: JournalEntry[] = [];

export const count = (): number => entries.length;

function describeChange({ before, after }: JournalEntry): string {
    const value = ExperimentSelect.describe(after);
    return before === null
        ? `New: ${value}`
        : `${ExperimentSelect.describe(before)} → ${value}`;
}

function createEntry(
    entry: JournalEntry,
    currentValue: ExperimentValue | undefined
): HTMLElement {
    const name = Dom.create('code', { textContent: entry.name });
    const change = Dom.create('span', { textContent: describeChange(entry) });
    const controls =
        typeof currentValue === 'boolean'
            ? [ExperimentSelect.createSelect(entry.name, currentValue)]
            : [];
    return Dom.create('li', {}, name, change, ...controls);
}

export function render(values: Record<string, ExperimentValue>): void {
    const items: HTMLElement[] = [];
    let lastDay = '';
    for (const entry of entries) {
        const day = DAY_FORMAT.format(entry.at);
        if (day !== lastDay)
            items.push(Dom.create('li', { className: 'day', textContent: day }));
        lastDay = day;
        items.push(createEntry(entry, values[entry.name]));
    }
    byId('journal-entries').replaceChildren(...items);
    byId('journal-empty').hidden = entries.length > 0;
    byId('journal-clear').hidden = entries.length === 0;
}

export async function load(): Promise<void> {
    entries = ExperimentJournal.sanitize(await Store.read('experimentJournal'));
}

export function init(): void {
    byId('journal-clear').addEventListener('click', () => Store.remove('experimentJournal'));
}
