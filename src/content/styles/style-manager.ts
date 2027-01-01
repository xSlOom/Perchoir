import type { ThemeColors, UserSettings } from '../../shared/types.ts';
import * as InterfaceStyles from './interface-styles.ts';
import * as LegacyTheme from './legacy-theme.ts';
import * as ModernTheme from './modern-theme.ts';
import * as XPage from '../x/x-page.ts';
import * as Colors from '../../shared/colors.ts';
import * as Dom from '../../shared/dom.ts';
import * as Settings from '../../shared/settings.ts';
import * as Themes from '../../shared/themes.ts';

function createStyle(name: string): HTMLStyleElement {
    const style = Dom.create('style');
    style.dataset.perchoir = name;
    return style;
}

const themeStyle = createStyle('theme');
const interfaceStyle = createStyle('interface');
const customStyle = createStyle('custom');
const styles = [themeStyle, interfaceStyle, customStyle];
let settings: UserSettings = Settings.DEFAULTS;
let lastThemeContext = '';

export function mount() {
    const parent = document.head ?? document.documentElement;
    if (styles.some(style => style.parentNode !== parent)) parent.append(...styles);
}

function readRules(sheet: CSSStyleSheet): Iterable<CSSRule> & { length: number } {
    try {
        return sheet.cssRules;
    } catch {
        return [];
    }
}

const isOwnSheet = ({ ownerNode }: CSSStyleSheet): boolean =>
    ownerNode instanceof HTMLElement && 'perchoir' in ownerNode.dataset;

const ruleListsFromX = () =>
    [...document.styleSheets].filter(sheet => !isOwnSheet(sheet)).map(readRules);

function baseThemeCss(colors: ThemeColors): string {
    return `
    html{color-scheme:${Themes.schemeOf(colors)}!important}
    html,body{background-color:${colors.bg}!important}
    ::selection{background:${colors.accent};color:${Colors.readableOn(colors.accent)}}`;
}

export function refreshTheme({ force = false } = {}) {
    const colors = Themes.activeColors(settings);
    const ruleLists = colors ? ruleListsFromX() : [];
    const ruleCount = ruleLists.reduce((total, rules) => total + rules.length, 0);
    const bodyColor = document.body?.style.backgroundColor ?? '';
    const isModern = XPage.isModernDesign();
    const context = [ruleCount, bodyColor, isModern].join('|');
    if (!force && context === lastThemeContext) return;
    lastThemeContext = context;

    const layers = colors
        ? [
              ModernTheme.toCss(colors),
              baseThemeCss(colors),
              isModern ? '' : LegacyTheme.toCss(colors, ruleLists, bodyColor)
          ]
        : [];
    themeStyle.textContent = layers.join('\n');
}

export function apply(newSettings: UserSettings): void {
    settings = newSettings;
    mount();
    refreshTheme({ force: true });
    interfaceStyle.textContent = InterfaceStyles.toCss(settings);
    customStyle.textContent = settings.css;
}
