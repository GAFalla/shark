// After signing in, people go back to the page they were sent away from. That page travels in
// the sign-in address as `?redirectTo=/notes`. Anyone can write a link with any value there, so
// it is only followed when it stays on this app: otherwise the sign-in page could be used to
// send people to a look-alike site straight after they have trusted it with their password.

const PROBE = 'http://return-to.invalid';

/**
 * The path to send someone to after signing in, or `undefined` when the value is missing or
 * would lead anywhere but this app (`//evil.example`, `/\evil.example`, `https://…`).
 */
export function safeReturnTo(value: unknown): string | undefined {
	if (typeof value !== 'string' || !value.startsWith('/')) return undefined;

	let url: URL;
	try {
		url = new URL(value, PROBE);
	} catch {
		return undefined;
	}

	return url.origin === PROBE ? url.pathname + url.search : undefined;
}

/** The sign-in address that brings the visitor back to `url` afterwards. */
export function signInReturningTo(url: URL) {
	const path = url.pathname + url.search;
	return path === '/' ? '/sign-in' : `/sign-in?redirectTo=${encodeURIComponent(path)}`;
}
