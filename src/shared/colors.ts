const WHITE = '#ffffff';
const BLACK = '#000000';
const MIN_LARGE_TEXT_CONTRAST = 3;
const LIGHT_BACKGROUND_LUMINANCE = 0.4;

export const isHex = (value: unknown): value is string =>
    typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);

function linearChannel(hex: string, start: number): number {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
    return (
        0.2126 * linearChannel(hex, 1) +
        0.7152 * linearChannel(hex, 3) +
        0.0722 * linearChannel(hex, 5)
    );
}

export function contrast(first: string, second: string): number {
    const lighter = Math.max(luminance(first), luminance(second));
    const darker = Math.min(luminance(first), luminance(second));
    return (lighter + 0.05) / (darker + 0.05);
}

export const readableOn = (background: string): string =>
    contrast(WHITE, background) >= MIN_LARGE_TEXT_CONTRAST ? WHITE : BLACK;
export const isLight = (hex: string): boolean => luminance(hex) > LIGHT_BACKGROUND_LUMINANCE;
export const mix = (color: string, percent: number, other = 'transparent'): string =>
    `color-mix(in srgb, ${color} ${percent}%, ${other})`;
