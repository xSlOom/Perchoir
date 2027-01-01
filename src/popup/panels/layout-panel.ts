import type { InterfaceSettings, MenuItem, UserSettings } from '../../shared/types.ts';
import * as Controls from '../controls.ts';
import { byId } from '../popup-dom.ts';
import * as PopupState from '../popup-state.ts';

const MENU_LABELS: Record<MenuItem, string> = {
    explore: 'Explore',
    notifications: 'Notifications',
    messages: 'Messages',
    bookmarks: 'Bookmarks',
    communities: 'Communities',
    lists: 'Lists',
    jobs: 'Jobs',
    articles: 'Articles',
    creators: 'Creators',
    business: 'Business'
};
const menuInputs = new Map<MenuItem, HTMLInputElement>();
const renderers: ((ui: InterfaceSettings) => void)[] = [];

function toggleMenuItem(item: MenuItem, isHidden: boolean): void {
    const others = PopupState.settings.ui.hiddenMenu.filter(other => other !== item);
    PopupState.updateInterface({ hiddenMenu: isHidden ? [...others, item] : others });
}

function createMenuCheckbox(item: MenuItem): HTMLLabelElement {
    const { input, row } = Controls.createCheckbox(MENU_LABELS[item], isChecked =>
        toggleMenuItem(item, isChecked)
    );
    menuInputs.set(item, input);
    return row;
}

export function render({ ui }: UserSettings): void {
    for (const [item, input] of menuInputs) input.checked = ui.hiddenMenu.includes(item);
    renderers.forEach(renderToggles => renderToggles(ui));
}

export function init(): void {
    byId('menu-items').append(
        ...(Object.keys(MENU_LABELS) as MenuItem[]).map(createMenuCheckbox)
    );
    renderers.push(
        Controls.addToggles('sidebar-options', {
            trends: 'Trends and news',
            suggestions: 'Account suggestions',
            rightColumn: 'The whole column'
        }),
        Controls.addToggles('everywhere-options', { grok: 'Grok', premium: 'Premium offers' })
    );
}
