import { PasskeyExistsError, ServerError, UserCancelledError } from '@laravel/passkeys';

export type Feedback = {
    status: 'error' | 'warning' | 'info';
    title: string;
    description?: string;
};

type Action = 'signin' | 'signup' | 'remove';

const cancelled: Record<Action, Feedback> = {
    signin: {
        status: 'info',
        title: 'Sign-in was cancelled',
        description: 'If this device has no passkey for this site yet, choose "Create a passkey" below.',
    },
    signup: {
        status: 'info',
        title: 'Passkey creation was cancelled',
        description: 'Nothing was saved. You can try again whenever you like.',
    },
    remove: {
        status: 'info',
        title: 'Removal was cancelled',
        description: 'Your passkey was not removed.',
    },
};

/** Turn errors from @laravel/passkeys / fetch into a message for the user. */
export function describePasskeyError(error: unknown, action: Action): Feedback {
    if (error instanceof UserCancelledError) {
        return cancelled[action];
    }

    if (error instanceof PasskeyExistsError) {
        return { status: 'warning', title: 'This device already has a passkey for this account.' };
    }

    if (error instanceof ServerError && error.status === 419) {
        return { status: 'warning', title: 'Your session expired', description: 'Refresh the page and try again.' };
    }

    if (error instanceof ServerError && error.status === 429) {
        return { status: 'warning', title: 'Too many attempts', description: 'Wait a minute and try again.' };
    }

    return {
        status: 'error',
        title: error instanceof Error ? error.message : 'Something went wrong. Please try again.',
    };
}

/** A friendly default name for a new passkey, e.g. "Chrome on macOS". */
export function deviceLabel(): string {
    const ua = navigator.userAgent;

    const os = /iPhone|iPad|iPod/.test(ua)
        ? 'iOS'
        : /Android/.test(ua)
          ? 'Android'
          : /Mac OS X|Macintosh/.test(ua)
            ? 'macOS'
            : /Windows/.test(ua)
              ? 'Windows'
              : /Linux/.test(ua)
                ? 'Linux'
                : 'this device';

    const browser = /Edg\//.test(ua)
        ? 'Edge'
        : /Firefox\//.test(ua)
          ? 'Firefox'
          : /Chrome\//.test(ua)
            ? 'Chrome'
            : /Safari\//.test(ua)
              ? 'Safari'
              : 'Browser';

    return `${browser} on ${os}`;
}

type SignalApi = {
    signalUnknownCredential?: (options: { rpId: string; credentialId: string }) => Promise<void>;
};

/**
 * Ask the browser / password manager to delete a passkey the server no longer
 * knows about (WebAuthn Signal API). Returns false when unsupported.
 */
export async function forgetPasskeyOnDevice(rpId: string, credentialId: string): Promise<boolean> {
    const api = window.PublicKeyCredential as unknown as SignalApi | undefined;

    if (typeof api?.signalUnknownCredential !== 'function') {
        return false;
    }

    try {
        await api.signalUnknownCredential({ rpId, credentialId });

        return true;
    } catch {
        return false;
    }
}
