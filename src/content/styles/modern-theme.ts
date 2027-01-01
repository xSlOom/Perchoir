import type { ThemeColors } from '../../shared/types.ts';
import * as Colors from '../../shared/colors.ts';

type Variables = Record<string, string>;

const ALPHA_STEPS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20, 30, 40, 50, 60, 70, 80, 85, 90, 95];
const { mix, readableOn } = Colors;

const backgrounds = ({ bg, surface, border, text }: ThemeColors): Variables => ({
    'bg-primary': bg,
    'bg-secondary': surface,
    'bg-tertiary': mix(border, 60, surface),
    'bg-quaternary': mix(text, 4),
    'bg-modal': surface,
    'bg-sheets': surface,
    'bg-inputs': mix(text, 8)
});

const foregrounds = ({ bg, text, muted, accent }: ThemeColors): Variables => ({
    'fg-primary': text,
    'fg-secondary': muted,
    'fg-tertiary': mix(muted, 65, bg),
    'fg-inverted': bg,
    'fg-brand': accent,
    'fg-on-brand': readableOn(accent)
});

const borders = ({ border, muted }: ThemeColors): Variables => ({
    'border-normal': border,
    'border-divider': border,
    'border-hover': mix(muted, 45, border),
    'border-active': muted
});

const buttons = ({ bg, surface, border, text, muted, accent }: ThemeColors): Variables => ({
    'btn-primary': text,
    'btn-primary-hover': mix(text, 85, bg),
    'btn-primary-pressed': mix(text, 75, bg),
    'btn-secondary': mix(border, 60, surface),
    'btn-secondary-hover': border,
    'btn-secondary-pressed': mix(muted, 30, border),
    'btn-tertiary': mix(text, 8),
    'btn-tertiary-hover': mix(text, 13),
    'btn-tertiary-pressed': mix(text, 18),
    'btn-tertiary-opaque': mix(text, 8, bg),
    'btn-tertiary-opaque-hover': mix(text, 13, bg),
    'btn-tertiary-opaque-pressed': mix(text, 18, bg),
    'btn-ghost-hover': mix(text, 7),
    'btn-ghost-pressed': mix(text, 14),
    'btn-inverted': bg,
    'btn-brand': accent,
    'btn-brand-hover': mix(accent, 88, text),
    'btn-brand-pressed': mix(accent, 76, text)
});

const transparencies = ({ bg, text }: ThemeColors): Variables =>
    Object.fromEntries(
        ALPHA_STEPS.flatMap(percent => {
            const suffix = String(percent).padStart(2, '0');
            return [
                [`fg-alpha-${suffix}`, mix(text, percent)],
                [`bg-alpha-${suffix}`, mix(bg, percent)]
            ];
        })
    );

export function toCss(colors: ThemeColors): string {
    const variables: Variables = {
        ...backgrounds(colors),
        ...foregrounds(colors),
        ...borders(colors),
        ...buttons(colors),
        ...transparencies(colors)
    };
    const declarations = Object.entries(variables).map(
        ([name, color]) => `--x-${name}:${color}!important`
    );
    return `:root,[data-theme]{${declarations.join(';')}}`;
}
