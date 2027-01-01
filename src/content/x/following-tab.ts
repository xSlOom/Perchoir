import type { UserSettings } from '../../shared/types.ts';
import * as XPage from './x-page.ts';

const TITLE = /^(Following|Abonnements|Siguiendo|Folge ich|Seguindo|Seguiti)$/;
let isHandled = false;

export function openOnce(settings: UserSettings): void {
    if (!settings.ui.following || isHandled || location.pathname !== '/home') return;
    const tabs = [...document.querySelectorAll<HTMLElement>('[role="tab"]')];
    const following = tabs.find(tab => TITLE.test(XPage.textOf(tab)));
    if (!following) return;
    isHandled = true;
    if (following.getAttribute('aria-selected') !== 'true') following.click();
}
