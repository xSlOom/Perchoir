export type MatchWord = (text: string) => string | null;

const escapeForRegExp = (word: string): string =>
    word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');

export function create(words: string[]): MatchWord {
    if (!words.length) return () => null;
    const alternatives = words.map(escapeForRegExp).join('|');
    const wholeWord = `(?<![\\p{L}\\p{N}_])(?:${alternatives})(?![\\p{L}\\p{N}_])`;
    const pattern = new RegExp(wholeWord, 'iu');
    return text => pattern.exec(text)?.[0] ?? null;
}
