import type { UserSettings } from '../../shared/types.ts';
import * as MediaFinder from '../media/media-finder.ts';
import * as Selectors from '../x/selectors.ts';
import * as XPage from '../x/x-page.ts';

const REPOST_LABEL = /repost|retweet/i;
const VERIFIED_LABEL = /v[eé]rifi|certifi/i;
const STATUS_PAGE = /^\/\w{1,15}\/status\/(\d+)/;
const openedPostIds = new Set<string>();

const comesBefore = (element: Element, other: Element): boolean =>
    !!(element.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING);

function findRepostLabel(post: Element): Element | null {
    const legacyLabel = post.querySelector(Selectors.LEGACY_POST_CONTEXT);
    if (legacyLabel) return REPOST_LABEL.test(XPage.textOf(legacyLabel)) ? legacyLabel : null;
    const author = post.querySelector(Selectors.AUTHOR_ROW);
    if (!author) return null;
    const isRepostLabel = (element: Element) =>
        comesBefore(element, author) &&
        !element.contains(author) &&
        (element.matches(Selectors.REPOST_ICON) ||
            (XPage.isLeaf(element) && REPOST_LABEL.test(XPage.textOf(element))));
    return [...post.querySelectorAll('span,div,a,svg')].find(isRepostLabel) ?? null;
}

export function reposterOf(post: Element): string | null {
    const path = findRepostLabel(post)?.closest('a')?.getAttribute('href') ?? '';
    return /^\/(\w{1,15})$/.exec(path)?.[1]?.toLowerCase() ?? null;
}

const isQuote = (post: Element): boolean =>
    post.querySelectorAll(Selectors.LEGACY_AUTHOR_ROW).length > 1 ||
    !!post.querySelector(Selectors.MODERN_QUOTE);

function hasOwnText(post: Element): boolean {
    return [...post.querySelectorAll(Selectors.POST_TEXT)].some(
        text => XPage.textOf(text) !== '' || !!text.querySelector('img')
    );
}

const isMediaWithoutText = (post: Element): boolean =>
    !hasOwnText(post) &&
    (!!post.querySelector('video') || MediaFinder.findInPost(post).length > 0);

function isVerified(post: Element): boolean {
    const author = post.querySelector(Selectors.AUTHOR_ROW);
    if (!author) return false;
    if (author.querySelector(Selectors.LEGACY_VERIFIED_BADGE)) return true;
    return [...author.querySelectorAll('[aria-label]')].some(element =>
        VERIFIED_LABEL.test(element.getAttribute('aria-label') ?? '')
    );
}

function typeInTimeline(post: Element, { ui }: UserSettings): string | null {
    if (ui.hideReposts && findRepostLabel(post)) return 'repost';
    if (ui.hideQuotes && isQuote(post)) return 'quote';
    if (ui.hideTextless && isMediaWithoutText(post)) return 'media without text';
    return null;
}

function findOpenedRow(rows: Element[], postId: string): Element | undefined {
    const link = `:is([href*="/status/${postId}"],[data-href*="/status/${postId}"])`;
    return (
        rows.find(row => row.querySelector(link)) ??
        rows.find(row => XPage.mainPostsIn(row).some(XPage.isByVisitedProfile))
    );
}

function findReplies(rows: Element[], postId: string): Set<Element> {
    const openedRow = findOpenedRow(rows, postId);
    if (openedRow) openedPostIds.add(postId);
    if (!openedRow && !openedPostIds.has(postId)) return new Set();
    return new Set(openedRow ? rows.slice(rows.indexOf(openedRow) + 1) : rows);
}

export type FindHiddenType = (row: Element, posts: Element[]) => string | null;

export function createFinder(rows: Element[], settings: UserSettings): FindHiddenType {
    const postId = STATUS_PAGE.exec(location.pathname)?.[1];
    if (postId) {
        const replies = settings.ui.hideVerifiedReplies ? findReplies(rows, postId) : new Set();
        return (row, posts) =>
            replies.has(row) &&
            posts.every(post => isVerified(post) && !XPage.isByVisitedProfile(post))
                ? 'verified reply'
                : null;
    }
    if (XPage.isProfilePage()) return () => null;
    return (_, posts) => {
        const types = posts.map(post => typeInTimeline(post, settings));
        return types.every(Boolean) ? (types[0] ?? null) : null;
    };
}
