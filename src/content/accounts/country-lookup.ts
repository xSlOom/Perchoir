import type { AccountError } from '../../shared/messages.ts';
import type { Country } from '../../shared/types.ts';
import type { CountryReply, RequestOrigin } from './country-requests.ts';
import * as CountryRequests from './country-requests.ts';
import * as Toast from '../overlay/toast.ts';
import * as State from '../state.ts';

type LookupError = Extract<CountryReply, { error: string }>;

const ERROR_MESSAGES: Record<AccountError, string> = {
    session: 'X session not detected. Log in and reload the page.',
    changed:
        'X changed its request. Open the “About” page and Perchoir will read the country from it.',
    refused: 'X refused the request.',
    unavailable: 'This account is not available.',
    limited: 'X is limiting requests. Try again later.',
    network: 'X did not respond. Try again later.'
};
const ERRORS_SOLVED_BY_ABOUT_PAGE: AccountError[] = ['changed', 'refused'];
const handlesInProgress = new Set<string>();

export function describe(handle: string, { place, source, accurate }: Country): string {
    if (!place) return `X gives no country for @${handle}.`;
    const sentences = [
        `@${handle}: ${place}, according to X.`,
        source && `Connected via: ${source}.`,
        !accurate && 'X warns that this location may be wrong (VPN or proxy).'
    ];
    return sentences.filter(Boolean).join(' ');
}

function showCountry(handle: string, country: Country): void {
    const action = {
        text: State.isPlaceHidden(country.place)
            ? 'Stop hiding this country'
            : 'Hide this country',
        run: () => State.togglePlace(country.place)
    };
    Toast.show(describe(handle, country), country.place ? action : null);
}

function showError(handle: string, reply: LookupError): void {
    if (reply.error === 'paused') {
        const minutes = Math.max(1, Math.ceil((reply.until - Date.now()) / 60000));
        Toast.show(`Paused to protect your account. Try again in ${minutes} min.`);
        return;
    }
    const aboutPage = { href: `/${handle}/about`, text: 'Open “About”' };
    const action = ERRORS_SOLVED_BY_ABOUT_PAGE.includes(reply.error) ? aboutPage : null;
    Toast.show(ERROR_MESSAGES[reply.error], action);
}

async function request(handle: string, origin: RequestOrigin): Promise<CountryReply> {
    handlesInProgress.add(handle);
    State.touch();
    const reply = await CountryRequests.enqueue(handle, origin);
    handlesInProgress.delete(handle);
    State.touch();
    if ('account' in reply) State.rememberCountry(reply.account);
    return reply;
}

async function requestOnClick(handle: string): Promise<void> {
    if (handlesInProgress.has(handle)) return;
    const reply = await request(handle, 'click');
    if ('error' in reply) showError(handle, reply);
}

export async function requestAutomatically(handle: string): Promise<boolean> {
    if (handlesInProgress.has(handle)) return false;
    const reply = await request(handle, 'automatic');
    if (!('error' in reply)) return true;
    if (CountryRequests.ERRORS_SUSPENDING_AUTOMATIC_REQUESTS.includes(reply.error)) {
        Toast.show('X refused a request. Automatic countries are paused for 24 h.');
    }
    return reply.error !== 'paused';
}

export function showOrRequest(handle: string): void {
    const country = State.countryOf(handle);
    if (country) showCountry(handle, country);
    else requestOnClick(handle);
}

export const isInProgress = (handle: string): boolean => handlesInProgress.has(handle);
