import * as State from '../state.ts';
import * as XPage from '../x/x-page.ts';
import * as CountryLookup from './country-lookup.ts';

const CHECK_INTERVAL = 1000;
const READING_TIME = 2000;
const DELAY_BETWEEN_LOOKUPS = 8000;
const triedHandles = new Set<string>();
let visibleSince = new Map<string, number>();
let nextLookupAt = 0;

const isReading = () => document.visibilityState === 'visible' && document.hasFocus();

function isOnScreen(row: Element): boolean {
    const { top, bottom, height } = row.getBoundingClientRect();
    return height > 0 && top >= 0 && bottom <= window.innerHeight;
}

function trackVisibleAccounts(): void {
    const now = Date.now();
    const handles = XPage.accountRows()
        .filter(({ row }) => isOnScreen(row))
        .map(({ handle }) => handle);
    visibleSince = new Map(handles.map(handle => [handle, visibleSince.get(handle) ?? now]));
}

function findAccountBeingRead(): string | undefined {
    const isCandidate = ([handle, since]: [string, number]) =>
        Date.now() - since >= READING_TIME &&
        !triedHandles.has(handle) &&
        !State.countryOf(handle);
    return [...visibleSince].find(isCandidate)?.[0];
}

async function check(): Promise<void> {
    const { country, autoCountry } = State.settings;
    if (!country || !autoCountry || !isReading()) {
        visibleSince.clear();
        return;
    }
    trackVisibleAccounts();
    if (Date.now() < nextLookupAt) return;
    const handle = findAccountBeingRead();
    if (!handle) return;
    nextLookupAt = Infinity;
    const isAnswered = await CountryLookup.requestAutomatically(handle);
    if (isAnswered) triedHandles.add(handle);
    nextLookupAt = Date.now() + DELAY_BETWEEN_LOOKUPS;
}

export function watch(): void {
    setInterval(check, CHECK_INTERVAL);
}
