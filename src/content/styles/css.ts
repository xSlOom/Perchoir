export const hide = (selector: string): string => `${selector}{display:none!important}`;

export const joinRules = (rules: (string | false | null)[]): string =>
    rules.filter(Boolean).join('\n');
