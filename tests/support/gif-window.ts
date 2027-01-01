import type { Page } from 'playwright';

const createGif = (title: string, id: string) => `
  <button type="button" style="flex:1;height:147px;padding:0;border:0">
    <div aria-label="${title}" data-testid="gifSearchGifImage"><img alt=""
      style="width:100%;height:147px;object-fit:cover"
      src="https://media2.giphy.com/media/v1.Y2lk/${id}/200_d.gif"></div>
  </button>`;
const GIF_ROW = ['Cat', 'Dog', 'Bird', 'Fish']
    .map(name => createGif(name, `${name}1`))
    .join('');
const GIF_WINDOW = `
  <input type="file" data-testid="fileInput" hidden>
  <div id="attached"></div>
  <div role="dialog" style="position:fixed;inset:0;display:flex;align-items:center;
    justify-content:center"><div role="dialog" id="gif-window" style="width:600px;height:650px;
    max-width:600px;overflow:hidden;background:rgb(20, 24, 28)">
   <div style="width:600px"><div style="width:600px">
    <div id="gif-scroller" style="width:600px;height:650px;overflow-y:auto">
      <div style="position:sticky;top:0;z-index:2"><div style="height:53px;padding:6px 60px;
        box-sizing:border-box;background:rgb(20, 24, 28)">
        <button type="button" data-testid="app-bar-close" aria-label="Fermer">x</button>
        <span data-testid="gifSearchSearchInput_label"><input type="text"
          data-testid="gifSearchSearchInput" placeholder="Rechercher des GIF"
          style="width:420px;height:36px;background:transparent;color:rgb(231, 233, 234)"></span>
      </div></div>
      <div data-testid="gifSearchTrendingRoot"><p id="gif-results">trending</p>
        <div data-testid="gifSearchTimelineRoot" style="height:3800px">
          <div id="gif-row" style="display:flex">${GIF_ROW}</div></div></div>
    </div>
   </div></div>
  </div></div>`;

export async function openGifWindow(page: Page, { closeDelay = 0 } = {}): Promise<void> {
    await page.evaluate(
        ({ html, delay }) => {
            document.body.insertAdjacentHTML('beforeend', html);
            const search = document.querySelector<HTMLInputElement>(
                '[data-testid="gifSearchSearchInput"]'
            );
            const results = document.querySelector('#gif-results');
            const attached = document.querySelector('#attached');
            const files = document.querySelector<HTMLInputElement>('[data-testid="fileInput"]');
            const close = () => document.querySelector('[role="dialog"]')?.remove();
            document
                .querySelector('[data-testid="app-bar-close"]')
                ?.addEventListener('click', () => setTimeout(close, delay));
            document.querySelector('#gif-row')?.addEventListener('click', () => {
                attached?.append('[added by X]');
                close();
            });
            files?.addEventListener('change', () => {
                const file = files.files?.[0];
                attached?.append(`[${file?.name} ${file?.type}]`);
            });
            const native = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
            if (!search || !results || !native?.get || !native.set) return;
            const { get, set } = native;
            let valueKnownByX = '';
            Object.defineProperty(search, 'value', {
                get: () => get.call(search),
                set: (value: string) => {
                    valueKnownByX = value;
                    set.call(search, value);
                }
            });
            search.addEventListener('input', () => {
                if (search.value === valueKnownByX) return;
                valueKnownByX = search.value;
                results.textContent = search.value || 'trending';
            });
        },
        { html: GIF_WINDOW, delay: closeDelay }
    );
}
