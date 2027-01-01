import * as Selectors from './selectors.ts';

export interface AccountRow {
    row: Element;
    handle: string;
}

const HANDLE_TEXT = /^@(\w{1,15})$/;
const HANDLE_PATH = /^\/(\w{1,15})(?:\/|$)/;
const NOT_PROFILE_HEADER = [
    'article',
    'nav',
    'aside',
    'a',
    '[role="dialog"]',
    '[data-base-ui-portal]',
    Selectors.MARKED_SIDEBAR,
    Selectors.ACCOUNT_TAG
].join(',');

export const isModernDesign = () =>
    !!document.documentElement.dataset.appVersion ||
    !!document.querySelector(Selectors.MODERN_TIMELINE);

export const isLeaf = (element: Element): boolean => !element.childElementCount;
export const textOf = (element: Element): string => (element.textContent ?? '').trim();
const handleInText = (element: Element): string | null =>
    HANDLE_TEXT.exec(textOf(element))?.[1]?.toLowerCase() ?? null;
const handleElements = (root: Element): Element[] =>
    [...root.querySelectorAll('span,div,a')].filter(
        element => isLeaf(element) && handleInText(element)
    );

export function handleLineOf(row: Element): number {
    const handleElement = handleElements(row).at(-1);
    const line = [...row.children].findIndex(
        child => handleElement !== undefined && child.contains(handleElement)
    );
    return Math.max(line, 0) + 1;
}

function handleInLink(row: Element): string | null {
    const paths = [...row.querySelectorAll('a[href^="/"]')].map(
        link => link.getAttribute('href') ?? ''
    );
    const profilePath = paths.find(path => /^\/\w{1,15}$/.test(path));
    return profilePath?.slice(1).toLowerCase() ?? null;
}

function handleOfRow(row: Element): string | null {
    const lastHandleElement = handleElements(row).at(-1);
    return handleInLink(row) ?? (lastHandleElement ? handleInText(lastHandleElement) : null);
}

export function authorOf(post: Element): string | null {
    const row = post.querySelector(Selectors.AUTHOR_ROW);
    return row && handleOfRow(row);
}

export const visitedProfile = () =>
    HANDLE_PATH.exec(location.pathname)?.[1]?.toLowerCase() ?? null;

export const isByVisitedProfile = (post: Element): boolean =>
    authorOf(post) !== null && authorOf(post) === visitedProfile();

export const addressOf = (post: Element): string =>
    post.querySelector('a[href*="/status/"]')?.getAttribute('href') ??
    post.closest('[data-href]')?.getAttribute('data-href') ??
    '';

function findProfileHeaderRow(handle: string): Element | null {
    const isVisitedHandle = (element: Element) => handleInText(element) === handle;
    const legacyHeader = document.querySelector(Selectors.LEGACY_PROFILE_NAME);
    if (legacyHeader) {
        return handleElements(legacyHeader).findLast(isVisitedHandle)?.parentElement ?? null;
    }
    if (!document.querySelector('h1')) return null;
    const scope = document.querySelector('main') ?? document.body;
    const header = handleElements(scope).findLast(
        element => isVisitedHandle(element) && !element.closest(NOT_PROFILE_HEADER)
    );
    return header?.parentElement ?? null;
}

export function isProfilePage(): boolean {
    const profile = visitedProfile();
    return profile !== null && findProfileHeaderRow(profile) !== null;
}

export function markPageKind(): void {
    const { dataset } = document.documentElement;
    if (isProfilePage()) dataset.perchoirPage = 'profile';
    else delete dataset.perchoirPage;
}

export function accountRows(): AccountRow[] {
    const rows = [...document.querySelectorAll(Selectors.AUTHOR_ROW)]
        .map(row => ({ row, handle: handleOfRow(row) }))
        .filter((account): account is AccountRow => account.handle !== null);
    const profile = visitedProfile();
    const header = profile && findProfileHeaderRow(profile);
    return header ? [...rows, { row: header, handle: profile }] : rows;
}

export const timelineRows = (): HTMLElement[] => [
    ...document.querySelectorAll<HTMLElement>(Selectors.TIMELINE_ROW)
];

export const mainPostsIn = (row: Element): Element[] =>
    [...row.querySelectorAll(Selectors.POST)].filter(
        post => !post.parentElement?.closest(Selectors.POST)
    );

export const textIn = (row: Element): string =>
    [...row.querySelectorAll(Selectors.POST_TEXT)].map(text => text.textContent).join('\n');
