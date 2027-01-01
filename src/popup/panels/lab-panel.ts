import * as Dom from '../../shared/dom.ts';
import * as Experiments from '../../shared/experiments.ts';
import type { ExperimentValue } from '../../shared/experiments.ts';
import { RELOAD_MESSAGE } from '../../shared/messages.ts';
import * as KnownExperiments from '../../shared/known-experiments.ts';
import * as Store from '../../shared/store.ts';
import type { UserSettings } from '../../shared/types.ts';
import * as ExperimentSelect from '../experiment-select.ts';
import { byId, inputById, showStatus } from '../popup-dom.ts';
import * as PopupState from '../popup-state.ts';
import * as LabJournal from './lab-journal.ts';

type Tab = 'useful' | 'all' | 'changed' | 'journal';

let received: Record<string, ExperimentValue> = {};
let values: Record<string, ExperimentValue> = {};

const tabInputs = (): HTMLInputElement[] => [
    ...byId('lab-tabs').querySelectorAll<HTMLInputElement>('input')
];
const selectedTab = (): Tab => tabInputs().find(input => input.checked)?.value as Tab;
const labelOf = (tab: Tab): Element => {
    const label = tabInputs().find(input => input.value === tab)?.nextElementSibling;
    if (!label) throw new Error(`Missing tab: ${tab}`);
    return label;
};

function updateValues(): void {
    values = Experiments.sanitizeValues({
        ...PopupState.settings.experiments,
        ...KnownExperiments.DEFAULT_VALUES,
        ...received
    });
}

const isChanged = (name: string): boolean => name in PopupState.settings.experiments;

async function reloadActiveTab(): Promise<void> {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    try {
        await chrome.tabs.sendMessage(tab?.id ?? chrome.tabs.TAB_ID_NONE, {
            type: RELOAD_MESSAGE
        });
        byId('reload-notice').hidden = true;
        showStatus('X reloaded');
    } catch {
        showStatus('Open an X tab first');
    }
}

function createHighlight([name, label]: [string, string]): HTMLElement {
    return Dom.create(
        'label',
        { className: 'line' },
        label,
        ExperimentSelect.createSelect(name, values[name])
    );
}

function createItem([name, value]: [string, ExperimentValue]): HTMLElement {
    const control =
        typeof value === 'boolean'
            ? ExperimentSelect.createSelect(name, values[name])
            : Dom.create('span', { textContent: ExperimentSelect.describe(value) });
    return Dom.create('li', {}, Dom.create('code', { textContent: name }), control);
}

function emptyMessage(tab: Tab, search: string): string {
    return tab === 'changed' && !search
        ? 'No changed flags. Change one in “Flags”.'
        : 'No matching flags.';
}

function renderList(): void {
    const tab = selectedTab();
    const search = inputById('experiment-search').value.trim().toLowerCase();
    const matches = Object.entries(values).filter(
        ([name]) => name.toLowerCase().includes(search) && (tab === 'all' || isChanged(name))
    );
    byId('experiment-empty').hidden = matches.length > 0;
    byId('experiment-empty').textContent = emptyMessage(tab, search);
    byId('experiment-values').replaceChildren(...matches.map(createItem));
}

const hasRestoredFlag = (): boolean =>
    [...byId('experiment-values').querySelectorAll('select')].some(
        ({ name }) => !isChanged(name)
    );

function renderTab(): void {
    const tab = selectedTab();
    const isList = tab === 'all' || tab === 'changed';
    byId('experiments').hidden = tab !== 'useful';
    byId('experiment-list').hidden = !isList;
    byId('journal').hidden = tab !== 'journal';
    if (isList) renderList();
    if (tab === 'journal') LabJournal.render(values);
}

function renderTabCounts(): void {
    const changedCount = Object.keys(PopupState.settings.experiments).length;
    labelOf('all').textContent = `Flags (${Object.keys(values).length})`;
    labelOf('changed').textContent = `Changed (${changedCount})`;
    labelOf('journal').textContent = `Journal (${LabJournal.count()})`;
    byId('experiment-reset').hidden = changedCount === 0;
}

async function loadValues(): Promise<void> {
    received = Experiments.sanitizeValues(await Store.read('experimentValues'));
    await LabJournal.load();
    updateValues();
    byId('experiments').replaceChildren(
        ...Object.entries(Experiments.HIGHLIGHTED).map(createHighlight)
    );
    renderTabCounts();
    renderTab();
}

export function render({ experiments }: UserSettings): void {
    updateValues();
    for (const select of byId('page-lab').querySelectorAll('select')) {
        ExperimentSelect.showChoice(select, experiments);
    }
    renderTabCounts();
    if (selectedTab() === 'changed' && hasRestoredFlag()) renderList();
}

export function init(): void {
    LabJournal.init();
    byId('experiment-reset').addEventListener('click', () =>
        ExperimentSelect.updateChoices({})
    );
    byId('reload-x').addEventListener('click', reloadActiveTab);
    byId('lab-tabs').addEventListener('change', () => {
        inputById('experiment-search').value = '';
        renderTab();
    });
    inputById('experiment-search').addEventListener('input', renderList);
    Store.onChange(changes => {
        if ('experimentValues' in changes || 'experimentJournal' in changes) void loadValues();
    });
    void loadValues();
}
