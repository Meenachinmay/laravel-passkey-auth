/** Thrown for Laravel 422 responses; `errors` maps field -> first message. */
export class ValidationError extends Error {
    constructor(
        message: string,
        public readonly errors: Record<string, string>,
    ) {
        super(message);
        this.name = 'ValidationError';
    }
}

/** Laravel's XSRF-TOKEN cookie (refreshed on every response, unlike a <meta> tag). */
function xsrfToken(): string | null {
    const cookie = document.cookie.split('; ').find((c) => c.startsWith('XSRF-TOKEN='));

    return cookie ? decodeURIComponent(cookie.slice('XSRF-TOKEN='.length)) : null;
}

/** POST JSON to a Laravel route and return the decoded JSON response. */
export async function postJson<T = unknown>(url: string, body: unknown): Promise<T> {
    const token = xsrfToken();

    const response = await fetch(url, {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            ...(token ? { 'X-XSRF-TOKEN': token } : {}),
        },
        body: JSON.stringify(body),
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 422) {
        const errors = Object.fromEntries(
            Object.entries((data.errors ?? {}) as Record<string, string[]>).map(([field, messages]) => [field, messages[0]]),
        );

        throw new ValidationError(data.message ?? 'The given data was invalid.', errors);
    }

    if (!response.ok) {
        throw new Error(data.message ?? `Request failed with status ${response.status}`);
    }

    return data as T;
}
