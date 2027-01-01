import type { Page } from 'playwright';

const EMOJI_WINDOW = `
  <div id="post-text" role="textbox" style="position:fixed;top:20px;left:380px"></div>
  <div style="position:fixed;top:60px;left:380px;width:320px;height:400px;display:flex;
    flex-direction:column;background:rgb(20, 24, 28);color:rgb(231, 233, 234)">
    <div style="height:52px"><input type="text" placeholder="Rechercher des émojis"
      style="color:rgb(231, 233, 234);background:transparent"></div>
    <div style="height:32px">tabs</div>
    <div id="emoji_picker_categories_dom_id" role="listbox" style="flex:1;overflow-y:auto">
      <div role="group" id="emoji-results"></div>
      <div role="group" id="emoji-smileys"></div>
    </div>
    <div style="height:60px"><button id="emoji-preview"><img alt=""></button></div>
  </div>`;
const SEARCH_DELAY = 150;

export async function openEmojiWindow(page: Page): Promise<void> {
    await page.evaluate(
        ({ html, delay }) => {
            document.body.insertAdjacentHTML('beforeend', html);
            const find = (selector: string) => document.querySelector(selector) as HTMLElement;
            const search = document.querySelector<HTMLInputElement>('[placeholder$="émojis"]');
            const preview = find('#emoji-preview');
            const codes: Record<string, string> = {
                'Visage rigolard': '1f600',
                "Visage d'intello": '1f913',
                Pizza: '1f355'
            };
            const show = (name: string) => {
                preview.setAttribute('aria-label', name);
                const image = preview.querySelector('img');
                if (image) image.src = `https://abs.twimg.com/emoji/v2/svg/${codes[name]}.svg`;
            };
            const createOption = (name: string) => {
                const option = document.createElement('div');
                option.setAttribute('role', 'option');
                option.setAttribute('aria-label', name);
                option.textContent = name;
                option.addEventListener('mouseover', () => show(name));
                return option;
            };
            document.addEventListener('click', ({ target }) => {
                const option = (target as Element).closest('[role="option"]');
                if (option) find('#post-text').append(`[${option.getAttribute('aria-label')}]`);
            });
            show('Visage rigolard');
            find('#emoji-smileys').append(
                createOption('Visage rigolard'),
                createOption("Visage d'intello")
            );
            search?.addEventListener('input', () => {
                setTimeout(() => {
                    const names = Object.keys(codes).filter(
                        name => search.value && name.includes(search.value)
                    );
                    find('#emoji-results').replaceChildren(...names.map(createOption));
                }, delay);
            });
        },
        { html: EMOJI_WINDOW, delay: SEARCH_DELAY }
    );
}
