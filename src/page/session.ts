const KEPT_HEADERS = [
    'authorization',
    'x-twitter-auth-type',
    'x-twitter-active-user',
    'x-twitter-client-language'
];

let headers: Record<string, string> | null = null;

interface HeaderReader {
    get(name: string): string | null | undefined;
}

export function remember(requestHeaders: HeaderReader): void {
    if (!requestHeaders.get('authorization')) return;
    headers = {};
    for (const name of KEPT_HEADERS) {
        const value = requestHeaders.get(name);
        if (value) headers[name] = value;
    }
}

export function createHeaders(): Record<string, string> | null {
    const csrfToken = /(?:^|; )ct0=([^;]+)/.exec(document.cookie)?.[1];
    if (!headers || !csrfToken) return null;
    return { ...headers, 'x-csrf-token': csrfToken, 'content-type': 'application/json' };
}
