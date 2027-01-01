export async function sendMessage(type: string): Promise<boolean> {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    try {
        await chrome.tabs.sendMessage(tab?.id ?? chrome.tabs.TAB_ID_NONE, { type });
        return true;
    } catch {
        return false;
    }
}
