import type { InterfaceSettings } from '../../shared/types.ts';
import * as S from '../x/selectors.ts';
import * as Css from './css.ts';

const SPACE_ABOVE_PROFILE_PICTURE = 96;

const hideSidebar = () =>
    `${S.LEGACY_SIDEBAR},${S.MARKED_SIDEBAR}{visibility:hidden!important}`;

const cleanProfile = () =>
    `${S.PROFILE_BANNER}{
    max-height:${SPACE_ABOVE_PROFILE_PICTURE}px!important;
    overflow:hidden!important;
    visibility:hidden!important
  }
  ${Css.hide(`${S.PROFILE_COUNTERS},${S.onProfilePage(S.sidebarBlock('suggestions'))}`)}`;

export function toCss(ui: InterfaceSettings): string {
    return Css.joinRules([
        ui.hiddenMenu.length > 0 && Css.hide(ui.hiddenMenu.map(S.menuLink).join(',')),
        ui.grok && Css.hide(S.GROK),
        ui.premium && Css.hide(`${S.PREMIUM_LINK},${S.sidebarBlock('premium')}`),
        ui.trends && Css.hide(S.sidebarBlock('trends')),
        ui.suggestions && Css.hide(S.sidebarBlock('suggestions')),
        ui.rightColumn && hideSidebar(),
        ui.cleanProfile && cleanProfile()
    ]);
}
