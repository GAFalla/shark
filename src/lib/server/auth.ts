import { ORIGIN, BETTER_AUTH_SECRET } from '$app/env/private';
import { dev } from '$app/env';
import { betterAuth } from 'better-auth/minimal';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { parseSetCookieHeader, toCookieOptions } from 'better-auth/cookies';
import { admin } from 'better-auth/plugins/admin';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { getRequestEvent } from '$app/server';
import { db } from '#lib/server/db/index.ts';

/** Header that carries the client address on the internal requests made by `callAuth`. */
const CLIENT_ADDRESS_HEADER = 'x-client-address';

export const auth = betterAuth({
	baseURL: ORIGIN,
	secret: BETTER_AUTH_SECRET,
	database: drizzleAdapter(db, { provider: 'pg' }),
	emailAndPassword: { enabled: true },
	rateLimit: {
		// Off in `pnpm dev` only. The production build always limits, including under e2e tests.
		enabled: !dev,
		// Counted per client address and per endpoint, in memory: the counters reset on restart
		// and are not shared between processes.
		customRules: {
			'/sign-in/email': { window: 60, max: 5 },
			'/sign-up/email': { window: 60, max: 5 }
		}
	},
	advanced: {
		// Safe to trust because Better Auth's HTTP endpoints are not mounted (see hooks.server.ts):
		// the only requests it handles are the ones `callAuth` builds.
		ipAddress: { ipAddressHeaders: [CLIENT_ADDRESS_HEADER] }
	},
	plugins: [
		// Adds a role to each user ("user" or "admin"), bans and impersonation. Its operations are
		// only reachable from server code that calls them: see "Access rules" in AGENTS.md.
		admin(),
		sveltekitCookies(getRequestEvent) // make sure this is the last plugin in the array
	]
});

/** A signed-in user, including the `role` that the admin plugin adds. */
export type User = typeof auth.$Infer.Session.user;
export type Session = typeof auth.$Infer.Session.session;

/**
 * Sends a request through Better Auth's HTTP handler from inside the current request.
 *
 * Use this instead of `auth.api.*` for anything an anonymous visitor can trigger: Better Auth
 * only rate-limits requests that pass through its handler. Cookies it sets are copied onto the
 * SvelteKit response.
 */
export async function callAuth(path: `/${string}`, body: Record<string, unknown>) {
	const event = getRequestEvent();

	const response = await auth.handler(
		new Request(new URL(`/api/auth${path}`, ORIGIN), {
			method: 'POST',
			headers: {
				'content-type': 'application/json',
				origin: new URL(ORIGIN).origin,
				cookie: event.request.headers.get('cookie') ?? '',
				'user-agent': event.request.headers.get('user-agent') ?? '',
				[CLIENT_ADDRESS_HEADER]: event.getClientAddress()
			},
			body: JSON.stringify(body)
		})
	);

	for (const header of response.headers.getSetCookie()) {
		for (const [name, attributes] of parseSetCookieHeader(header)) {
			event.cookies.set(name, attributes.value, {
				...toCookieOptions(attributes),
				path: attributes.path ?? '/'
			});
		}
	}

	const result = (await response.json().catch(() => null)) as {
		code?: string;
		message?: string;
	} | null;

	return {
		ok: response.ok,
		status: response.status,
		code: result?.code,
		message: result?.message,
		/** Seconds until the rate limit lets this client try again. Set when `status` is 429. */
		retryAfter: Number(response.headers.get('x-retry-after')) || undefined
	};
}
