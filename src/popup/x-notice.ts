import { PRESENCE_MESSAGE } from '../shared/messages.ts';
import * as ActiveTab from './active-tab.ts';
import { byId } from './popup-dom.ts';

export async function update(): Promise<void> {
    byId('x-notice').hidden = await ActiveTab.sendMessage(PRESENCE_MESSAGE);
}
