import { error } from '@sveltejs/kit';
import { m } from '#lib/paraglide/messages.js';
import {
	ForbiddenError,
	NotFoundError,
	TooManyAttemptsError,
	ValidationError
} from '#lib/server/shared/errors.ts';

// Turns the errors use cases throw (src/lib/server/shared/errors.ts) into HTTP errors, in one
// place. The access wrappers apply it to every remote function; an endpoint or hook that calls a
// use case uses `withHttpErrors` too. A new kind of domain error gets its mapping here.

function rethrowAsHttp(caught: unknown): never {
	if (caught instanceof NotFoundError) error(404, m.error_not_found_item());
	if (caught instanceof ValidationError) error(400, m.error_invalid_input());
	if (caught instanceof ForbiddenError) error(403, m.error_no_access());
	if (caught instanceof TooManyAttemptsError) {
		error(
			429,
			caught.retryAfter
				? m.too_many_attempts_wait({ seconds: caught.retryAfter })
				: m.too_many_attempts()
		);
	}
	// Anything else, including SvelteKit's own redirects and errors, passes through unchanged.
	throw caught;
}

/** Wraps a handler so the domain errors it throws become HTTP errors. */
export function withHttpErrors<Args extends unknown[], Out>(
	handler: (...args: Args) => Out
): (...args: Args) => Out {
	return (...args) => {
		try {
			const out = handler(...args);
			return (out instanceof Promise ? out.catch(rethrowAsHttp) : out) as Out;
		} catch (caught) {
			rethrowAsHttp(caught);
		}
	};
}
