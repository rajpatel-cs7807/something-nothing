import type { z } from 'zod';

/** An HTTP failure, keeping the status so callers can react to e.g. 401 differently. */
export class ApiError extends Error {
    readonly status: number;

    constructor(status: number, message: string) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
    }
}

/**
 * GET a JSON endpoint and validate the response against a schema.
 * The API is always same-origin, so cookies are sent automatically.
 */
export async function getJson<T>(path: string, schema: z.ZodType<T>, signal?: AbortSignal) {
    const response = await fetch(path, {
        headers: { Accept: 'application/json' },
        credentials: 'same-origin',
        signal,
    });

    if (!response.ok) {
        throw new ApiError(response.status, `GET ${path} failed with ${response.status}`);
    }

    return schema.parse(await response.json());
}
