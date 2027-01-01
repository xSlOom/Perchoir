import * as Countries from '../shared/countries.ts';
import * as Handles from '../shared/handles.ts';
import * as Notes from '../shared/notes.ts';
import * as Settings from '../shared/settings.ts';
import * as Store from '../shared/store.ts';
import type {
    Country,
    FavoriteEmoji,
    FavoriteGif,
    Note,
    StoredRecord,
    UserSettings
} from '../shared/types.ts';
import * as Values from '../shared/values.ts';

const DAY = 24 * 60 * 60 * 1000;
const COUNTRY_LIFETIME = 30 * DAY;
const MISSING_COUNTRY_LIFETIME = DAY;
const MAX_TEXT_LENGTH = 80;

const countries = new Map<string, Country>();
const notes = new Map<string, Note>();
const listeners: (() => void)[] = [];

export let settings: UserSettings = Settings.DEFAULTS;
export let revision = 0;

const ignoreReloadedExtension = () => {};
const write = (values: StoredRecord) => Store.write(values).catch(ignoreReloadedExtension);
const remove = (keys: string | string[]) => Store.remove(keys).catch(ignoreReloadedExtension);

export function touch(): void {
    revision++;
    listeners.forEach(listener => listener());
}

export function onChange(listener: () => void): void {
    listeners.push(listener);
}

function parseCountry(raw: unknown): Country | null {
    if (!Values.isObject(raw) || typeof raw.at !== 'number') return null;
    return {
        place: Values.trimmedText(raw.place, MAX_TEXT_LENGTH),
        source: Values.trimmedText(raw.source, MAX_TEXT_LENGTH),
        accurate: raw.accurate !== false,
        at: raw.at
    };
}

function isFresh(country: Country): boolean {
    const lifetime = country.place ? COUNTRY_LIFETIME : MISSING_COUNTRY_LIFETIME;
    return Date.now() - country.at < lifetime;
}

function setOrDelete<T>(map: Map<string, T>, key: string, value: T | null): void {
    if (value) map.set(key, value);
    else map.delete(key);
}

function applyNotes(rawNotes: StoredRecord): void {
    for (const [handle, note] of Object.entries(rawNotes)) {
        setOrDelete(notes, handle, Notes.sanitize(note));
    }
}

function applyStoredCountries(rawCountries: StoredRecord): void {
    const expiredKeys: string[] = [];
    for (const [handle, raw] of Object.entries(rawCountries)) {
        const country = parseCountry(raw);
        if (country && isFresh(country)) countries.set(handle, country);
        else expiredKeys.push(Store.countryKey(handle));
    }
    if (expiredKeys.length) remove(expiredKeys);
}

function handleStoreChange(changes: StoredRecord): void {
    if ('settings' in changes) settings = Settings.sanitize(changes.settings);
    applyNotes(Store.notesIn(changes));
    for (const [handle, raw] of Object.entries(Store.countriesIn(changes))) {
        setOrDelete(countries, handle, parseCountry(raw));
    }
    touch();
}

export async function load(): Promise<void> {
    const stored = await Store.readAll();
    settings = Settings.sanitize(stored.settings);
    applyNotes(Store.notesIn(stored));
    applyStoredCountries(Store.countriesIn(stored));
    Store.onChange(handleStoreChange);
}

export const countryOf = (handle: string): Country | undefined => countries.get(handle);
export const noteOf = (handle: string): Note | undefined => notes.get(handle);

export function rememberCountry(account: unknown): void {
    const source = Values.asObject(account);
    const handle = Handles.normalize(source.handle);
    const country = parseCountry({ ...source, at: Date.now() });
    if (!handle || !country) return;
    countries.set(handle, country);
    write({ [Store.countryKey(handle)]: country });
    touch();
}

export function saveNote(handle: string, note: Note | null): void {
    const key = Store.noteKey(handle);
    if (note) write({ [key]: note });
    else remove(key);
}

export const isPlaceHidden = (place: string): boolean =>
    settings.places.includes(Countries.placeKey(place));

export async function togglePlace(place: string): Promise<void> {
    const key = Countries.placeKey(place);
    const latest = await Store.readSettings();
    const places = latest.places.includes(key)
        ? latest.places.filter(other => other !== key)
        : [...latest.places, key];
    await Store.writeSettings({ ...latest, places });
}

export async function toggleEmoji(emoji: FavoriteEmoji): Promise<boolean> {
    const latest = await Store.readSettings();
    const others = latest.favoriteEmojis.filter(({ code }) => code !== emoji.code);
    const isKnown = others.length < latest.favoriteEmojis.length;
    if (!isKnown && others.length >= Settings.MAX_FAVORITE_EMOJIS) return false;
    const favoriteEmojis = isKnown ? others : [...others, emoji];
    await Store.writeSettings({ ...latest, favoriteEmojis });
    return true;
}

export async function toggleGif(gif: FavoriteGif): Promise<boolean> {
    const latest = await Store.readSettings();
    const others = latest.favoriteGifs.filter(({ id }) => id !== gif.id);
    const isKnown = others.length < latest.favoriteGifs.length;
    if (!isKnown && others.length >= Settings.MAX_FAVORITE_GIFS) return false;
    const favoriteGifs = isKnown ? others : [gif, ...others];
    await Store.writeSettings({ ...latest, favoriteGifs });
    return true;
}
