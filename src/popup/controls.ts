import * as Dom from '../shared/dom.ts';
import type { InterfaceSettings, InterfaceToggles } from '../shared/types.ts';
import { byId, inputById, selectById } from './popup-dom.ts';
import * as PopupState from './popup-state.ts';

export type ToggleLabels = Partial<Record<keyof InterfaceToggles, string>>;

export function createCheckbox(
    label: string,
    onToggle: (isChecked: boolean) => void
): { input: HTMLInputElement; row: HTMLLabelElement } {
    const input = Dom.create('input', { type: 'checkbox' });
    input.addEventListener('change', () => onToggle(input.checked));
    return { input, row: Dom.create('label', { className: 'check' }, input, label) };
}

export function addToggles(
    containerId: string,
    labels: ToggleLabels
): (ui: InterfaceSettings) => void {
    const names = Object.keys(labels) as (keyof InterfaceToggles)[];
    const toggles = names.map(name => ({
        name,
        ...createCheckbox(labels[name] ?? name, isChecked =>
            PopupState.updateInterface({ [name]: isChecked })
        )
    }));
    byId(containerId).append(...toggles.map(({ row }) => row));
    return ui => toggles.forEach(({ name, input }) => (input.checked = ui[name]));
}

export function bindSelect(id: string, onChange: (value: string) => void): void {
    const select = selectById(id);
    select.addEventListener('change', () => onChange(select.value));
}

export function bindCheckbox(id: string, onToggle: (isChecked: boolean) => void): void {
    const input = inputById(id);
    input.addEventListener('change', () => onToggle(input.checked));
}

export function bindRange(id: string, onInput: (value: number) => void): void {
    const input = inputById(id);
    input.addEventListener('input', () => onInput(Number(input.value)));
}

export function renderRange(id: string, value: number, description: string): void {
    inputById(id).value = String(value);
    byId(`${id}-value`).textContent = description;
}
