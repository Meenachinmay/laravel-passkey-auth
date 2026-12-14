import '@inertiajs/core';

export type User = {
    id: number;
    name: string;
    email: string;
};

export type PasskeyItem = {
    id: number;
    name: string;
    authenticator: string | null;
    createdAt: string | null;
    lastUsedAt: string | null;
};

// Props shared by HandleInertiaRequests::share() on every page.
declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            appName: string;
            auth: { user: User | null };
            flash: { status: string | null };
        };
    }
}
