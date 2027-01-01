import * as Selectors from '../x/selectors.ts';
import * as XPage from '../x/x-page.ts';

const AD_LABEL =
    /^(Ad|Promoted|Sponsorisé|Sponsorisée|Publicité|Anzeige|Gesponsert|Promocionado|Anuncio|Patrocinado|Sponsorizzato|Advertentie)$/;
const USER_CONTENT = [
    Selectors.POST_TEXT,
    Selectors.LINK_CARD,
    Selectors.ACCOUNT_TAG,
    'a',
    'button'
].join(',');

function isAdLabel(element: Element, post: Element): boolean {
    return (
        XPage.isLeaf(element) &&
        AD_LABEL.test(XPage.textOf(element)) &&
        element.closest(Selectors.POST) === post &&
        !element.closest(USER_CONTENT)
    );
}

export function isAd(post: Element): boolean {
    if (post.closest(Selectors.LEGACY_AD)) return true;
    return [...post.querySelectorAll('span,div')].some(element => isAdLabel(element, post));
}
