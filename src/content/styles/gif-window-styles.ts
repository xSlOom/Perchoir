import type { InterfaceSettings } from '../../shared/types.ts';
import * as S from '../x/selectors.ts';
import * as Css from './css.ts';

const WIDTH = 880;
const ZOOM = 1.47;
const MIN_SCREEN_WIDTH = WIDTH + 40;
const WRAPPERS = ['', ' > div', ' > div > div', ' > div > div > div']
    .map(path => S.GIF_WINDOW + path)
    .join(',');

const enlarge = `@media (min-width:${MIN_SCREEN_WIDTH}px){
  :is(${WRAPPERS}){width:${WIDTH}px!important;max-width:none!important}
  ${S.GIF_WINDOW} ${S.GIF_TIMELINE}{zoom:${ZOOM}}
}`;

export const toCss = ({ largeGifs }: InterfaceSettings): string =>
    Css.joinRules([largeGifs && enlarge]);
