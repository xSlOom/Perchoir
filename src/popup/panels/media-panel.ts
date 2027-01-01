import * as Settings from '../../shared/settings.ts';
import type { MediaCorners, UserSettings } from '../../shared/types.ts';
import * as Controls from '../controls.ts';
import { inputById, selectById } from '../popup-dom.ts';
import * as PopupState from '../popup-state.ts';

let renderToggles: (ui: UserSettings['ui']) => void = () => {};

export function render({ ui, media }: UserSettings): void {
    const isDefaultHeight = ui.mediaHeight === Settings.DEFAULT_MEDIA_HEIGHT;
    const height = isDefaultHeight ? 'same as X' : `${ui.mediaHeight} px`;
    Controls.renderRange('media-height', ui.mediaHeight, height);
    selectById('media-corners').value = ui.mediaCorners;
    inputById('media').checked = media;
    renderToggles(ui);
}

export function init(): void {
    Controls.bindRange('media-height', mediaHeight =>
        PopupState.updateInterface({ mediaHeight }, { delayed: true })
    );
    Controls.bindSelect('media-corners', value =>
        PopupState.updateInterface({ mediaCorners: value as MediaCorners })
    );
    Controls.bindCheckbox('media', media => PopupState.update({ media }));
    renderToggles = Controls.addToggles('media-options', {
        blurMedia: 'Blur until hover'
    });
}
