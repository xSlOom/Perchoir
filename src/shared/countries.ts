const TWEMOJI_BASE_URL = 'https://abs-0.twimg.com/emoji/v2/svg/';
export const GLOBE_URL = `${TWEMOJI_BASE_URL}1f30d.svg`;
const REGIONAL_INDICATOR_A = 0x1f1e6;
const NOT_COUNTRIES = new Set(['ZZ', 'XA', 'XB', 'EZ', 'UN', 'QO']);
const ALTERNATIVE_NAMES: Record<string, string> = {
    'united states of america': 'US',
    usa: 'US',
    uk: 'GB',
    'great britain': 'GB',
    korea: 'KR',
    'republic of korea': 'KR',
    'south korea': 'KR',
    'north korea': 'KP',
    'russian federation': 'RU',
    'viet nam': 'VN',
    turkey: 'TR',
    turkiye: 'TR',
    'czech republic': 'CZ',
    'ivory coast': 'CI',
    "cote d'ivoire": 'CI',
    'hong kong': 'HK',
    macau: 'MO',
    macao: 'MO',
    palestine: 'PS',
    myanmar: 'MM',
    burma: 'MM',
    'iran, islamic republic of': 'IR',
    'syrian arab republic': 'SY',
    'cape verde': 'CV',
    swaziland: 'SZ',
    macedonia: 'MK',
    'democratic republic of the congo': 'CD',
    'republic of the congo': 'CG',
    'taiwan, province of china': 'TW',
    china: 'CN'
};

let codesByName: Map<string, string> | null = null;
let displayNames: Intl.DisplayNames | null = null;

const isCode = (text: string): boolean => /^[A-Z]{2}$/.test(text);

const simplifyName = (name: string): string =>
    name
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .replace(/[’']/g, "'")
        .replace(/&/g, 'and')
        .replace(/^the /i, '')
        .trim()
        .toLowerCase();

function currentCodes(): string[] {
    const letters = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
    const pairs = letters.flatMap(first => letters.map(second => first + second));
    const isCurrent = (code: string) => new Intl.Locale(`und-${code}`).region === code;
    return pairs.filter(code => !NOT_COUNTRIES.has(code) && isCurrent(code));
}

function buildCodesByName(): Map<string, string> {
    const entries = ['fr', 'en'].flatMap(language => {
        const names = new Intl.DisplayNames([language], { type: 'region', fallback: 'none' });
        return currentCodes().flatMap((code): [string, string][] => {
            const name = names.of(code);
            return name ? [[simplifyName(name), code]] : [];
        });
    });
    return new Map([...entries, ...Object.entries(ALTERNATIVE_NAMES)]);
}

export function codeOf(name: unknown): string | null {
    if (typeof name !== 'string') return null;
    codesByName ??= buildCodesByName();
    return codesByName.get(simplifyName(name)) ?? null;
}

export const placeKey = (place: string): string =>
    isCode(place) ? place : (codeOf(place) ?? place);

export function placeName(key: string): string {
    displayNames ??= new Intl.DisplayNames(['en'], { type: 'region' });
    return isCode(key) ? (displayNames.of(key) ?? key) : key;
}

export function listNames(): string[] {
    codesByName ??= buildCodesByName();
    const names = [...new Set(codesByName.values())].map(placeName);
    return names.filter(name => !isCode(name)).sort((a, b) => a.localeCompare(b, 'en'));
}

export function flagUrl(code: string): string {
    const symbols = [...code].map(letter =>
        (REGIONAL_INDICATOR_A + letter.charCodeAt(0) - 'A'.charCodeAt(0)).toString(16)
    );
    return `${TWEMOJI_BASE_URL}${symbols.join('-')}.svg`;
}
