import * as Dom from '../../shared/dom.ts';
import * as Settings from '../../shared/settings.ts';
import type { AvatarStyle, FeedLayout, UserSettings } from '../../shared/types.ts';
import * as Controls from '../controls.ts';
import { byId, selectById } from '../popup-dom.ts';
import * as PopupState from '../popup-state.ts';
import { LAYOUT_NAMES } from '../summaries.ts';

const LAYOUT_HINTS: Record<FeedLayout, string> = {
    default: 'X’s own layout.',
    compact: 'Everything is slightly smaller.',
    magazine: 'Large, airy text without avatars.',
    list: 'Dense text only, without avatars or media.'
};
const LAYOUTS_WITHOUT_AVATARS: FeedLayout[] = ['magazine', 'list'];
const layoutInputs = new Map<FeedLayout, HTMLInputElement>();
let renderToggles: (ui: UserSettings['ui']) => void = () => {};

function createLayoutChoice(layout: FeedLayout): HTMLLabelElement {
    const input = Dom.create('input', { type: 'radio', name: 'layout', value: layout });
    input.addEventListener('change', () => PopupState.updateInterface({ layout }));
    layoutInputs.set(layout, input);
    return Dom.create(
        'label',
        {},
        input,
        Dom.create('span', { textContent: LAYOUT_NAMES[layout] })
    );
}

export function render({ ui }: UserSettings): void {
    for (const [layout, input] of layoutInputs) input.checked = layout === ui.layout;
    byId('layout-hint').textContent = LAYOUT_HINTS[ui.layout];
    Controls.renderRange('text-size', ui.textSize, `${ui.textSize}%`);
    const isDefaultWidth = ui.width === Settings.DEFAULT_WIDTH;
    Controls.renderRange('width', ui.width, isDefaultWidth ? 'same as X' : `${ui.width} px`);
    const avatars = selectById('avatars');
    avatars.value = ui.avatars;
    avatars.disabled = LAYOUTS_WITHOUT_AVATARS.includes(ui.layout);
    renderToggles(ui);
}

export function init(): void {
    byId('layouts').append(
        ...(Object.keys(LAYOUT_NAMES) as FeedLayout[]).map(createLayoutChoice)
    );
    Controls.bindRange('text-size', textSize =>
        PopupState.updateInterface({ textSize }, { delayed: true })
    );
    Controls.bindRange('width', width =>
        PopupState.updateInterface({ width }, { delayed: true })
    );
    Controls.bindSelect('avatars', value =>
        PopupState.updateInterface({ avatars: value as AvatarStyle })
    );
    renderToggles = Controls.addToggles('feed-options', {
        cards: 'Posts as cards',
        hoverActions: 'Action buttons on hover',
        metrics: 'Hide counters',
        following: 'Open on “Following”'
    });
}
