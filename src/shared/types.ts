export type ColorName = 'bg' | 'surface' | 'border' | 'text' | 'muted' | 'accent';
export type ThemeColors = Record<ColorName, string>;
export type ColorScheme = 'light' | 'dark';

export interface Theme {
    name: string;
    colors?: ThemeColors;
}

export type FontName = 'default' | 'system' | 'serif' | 'verdana' | 'mono';
export type AvatarStyle = 'default' | 'square' | 'hidden';

export type FeedLayout = 'default' | 'compact' | 'magazine' | 'list';
export type MediaCorners = 'default' | 'square' | 'round';
export type MenuItem =
    | 'explore'
    | 'notifications'
    | 'messages'
    | 'bookmarks'
    | 'communities'
    | 'lists'
    | 'jobs'
    | 'articles'
    | 'creators'
    | 'business';

export interface InterfaceToggles {
    ads: boolean;
    grok: boolean;
    premium: boolean;
    trends: boolean;
    suggestions: boolean;
    rightColumn: boolean;
    metrics: boolean;
    following: boolean;
    cards: boolean;
    hoverActions: boolean;
    blurMedia: boolean;
    cleanProfile: boolean;
    hideReposts: boolean;
    hideQuotes: boolean;
    hideTextless: boolean;
    hideVerifiedReplies: boolean;
    silentFilters: boolean;
    largeGifs: boolean;
}

export interface InterfaceSettings extends InterfaceToggles {
    layout: FeedLayout;
    avatars: AvatarStyle;
    mediaCorners: MediaCorners;
    mediaHeight: number;
    hiddenMenu: MenuItem[];
    width: number;
    textSize: number;
}

export interface FeatureToggles {
    country: boolean;
    autoCountry: boolean;
    notes: boolean;
    media: boolean;
    gifs: boolean;
    gifStars: boolean;
    emojis: boolean;
}

export interface FavoriteGif {
    id: string;
    title: string;
}

export interface FavoriteEmoji {
    name: string;
    code: string;
}

export type ExperimentChoices = Record<string, boolean>;

export interface UserSettings extends FeatureToggles {
    theme: string;
    custom: ThemeColors;
    font: FontName;
    css: string;
    ui: InterfaceSettings;
    words: string[];
    places: string[];
    allow: string[];
    gifCategories: string[];
    favoriteEmojis: FavoriteEmoji[];
    favoriteGifs: FavoriteGif[];
    experiments: ExperimentChoices;
}

export interface Note {
    label: string;
    text: string;
    color: string;
}

export interface Country {
    place: string;
    source: string;
    accurate: boolean;
    at: number;
}

export interface Quota {
    calls: number[];
    until: number;
    automaticDay: string;
    automaticCalls: number;
    automaticUntil: number;
}

export type StoredRecord = Record<string, unknown>;
