import * as Values from '../../shared/values.ts';
import type { MatchWord } from './word-matcher.ts';
import * as AdDetector from './ad-detector.ts';
import type { FindHiddenType } from './post-types.ts';
import * as PostTypes from './post-types.ts';
import * as WordMatcher from './word-matcher.ts';
import * as State from '../state.ts';
import * as XPage from '../x/x-page.ts';
import * as Countries from '../../shared/countries.ts';
import * as Dom from '../../shared/dom.ts';

interface HidingReason {
    label: string;
    postKey: string;
}

const revealedPosts = new Set<string>();
let words: string[] | null = null;
let matchWord: MatchWord = () => null;

function updateWordMatcher() {
    if (words === State.settings.words) return;
    words = State.settings.words;
    matchWord = WordMatcher.create(words);
}

function hiddenPlaceOf(handle: string): string | null {
    const isException =
        handle === XPage.visitedProfile() || State.settings.allow.includes(handle);
    const place = isException ? null : State.countryOf(handle)?.place;
    return place && State.isPlaceHidden(place)
        ? Countries.placeName(Countries.placeKey(place))
        : null;
}

function findHiddenAuthor(posts: Element[]): { handle: string; place: string } | null {
    const authors = posts.map(XPage.authorOf).filter(Values.isPresent);
    for (const handle of authors) {
        const place = hiddenPlaceOf(handle);
        if (place) return { handle, place };
    }
    return null;
}

const isAlwaysShown = (post: Element): boolean =>
    [XPage.authorOf(post), PostTypes.reposterOf(post)].some(
        handle => handle !== null && State.settings.allow.includes(handle)
    );

function findReasonToHide(
    posts: Element[],
    row: HTMLElement,
    findHiddenType: FindHiddenType
): HidingReason | null {
    const author = State.settings.places.length ? findHiddenAuthor(posts) : null;
    const text = XPage.textIn(row);
    const word = matchWord(text);
    const type = posts.some(isAlwaysShown) ? null : findHiddenType(row, posts);
    const label = author ? `@${author.handle}, ${author.place}` : word ? `“${word}”` : type;
    const postKey = `${posts.map(XPage.addressOf).join()}|${text}`;
    return label && !revealedPosts.has(postKey) ? { label, postKey } : null;
}

function markRow(row: HTMLElement, state: 'removed' | 'filtered' | undefined): void {
    if (row.dataset.perchoirHide === state) return;
    if (state) row.dataset.perchoirHide = state;
    else delete row.dataset.perchoirHide;
}

function createRevealBar(row: HTMLElement): HTMLButtonElement {
    const bar = Dom.create('button', { type: 'button', className: 'perchoir-bar' });
    row.append(bar);
    return bar;
}

function updateRevealBar(row: HTMLElement, reason: HidingReason | null): void {
    const existing = row.querySelector<HTMLButtonElement>(':scope > .perchoir-bar');
    if (!reason) {
        existing?.remove();
        return;
    }
    const bar = existing ?? createRevealBar(row);
    const message = `Post hidden (${reason.label}). Show`;
    if (bar.textContent !== message) bar.textContent = message;
    bar.onclick = event => {
        event.stopPropagation();
        revealedPosts.add(reason.postKey);
        State.touch();
    };
}

function updateRow(row: HTMLElement, findHiddenType: FindHiddenType): void {
    const { ads, silentFilters } = State.settings.ui;
    const posts = XPage.mainPostsIn(row);
    const isAd = ads && posts.some(AdDetector.isAd);
    const reason = posts.length && !isAd ? findReasonToHide(posts, row, findHiddenType) : null;
    const isRemoved = isAd || (reason !== null && silentFilters);
    markRow(row, isRemoved ? 'removed' : reason ? 'filtered' : undefined);
    updateRevealBar(row, isRemoved ? null : reason);
}

export function update() {
    updateWordMatcher();
    const rows = XPage.timelineRows();
    const findHiddenType = PostTypes.createFinder(rows, State.settings);
    rows.forEach(row => updateRow(row, findHiddenType));
}
