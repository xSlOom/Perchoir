export function normalize(value: unknown): string | null {
    if (typeof value !== 'string' || !/^@?\w{1,15}$/.test(value)) return null;
    return value.replace('@', '').toLowerCase();
}
