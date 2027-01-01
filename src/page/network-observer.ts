import * as ApiUrl from './api-url.ts';
import type { ApiRequest } from './api-url.ts';
import * as Experiments from './experiments.ts';
import * as Session from './session.ts';

type ResponseListener = (request: ApiRequest, text: string) => void;

type ExperimentsListener = (values: Record<string, unknown>) => void;

interface ObservedXhr {
    request: ApiRequest;
    headers: Map<string, string>;
}

export const nativeFetch = window.fetch;

function observeFetch(onResponse: ResponseListener, onExperiments: ExperimentsListener): void {
    async function inspect(
        input: RequestInfo | URL,
        init: RequestInit | undefined,
        pendingResponse: Promise<Response>
    ): Promise<void> {
        const original = input instanceof Request ? input : null;
        const request = ApiUrl.parse(original?.url ?? String(input));
        if (!request) return;
        Session.remember(new Headers(init?.headers ?? original?.headers));
        const response = await pendingResponse;
        if (response.ok) onResponse(request, await response.clone().text());
    }

    window.fetch = function (this: unknown, ...args: Parameters<typeof fetch>) {
        const pendingResponse = nativeFetch.apply(this as Window, args);
        const [input] = args;
        if (Experiments.isSettingsUrl(input instanceof Request ? input.url : String(input))) {
            return pendingResponse.then(response =>
                Experiments.adjustSettings(response, onExperiments)
            );
        }
        inspect(...args, pendingResponse).catch(() => {});
        return pendingResponse;
    };
}

function readText(xhr: XMLHttpRequest): string {
    if (xhr.responseType === 'json') return JSON.stringify(xhr.response);
    return ['', 'text'].includes(xhr.responseType) ? xhr.responseText : '';
}

function observeXhr(onResponse: ResponseListener): void {
    const observedXhrs = new WeakMap<XMLHttpRequest, ObservedXhr>();
    const prototype = XMLHttpRequest.prototype;
    const { open, setRequestHeader, send } = prototype;

    prototype.open = function (this: XMLHttpRequest, ...args: unknown[]) {
        const request = ApiUrl.parse(String(args[1]));
        if (request) observedXhrs.set(this, { request, headers: new Map() });
        else observedXhrs.delete(this);
        return Reflect.apply(open, this, args);
    };

    prototype.setRequestHeader = function (name, value) {
        observedXhrs.get(this)?.headers.set(String(name).toLowerCase(), String(value));
        return setRequestHeader.call(this, name, value);
    };

    prototype.send = function (body) {
        const observed = observedXhrs.get(this);
        if (observed) {
            Session.remember(observed.headers);
            const inspect = () => onResponse(observed.request, readText(this));
            this.addEventListener('load', inspect, { once: true });
        }
        return send.call(this, body);
    };
}

export function observe(
    onResponse: ResponseListener,
    onExperiments: ExperimentsListener
): void {
    observeFetch(onResponse, onExperiments);
    observeXhr(onResponse);
}
