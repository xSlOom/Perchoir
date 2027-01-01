import * as Experiments from './experiments.ts';
import * as Colors from './colors.ts';
import * as Countries from './countries.ts';
import * as Handles from './handles.ts';
import * as Themes from './themes.ts';
import * as Values from './values.ts';
import type {
    AvatarStyle,
    FeatureToggles,
    FeedLayout,
    FontName,
    InterfaceSettings,
    InterfaceToggles,
    MediaCorners,
    MenuItem,
    ThemeColors,
    UserSettings
} from './types.ts';

const MAX_CSS_LENGTH = 50000;
const MAX_GIF_CATEGORY_LENGTH = 30;
const GIF_CATEGORIES = ['Happy', 'Sad', 'LOL', 'Love', 'Angry', 'Wow', 'Yes', 'No', 'Party'];
const FONT_NAMES: FontName[] = ['default', 'system', 'serif', 'verdana', 'mono'];
const AVATAR_STYLES: AvatarStyle[] = ['default', 'square', 'hidden'];
const FEED_LAYOUTS: FeedLayout[] = ['default', 'compact', 'magazine', 'list'];
const MEDIA_CORNERS: MediaCorners[] = ['default', 'square', 'round'];
const MENU_ITEMS: MenuItem[] = [
    'explore',
    'notifications',
    'messages',
    'bookmarks',
    'communities',
    'lists',
    'jobs',
    'articles',
    'creators',
    'business'
];
const INTERFACE_TOGGLES: InterfaceToggles = {
    ads: true,
    grok: false,
    premium: false,
    trends: false,
    suggestions: false,
    rightColumn: false,
    metrics: false,
    following: false,
    cards: false,
    hoverActions: false,
    blurMedia: false,
    cleanProfile: false,
    hideReposts: false,
    hideQuotes: false,
    hideTextless: false,
    hideVerifiedReplies: false,
    silentFilters: false
};
const FEATURE_TOGGLES: FeatureToggles = {
    country: true,
    autoCountry: false,
    notes: true,
    media: true,
    gifs: true
};

export const MAX_GIF_CATEGORIES = 20;
export const DEFAULT_WIDTH = 600;
export const DEFAULT_TEXT_SIZE = 100;
export const DEFAULT_MEDIA_HEIGHT = 700;
export const DEFAULTS: UserSettings = {
    ...FEATURE_TOGGLES,
    theme: Themes.ORIGINAL,
    custom: Themes.DARK_FALLBACK,
    font: 'default',
    css: '',
    ui: {
        ...INTERFACE_TOGGLES,
        layout: 'default',
        avatars: 'default',
        mediaCorners: 'default',
        mediaHeight: DEFAULT_MEDIA_HEIGHT,
        hiddenMenu: [],
        width: DEFAULT_WIDTH,
        textSize: DEFAULT_TEXT_SIZE
    },
    words: [],
    places: [],
    allow: [],
    gifCategories: GIF_CATEGORIES,
    experiments: {}
};

function sanitizeToggles<Toggles extends object>(raw: unknown, defaults: Toggles): Toggles {
    const source = Values.asObject(raw);
    const valid = Object.keys(defaults).filter(name => typeof source[name] === 'boolean');
    return { ...defaults, ...Object.fromEntries(valid.map(name => [name, source[name]])) };
}

const choose = <T>(value: unknown, allowed: readonly T[], fallback: T): T =>
    allowed.find(option => option === value) ?? fallback;

const numberWithin = (value: unknown, min: number, max: number, fallback: number): number =>
    typeof value === 'number' && Number.isFinite(value)
        ? Math.round(Values.clamp(value, min, max))
        : fallback;

function sanitizeColors(raw: unknown): ThemeColors {
    const source = Values.asObject(raw);
    const colors = { ...DEFAULTS.custom };
    for (const name of Themes.COLOR_NAMES) {
        const color = source[name];
        if (Colors.isHex(color)) colors[name] = color.toLowerCase();
    }
    return colors;
}

function sanitizeInterface(raw: unknown): InterfaceSettings {
    const source = Values.asObject(raw);
    const { avatars, width, textSize, mediaCorners, mediaHeight } = source;
    const hiddenMenu = Values.asList(source.hiddenMenu);
    const layoutBeforeVersion15 = source.compact === true ? 'compact' : DEFAULTS.ui.layout;
    return {
        ...sanitizeToggles(raw, INTERFACE_TOGGLES),
        layout: choose(source.layout, FEED_LAYOUTS, layoutBeforeVersion15),
        mediaCorners: choose(mediaCorners, MEDIA_CORNERS, DEFAULTS.ui.mediaCorners),
        mediaHeight: numberWithin(mediaHeight, 200, DEFAULT_MEDIA_HEIGHT, DEFAULT_MEDIA_HEIGHT),
        hiddenMenu: MENU_ITEMS.filter(item => hiddenMenu.includes(item)),
        avatars: choose(avatars, AVATAR_STYLES, DEFAULTS.ui.avatars),
        width: numberWithin(width, DEFAULT_WIDTH, 1000, DEFAULT_WIDTH),
        textSize: numberWithin(textSize, 80, 150, DEFAULT_TEXT_SIZE)
    };
}

const sanitizePlaces = (places: unknown): string[] => [
    ...new Set(Values.uniqueTexts(places, 80, 300).map(Countries.placeKey))
];

const sanitizeGifCategories = (categories: unknown): string[] =>
    Array.isArray(categories)
        ? Values.uniqueTexts(categories, MAX_GIF_CATEGORY_LENGTH, MAX_GIF_CATEGORIES)
        : GIF_CATEGORIES;

const sanitizeHandles = (handles: unknown): string[] =>
    [...new Set(Values.asList(handles).map(Handles.normalize).filter(Values.isPresent))].slice(
        0,
        2000
    );

export function sanitize(raw: unknown): UserSettings {
    const source = Values.asObject(raw);
    return {
        ...sanitizeToggles(source, FEATURE_TOGGLES),
        theme: Themes.currentId(source.theme),
        custom: sanitizeColors(source.custom),
        font: choose(source.font, FONT_NAMES, DEFAULTS.font),
        css:
            typeof source.css === 'string' ? source.css.slice(0, MAX_CSS_LENGTH) : DEFAULTS.css,
        ui: sanitizeInterface(source.ui),
        words: Values.uniqueTexts(source.words, 100, 500),
        places: sanitizePlaces(source.places),
        allow: sanitizeHandles(source.allow),
        gifCategories: sanitizeGifCategories(source.gifCategories),
        experiments: Experiments.sanitizeChoices(source.experiments)
    };
}
