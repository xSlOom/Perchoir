const TRANSPARENT = 'rgba(0, 0, 0, 0)';
const CHECK_INTERVAL = 50;
const DEFAULT_MAX_WAIT = 2000;

export function findAncestor(
    element: Element,
    isMatch: (style: CSSStyleDeclaration) => boolean
): HTMLElement | null {
    let ancestor = element.parentElement;
    while (ancestor && !isMatch(getComputedStyle(ancestor))) ancestor = ancestor.parentElement;
    return ancestor;
}

export function matchColors(bar: HTMLElement, search: HTMLInputElement): void {
    const ground = findAncestor(bar, style => style.backgroundColor !== TRANSPARENT);
    const colors = {
        '--perchoir-ink': getComputedStyle(search).color,
        '--perchoir-ground': ground ? getComputedStyle(ground).backgroundColor : 'Canvas'
    };
    for (const [name, color] of Object.entries(colors)) {
        if (bar.style.getPropertyValue(name) !== color) bar.style.setProperty(name, color);
    }
}

export function search(field: HTMLInputElement, text: string): void {
    field.value = text;
    field.dispatchEvent(new Event('input', { bubbles: true }));
}

export async function waitFor<T>(
    read: () => T | null,
    maxWait = DEFAULT_MAX_WAIT
): Promise<T | null> {
    for (let waited = 0; waited < maxWait; waited += CHECK_INTERVAL) {
        const value = read();
        if (value) return value;
        await new Promise(resolve => setTimeout(resolve, CHECK_INTERVAL));
    }
    return null;
}
