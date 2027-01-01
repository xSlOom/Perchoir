import type { UserSettings } from '../../shared/types.ts';
import type { SidebarBlockKind } from './selectors.ts';
import * as Selectors from './selectors.ts';

const BLOCK_TITLES: Record<SidebarBlockKind, RegExp> = {
    premium: /premium/i,
    trends: /trend|tendance|happening|actualit|news|se passe|en ce moment|qué está pasando|novedades/i,
    suggestions:
        /who to follow|you might like|suggestion|vous pourriez aimer|à suivre|a quién seguir|relevant people|personnes pertinentes/i
};
const HEADINGS = 'h1,h2,h3,[role="heading"]';
const BLOCK_HEADINGS =
    'h1,h2,[role="heading"][aria-level="1"],[role="heading"][aria-level="2"]';
const SEARCH = 'input,[role="search"]';
const MIN_WIDTH = 200;
const MAX_WIDTH = 520;
const MIN_HEIGHT = 200;

const isNeeded = ({ ui }: UserSettings): boolean =>
    ui.premium || ui.trends || ui.suggestions || ui.rightColumn || ui.cleanProfile;

function looksLikeSidebar(element: HTMLElement, timelineRightEdge: number): boolean {
    if (element.matches('nav,header')) return false;
    const { left, width, height } = element.getBoundingClientRect();
    return (
        left >= timelineRightEdge - 1 &&
        width >= MIN_WIDTH &&
        width <= MAX_WIDTH &&
        height > MIN_HEIGHT
    );
}

function findBesideTimeline(): HTMLElement | null {
    let container: HTMLElement | null = document.querySelector(Selectors.MODERN_TIMELINE);
    while (container && container !== document.body) {
        const rightEdge = container.getBoundingClientRect().right;
        const siblings = [...(container.parentElement?.children ?? [])];
        const sidebar = siblings
            .filter(element => element instanceof HTMLElement)
            .find(element => element !== container && looksLikeSidebar(element, rightEdge));
        if (sidebar) return sidebar;
        container = container.parentElement;
    }
    return null;
}

function find(): HTMLElement | null {
    const known = document.querySelector<HTMLElement>(
        `${Selectors.LEGACY_SIDEBAR},${Selectors.MARKED_SIDEBAR}`
    );
    if (known) return known;
    const sidebar = findBesideTimeline();
    if (sidebar) sidebar.dataset.perchoirRight = '';
    return sidebar;
}

function canContainOnlyOneBlock(element: Element): boolean {
    return (
        element.querySelectorAll(BLOCK_HEADINGS).length <= 1 && !element.querySelector(SEARCH)
    );
}

function blockAround(heading: HTMLElement, sidebar: HTMLElement): HTMLElement | null {
    let block = heading;
    let parent = block.parentElement;
    while (parent && parent !== sidebar && canContainOnlyOneBlock(parent)) {
        block = parent;
        parent = block.parentElement;
    }
    return block === heading ? null : block;
}

const kindOf = (heading: Element): SidebarBlockKind | undefined =>
    Selectors.ALL_BLOCK_KINDS.find(kind => BLOCK_TITLES[kind].test(heading.textContent ?? ''));

export function markBlocks(settings: UserSettings): void {
    const sidebar = isNeeded(settings) ? find() : null;
    if (!sidebar) return;
    for (const heading of sidebar.querySelectorAll<HTMLElement>(HEADINGS)) {
        if (heading.closest('[data-perchoir-block],article')) continue;
        const kind = kindOf(heading);
        const block = kind ? blockAround(heading, sidebar) : null;
        if (block) block.dataset.perchoirBlock = kind;
    }
}
