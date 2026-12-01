/**
 * Headers that tighten what a browser allows, added to every response by hooks.server.ts. The
 * Content Security Policy is separate: SvelteKit writes it, from the `csp` settings in
 * vite.config.ts.
 */
export function securityHeaders(url: URL): Record<string, string> {
	return {
		// Browsers must not guess a file's type from its contents.
		'x-content-type-options': 'nosniff',
		// Other sites never see the address a visitor came from. Reset and confirmation links
		// carry a token in their address.
		'referrer-policy': 'same-origin',
		// Other sites cannot frame the app. The CSP says the same for browsers that read it.
		'x-frame-options': 'DENY',
		// Pages from other sites cannot reach into this one through a window they opened.
		'cross-origin-opener-policy': 'same-origin',
		// Turn off browser features the app does not use, so injected code cannot use them either.
		'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
		// Over HTTPS only: browsers then refuse plain HTTP for this host for a year. Not sent
		// locally, where the app runs over HTTP.
		...(url.protocol === 'https:' && {
			'strict-transport-security': 'max-age=31536000'
		})
	};
}
