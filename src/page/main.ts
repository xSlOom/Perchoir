import * as Json from '../shared/json.ts';
import { PAGE_MESSAGE_EVENT, PAGE_REQUEST_EVENT } from '../shared/messages.ts';
import type { AccountReply, PageMessage, VideoReply } from '../shared/messages.ts';
import * as Values from '../shared/values.ts';
import * as Accounts from './accounts.ts';
import * as ApiUrl from './api-url.ts';
import type { ApiRequest } from './api-url.ts';
import * as Experiments from './experiments.ts';
import * as NetworkObserver from './network-observer.ts';
import * as Videos from './videos.ts';

const PRIVATE_OPERATION = /Dm|XChat|Inbox/;

function send(message: PageMessage): void {
    const detail = JSON.stringify(message);
    document.dispatchEvent(new CustomEvent(PAGE_MESSAGE_EVENT, { detail }));
}

function reportAccount(url: URL, body: unknown): void {
    const { screenName } = ApiUrl.variablesOf(url);
    const account = Accounts.parse(body, String(screenName ?? ''));
    if (account) send({ type: 'account', account, url: url.href });
}

const reportExperiments = (values: Record<string, unknown>) =>
    send({ type: 'experiments', values });

function inspectResponse({ url, operation }: ApiRequest, text: string): void {
    if (!PRIVATE_OPERATION.test(operation)) Videos.collect(text);
    if (operation === ApiUrl.ABOUT_OPERATION) reportAccount(url, Json.parse(text));
}

async function findAccount(handle: string, learnedUrl: unknown): Promise<AccountReply> {
    const url = typeof learnedUrl === 'string' ? learnedUrl : undefined;
    try {
        return await Accounts.request(handle, url, NetworkObserver.nativeFetch);
    } catch {
        return { error: 'network' };
    }
}

async function answer(
    request: Record<string, unknown>
): Promise<AccountReply | VideoReply | null> {
    const { type, videoId, handle, learnedUrl } = request;
    if (type === 'find-video' && typeof videoId === 'string' && /^\d{1,25}$/.test(videoId)) {
        return { url: Videos.findUrl(videoId) };
    }
    if (type === 'find-account' && typeof handle === 'string' && /^\w{1,15}$/.test(handle)) {
        return findAccount(handle, learnedUrl);
    }
    return null;
}

async function handleRequest(event: Event): Promise<void> {
    const request = Values.asObject(Json.parse((event as CustomEvent).detail));
    const reply = await answer(request);
    if (reply) send({ type: 'reply', id: Number(request.id), reply });
}

document.addEventListener(PAGE_REQUEST_EVENT, handleRequest);
NetworkObserver.observe(inspectResponse, reportExperiments);
Experiments.watchInitialValues(reportExperiments);
