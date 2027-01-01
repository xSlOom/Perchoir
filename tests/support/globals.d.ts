interface Window {
    callApi(operation: string, screenName?: string): Promise<Response>;
    shortcuts: string[];
    openedPosts: number;
    isFollowingOpen?: boolean;
}

declare var fileNames: string[];

interface Window {
    __INITIAL_DATA__?: { featureSwitchPayload: { features: Record<string, unknown> } };
    __INITIAL_STATE__?: {
        featureSwitch: { user: { config: Record<string, { value: unknown }> } };
    };
    flagsSeenByX: unknown[];
}
