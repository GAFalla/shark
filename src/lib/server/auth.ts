import { ORIGIN, BETTER_AUTH_SECRET } from '$app/env/private';
import { dev } from '$app/env';
import { betterAuth } from 'better-auth/minimal';
import { APIError } from 'better-auth/api';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { parseSetCookieHeader, toCookieOptions } from 'better-auth/cookies';
import { admin } from 'better-auth/plugins/admin';
import { createAccessControl } from 'better-auth/plugins/access';
import { organization } from 'better-auth/plugins/organization';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { getRequestEvent } from '$app/server';
import { db } from '#lib/server/db/index.ts';
import { emails, sendEmail } from '#lib/server/email.ts';
import { log } from '#lib/server/log.ts';
import { emailAddress } from '#lib/server/shared/email-address.ts';
import { ValidationError } from '#lib/server/shared/errors.ts';
import { permissions, roleGrants } from '#lib/server/shared/permissions.ts';
import { personName } from '#lib/server/shared/person-name.ts';
import { newUuid } from '#lib/server/uuid.ts';
import { getLocale } from '#lib/paraglide/runtime.js';

/** The shortest and longest a password may be. Better Auth enforces them. */
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

/** Header that carries the client address on the internal requests made by `callAuth`. */
const CLIENT_ADDRESS_HEADER = 'x-client-address';

/** Better Auth's view of the app's permissions (src/lib/server/shared/permissions.ts). */
const accessControl = createAccessControl(permissions);

/** A link to one of this app's pages, carrying the token from an email, and any other values. */
function appUrl(path: `/${string}`, token?: string, more: Record<string, string> = {}) {
	const url = new URL(path, ORIGIN);
	if (token) url.searchParams.set('token', token);
	for (const [name, value] of Object.entries(more)) url.searchParams.set(name, value);
	return url.href;
}

/**
 * A user's name and address as the domain writes them (trimmed; the address in lower case), for
 * Better Auth's database hooks. Only the fields being written are checked. One that breaks a rule
 * stops the write with a 400: the forms explain the rule first, so this is the rule itself, for
 * whatever else calls Better Auth.
 */
function userFields(user: { name?: string; email?: string }) {
	try {
		return {
			...(user.name !== undefined && { name: personName(user.name) }),
			...(user.email !== undefined && { email: emailAddress(user.email) })
		};
	} catch (caught) {
		if (caught instanceof ValidationError) {
			throw new APIError('BAD_REQUEST', { code: 'INVALID_USER', message: caught.message });
		}
		throw caught;
	}
}

/** The database hook: the user's fields, or a rejection, for a user about to be written. */
function checkUser(user: { name?: string; email?: string } & Record<string, unknown>) {
	return Promise.resolve(user).then((fields) => ({ data: userFields(fields) }));
}

export const auth = betterAuth({
	baseURL: ORIGIN,
	secret: BETTER_AUTH_SECRET,
	database: drizzleAdapter(db, { provider: 'pg' }),
	// The links in these emails point at this app's own pages, which then call Better Auth on the
	// server. Better Auth's default links point at its HTTP endpoints, which are not mounted.
	emailAndPassword: {
		enabled: true,
		// Set here rather than left to Better Auth's defaults, so an update cannot change them. The
		// forms repeat them (src/lib/auth.schema.ts); src/validation-rules.db.spec.ts keeps them equal.
		minPasswordLength: PASSWORD_MIN_LENGTH,
		maxPasswordLength: PASSWORD_MAX_LENGTH,
		// Nobody can sign in until they have followed the link sent to their address.
		requireEmailVerification: true,
		// A reset is often a reaction to a stolen password, so it ends every existing session.
		revokeSessionsOnPasswordReset: true,
		sendResetPassword: ({ user, token }) =>
			Promise.resolve(
				sendEmail(
					user.email,
					emails.resetPassword(user, appUrl('/reset-password', token), getLocale())
				)
			),
		// Signing up with an address that already has an account looks the same as a new sign-up,
		// so the form cannot be used to find out who has an account. The owner is told instead.
		onExistingUserSignUp: ({ user }) =>
			Promise.resolve(
				sendEmail(user.email, emails.existingAccount(user, appUrl('/sign-in'), getLocale()))
			)
	},
	emailVerification: {
		// Also the second step of changing an address (see `user.changeEmail`): then `user` is the
		// confirmed account, with the new address in place of its own.
		sendVerificationEmail: ({ user, token }) =>
			Promise.resolve(
				sendEmail(
					user.email,
					user.emailVerified
						? emails.confirmNewEmail(
								user,
								appUrl('/verify-email', token, { change: 'verify' }),
								getLocale()
							)
						: emails.verifyEmail(user, appUrl('/verify-email', token), getLocale())
				)
			),
		// Someone who tries to sign in before confirming is sent a fresh link.
		sendOnSignIn: true,
		// Following the link signs the person in, so they do not have to type the password again.
		autoSignInAfterVerification: true
	},
	// Changing the address takes two links: the current address approves it, so someone who has
	// taken over a session cannot move the account away, then the new address confirms it is
	// theirs. Only then does it change (src/lib/server/accounts/).
	user: {
		changeEmail: {
			enabled: true,
			sendChangeEmailConfirmation: ({ user, newEmail, token }) =>
				Promise.resolve(
					sendEmail(
						user.email,
						emails.approveEmailChange(
							user,
							newEmail,
							appUrl('/verify-email', token, { change: 'confirm' }),
							getLocale()
						)
					)
				)
		}
	},
	// Every user Better Auth writes, whichever way (signing up, changing an address, staff tools),
	// keeps the domain's rules for a name and an address.
	databaseHooks: {
		user: {
			create: { before: checkUser },
			update: { before: checkUser }
		}
	},
	rateLimit: {
		// Off in `pnpm dev` only. The production build always limits, including under e2e tests.
		enabled: !dev,
		// Counted per client address and per endpoint, in Postgres (Better Auth's rateLimit table),
		// so the counts survive a restart and are shared by every server. Better Auth counts
		// atomically and deletes rows whose window has passed.
		storage: 'database',
		customRules: {
			'/sign-in/email': { window: 60, max: 5 },
			'/sign-up/email': { window: 60, max: 5 },
			// Each of these sends an email, so they are tighter.
			'/request-password-reset': { window: 60, max: 3 },
			'/reset-password': { window: 60, max: 5 },
			// A signed-in person's password is checked here, so these stop guessing it.
			'/verify-password': { window: 60, max: 5 },
			'/change-password': { window: 60, max: 5 },
			'/change-email': { window: 60, max: 3 }
		}
	},
	// Better Auth's own messages go to the app's log (src/lib/server/log.ts), as JSON lines like
	// the rest. Of its arguments only an error is kept: the others can quote what people typed.
	logger: {
		level: 'warn',
		log: (level, message, ...args) => {
			const err = args.find((arg) => arg instanceof Error);
			log[level](`Better Auth: ${message}`, err ? { err } : undefined);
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

	if (response.status === 429) log.warn('Too many attempts; Better Auth refused one', { path });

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
