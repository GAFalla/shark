import { ORIGIN, BETTER_AUTH_SECRET } from '$app/env/private';
import { dev } from '$app/env';
import { betterAuth } from 'better-auth/minimal';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { parseSetCookieHeader, toCookieOptions } from 'better-auth/cookies';
import { admin } from 'better-auth/plugins/admin';
import { createAccessControl } from 'better-auth/plugins/access';
import { organization } from 'better-auth/plugins/organization';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { getRequestEvent } from '$app/server';
import { db } from '#lib/server/db/index.ts';
import { sendEmail } from '#lib/server/email.ts';
import { permissions, roleGrants } from '#lib/server/shared/permissions.ts';
import { newUuid } from '#lib/server/uuid.ts';
import { m } from '#lib/paraglide/messages.js';

/** Header that carries the client address on the internal requests made by `callAuth`. */
const CLIENT_ADDRESS_HEADER = 'x-client-address';

/** A link to one of this app's pages, carrying the token from an email. */
/** Better Auth's view of the app's permissions (src/lib/server/shared/permissions.ts). */
const accessControl = createAccessControl(permissions);

function appUrl(path: `/${string}`, token?: string) {
	const url = new URL(path, ORIGIN);
	if (token) url.searchParams.set('token', token);
	return url.href;
}

export const auth = betterAuth({
	baseURL: ORIGIN,
	secret: BETTER_AUTH_SECRET,
	database: drizzleAdapter(db, { provider: 'pg' }),
	// The links in these emails point at this app's own pages, which then call Better Auth on the
	// server. Better Auth's default links point at its HTTP endpoints, which are not mounted.
	emailAndPassword: {
		enabled: true,
		// Nobody can sign in until they have followed the link sent to their address.
		requireEmailVerification: true,
		// A reset is often a reaction to a stolen password, so it ends every existing session.
		revokeSessionsOnPasswordReset: true,
		sendResetPassword: ({ user, token }) =>
			Promise.resolve(
				sendEmail({
					to: user.email,
					subject: m.email_reset_subject(),
					text: m.email_reset_body({ name: user.name, url: appUrl('/reset-password', token) })
				})
			),
		// Signing up with an address that already has an account looks the same as a new sign-up,
		// so the form cannot be used to find out who has an account. The owner is told instead.
		onExistingUserSignUp: ({ user }) =>
			Promise.resolve(
				sendEmail({
					to: user.email,
					subject: m.email_existing_account_subject(),
					text: m.email_existing_account_body({ name: user.name, url: appUrl('/sign-in') })
				})
			)
	},
	emailVerification: {
		sendVerificationEmail: ({ user, token }) =>
			Promise.resolve(
				sendEmail({
					to: user.email,
					subject: m.email_verify_subject(),
					text: m.email_verify_body({ name: user.name, url: appUrl('/verify-email', token) })
				})
			),
		// Someone who tries to sign in before confirming is sent a fresh link.
		sendOnSignIn: true,
		// Following the link signs the person in, so they do not have to type the password again.
		autoSignInAfterVerification: true
	},
	rateLimit: {
		// Off in `pnpm dev` only. The production build always limits, including under e2e tests.
		enabled: !dev,
		// Counted per client address and per endpoint, in memory: the counters reset on restart
		// and are not shared between processes.
		customRules: {
			'/sign-in/email': { window: 60, max: 5 },
			'/sign-up/email': { window: 60, max: 5 },
			// Each of these sends an email, so they are tighter.
			'/request-password-reset': { window: 60, max: 3 },
			'/reset-password': { window: 60, max: 5 }
		}
	},
	advanced: {
		// Safe to trust because Better Auth's HTTP endpoints are not mounted (see hooks.server.ts):
		// the only requests it handles are the ones `callAuth` builds.
		ipAddress: { ipAddressHeaders: [CLIENT_ADDRESS_HEADER] },
		// Users, sessions and the rest get UUIDs from the same generator as the app's own rows.
		// The columns stay text, so ids made before this keep working.
		database: { generateId: () => newUuid() }
	},
	plugins: [
		// Adds a site-wide role to each user ("user", or "admin" for staff), bans and impersonation.
		// Its operations are only reachable from server code that calls them: see "Access rules"
		// in AGENTS.md.
		admin(),
		// Workspaces: every user belongs to at least one, and works in one at a time (the
		// session's active organization). The UI calls them workspaces; Better Auth and the
		// database call them organizations. See src/lib/server/workspaces/.
		organization({
			ac: accessControl,
			roles: {
				owner: accessControl.newRole(roleGrants.owner),
				admin: accessControl.newRole(roleGrants.admin),
				member: accessControl.newRole(roleGrants.member)
			},
			// Invitations are made and answered by src/lib/server/workspaces/, in transactions with
			// the outbox, not through the plugin's endpoints. This column records an invitation
			// email that could not be delivered.
			schema: {
				invitation: {
					additionalFields: {
						undeliverableAt: { type: 'date', required: false, input: false }
					}
				}
			}
		}),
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
 *
 * Pass a body for Better Auth's POST endpoints, or `null` and a query for its GET endpoints.
 */
export async function callAuth(
	path: `/${string}`,
	body: Record<string, unknown> | null,
	query: Record<string, string> = {}
) {
	const event = getRequestEvent();

	const url = new URL(`/api/auth${path}`, ORIGIN);
	for (const [name, value] of Object.entries(query)) url.searchParams.set(name, value);

	const response = await auth.handler(
		new Request(url, {
			method: body ? 'POST' : 'GET',
			headers: {
				...(body && { 'content-type': 'application/json' }),
				origin: new URL(ORIGIN).origin,
				cookie: event.request.headers.get('cookie') ?? '',
				'user-agent': event.request.headers.get('user-agent') ?? '',
				[CLIENT_ADDRESS_HEADER]: event.getClientAddress()
			},
			body: body && JSON.stringify(body)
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
