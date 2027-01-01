import type { StoredRecord } from './types.ts';

export const isObject = (value: unknown): value is StoredRecord =>
    !!value && typeof value === 'object' && !Array.isArray(value);

export const isPresent = <T>(value: T | null | undefined | false | ''): value is T => !!value;

export const asObject = (value: unknown): StoredRecord => (isObject(value) ? value : {});

export const asList = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

export const trimmedText = (value: unknown, maxLength: number): string =>
    typeof value === 'string' ? value.trim().slice(0, maxLength) : '';

export const clamp = (value: number, min: number, max: number): number =>
    Math.min(max, Math.max(min, value));

export function uniqueTexts(values: unknown, maxLength: number, maxCount: number): string[] {
    const texts = asList(values).map(value => trimmedText(value, maxLength));
    return [...new Set(texts.filter(Boolean))].slice(0, maxCount);
}
