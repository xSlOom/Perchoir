import type { Note } from './types.ts';
import * as Values from './values.ts';

export const MAX_LABEL_LENGTH = 24;
export const MAX_TEXT_LENGTH = 1000;
export const DEFAULT_COLOR = '#3b6fd4';
export const COLORS = [DEFAULT_COLOR, '#25835a', '#a8501f', '#b3364b', '#7d4bb5', '#5b6673'];

export function sanitize(raw: unknown): Note | null {
    const { label, text, color } = Values.asObject(raw);
    const note = {
        label: Values.trimmedText(label, MAX_LABEL_LENGTH),
        text: Values.trimmedText(text, MAX_TEXT_LENGTH),
        color: COLORS.find(option => option === color) ?? DEFAULT_COLOR
    };
    return note.label || note.text ? note : null;
}
