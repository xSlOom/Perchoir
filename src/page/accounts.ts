import type { Account, AccountReply } from '../shared/messages.ts';
import * as Json from '../shared/json.ts';
import * as Values from '../shared/values.ts';
import * as ApiUrl from './api-url.ts';
import * as Session from './session.ts';

const DEFAULT_PATH = `/i/api/graphql/XRqGa7EeokUU5kppkh13EA/${ApiUrl.ABOUT_OPERATION}`;
const TIMEOUT = 15000;

const textOr = (value: unknown, fallback: string): string =>
    typeof value === 'string' ? value : fallback;

export function parse(body: unknown, requestedHandle: string): Account | null {
    const data = Values.asObject(Values.asObject(body).data);
    const user = Values.asObject(data.user_result_by_screen_name).result;
    if (!Values.isObject(user) || user.__typename === 'UserUnavailable') return null;
    const profile = Values.asObject(user.about_profile);
    const handle =
        Values.asObject(user.core).screen_name ?? Values.asObject(user.legacy).screen_name;
    return {
        handle: textOr(handle, requestedHandle),
        place: textOr(profile.account_based_in, ''),
        source: textOr(profile.source, ''),
        accurate: profile.location_accurate !== false
    };
}

function buildUrl(handle: string, learnedUrl = ''): string {
    const learned = ApiUrl.parse(learnedUrl);
    const url =
        learned?.operation === ApiUrl.ABOUT_OPERATION
            ? learned.url
            : new URL(DEFAULT_PATH, location.origin);
    const variables = { ...ApiUrl.variablesOf(url), screenName: handle };
    url.searchParams.set('variables', JSON.stringify(variables));
    return url.href;
}

function describeHttpError(response: Response): AccountReply {
    if (response.status === 429) {
        const resetAt = Number(response.headers.get('x-rate-limit-reset')) * 1000;
        return { error: 'limited', resetAt: resetAt || 0 };
    }
    return { error: [400, 404].includes(response.status) ? 'changed' : 'refused' };
}

export async function request(
    handle: string,
    learnedUrl: string | undefined,
    nativeFetch: typeof fetch
): Promise<AccountReply> {
    const headers = Session.createHeaders();
    if (!headers) return { error: 'session' };
    const response = await nativeFetch.call(window, buildUrl(handle, learnedUrl), {
        credentials: 'include',
        headers,
        signal: AbortSignal.timeout(TIMEOUT)
    });
    if (!response.ok) return describeHttpError(response);
    const account = parse(Json.parse(await response.text()), handle);
    if (!account) return { error: 'unavailable' };
    if (account.handle.toLowerCase() !== handle) return { error: 'refused' };
    return { account: { ...account, handle } };
}
