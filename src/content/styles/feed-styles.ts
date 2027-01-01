import * as Colors from '../../shared/colors.ts';
import * as Settings from '../../shared/settings.ts';
import * as Themes from '../../shared/themes.ts';
import type { FeedLayout, ThemeColors, UserSettings } from '../../shared/types.ts';
import * as S from '../x/selectors.ts';
import * as Css from './css.ts';

const SIDEBAR_SPACE = 390;
const WIDE_SCREEN = '(min-width:1300px)';
const IDLE_POST = 'article:not(:hover,:focus-within)';
const MAIN_POST = 'article:not(article article)';
const TEXT_STYLES: Record<FeedLayout, { size: number; lineHeight: number }> = {
    default: { size: 15, lineHeight: 1.38 },
    compact: { size: 15, lineHeight: 1.38 },
    magazine: { size: 18, lineHeight: 1.6 },
    list: { size: 14, lineHeight: 1.3 }
};

const hideAvatarColumn = () => Css.hide(`${S.LEGACY_AVATAR_COLUMN},${S.POST_AVATAR}`);

const compactLayout = () => 'article{zoom:.9}article article{zoom:1}';

const magazineLayout = () =>
    `${hideAvatarColumn()}
  ${MAIN_POST}{padding:22px 20px!important}
  ${MAIN_POST} ${S.MEDIA_FRAME}{margin-block:14px!important}`;

const listLayout = () =>
    `${hideAvatarColumn()}
  ${MAIN_POST}{padding-block:5px!important}
  ${S.MEDIA_FRAME}{
    height:auto!important;
    min-height:0!important;
    max-width:none!important;
    border:0!important;
    filter:none!important
  }
  ${S.MEDIA_FRAME}>*{display:none!important}
  ${S.MEDIA_FRAME}::before{content:"Media hidden";font:12px system-ui,sans-serif;opacity:.65}`;

const LAYOUTS: Record<FeedLayout, () => string> = {
    default: () => '',
    compact: compactLayout,
    magazine: magazineLayout,
    list: listLayout
};

function text(layout: FeedLayout, percent: number): string {
    const { size, lineHeight } = TEXT_STYLES[layout];
    const pixels = ((size * percent) / 100).toFixed(1);
    return `:is(${S.POST_TEXT}){font-size:${pixels}px!important;line-height:${lineHeight}!important}`;
}

const changesText = (layout: FeedLayout, percent: number): boolean =>
    layout === 'magazine' || layout === 'list' || percent !== Settings.DEFAULT_TEXT_SIZE;

const squareAvatars = () =>
    `${S.AVATAR_SHAPES}{border-radius:22%!important;clip-path:none!important}`;

const hideMetrics = () => {
    const modernCounter = `${S.MODERN_ACTIONS} :not(svg,svg *):not(:has(svg))`;
    return `article ${S.LEGACY_METRICS},article ${modernCounter}{visibility:hidden!important}`;
};

const actionsOnHover = () =>
    `@media (hover:hover){
    ${IDLE_POST} ${S.LEGACY_ACTIONS},${IDLE_POST} ${S.MODERN_ACTIONS}{opacity:0!important}
  }`;

function cards(colors: ThemeColors | null): string {
    const border = colors?.border ?? Colors.mix('currentColor', 20);
    const background = colors?.surface ?? Colors.mix('currentColor', 5);
    const row = `:is(${S.TIMELINE_ROW}):not(${S.HIDDEN_ROW}):has(article)`;
    return `
    ${row}{padding:5px 10px!important;box-sizing:border-box!important;border:0!important}
    ${row}>div{border-color:transparent!important}
    ${row} ${MAIN_POST}{
      border:1px solid ${border}!important;
      border-radius:14px!important;
      background-color:${background}!important
    }`;
}

const timelineWidth = (width: number): string => `@media ${WIDE_SCREEN}{
    [class*="--x-main-column-width"]{--x-main-column-width:${width}px!important}
    main div:has(${S.LEGACY_MAIN_COLUMN}){
      width:${width + SIDEBAR_SPACE}px!important;
      max-width:none!important
    }
    ${S.LEGACY_MAIN_COLUMN},${S.LEGACY_MAIN_COLUMN} [class*="r-1ye8kvj"]{
      width:100%!important;
      max-width:${width}px!important
    }
  }`;

export function toCss(settings: UserSettings): string {
    const { ui } = settings;
    return Css.joinRules([
        LAYOUTS[ui.layout](),
        changesText(ui.layout, ui.textSize) && text(ui.layout, ui.textSize),
        ui.avatars === 'hidden' && Css.hide(S.POST_AVATAR),
        ui.avatars === 'square' && squareAvatars(),
        ui.metrics && hideMetrics(),
        ui.hoverActions && actionsOnHover(),
        ui.cards && cards(Themes.activeColors(settings)),
        ui.width > Settings.DEFAULT_WIDTH && timelineWidth(ui.width)
    ]);
}
