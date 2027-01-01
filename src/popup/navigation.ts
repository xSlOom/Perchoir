import * as Dom from '../shared/dom.ts';
import type { UserSettings } from '../shared/types.ts';
import * as Summaries from './summaries.ts';
import { byId } from './popup-dom.ts';

interface Page {
    id: string;
    title: string;
    summarize: (settings: UserSettings) => string;
}

const ARROW_ICON = 'M6 3l5 5-5 5';
const HOME_TITLE = 'Perchoir';
const PAGES: Page[] = [
    { id: 'theme', title: 'Theme', summarize: Summaries.theme },
    { id: 'feed', title: 'Feed', summarize: Summaries.feed },
    { id: 'media', title: 'Images and videos', summarize: Summaries.media },
    { id: 'layout', title: 'Menu and columns', summarize: Summaries.layout },
    { id: 'accounts', title: 'Accounts and profiles', summarize: Summaries.accounts },
    { id: 'filters', title: 'Filters', summarize: Summaries.filters },
    { id: 'lab', title: 'Lab', summarize: Summaries.lab },
    { id: 'data', title: 'Data', summarize: () => 'Export, import, restore' },
    { id: 'about', title: 'About', summarize: Summaries.version }
];

const summaries = new Map<Page, HTMLElement>();

function showOnly(openPage: Page | null): void {
    document.body.dataset.page = openPage?.id ?? 'home';
    byId('home').hidden = openPage !== null;
    byId('back').hidden = openPage === null;
    byId('title').textContent = openPage?.title ?? HOME_TITLE;
    for (const page of PAGES) byId(`page-${page.id}`).hidden = page !== openPage;
    window.scrollTo(0, 0);
}

function createHomeButton(page: Page): HTMLButtonElement {
    const summary = Dom.create('small');
    summaries.set(page, summary);
    const text = Dom.create('span', {}, Dom.create('b', { textContent: page.title }), summary);
    const button = Dom.create('button', { type: 'button' }, text, Dom.createIcon(ARROW_ICON));
    button.addEventListener('click', () => open(page, button));
    return button;
}

function open(page: Page, origin: HTMLButtonElement): void {
    showOnly(page);
    byId('title').focus();
    byId('back').onclick = () => {
        showOnly(null);
        origin.focus();
    };
}

export function render(settings: UserSettings): void {
    for (const [page, summary] of summaries) summary.textContent = page.summarize(settings);
}

export function init(): void {
    byId('home').append(...PAGES.map(createHomeButton));
}
