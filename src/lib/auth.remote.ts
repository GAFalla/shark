import { error, invalid, redirect } from '@sveltejs/kit';
import { form, getRequestEvent, query } from '$app/server';
import {
	forgotPasswordSchema,
	resetPasswordSchema,
	signInSchema,
	signUpSchema
} from '#lib/auth.schema.ts';
import { anonymous, asAdmin, authed } from '#lib/server/access.ts';
import { auth, callAuth } from '#lib/server/auth.ts';
import { safeReturnTo } from '#lib/server/return-to.ts';

type AuthResult = Awaited<ReturnType<typeof callAuth>>;

/** Stops with a form-level message when Better Auth's rate limit refused the request. */
function rejectIfRateLimited({ status, retryAfter }: AuthResult) {
	if (status !== 429) return;
	invalid(
		retryAfter
			? `Too many attempts. Try again in ${retryAfter} seconds.`
			: 'Too many attempts. Try again later.'
	);
}

/** The signed-in user. Set on every request in hooks.server.ts. */
export const getUser = query(
	authed((user) => ({ name: user.name, email: user.email, isAdmin: !!asAdmin(user) }))
);

export const signIn = form(
	signInSchema,
	anonymous(async ({ email, _password, redirectTo }) => {
		const result = await callAuth('/sign-in/email', { email, password: _password });

		if (!result.ok) {
			rejectIfRateLimited(result);
			if (result.status >= 500) error(500, 'Could not sign in. Try again.');
			// Only reached with the right password, so this does not reveal anything to a stranger.
			if (result.code === 'EMAIL_NOT_VERIFIED') {
				invalid('Confirm your email address before signing in. We have sent you a new link.');
			}
			// Better Auth rejects unknown emails and wrong passwords the same way, on purpose.
			invalid('Email or password is incorrect.');
		}

		redirect(303, safeReturnTo(redirectTo) ?? '/');
	})
);

export const signUp = form(
	signUpSchema,
	anonymous(async ({ name, email, _password }) => {
		const result = await callAuth('/sign-up/email', { name, email, password: _password });

		if (!result.ok) {
			rejectIfRateLimited(result);
			if (result.status >= 500) error(500, 'Could not create the account. Try again.');
			invalid(result.message ?? 'Could not create the account. Try again.');
		}

		// The same page whether the address was new or already had an account: either way an
		// email is on its way to its owner, and the form gives nothing away.
		redirect(303, '/check-email');
	})
);

export const requestPasswordReset = form(
	forgotPasswordSchema,
	anonymous(async ({ email }) => {
		const result = await callAuth('/request-password-reset', { email });

		if (!result.ok) {
			rejectIfRateLimited(result);
			error(500, 'Could not send the email. Try again.');
		}

		// The same answer whether or not the address has an account.
		return { sent: true };
	})
);

export const resetPassword = form(
	resetPasswordSchema,
	anonymous(async ({ token, _password }) => {
		const result = await callAuth('/reset-password', { token, newPassword: _password });

		if (!result.ok) {
			rejectIfRateLimited(result);
			if (result.status >= 500) error(500, 'Could not change the password. Try again.');
			invalid('This link has expired or has already been used. Ask for a new one.');
		}

		redirect(303, '/sign-in?notice=password-changed');
	})
);

// Public on purpose: signing out twice, or with an expired session, should end on the sign-in
// page instead of a 401. Better Auth clears the cookie whether or not a session exists.
export const signOut = form(
	anonymous(async () => {
		await auth.api.signOut({ headers: getRequestEvent().request.headers });
		redirect(303, '/sign-in');
	})
);
