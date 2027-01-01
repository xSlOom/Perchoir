import type { FontName, UserSettings } from '../../shared/types.ts';
import * as Css from './css.ts';
import * as FeedStyles from './feed-styles.ts';
import * as GifWindowStyles from './gif-window-styles.ts';
import * as MediaStyles from './media-styles.ts';
import * as PageStyles from './page-styles.ts';

const FONT_FAMILIES: Record<FontName, string | null> = {
    default: null,
    system: 'system-ui, "Segoe UI", sans-serif',
    serif: 'Georgia, "Times New Roman", serif',
    verdana: 'Verdana, Geneva, sans-serif',
    mono: '"Cascadia Code", Consolas, Menlo, monospace'
};

const font = (family: string): string =>
    `body :not(svg,svg *,code,pre){font-family:${family}!important}`;

export function toCss(settings: UserSettings): string {
    const fontFamily = FONT_FAMILIES[settings.font];
    return Css.joinRules([
        PageStyles.toCss(settings.ui),
        MediaStyles.toCss(settings.ui),
        GifWindowStyles.toCss(settings.ui),
        FeedStyles.toCss(settings),
        fontFamily && font(fontFamily)
    ]);
}
