import * as Overlay from './overlay.ts';
import * as Dom from '../../shared/dom.ts';

export interface DownloadAction {
    text: string;
    title: string;
    run: () => void;
}

const DOWNLOAD_ICON = 'M8 2v8M4.5 7 8 10.5 11.5 7M2.5 13.5h11';
const OFFSET = 8;
let current: HTMLElement | null = null;

export function hide() {
    current?.remove();
    current = null;
}

function createButton({ text, title, run }: DownloadAction): HTMLButtonElement {
    const button = Dom.create(
        'button',
        { type: 'button', title, ariaLabel: title },
        Dom.createIcon(DOWNLOAD_ICON),
        text
    );
    button.addEventListener('click', event => {
        if (event.isTrusted) run();
    });
    return button;
}

export function show({ left, top }: DOMRect, actions: DownloadAction[]): void {
    hide();
    current = Dom.create('div', { className: 'download-bar' }, ...actions.map(createButton));
    current.style.left = `${Math.max(OFFSET, left + OFFSET)}px`;
    current.style.top = `${Math.max(OFFSET, top + OFFSET)}px`;
    Overlay.show(current);
}
