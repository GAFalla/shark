import type { HandleClientError } from '@sveltejs/kit/hooks';
import { newErrorReference } from '#lib/error-reference.ts';
import { m } from '#lib/paraglide/messages.js';

// An error nobody expected while the browser renders or navigates gets the same treatment as one
// on the server (src/lib/server/unexpected-error.ts): a plain message and a reference. It is not
// sent anywhere, so the browser's console is the only record of it.
export const handleError: HandleClientError = ({ kind, error }) => {
	if (kind !== 'unknown') return;
	const reference = newErrorReference();
	// eslint-disable-next-line no-console -- in the browser, the console is the only log there is
	console.error(`Unexpected error (reference ${reference})`, error);
	return { status: 500, message: m.error_unexpected(), reference };
};
