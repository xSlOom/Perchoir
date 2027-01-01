import * as Settings from './settings.ts';
import type { StoredRecord, UserSettings } from './types.ts';

const COUNTRY_PREFIX = 'c:';
const NOTE_PREFIX = 'n:';
const area = chrome.storage.local;

export const countryKey = (handle: string): string => COUNTRY_PREFIX + handle;
export const noteKey = (handle: string): string => NOTE_PREFIX + handle;

const withoutPrefix = (record: StoredRecord, prefix: string): StoredRecord =>
    Object.fromEntries(
        Object.entries(record)
            .filter(([key]) => key.startsWith(prefix))
            .map(([key, value]) => [key.slice(prefix.length), value])
    );

export const countriesIn = (record: StoredRecord) => withoutPrefix(record, COUNTRY_PREFIX);
export const notesIn = (record: StoredRecord) => withoutPrefix(record, NOTE_PREFIX);

export const read = async (key: string): Promise<unknown> =>
    (await area.get<StoredRecord>(key))[key];
export const readAll = (): Promise<StoredRecord> => area.get<StoredRecord>(null);
export const write = (values: StoredRecord): Promise<void> => area.set(values);
export const remove = (keys: string | string[]): Promise<void> => area.remove(keys);

export const readSettings = async (): Promise<UserSettings> =>
    Settings.sanitize(await read('settings'));
export const writeSettings = (settings: UserSettings): Promise<void> => write({ settings });

export function onChange(listener: (values: StoredRecord) => void): void {
    chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName !== 'local') return;
        const values = Object.entries(changes).map(([key, { newValue }]) => [key, newValue]);
        listener(Object.fromEntries(values));
    });
}
