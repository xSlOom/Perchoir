import * as State from '../state.ts';
import * as Dom from '../../shared/dom.ts';
import * as Themes from '../../shared/themes.ts';

const STYLES = `
  * { box-sizing: border-box; }
  :host { all: initial; }
  :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  button {
    padding: 9px 13px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: transparent;
    color: var(--text);
    font: 600 13px/1 system-ui, sans-serif;
    cursor: pointer;
  }
  .note-editor, .toast {
    position: fixed;
    z-index: 2147483647;
    border: 1px solid var(--border);
    background: var(--bg);
    color: var(--text);
    font: 14px/1.45 system-ui, sans-serif;
    box-shadow: 0 8px 28px #0005;
  }
  .note-editor { width: 288px; padding: 14px; border-radius: 10px; }
  .note-editor h2 { margin: 0 0 10px; font-size: 15px; overflow-wrap: anywhere; }
  .note-editor label { display: block; margin: 10px 0 4px; color: var(--muted); font-size: 13px; }
  .note-editor input[type="text"], .note-editor textarea {
    width: 100%;
    padding: 7px 9px;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--surface);
    color: var(--text);
    font: inherit;
  }
  .note-editor textarea { height: 76px; resize: vertical; }
  .colors { display: flex; gap: 8px; margin: 10px 0 0; }
  .colors input {
    appearance: none;
    width: 24px;
    height: 24px;
    margin: 0;
    border-radius: 50%;
    background: var(--label-color);
    cursor: pointer;
  }
  .colors input:checked { box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px var(--text); }
  .buttons { display: flex; gap: 8px; margin-top: 14px; }
  .buttons .primary { border-color: var(--text); background: var(--text); color: var(--bg); }
  .buttons .delete { margin-left: auto; }
  .toast {
    bottom: 32px;
    left: 50%;
    max-width: min(440px, calc(100vw - 32px));
    padding: 12px 16px;
    border-radius: 8px;
    transform: translateX(-50%);
  }
  .toast a { margin-left: 6px; color: inherit; font-weight: 600; }
  .toast button { margin-left: 10px; padding: 6px 10px; }
  .download-bar { position: fixed; z-index: 2147483646; display: flex; gap: 6px; }
  .download-bar button {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 32px;
    padding: 0 10px;
    border: 1px solid #fff5;
    background: #000c;
    color: #fff;
  }
  .download-bar button:hover { background: #000; }
  .download-bar svg {
    width: 16px;
    height: 16px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.7;
    stroke-linecap: round;
    stroke-linejoin: round;
  }`;

const host = document.createElement('perchoir-ui');
const root = host.attachShadow({ mode: 'closed' });
root.append(Dom.create('style', { textContent: STYLES }));

export const contains = (target: EventTarget | null): boolean => target === host;

export function show(element: HTMLElement): void {
    const colors = Themes.colorsForOwnInterface(State.settings);
    for (const name of Themes.COLOR_NAMES) host.style.setProperty(`--${name}`, colors[name]);
    if (!host.isConnected) document.documentElement.append(host);
    root.append(element);
}

function keepClicksFromX() {
    for (const type of ['pointerdown', 'mousedown', 'click']) {
        host.addEventListener(type, event => event.stopPropagation());
    }
}

function keepTypingFromXShortcuts() {
    for (const type of ['keydown', 'keypress', 'keyup']) {
        window.addEventListener(
            type,
            event => {
                if (!contains(event.target)) return;
                event.stopImmediatePropagation();
                if (
                    event instanceof KeyboardEvent &&
                    type === 'keydown' &&
                    event.key === 'Escape'
                ) {
                    host.dispatchEvent(new Event('perchoir:escape'));
                }
            },
            true
        );
    }
}

export const onEscape = (listener: () => void): void =>
    host.addEventListener('perchoir:escape', listener);

keepClicksFromX();
keepTypingFromXShortcuts();
