import * as Dom from '../shared/dom.ts';
import * as Experiments from '../shared/experiments.ts';
import type { ExperimentValue } from '../shared/experiments.ts';
import type { ExperimentChoices } from '../shared/types.ts';
import { byId } from './popup-dom.ts';
import * as PopupState from './popup-state.ts';

export function updateChoices(experiments: ExperimentChoices): void {
    PopupState.update({ experiments });
    byId('reload-notice').hidden = false;
}

function choose(name: string, choice: string): void {
    const { [name]: _, ...others } = PopupState.settings.experiments;
    const experiments = choice === 'x' ? others : { ...others, [name]: choice === 'on' };
    updateChoices(experiments);
}

export function showChoice(select: HTMLSelectElement, choices: ExperimentChoices): void {
    const choice = choices[select.name];
    select.value = choice === undefined ? 'x' : choice ? 'on' : 'off';
    select.classList.toggle('changed', choice !== undefined);
}

export const describe = (value: ExperimentValue): string => {
    if (typeof value === 'boolean') return value ? 'yes' : 'no';
    return String(value) || 'empty';
};

export function createSelect(
    name: string,
    value: ExperimentValue | undefined
): HTMLSelectElement {
    const select = Dom.create(
        'select',
        { name, title: name, ariaLabel: Experiments.HIGHLIGHTED[name] ?? name },
        Dom.create('option', {
            value: 'x',
            textContent: `Same as X (${describe(value ?? false)})`
        }),
        Dom.create('option', { value: 'on', textContent: 'Yes' }),
        Dom.create('option', { value: 'off', textContent: 'No' })
    );
    select.addEventListener('change', () => choose(name, select.value));
    showChoice(select, PopupState.settings.experiments);
    return select;
}
