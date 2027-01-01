import * as Experiments from './experiments.ts';
import type { ExperimentValue } from './experiments.ts';
import * as Values from './values.ts';

export interface JournalEntry {
    at: number;
    name: string;
    before: ExperimentValue | null;
    after: ExperimentValue;
}

type ExperimentValues = Record<string, ExperimentValue>;

const MAX_ENTRIES = 300;
const MAX_NEW_FLAGS_AT_ONCE = 50;

const dayOf = ({ at }: JournalEntry): string => new Date(at).toDateString();

function parseEntry(raw: unknown): JournalEntry | null {
    const { at, name, before, after } = Values.asObject(raw);
    if (typeof at !== 'number' || typeof name !== 'string') return null;
    const values = Experiments.sanitizeValues({ [name]: after });
    const previous = Experiments.sanitizeValues({ [name]: before });
    const value = values[name];
    return value === undefined
        ? null
        : { at, name, before: previous[name] ?? null, after: value };
}

export function sanitize(raw: unknown): JournalEntry[] {
    const entries = Values.asList(raw).map(parseEntry).filter(Values.isPresent);
    const unique = new Map(
        entries.map(entry => [
            JSON.stringify([dayOf(entry), entry.name, entry.before, entry.after]),
            entry
        ])
    );
    return [...unique.values()]
        .sort((first, second) => second.at - first.at)
        .slice(0, MAX_ENTRIES);
}

export function compare(
    known: ExperimentValues,
    current: ExperimentValues,
    at: number
): JournalEntry[] {
    if (!Object.keys(known).length) return [];
    const entries = Object.entries(current)
        .filter(([name, after]) => known[name] !== after)
        .map(([name, after]) => ({ at, name, before: known[name] ?? null, after }));
    const isNew = ({ before }: JournalEntry) => before === null;
    const isOtherList = entries.filter(isNew).length > MAX_NEW_FLAGS_AT_ONCE;
    return isOtherList ? entries.filter(entry => !isNew(entry)) : entries;
}
