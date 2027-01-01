import type { Page } from 'playwright';

const GIF_WINDOW = `
  <div role="dialog" style="position:fixed;inset:60px auto auto 380px;width:600px;height:650px;
    overflow:hidden;background:rgb(20, 24, 28)">
    <div id="gif-scroller" style="height:650px;overflow-y:auto">
      <div style="position:sticky;top:0;z-index:2"><div style="height:53px;padding:6px 60px">
        <div data-testid="gifSearchSearchInput_label"><input type="text"
          data-testid="gifSearchSearchInput" placeholder="Rechercher des GIF"
          style="width:420px;height:36px;background:transparent;color:rgb(231, 233, 234)"></div>
      </div></div>
      <div data-testid="gifSearchTrendingRoot"><p id="gif-results">trending</p>
        <div style="height:3800px;background:linear-gradient(#345, #a63)"></div></div>
    </div>
  </div>`;

export async function openGifWindow(page: Page): Promise<void> {
    await page.evaluate(html => {
        document.body.insertAdjacentHTML('beforeend', html);
        const search = document.querySelector<HTMLInputElement>(
            '[data-testid="gifSearchSearchInput"]'
        );
        const results = document.querySelector('#gif-results');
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
    }, GIF_WINDOW);
}
