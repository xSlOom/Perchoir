export const PAGE_REQUEST_EVENT = 'perchoir:to-page';
export const PAGE_MESSAGE_EVENT = 'perchoir:from-page';
export const RELOAD_MESSAGE = 'reload-page';
export const PRESENCE_MESSAGE = 'check-presence';
export const EXPERIMENT_CHOICES_KEY = 'perchoir:experiments';

export interface Account {
    handle: string;
    place: string;
    source: string;
    accurate: boolean;
}

export type AccountError =
    'session' | 'limited' | 'changed' | 'refused' | 'unavailable' | 'network';

export type AccountReply = { account: Account } | { error: AccountError; resetAt?: number };
export type VideoReply = { url: string | null };

export type PageRequest =
    | { type: 'find-account'; handle: string; learnedUrl?: string }
    | { type: 'find-video'; videoId: string };

export type PageMessage =
    | { type: 'reply'; id: number; reply: unknown }
    | { type: 'account'; account: Account; url: string }
    | { type: 'experiments'; values: Record<string, unknown> };

export interface DownloadItem {
    urls: string[];
    filename: string;
}

export interface DownloadRequest {
    type: 'download';
    items: DownloadItem[];
}

export interface DownloadReport {
    saved: number;
    inProgress: boolean;
    canceled: boolean;
}
