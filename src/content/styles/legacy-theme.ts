import type { ColorName, ThemeColors } from '../../shared/types.ts';
import * as Colors from '../../shared/colors.ts';

type Mode = 'light' | 'dark' | 'dim';
type OriginalRole = Exclude<ColorName, 'accent'>;
type OriginalColors = Record<OriginalRole, string[]>;

interface ParsedColor {
    rgb: string;
    alpha: number;
}

const MODES: Mode[] = ['light', 'dark', 'dim'];
const ACCENT = '29,155,240';
const LIGHT_BUTTON = '239,243,244';
const X_COLORS: Record<Mode, OriginalColors> = {
    light: {
        bg: ['255,255,255'],
        surface: ['247,249,249'],
        border: ['239,243,244', '207,217,222'],
        text: ['15,20,25'],
        muted: ['83,100,113']
    },
    dark: {
        bg: ['0,0,0'],
        surface: ['22,24,28', '32,35,39'],
        border: ['47,51,54', '51,54,57'],
        text: ['231,233,234'],
        muted: ['113,118,123']
    },
    dim: {
        bg: ['21,32,43'],
        surface: ['30,39,50', '39,51,64'],
        border: ['56,68,77', '66,83,100'],
        text: ['247,249,249'],
        muted: ['139,152,165']
    }
};
const UNSUPPORTED_SELECTOR = /::|:before|:after|:root|^(html|body)\b/;

function parseColor(value: string): ParsedColor | null {
    const match = /^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/.exec(value);
    if (!match) return null;
    return { rgb: match.slice(1, 4).join(','), alpha: Number(match[4] ?? 1) };
}

function detectMode(bodyColor: string): Mode {
    const rgb = parseColor(bodyColor)?.rgb ?? '';
    return MODES.find(mode => X_COLORS[mode].bg.includes(rgb)) ?? 'dark';
}

const isOverlayAlpha = (alpha: number): boolean => alpha < 0.6 || (alpha > 0.7 && alpha < 0.8);

function roleOfBackground(
    { rgb, alpha }: ParsedColor,
    original: OriginalColors
): ColorName | null {
    if (original.bg.includes(rgb)) return isOverlayAlpha(alpha) ? null : 'bg';
    if (original.surface.includes(rgb)) return 'surface';
    return original.border.includes(rgb) && rgb !== LIGHT_BUTTON ? 'border' : null;
}

function roleOfColor(
    property: string,
    color: ParsedColor,
    original: OriginalColors
): ColorName | null {
    const findRole = (roles: OriginalRole[]) =>
        roles.find(role => original[role].includes(color.rgb)) ?? null;
    if (color.rgb === ACCENT) return 'accent';
    if (property === 'background-color') return roleOfBackground(color, original);
    if (property === 'color' || property === 'fill') {
        return findRole(['text', 'muted']);
    }
    if (/^border-.*color$/.test(property)) {
        return findRole(['border', 'bg']);
    }
    return null;
}

export function translateColor(
    property: string,
    value: string,
    mode: Mode,
    colors: ThemeColors
): string | null {
    const color = parseColor(value);
    if (!color?.alpha) return null;
    const role = roleOfColor(property, color, X_COLORS[mode]);
    if (!role) return null;
    return color.alpha === 1
        ? colors[role]
        : Colors.mix(colors[role], Math.round(color.alpha * 100));
}

function translateRule(rule: CSSStyleRule, mode: Mode, colors: ThemeColors): string {
    if (UNSUPPORTED_SELECTOR.test(rule.selectorText)) return '';
    const declarations = [...rule.style]
        .map(property => [
            property,
            translateColor(property, rule.style.getPropertyValue(property), mode, colors)
        ])
        .filter(([, color]) => color)
        .map(([property, color]) => `${property}:${color}!important`);
    return declarations.length ? `${rule.selectorText}{${declarations.join(';')}}` : '';
}

function translateRules(rules: Iterable<CSSRule>, mode: Mode, colors: ThemeColors): string[] {
    return [...rules].flatMap(rule => {
        if (rule instanceof CSSStyleRule) return translateRule(rule, mode, colors);
        const isUnconditionalGroup =
            rule instanceof CSSGroupingRule && !(rule instanceof CSSMediaRule);
        return isUnconditionalGroup ? translateRules(rule.cssRules, mode, colors) : [];
    });
}

const cssColor = (rgb: string): string => `rgb(${rgb.split(',').join(', ')})`;
const inlineRule = (property: string, rgb: string, color: string): string =>
    `[style*="${property}: ${cssColor(rgb)}"]{${property}:${color}!important}`;
const inlineTextRule = (rgb: string, color: string): string => {
    const declaration = `color: ${cssColor(rgb)}`;
    return `[style^="${declaration}"],[style*="; ${declaration}"]{color:${color}!important}`;
};

function inlineRules(mode: Mode, colors: ThemeColors): string[] {
    const original: Record<ColorName, string[]> = { ...X_COLORS[mode], accent: [ACCENT] };
    const rulesFor = (role: ColorName, toRule: (rgb: string, color: string) => string) =>
        original[role].map(rgb => toRule(rgb, colors[role]));
    const background = (rgb: string, color: string) =>
        inlineRule('background-color', rgb, color);
    const border = (rgb: string, color: string) => inlineRule('border-color', rgb, color);
    return [
        ...rulesFor('bg', background),
        ...rulesFor('surface', background),
        ...rulesFor('accent', background),
        ...rulesFor('border', border),
        ...rulesFor('text', inlineTextRule),
        ...rulesFor('muted', inlineTextRule),
        ...rulesFor('accent', inlineTextRule)
    ];
}

export function toCss(
    colors: ThemeColors,
    cssRuleLists: Iterable<CSSRule>[],
    bodyColor: string
): string {
    const mode = detectMode(bodyColor);
    const translated = cssRuleLists.flatMap(rules => translateRules(rules, mode, colors));
    return [...translated, ...inlineRules(mode, colors)].filter(Boolean).join('\n');
}
