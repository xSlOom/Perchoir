import { byId } from '../popup-dom.ts';
import * as Summaries from '../summaries.ts';

export function init(): void {
    byId('version').textContent = Summaries.version();
}
