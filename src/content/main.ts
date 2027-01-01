import type { UserSettings } from '../shared/types.ts';
import * as AccountTags from './accounts/account-tags.ts';
import * as Experiments from './experiments.ts';
import * as AutoLookup from './accounts/auto-lookup.ts';
import * as FavoriteEmojis from './pickers/favorite-emojis.ts';
import * as GifCategories from './pickers/gif-categories.ts';
import * as MediaFrames from './media/media-frames.ts';
import * as MediaHover from './media/media-hover.ts';
import * as PageBridge from './page-bridge.ts';
import * as PostFilters from './posts/post-filters.ts';
import * as State from './state.ts';
import * as StyleManager from './styles/style-manager.ts';
import * as FollowingTab from './x/following-tab.ts';
import * as XPage from './x/x-page.ts';
import * as Selectors from './x/selectors.ts';
import * as Sidebar from './x/sidebar.ts';
import { RELOAD_MESSAGE } from '../shared/messages.ts';
import * as Store from '../shared/store.ts';
import * as Values from '../shared/values.ts';

const UPDATE_DELAY = 200;
const THEME_CHECK_INTERVAL = 2000;
const DELAY_AFTER_LOAD = 300;
const MAX_LOAD_WAIT = 4000;
const updates: Record<string, () => void> = {
    styles: () => StyleManager.mount(),
    theme: () => StyleManager.refreshTheme(),
    pageKind: () => XPage.markPageKind(),
    sidebar: () => Sidebar.markBlocks(State.settings),
    accounts: () => AccountTags.update(),
    mediaFrames: () => MediaFrames.update(),
    posts: () => PostFilters.update(),
    gifs: () => GifCategories.update(),
    emojis: () => FavoriteEmojis.update(),
    followingTab: () => FollowingTab.openOnce(State.settings)
};
let isStarted = false;
let updateTimer: number | null = null;
let appliedSettings: UserSettings | null = null;

function updatePage() {
    updateTimer = null;
    for (const [name, update] of Object.entries(updates)) {
        try {
            update();
        } catch (error) {
            console.debug('[Perchoir]', name, error);
        }
    }
}

function scheduleUpdate() {
    if (isStarted) updateTimer ??= window.setTimeout(updatePage, UPDATE_DELAY);
}

function applySettings() {
    if (appliedSettings === State.settings) return;
    appliedSettings = State.settings;
    StyleManager.apply(State.settings);
    Experiments.shareChoices(State.settings);
}

function handleStateChange() {
    applySettings();
    scheduleUpdate();
}

function handleMutations(mutations: MutationRecord[]): void {
    const isFromX = ({ target }: MutationRecord) =>
        !(target instanceof Element && target.closest(Selectors.ACCOUNT_TAG));
    if (mutations.some(isFromX)) scheduleUpdate();
}

function start() {
    if (isStarted || !document.body) return;
    isStarted = true;
    updatePage();
    new MutationObserver(handleMutations).observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true
    });
    setInterval(() => StyleManager.refreshTheme(), THEME_CHECK_INTERVAL);
    MediaHover.watch();
    GifCategories.watch();
    FavoriteEmojis.watch();
    AutoLookup.watch();
}

function startAfterFirstRender() {
    if (document.readyState === 'complete') {
        start();
        return;
    }
    window.addEventListener('load', () => setTimeout(start, DELAY_AFTER_LOAD), { once: true });
    setTimeout(start, MAX_LOAD_WAIT);
}

function refreshThemeWhenParsed() {
    const refresh = () => {
        StyleManager.mount();
        StyleManager.refreshTheme({ force: true });
    };
    document.addEventListener('DOMContentLoaded', refresh, { once: true });
}

function reloadOnRequest(message: unknown): void {
    if (Values.asObject(message).type === RELOAD_MESSAGE) location.reload();
}

async function run(): Promise<void> {
    PageBridge.onAccountSeen((account, learnedUrl) => {
        State.rememberCountry(account);
        if (learnedUrl) Store.write({ aboutUrl: learnedUrl }).catch(() => {});
    });
    chrome.runtime.onMessage.addListener(reloadOnRequest);
    PageBridge.onExperimentsSeen(values => {
        Experiments.rememberValues(values).catch(() => {});
    });
    await State.load();
    if (Experiments.startedWithOutdatedChoices(State.settings)) {
        location.reload();
        return;
    }
    State.onChange(handleStateChange);
    applySettings();
    refreshThemeWhenParsed();
    startAfterFirstRender();
}

void run();
