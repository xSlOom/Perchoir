import type { UserSettings } from '../shared/types.ts';
import * as AboutPanel from './panels/about-panel.ts';
import * as AccountsPanel from './panels/accounts-panel.ts';
import * as DataPanel from './panels/data-panel.ts';
import * as FiltersPanel from './panels/filters-panel.ts';
import * as GifPanel from './panels/gif-panel.ts';
import * as FeedPanel from './panels/feed-panel.ts';
import * as LabPanel from './panels/lab-panel.ts';
import * as LayoutPanel from './panels/layout-panel.ts';
import * as MediaPanel from './panels/media-panel.ts';
import * as ThemePanel from './panels/theme-panel.ts';
import * as Navigation from './navigation.ts';
import * as PopupState from './popup-state.ts';
import * as XNotice from './x-notice.ts';

const panels = [
    Navigation,
    ThemePanel,
    FeedPanel,
    MediaPanel,
    GifPanel,
    LayoutPanel,
    AccountsPanel,
    FiltersPanel,
    LabPanel
];

function render(settings: UserSettings): void {
    panels.forEach(panel => panel.render(settings));
}

async function run(): Promise<void> {
    await PopupState.load();
    AboutPanel.init();
    DataPanel.init();
    panels.forEach(panel => panel.init());
    PopupState.onChange(render);
    render(PopupState.settings);
    await XNotice.update();
}

void run();
