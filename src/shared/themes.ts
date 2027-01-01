import type { ColorName, ColorScheme, Theme, ThemeColors, UserSettings } from './types.ts';
import * as Colors from './colors.ts';

export const ORIGINAL = 'none';
export const CUSTOM = 'custom';
export const COLOR_NAMES: ColorName[] = ['bg', 'surface', 'border', 'text', 'muted', 'accent'];

export const DARK_FALLBACK: ThemeColors = {
    bg: '#0f1729',
    surface: '#18223a',
    border: '#2b3858',
    text: '#e6ebf7',
    muted: '#93a1c0',
    accent: '#4f86f7'
};
const LIGHT_FALLBACK: ThemeColors = {
    bg: '#f1f5f8',
    surface: '#e2eaf0',
    border: '#c3d0da',
    text: '#1a2833',
    muted: '#566774',
    accent: '#1f6f9f'
};

export const ALL: Record<string, Theme> = {
    [ORIGINAL]: { name: 'Original X' },
    ink: { name: 'Ink', colors: DARK_FALLBACK },
    forest: {
        name: 'Forest',
        colors: {
            bg: '#0f1a15',
            surface: '#182820',
            border: '#2b4236',
            text: '#e3eee7',
            muted: '#90a99b',
            accent: '#2f9e6b'
        }
    },
    plum: {
        name: 'Plum',
        colors: {
            bg: '#1b1220',
            surface: '#291c30',
            border: '#433050',
            text: '#f0e6f4',
            muted: '#b09bbb',
            accent: '#b455c9'
        }
    },
    ember: {
        name: 'Ember',
        colors: {
            bg: '#1a1412',
            surface: '#29201c',
            border: '#45362f',
            text: '#f3e9e3',
            muted: '#b39f94',
            accent: '#d9622b'
        }
    },
    paper: {
        name: 'Paper',
        colors: {
            bg: '#f6f0e2',
            surface: '#ece4d1',
            border: '#d3c8ae',
            text: '#2f2a20',
            muted: '#6d6450',
            accent: '#a8501f'
        }
    },
    frost: { name: 'Frost', colors: LIGHT_FALLBACK },
    [CUSTOM]: { name: 'My own' }
};

const FORMER_IDS: Record<string, string> = {
    encre: 'ink',
    foret: 'forest',
    prune: 'plum',
    braise: 'ember',
    papier: 'paper',
    givre: 'frost'
};

export const exists = (id: unknown): id is string =>
    typeof id === 'string' && Object.hasOwn(ALL, id);

export function currentId(id: unknown): string {
    const current = typeof id === 'string' ? (FORMER_IDS[id] ?? id) : id;
    return exists(current) ? current : ORIGINAL;
}

export const schemeOf = (colors: ThemeColors): ColorScheme =>
    Colors.isLight(colors.bg) ? 'light' : 'dark';

export function activeColors(settings: UserSettings): ThemeColors | null {
    if (settings.theme === CUSTOM) return settings.custom;
    return ALL[settings.theme]?.colors ?? null;
}

export function colorsForOwnInterface(settings: UserSettings): ThemeColors {
    const systemIsDark = matchMedia('(prefers-color-scheme: dark)').matches;
    return activeColors(settings) ?? (systemIsDark ? DARK_FALLBACK : LIGHT_FALLBACK);
}
