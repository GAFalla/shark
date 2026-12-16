import { isHttpError } from '@sveltejs/kit';
import { toast } from 'svelte-sonner';
import { m } from '#lib/paraglide/messages.js';

// The toast for an action that failed. The message says what failed ("Could not add the
// note."); underneath, the toast says what the server said about it:
//
// - An error nobody expected has a reference, which the server logged it under
//   (src/lib/server/unexpected-error.ts). The toast shows it and stays until it is closed, so
//   the reference can be copied down and quoted.
// - An error raised on purpose, such as "You do not have access to this." or "Too many attempts",
//   carries its reason, which the toast shows (src/lib/server/http.ts).
// - Anything else, such as a lost connection, has nothing to add.

interface FailureDetails {
	description?: string;
	lasting: boolean;
}

/** What a failure toast adds under its message, from the error the action threw. */
export function failureDetails(caught: unknown): FailureDetails {
	return isHttpError(caught) ? failureReason(caught.body) : { lasting: false };
}

/** The same for an error the server answered with, such as a query's `error`. */
export function failureReason({ status, message, reference }: App.Error): FailureDetails {
	if (reference) return { description: m.error_reference({ reference }), lasting: true };
	// Below 500 the message is the reason the app gave (src/lib/server/http.ts). Above, without a
	// reference, the answer came from something in front of the app, such as a proxy, and its
	// message is that answer's status text, in English.
	if (status < 500 && message) return { description: message, lasting: false };
	return { lasting: false };
}

/** Shows that an action failed, with what the server said about it: `toastFailure(m.notes_add_failed(), caught)`. */
export function toastFailure(message: string, caught: unknown) {
	const { description, lasting } = failureDetails(caught);
	toast.error(message, {
		description,
		...(lasting && {
			duration: Number.POSITIVE_INFINITY,
			closeButton: true
		})
	});
}
