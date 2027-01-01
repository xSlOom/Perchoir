import * as Experiments from '../shared/experiments.ts';
import * as Json from '../shared/json.ts';
import { EXPERIMENT_CHOICES_KEY } from '../shared/messages.ts';
import type { ExperimentChoices } from '../shared/types.ts';
import * as Values from '../shared/values.ts';

type ValuesListener = (values: Record<string, unknown>) => void;

const SETTINGS_PATH = '/1.1/help/settings.json';

function readChoices(): ExperimentChoices {
    try {
        return Experiments.sanitizeChoices(
            Json.parse(localStorage.getItem(EXPERIMENT_CHOICES_KEY) ?? '{}')
        );
    } catch {
        return {};
    }
}

const choices = readChoices();

const canReplace = (value: unknown): boolean =>
    value === undefined || typeof value === 'boolean';

const unwrap = (config: Record<string, unknown>): Record<string, unknown> =>
    Object.fromEntries(
        Object.entries(config).map(([name, entry]) => [name, Values.asObject(entry).value])
    );

function applyToConfig(config: Record<string, unknown>): void {
    for (const [name, value] of Object.entries(choices)) {
        const entry = Values.asObject(config[name]);
        if (canReplace(entry.value)) config[name] = { ...entry, value };
    }
}

function adjustModernData(data: unknown, onValues: ValuesListener): void {
    const { features } = Values.asObject(Values.asObject(data).featureSwitchPayload);
    if (!Values.isObject(features)) return;
    onValues({ ...features });
    for (const [name, value] of Object.entries(choices)) {
        if (canReplace(features[name])) features[name] = value;
    }
}

function adjustLegacyState(state: unknown, onValues: ValuesListener): void {
    const { defaultConfig, user } = Values.asObject(Values.asObject(state).featureSwitch);
    const { config } = Values.asObject(user);
    if (!Values.isObject(config)) return;
    onValues({ ...unwrap(Values.asObject(defaultConfig)), ...unwrap(config) });
    applyToConfig(config);
}

function interceptGlobal(name: string, adjust: (value: unknown) => void): void {
    let current: unknown;
    Object.defineProperty(window, name, {
        configurable: true,
        enumerable: true,
        get: () => current,
        set(value: unknown) {
            try {
                adjust(value);
            } catch (error) {
                console.debug('[Perchoir]', name, error);
            }
            current = value;
        }
    });
}

export const isSettingsUrl = (url: string): boolean =>
    URL.parse(url, location.href)?.pathname === SETTINGS_PATH;

export async function adjustSettings(
    response: Response,
    onValues: ValuesListener
): Promise<Response> {
    if (!response.ok) return response;
    const body = Json.parse(await response.clone().text());
    const { config } = Values.asObject(body);
    if (!Values.isObject(config)) return response;
    onValues(unwrap(config));
    if (!Object.keys(choices).length) return response;
    applyToConfig(config);
    const { status, statusText, headers } = response;
    return new Response(JSON.stringify(body), { status, statusText, headers });
}

export function watchInitialValues(onValues: ValuesListener): void {
    interceptGlobal('__INITIAL_DATA__', data => adjustModernData(data, onValues));
    interceptGlobal('__INITIAL_STATE__', state => adjustLegacyState(state, onValues));
}
