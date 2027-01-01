import type { ExperimentChoices } from './types.ts';
import * as Values from './values.ts';

export type ExperimentValue = boolean | number | string;

const MAX_COUNT = 3000;
const MAX_TEXT_LENGTH = 120;
const NAME = /^[a-zA-Z][\w.-]{0,119}$/;

export const HIGHLIGHTED: Record<string, string> = {
    responsive_web_immersive_v2_enabled: 'New video player',
    web_vertical_video_fill_width_enabled: 'Wide vertical videos',
    web_video_post_page_resume_enabled: 'Resume videos',
    web_video_scrub_preview_enabled: 'Preview while seeking a video',
    responsive_web_grok_replaces_view_count_enabled: 'Grok instead of view counts',
    web_xvf_font_enabled: 'New X font'
};

export function sanitizeChoices(raw: unknown): ExperimentChoices {
    const choices = Object.entries(Values.asObject(raw)).filter(
        (entry): entry is [string, boolean] =>
            NAME.test(entry[0]) && typeof entry[1] === 'boolean'
    );
    return Object.fromEntries(choices.slice(0, MAX_COUNT));
}

function simplify(value: unknown): ExperimentValue | null {
    if (typeof value === 'boolean' || typeof value === 'number') return value;
    if (Array.isArray(value)) return value.join(', ').slice(0, MAX_TEXT_LENGTH);
    return typeof value === 'string' ? value.slice(0, MAX_TEXT_LENGTH) : null;
}

export function sanitizeValues(raw: unknown): Record<string, ExperimentValue> {
    const values = Object.entries(Values.asObject(raw))
        .filter(([name]) => NAME.test(name))
        .map(([name, value]) => [name, simplify(value)] as const)
        .filter((entry): entry is [string, ExperimentValue] => entry[1] !== null)
        .sort(([first], [second]) => first.localeCompare(second));
    return Object.fromEntries(values.slice(0, MAX_COUNT));
}
