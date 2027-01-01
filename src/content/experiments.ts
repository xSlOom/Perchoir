import * as ExperimentJournal from '../shared/experiment-journal.ts';
import * as Experiments from '../shared/experiments.ts';
import { EXPERIMENT_CHOICES_KEY } from '../shared/messages.ts';
import * as Store from '../shared/store.ts';
import type { UserSettings } from '../shared/types.ts';

function serialize({ experiments }: UserSettings): string | null {
    const choices = Object.entries(experiments).sort(([first], [second]) =>
        first.localeCompare(second)
    );
    return choices.length ? JSON.stringify(Object.fromEntries(choices)) : null;
}

export function shareChoices(settings: UserSettings): boolean {
    const choices = serialize(settings);
    if (localStorage.getItem(EXPERIMENT_CHOICES_KEY) === choices) return false;
    if (choices) localStorage.setItem(EXPERIMENT_CHOICES_KEY, choices);
    else localStorage.removeItem(EXPERIMENT_CHOICES_KEY);
    return localStorage.getItem(EXPERIMENT_CHOICES_KEY) === choices;
}

export function startedWithOutdatedChoices(settings: UserSettings): boolean {
    try {
        return shareChoices(settings);
    } catch {
        return false;
    }
}

export async function rememberValues(raw: unknown): Promise<void> {
    const values = Experiments.sanitizeValues(raw);
    const known = Experiments.sanitizeValues(await Store.read('experimentValues'));
    const merged = Experiments.sanitizeValues({ ...known, ...values });
    if (JSON.stringify(merged) === JSON.stringify(known)) return;
    const changes = ExperimentJournal.compare(known, values, Date.now());
    const journal = ExperimentJournal.sanitize(await Store.read('experimentJournal'));
    await Store.write({
        experimentValues: merged,
        experimentJournal: ExperimentJournal.sanitize([...changes, ...journal])
    });
}
