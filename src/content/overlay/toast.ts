import * as Overlay from './overlay.ts';
import * as Dom from '../../shared/dom.ts';

export type ToastAction = { text: string; href: string } | { text: string; run: () => void };

const DURATION = 5000;
const DURATION_WITH_ACTION = 10000;
let current: HTMLElement | null = null;
let timer: number | undefined;

function hide() {
    window.clearTimeout(timer);
    current?.remove();
    current = null;
}

function createLink(text: string, href: string): HTMLAnchorElement {
    return Dom.create('a', { href, target: '_blank', rel: 'noopener', textContent: text });
}

function createButton(text: string, run: () => void): HTMLButtonElement {
    const onclick = () => {
        hide();
        run();
    };
    return Dom.create('button', { type: 'button', textContent: text, onclick });
}

function createAction(action: ToastAction): HTMLElement {
    return 'href' in action
        ? createLink(action.text, action.href)
        : createButton(action.text, action.run);
}

export function show(message: string, action: ToastAction | null = null): void {
    hide();
    current = Dom.create('div', { className: 'toast', role: 'status' }, message);
    if (action) current.append(createAction(action));
    Overlay.show(current);
    timer = window.setTimeout(hide, action ? DURATION_WITH_ACTION : DURATION);
}
