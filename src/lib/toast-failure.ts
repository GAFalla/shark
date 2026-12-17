import { isHttpError } from '@sveltejs/kit';
import { toast } from 'svelte-sonner';
import { m } from '#lib/paraglide/messages.js';

// The toast for an action that failed. The message says what failed ("Could not add the
// note."); underneath, the toast says what the server said about it:
//
// - An error nobody expected has a reference, which the server logged it under
//   (src/lib/server/unexpected-error.ts), so that it can be quoted.
// - An error raised on purpose, such as "You do not have access to this." or "Too many attempts",
//   carries its reason, which the toast shows (src/lib/server/http.ts).
// - Anything else, such as a lost connection, has nothing to add.
//
// It stays until it is closed: a failure that goes by itself can be missed, and leaves them
// believing it worked. A toast that only says something worked goes by itself.

interface FailureDetails {
	description?: string;
}

/** What a failure toast adds under its message, from the error the action threw. */
export function failureDetails(caught: unknown): FailureDetails {
	return isHttpError(caught) ? failureReason(caught.body) : {};
}

/** The same for an error the server answered with, such as a query's `error`. */
export function failureReason({ status, message, reference }: App.Error): FailureDetails {
	if (reference) return { description: m.error_reference({ reference }) };
	// Below 500 the message is the reason the app gave (src/lib/server/http.ts). Above, without a
	// reference, the answer came from something in front of the app, such as a proxy, and its
	// message is that answer's status text, in English.
	if (status < 500 && message) return { description: message };
	return {};
}

/**
 * Shows that an action failed, with what the server said about it, until it is closed:
 * `toastFailure(m.notes_add_failed(), caught)`. Given the id of a toast still showing, such as
 * the one whose "Undo" failed, it takes that toast's place.
 */
export function toastFailure(message: string, caught: unknown, replacing?: string | number) {
	toast.error(message, {
		...failureDetails(caught),
		duration: Number.POSITIVE_INFINITY,
		closeButton: true,
		...(replacing !== undefined && { id: replacing, action: undefined })
	});
}
