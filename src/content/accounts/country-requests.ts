import type { AccountReply } from '../../shared/messages.ts';
import type { Quota } from '../../shared/types.ts';
import * as PageBridge from '../page-bridge.ts';
import * as Store from '../../shared/store.ts';
import * as Values from '../../shared/values.ts';

const MINUTE = 60 * 1000;
const QUOTA_PERIOD = 15 * MINUTE;
const MAX_REQUESTS_PER_PERIOD = 30;
const MAX_PAUSE = 24 * 60 * MINUTE;
const DELAY_BETWEEN_REQUESTS = 1500;
let queue: Promise<unknown> = Promise.resolve();
let lastRequestAt = 0;

export type CountryReply = AccountReply | { error: 'paused'; until: number };

const wait = (duration: number) => new Promise<void>(resolve => setTimeout(resolve, duration));

const numberOrZero = (value: unknown): number => (typeof value === 'number' ? value : 0);

async function readQuota(): Promise<Quota> {
    const stored = Values.asObject(await Store.read('quota'));
    const isRecent = (time: unknown): time is number =>
        typeof time === 'number' && Date.now() - time < QUOTA_PERIOD;
    return {
        calls: Values.asList(stored.calls).filter(isRecent),
        until: numberOrZero(stored.until)
    };
}

function endOfPause({ calls, until }: Quota): number | null {
    if (until > Date.now()) return until;
    const [oldestCall] = calls;
    const isQuotaReached = calls.length >= MAX_REQUESTS_PER_PERIOD;
    return isQuotaReached && oldestCall ? oldestCall + QUOTA_PERIOD : null;
}

async function pause(resetAt: number, quota: Quota): Promise<number> {
    const now = Date.now();
    const until = Values.clamp(resetAt, now + QUOTA_PERIOD, now + MAX_PAUSE);
    await Store.write({ quota: { ...quota, until } });
    return until;
}

async function request(handle: string): Promise<CountryReply> {
    const quota = await readQuota();
    const pausedUntil = endOfPause(quota);
    if (pausedUntil) return { error: 'paused', until: pausedUntil };

    await wait(Math.max(0, lastRequestAt + DELAY_BETWEEN_REQUESTS - Date.now()));
    lastRequestAt = Date.now();
    const usedQuota: Quota = {
        ...quota,
        calls: [...quota.calls, lastRequestAt],
        until: 0
    };
    await Store.write({ quota: usedQuota });

    const learnedUrl = await Store.read('aboutUrl');
    const reply = await PageBridge.findAccount(
        handle,
        typeof learnedUrl === 'string' ? learnedUrl : undefined
    );
    if (!('error' in reply)) return reply;
    const until = reply.error === 'limited' ? await pause(reply.resetAt ?? 0, usedQuota) : null;
    if (reply.error === 'changed') await Store.remove('aboutUrl');
    return until ? { error: 'paused', until } : reply;
}

export function enqueue(handle: string): Promise<CountryReply> {
    const reply = queue
        .then(() => request(handle))
        .catch((): CountryReply => ({ error: 'network' }));
    queue = reply;
    return reply;
}
