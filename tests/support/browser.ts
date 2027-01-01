import type { Country, Note, Quota, UserSettings } from '../../src/shared/types.ts';
import type { BrowserContext, Page, Route } from 'playwright';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';

interface AccountProfile {
    account_based_in?: string;
    location_accurate?: boolean;
}

type FindProfile = (handle: string) => AccountProfile | number;

interface AccountRequest {
    handle: string;
    url: string;
    headers: Record<string, string>;
}

interface StoredValues {
    settings: UserSettings;
    quota: Quota;
    experimentValues: Record<string, unknown>;
    aboutUrl: string;
    [key: `c:${string}`]: Country;
    [key: `n:${string}`]: Note;
}

type StoreKeys = keyof StoredValues | (keyof StoredValues)[] | null;

interface XOptions {
    html: string;
    settings?: object;
    findProfile?: FindProfile;
    browserArgs?: string[];
}

export type XSession = Awaited<ReturnType<typeof openX>>;
type StyleProperty = Exclude<keyof CSSStyleDeclaration, number | symbol>;

const EXTENSION = path.resolve(import.meta.dirname, '../../extension');
const FLAG_IMAGE =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 3"><rect width="3" height="3"/></svg>';
const CORS_HEADERS = {
    'access-control-allow-origin': 'https://x.com',
    'access-control-allow-credentials': 'true',
    'access-control-allow-headers':
        'authorization,x-twitter-active-user,x-csrf-token,content-type'
};

function extensionId(): string {
    const hash = crypto.createHash('sha256').update(EXTENSION).digest('hex').slice(0, 32);
    const toLetter = (digit: string) =>
        String.fromCharCode('a'.charCodeAt(0) + parseInt(digit, 16));
    return [...hash].map(toLetter).join('');
}

const accountBody = (handle: string, profile: AccountProfile) => ({
    data: {
        user_result_by_screen_name: {
            result: { core: { screen_name: handle }, about_profile: profile }
        }
    }
});

const GIF_IMAGE = Buffer.from(
    'R0lGODlhAQABAIAAAP8AAAAAACH5BAAAAAAALAAAAAABAAEAAAICRAEAOw==',
    'base64'
);

function createFakeX(html: string, findProfile: FindProfile) {
    const accountRequests: AccountRequest[] = [];

    function answerAccount(route: Route, url: URL) {
        const { screenName } = JSON.parse(url.searchParams.get('variables') ?? '{}');
        accountRequests.push({
            handle: screenName,
            url: url.href,
            headers: route.request().headers()
        });
        const profile = findProfile(screenName);
        if (typeof profile === 'number') {
            return route.fulfill({ status: profile, headers: CORS_HEADERS });
        }
        return route.fulfill({ headers: CORS_HEADERS, json: accountBody(screenName, profile) });
    }

    function answer(route: Route) {
        const url = new URL(route.request().url());
        if (url.protocol === 'chrome-extension:') return route.continue();
        if (route.request().method() === 'OPTIONS') {
            return route.fulfill({ status: 204, headers: CORS_HEADERS });
        }
        if (url.pathname.endsWith('/AboutAccountQuery')) return answerAccount(route, url);
        if (url.pathname.includes('/graphql/')) {
            return route.fulfill({ headers: CORS_HEADERS, json: {} });
        }
        if (['abs-0.twimg.com', 'abs.twimg.com'].includes(url.hostname)) {
            return route.fulfill({ contentType: 'image/svg+xml', body: FLAG_IMAGE });
        }
        if (url.hostname.endsWith('.giphy.com')) {
            return route.fulfill({
                headers: CORS_HEADERS,
                contentType: 'image/gif',
                body: GIF_IMAGE
            });
        }
        return route.fulfill({ contentType: 'text/html; charset=utf-8', body: html });
    }

    return { accountRequests, answer };
}

async function openPopup(context: BrowserContext): Promise<Page> {
    const popup = await context.newPage();
    await popup.setViewportSize({ width: 372, height: 600 });
    for (let attemptsLeft = 20; ; attemptsLeft--) {
        try {
            await popup.goto(`chrome-extension://${extensionId()}/popup/popup.html`);
            return popup;
        } catch (error) {
            if (!attemptsLeft) throw error;
            await popup.waitForTimeout(250);
        }
    }
}

function collectErrors(pages: Page[]): string[] {
    const errors: string[] = [];
    for (const page of pages) {
        page.setDefaultTimeout(8000);
        page.on('pageerror', error => errors.push(String(error)));
        page.on('console', message => {
            if (message.text().includes('[Perchoir]')) errors.push(message.text());
        });
    }
    return errors;
}

async function openX({
    html,
    settings = {},
    findProfile = () => ({}),
    browserArgs = []
}: XOptions) {
    const profileFolder = fs.mkdtempSync(path.join(os.tmpdir(), 'perchoir-'));
    const context = await chromium.launchPersistentContext(profileFolder, {
        channel: 'chromium',
        viewport: { width: 1400, height: 800 },
        args: [
            `--disable-extensions-except=${EXTENSION}`,
            `--load-extension=${EXTENSION}`,
            ...browserArgs
        ]
    });

    async function close() {
        await context.close();
        fs.rmSync(profileFolder, { recursive: true, force: true });
    }

    try {
        const { accountRequests, answer } = createFakeX(html, findProfile);
        await context.route('**/*', answer);
        const popup = await openPopup(context);
        await popup.evaluate(values => chrome.storage.local.set(values), { settings });
        await popup.reload();
        const page = await context.newPage();
        const errors = collectErrors([page, popup]);
        await page.goto('https://x.com/home');
        await page.waitForSelector('.perchoir-tag button');
        const readStore = (keys: StoreKeys): Promise<StoredValues> =>
            popup.evaluate(names => chrome.storage.local.get<StoredValues>(names), keys);
        return { context, page, popup, accountRequests, errors, readStore, close };
    } catch (error) {
        await close();
        throw error;
    }
}

export async function withX(
    options: XOptions,
    run: (session: XSession) => Promise<void>
): Promise<void> {
    const session = await openX(options);
    try {
        await run(session);
    } finally {
        await session.close();
    }
}

export const tagOf = (page: Page, handle: string) =>
    page.locator(`.perchoir-tag[data-handle="${handle}"]`);
export const countryButton = (page: Page, handle: string) =>
    tagOf(page, handle).locator('.perchoir-country');
export const styleOf = (page: Page, selector: string, property: StyleProperty) =>
    page
        .locator(selector)
        .first()
        .evaluate((element, name) => getComputedStyle(element)[name], property);

export async function takeScreenshot(page: Page, name: string): Promise<void> {
    const folder = process.env.SCREENSHOTS;
    if (folder) await page.screenshot({ path: path.join(folder, `${name}.png`) });
}

export const homeButton = (popup: Page, title: string) =>
    popup.locator('#home button', { has: popup.getByText(title, { exact: true }) });

export async function openPage(popup: Page, title: string): Promise<void> {
    const back = popup.locator('#back');
    if (await back.isVisible()) await back.click();
    await homeButton(popup, title).click();
}
