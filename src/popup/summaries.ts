import * as Settings from '../shared/settings.ts';
import * as Themes from '../shared/themes.ts';
import type { FeedLayout, UserSettings } from '../shared/types.ts';

const AS_X = 'Same as X';

export const LAYOUT_NAMES: Record<FeedLayout, string> = {
    default: 'Normal',
    compact: 'Compact',
    magazine: 'Magazine',
    list: 'List'
};

const count = (amount: number, singular: string, plural: string): string | false =>
    amount > 0 && `${amount} ${amount === 1 ? singular : plural}`;

function join(parts: (string | false)[], fallback: string): string {
    const text = parts.filter(Boolean).join(', ');
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : fallback;
}

export function theme({ theme: id, font, css }: UserSettings): string {
    const name = Themes.ALL[id]?.name ?? AS_X;
    return join([name, font !== 'default' && 'custom font', css !== '' && 'custom CSS'], AS_X);
}

export function feed({ ui }: UserSettings): string {
    return join(
        [
            ui.layout !== 'default' && LAYOUT_NAMES[ui.layout],
            ui.cards && 'cards',
            ui.textSize !== Settings.DEFAULT_TEXT_SIZE && `text ${ui.textSize}%`,
            ui.width !== Settings.DEFAULT_WIDTH && `${ui.width} px`,
            ui.avatars === 'square' && 'square avatars',
            ui.avatars === 'hidden' && 'no avatars',
            ui.metrics && 'no counters'
        ],
        AS_X
    );
}

export function media({ ui, media: canDownload, gifs }: UserSettings): string {
    return join(
        [
            ui.blurMedia && 'blur',
            ui.mediaHeight !== Settings.DEFAULT_MEDIA_HEIGHT && `${ui.mediaHeight} px max`,
            ui.mediaCorners === 'square' && 'square corners',
            ui.mediaCorners === 'round' && 'extra round corners',
            canDownload && 'downloads',
            gifs && 'GIF categories'
        ],
        AS_X
    );
}

export function layout({ ui }: UserSettings): string {
    const { grok, premium, trends, suggestions, rightColumn, hiddenMenu } = ui;
    const hidden = [grok, premium, trends, suggestions, rightColumn].filter(Boolean).length;
    return count(hidden + hiddenMenu.length, 'hidden item', 'hidden items') || AS_X;
}

export function accounts({ ui, country, autoCountry, notes }: UserSettings): string {
    return join(
        [
            ui.cleanProfile && 'clean profiles',
            country && (autoCountry ? 'automatic countries' : 'countries'),
            notes && 'notes'
        ],
        AS_X
    );
}

export function filters({ ui, words, places }: UserSettings): string {
    const { hideReposts, hideQuotes, hideTextless, hideVerifiedReplies } = ui;
    const types = [hideReposts, hideQuotes, hideTextless, hideVerifiedReplies];
    return join(
        [
            ui.ads && 'ads',
            count(types.filter(Boolean).length, 'post type', 'post types'),
            count(words.length, 'word', 'words'),
            count(places.length, 'country', 'countries')
        ],
        'No filters'
    );
}

export function lab({ experiments }: UserSettings): string {
    const changes = Object.keys(experiments).length;
    return count(changes, 'changed flag', 'changed flags') || 'Hidden X features';
}

export const version = (): string => `Version ${chrome.runtime.getManifest().version}`;
