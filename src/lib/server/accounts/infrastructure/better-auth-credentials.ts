import { callAuth } from '#lib/server/auth.ts';
import { TooManyAttemptsError } from '#lib/server/shared/errors.ts';
import type { Credentials } from '../application/ports/credentials.ts';

type AuthResult = Awaited<ReturnType<typeof callAuth>>;

/** Stops when Better Auth's rate limit refused the request, and on anything unexpected. */
function check(result: AuthResult, what: string) {
	if (result.status === 429) throw new TooManyAttemptsError(what, result.retryAfter);
	if (!result.ok)
		throw new Error(`Better Auth refused to ${what}: ${result.code ?? result.status}`);
}

/**
 * The signed-in user's sign-in details, through Better Auth's handler (`callAuth`), so password
 * checks are rate-limited like signing in.
 */
export function makeBetterAuthCredentials(): Credentials {
	return {
		checkPassword: async (password) => {
			const result = await callAuth('/verify-password', { password });
			if (result.code === 'INVALID_PASSWORD') return false;
			check(result, 'check a password');
			return true;
		},

		changePassword: async (current, next) => {
			const result = await callAuth('/change-password', {
				currentPassword: current,
				newPassword: next,
				revokeOtherSessions: true
			});
			if (result.code === 'INVALID_PASSWORD') return false;
			check(result, 'change a password');
			return true;
		},

		requestEmailChange: async (email) => {
			check(await callAuth('/change-email', { newEmail: email }), 'change an email address');
		},

		signOut: async () => {
			await callAuth('/sign-out', {});
		}
	};
}
