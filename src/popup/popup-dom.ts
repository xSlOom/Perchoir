const STATUS_DURATION = 3500;
let statusTimer: number | undefined;

type ElementType<T extends HTMLElement> = abstract new (...args: never[]) => T;
type TextField = HTMLInputElement | HTMLTextAreaElement;

export function byId<T extends HTMLElement = HTMLElement>(
    id: string,
    type?: ElementType<T>
): T {
    const element = document.getElementById(id);
    if (!element || (type && !(element instanceof type))) throw new Error(`Missing #${id}`);
    return element as T;
}

export const inputById = (id: string) => byId(id, HTMLInputElement);
export const selectById = (id: string) => byId(id, HTMLSelectElement);
export const textAreaById = (id: string) => byId(id, HTMLTextAreaElement);

export function showStatus(message: string): void {
    byId('status').textContent = message;
    window.clearTimeout(statusTimer);
    statusTimer = window.setTimeout(() => {
        byId('status').textContent = '';
    }, STATUS_DURATION);
}

export function setValueUnlessFocused(field: TextField, value: string): void {
    if (document.activeElement !== field) field.value = value;
}

export const splitLines = (text: string): string[] => text.split('\n').map(line => line.trim());
