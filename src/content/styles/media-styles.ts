import * as Settings from '../../shared/settings.ts';
import type { InterfaceSettings } from '../../shared/types.ts';
import * as S from '../x/selectors.ts';
import * as Css from './css.ts';

const CORNER_RADIUS = { default: 16, square: 0, round: 28 };

const limitHeight = (height: number): string =>
    `${S.MEDIA_FRAME}{max-width:calc(${height}px * var(--perchoir-media-ratio))!important}`;

const clipCorners = (radius: number): string =>
    `${S.MEDIA_FRAME}{clip-path:inset(0 round ${radius}px)!important}
  ${S.MEDIA_FRAME},${S.MEDIA_FRAME} :has(img,video){border-radius:0!important}`;

const blurUntilHover = (radius: number): string => {
    const revealed = `${S.MEDIA_FRAME}:is(:hover,:focus-within) *`;
    return `:is(${S.VISIBLE_MEDIA}):not(${revealed}){filter:blur(24px)!important}
  ${S.MEDIA_FRAME}{clip-path:inset(0 round ${radius}px)!important}`;
};

export function toCss({ mediaHeight, mediaCorners, blurMedia }: InterfaceSettings): string {
    const radius = CORNER_RADIUS[mediaCorners];
    return Css.joinRules([
        mediaHeight < Settings.DEFAULT_MEDIA_HEIGHT && limitHeight(mediaHeight),
        mediaCorners !== 'default' && clipCorners(radius),
        blurMedia && blurUntilHover(radius)
    ]);
}
