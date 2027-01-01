import type { MenuItem } from '../../shared/types.ts';

export type SidebarBlockKind = 'premium' | 'trends' | 'suggestions';

export const ALL_BLOCK_KINDS: SidebarBlockKind[] = ['premium', 'trends', 'suggestions'];

const ACTION_NAMES = ['reply', 'retweet', 'like', 'bookmark', 'share', 'generic'];
export const MODERN_TIMELINE = 'div[id^="urt:"]';

export const POST = 'article';
export const TIMELINE_ROW = `[data-testid="cellInnerDiv"],${MODERN_TIMELINE} li`;
export const POST_TEXT =
    '[data-testid="tweetText"],article div[dir="auto"].whitespace-pre-wrap';
export const LEGACY_AUTHOR_ROW = '[data-testid="User-Name"]';
export const AUTHOR_ROW = `${LEGACY_AUTHOR_ROW},article .x-middot-group`;
export const LEGACY_POST_CONTEXT = '[data-testid="socialContext"]';
export const LEGACY_VERIFIED_BADGE = '[data-testid="icon-verified"]';
export const REPOST_ICON = 'svg[data-icon^="icon-repost"]';
export const MODERN_QUOTE = '[role="link"][data-href*="/status/"]';
export const LEGACY_PROFILE_NAME = '[data-testid="UserName"]';
export const LEGACY_SIDEBAR = '[data-testid="sidebarColumn"]';
export const LEGACY_MAIN_COLUMN = '[data-testid="primaryColumn"]';
export const LEGACY_AD = '[data-testid="placementTracking"]';
export const LINK_CARD = '[data-testid="card.wrapper"]';
export const LEGACY_ACTIONS = '[role="group"]:has([data-testid="reply"])';
export const LEGACY_METRICS = '[data-testid="app-text-transition-container"]';
export const MODERN_ACTIONS = `:is(${ACTION_NAMES.map(name => `[data-engagement-action="${name}"]`).join(',')})`;
export const POST_AVATAR = '[data-testid="Tweet-User-Avatar"],[data-post-avatar]';
export const AVATAR_SHAPES = [
    '[data-testid^="UserAvatar-Container"]',
    '[data-testid^="UserAvatar-Container"] :is(a,div,img)',
    '[data-post-avatar]',
    '[data-post-avatar] :is(a,div,span,img)'
].join(',');
export const GROK = [
    'a[href="/i/grok"]',
    'a[href^="/i/grok?"]',
    'a[href^="https://grok.com"]',
    '[data-testid="GrokDrawer"]',
    '[data-testid="grokImgGen"]',
    'button[aria-label*="Grok"]'
].join(',');
export const PREMIUM_LINK =
    ':is(nav,header,[data-perchoir-right]) a:is([href^="/i/premium"],[href^="/i/verified"])';
const MENU_LINKS: Record<MenuItem, string[]> = {
    explore: ['[href="/explore"]'],
    notifications: ['[href="/notifications"]'],
    messages: ['[href="/messages"]', '[href^="/i/chat"]'],
    bookmarks: ['[href="/i/bookmarks"]'],
    communities: ['[href$="/communities"]'],
    lists: ['[href$="/lists"]'],
    jobs: ['[href="/jobs"]'],
    articles: ['[href$="/articles"]'],
    creators: ['[href*="/creators"]', '[href^="/i/monetization"]'],
    business: ['[href*="verified-org"]', '[href*="verified_org"]', '[href*="business.x.com"]']
};
export const menuLink = (item: MenuItem): string =>
    `nav:has(a[href="/home"]) a:is(${MENU_LINKS[item].join(',')}):not([role="tab"])`;

const PROFILE_PAGE = 'html[data-perchoir-page="profile"]';
const OUTSIDE_PROFILE_HEADER = [
    'article *',
    'nav *',
    '[role="tablist"] *',
    '[role="tab"]',
    '[data-testid="HoverCard"] *',
    '[data-base-ui-portal] *'
].join(',');
export const PROFILE_BANNER = [
    `${PROFILE_PAGE} a[href$="/header_photo"]:not(${OUTSIDE_PROFILE_HEADER})`,
    `${PROFILE_PAGE} :has(> img[src*="/profile_banners/"]):not(${OUTSIDE_PROFILE_HEADER})`
].join(',');
export const PROFILE_COUNTERS = [
    'following',
    'followers',
    'verified_followers',
    'followers_you_follow'
]
    .map(page => `${PROFILE_PAGE} a[href$="/${page}"]:not(${OUTSIDE_PROFILE_HEADER})`)
    .join(',');
export const onProfilePage = (selector: string): string => `${PROFILE_PAGE} ${selector}`;

export const MEDIA_FRAME = '[data-perchoir-media]';
export const VISIBLE_MEDIA = [
    '[data-testid="tweetPhoto"]',
    '[data-testid="videoPlayer"]',
    'img[src*="pbs.twimg.com/media/"]',
    'img[src*="_video_thumb/"]',
    'video'
]
    .map(media => `article ${media}`)
    .join(',');
export const LEGACY_AVATAR_COLUMN =
    'article div:has(> [data-testid="Tweet-User-Avatar"]):not(:has([data-testid="User-Name"]))';
export const MARKED_SIDEBAR = '[data-perchoir-right]';
export const HIDDEN_ROW = '[data-perchoir-hide]';
export const ACCOUNT_TAG = '.perchoir-tag';
export const DIALOG = '[role="dialog"]';
export const GIF_SEARCH = '[data-testid="gifSearchSearchInput"]';
export const GIF_WINDOW = `[role="dialog"]:has(${GIF_SEARCH}):not(:has([role="dialog"]))`;
export const GIF_WINDOW_CLOSE = '[data-testid="app-bar-close"]';
export const GIF_TIMELINE = '[data-testid="gifSearchTimelineRoot"]';
export const GIF_IMAGE = '[data-testid="gifSearchGifImage"]';
export const GIF_BAR = '.perchoir-gifs';
export const GIF_STAR = '.perchoir-gif-star';
export const FAVORITE_GIFS = '.perchoir-favorite-gifs';
export const POST_FILE_INPUT = 'input[data-testid="fileInput"]';
export const EMOJI_LIST = '#emoji_picker_categories_dom_id';
export const EMOJI_OPTION = '[role="option"]';
export const FAVORITE_EMOJIS = '.perchoir-emojis';
export const sidebarBlock = (kind: SidebarBlockKind): string =>
    `[data-perchoir-block="${kind}"]`;
