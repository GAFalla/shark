import { newErrorReference } from '#lib/error-reference.ts';
import { m } from '#lib/paraglide/messages.js';
import { log } from '#lib/server/log.ts';

/**
 * What the visitor is told about an error nobody expected: a plain message and a reference.
 * The error itself, with its stack, goes to the log under the same reference, beside the
 * request's other lines. Called by `handleError` in src/hooks.server.ts; errors raised on
 * purpose with `error(…)`, and SvelteKit's own such as a 404, pass through unchanged.
 */
export function reportUnexpectedError(caught: unknown): App.Error {
	const reference = newErrorReference();
	log.error('Unexpected error', { err: caught, reference });
	return { status: 500, message: m.error_unexpected(), reference };
}
