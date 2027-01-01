import * as Json from '../shared/json.ts';
import * as Values from '../shared/values.ts';

const API_HOSTS = ['x.com', 'twitter.com', 'api.x.com'];
const GRAPHQL_PATH = /^(?:\/i\/api)?\/graphql\/[\w-]{10,60}\/(\w+)$/;

export const ABOUT_OPERATION = 'AboutAccountQuery';

export interface ApiRequest {
    url: URL;
    operation: string;
}

export function parse(text: string): ApiRequest | null {
    if (!URL.canParse(text, location.href)) return null;
    const url = new URL(text, location.href);
    const isApi = url.protocol === 'https:' && API_HOSTS.includes(url.hostname);
    const operation = isApi ? GRAPHQL_PATH.exec(url.pathname)?.[1] : null;
    return operation ? { url, operation } : null;
}

export const variablesOf = (url: URL) =>
    Values.asObject(Json.parse(url.searchParams.get('variables')));
