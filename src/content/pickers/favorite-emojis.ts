import * as Dom from '../../shared/dom.ts';
import * as Settings from '../../shared/settings.ts';
import type { FavoriteEmoji } from '../../shared/types.ts';
import * as Toast from '../overlay/toast.ts';
import * as State from '../state.ts';
import * as Selectors from '../x/selectors.ts';
import * as EmojiWindow from './emoji-window.ts';
import * as NativeWindow from './native-window.ts';

const IMAGE_BASE_URL = 'https://abs.twimg.com/emoji/v2/svg/';
const EDIT_ICON = 'M3 13l.7-3L10.5 3.2l2.3 2.3L6 12.3z';
const DONE_ICON = 'M3 8.5l3.2 3.2L13 4.8';
const ADD_TEXT = 'Add favorite emojis';
const EDIT_HINT = 'Click an emoji to add or remove it.';

let editedList: Element | null = null;
let lastInsertion: Promise<void> = Promise.resolve();

async function insert({ name }: FavoriteEmoji): Promise<void> {
    const window = EmojiWindow.find();
    if (!window) return;
    const isInserted = await EmojiWindow.insert(window, name);
    if (!isInserted) {
        Toast.show(`X did not find “${name}”. Remove it from your favorites and add it again.`);
    }
}

function choose(emoji: FavoriteEmoji): void {
    if (editedList) void State.toggleEmoji(emoji);
    else lastInsertion = lastInsertion.then(() => insert(emoji));
}

function toggleEditing(): void {
    editedList = editedList ? null : (EmojiWindow.find()?.list ?? null);
    update();
}

function createEmojiButton(emoji: FavoriteEmoji): HTMLButtonElement {
    const image = Dom.create('img', { src: `${IMAGE_BASE_URL}${emoji.code}.svg`, alt: '' });
    const title = editedList ? `Remove from favorites: ${emoji.name}` : emoji.name;
    const button = Dom.create(
        'button',
        { type: 'button', title, ariaLabel: title, className: 'perchoir-emoji' },
        image
    );
    button.addEventListener('click', () => choose(emoji));
    return button;
}

function createEditButton(hasFavorites: boolean): HTMLButtonElement {
    const isInvitation = !hasFavorites && !editedList;
    const title = editedList ? 'Done' : hasFavorites ? 'Edit favorite emojis' : ADD_TEXT;
    const content = isInvitation ? title : Dom.createIcon(editedList ? DONE_ICON : EDIT_ICON);
    const className = isInvitation ? 'perchoir-emoji-invitation' : 'perchoir-emoji-edit';
    const button = Dom.create(
        'button',
        { type: 'button', title, ariaLabel: title, className },
        content
    );
    button.addEventListener('click', toggleEditing);
    return button;
}

function createBar(favorites: FavoriteEmoji[], key: string): HTMLElement {
    const bar = Dom.create(
        'div',
        { className: 'perchoir-emojis', role: 'group', ariaLabel: 'Favorite emojis' },
        ...favorites.map(createEmojiButton),
        createEditButton(favorites.length > 0)
    );
    if (editedList) bar.append(Dom.create('p', { textContent: EDIT_HINT }));
    bar.dataset.key = key;
    return bar;
}

export function update(): void {
    const window = EmojiWindow.find();
    if (editedList !== window?.list) editedList = null;
    if (!window) return;
    const { emojis, favoriteEmojis } = State.settings;
    const existing = window.root.querySelector<HTMLElement>(Selectors.FAVORITE_EMOJIS);
    if (!emojis) {
        editedList = null;
        existing?.remove();
        return;
    }
    const key = JSON.stringify([editedList !== null, favoriteEmojis]);
    const isCurrent = existing?.dataset.key === key;
    const bar = isCurrent ? existing : createBar(favoriteEmojis, key);
    if (!isCurrent) {
        existing?.remove();
        window.list.before(bar);
    }
    NativeWindow.matchColors(bar, window.search);
}

async function toggleOption(option: Element): Promise<void> {
    const window = EmojiWindow.find();
    const emoji = window && (await EmojiWindow.identify(window, option));
    if (!emoji) {
        Toast.show('This emoji could not be read. Try again.');
        return;
    }
    const isSaved = await State.toggleEmoji(emoji);
    if (!isSaved) Toast.show(`${Settings.MAX_FAVORITE_EMOJIS} favorite emojis at most.`);
}

function editInsteadOfInserting(event: Event): void {
    if (!editedList || !(event.target instanceof Element)) return;
    const option = event.target.closest(Selectors.EMOJI_OPTION);
    if (!option || !editedList.contains(option)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    void toggleOption(option);
}

export function watch(): void {
    window.addEventListener('click', editInsteadOfInserting, true);
}
