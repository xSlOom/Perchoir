import * as Json from '../shared/json.ts';
import { PAGE_MESSAGE_EVENT, PAGE_REQUEST_EVENT } from '../shared/messages.ts';
import type { AccountReply, PageRequest, VideoReply } from '../shared/messages.ts';
import * as Values from '../shared/values.ts';

const REPLY_TIMEOUT = 20000;
const MAX_URL_LENGTH = 2000;

type AccountListener = (account: unknown, learnedUrl: string | null) => void;

const pendingReplies = new Map<unknown, (reply: unknown) => void>();
const experimentListeners: ((values: unknown) => void)[] = [];
const accountListeners: AccountListener[] = [];
let lastId = 0;

function ask(request: PageRequest): Promise<unknown> {
    return new Promise(resolve => {
        const id = ++lastId;
        const settle = (reply: unknown) => {
            if (pendingReplies.delete(id)) resolve(reply);
        };
        pendingReplies.set(id, settle);
        setTimeout(() => settle(null), REPLY_TIMEOUT);
        const detail = JSON.stringify({ ...request, id });
        document.dispatchEvent(new CustomEvent(PAGE_REQUEST_EVENT, { detail }));
    });
}

function handleMessage(event: Event): void {
    const message = Values.asObject(Json.parse((event as CustomEvent).detail));
    if (message.type === 'reply') pendingReplies.get(message.id)?.(message.reply);
    if (message.type === 'experiments') {
        experimentListeners.forEach(listener => listener(message.values));
    }
    if (message.type === 'account') {
        const { url } = message;
        const learnedUrl = typeof url === 'string' && url.length < MAX_URL_LENGTH ? url : null;
        accountListeners.forEach(listener => listener(message.account, learnedUrl));
    }
}

export async function findAccount(handle: string, learnedUrl?: string): Promise<AccountReply> {
    const reply = await ask({ type: 'find-account', handle, learnedUrl });
    return (reply as AccountReply | null) ?? { error: 'network' };
}

export async function findVideoUrl(videoId: string): Promise<string | null> {
    const reply = await ask({ type: 'find-video', videoId });
    return (reply as VideoReply | null)?.url ?? null;
}

export function onAccountSeen(listener: AccountListener): void {
    accountListeners.push(listener);
}

export function onExperimentsSeen(listener: (values: unknown) => void): void {
    experimentListeners.push(listener);
}

document.addEventListener(PAGE_MESSAGE_EVENT, handleMessage);
