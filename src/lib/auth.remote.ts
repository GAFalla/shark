import { error, invalid, redirect } from '@sveltejs/kit';
import { command, form, getRequestEvent, query } from '$app/server';
import {
	forgotPasswordSchema,
	resetPasswordSchema,
	signInSchema,
	signUpSchema
} from '#lib/auth.schema.ts';
import { anonymous, asStaff, authed } from '#lib/server/access.ts';
import { auth, callAuth } from '#lib/server/auth.ts';
import { openableSections } from '#lib/server/page-permissions.ts';
import { safeReturnTo } from '#lib/server/return-to.ts';
import { m } from '#lib/paraglide/messages.js';

type AuthResult = Awaited<ReturnType<typeof callAuth>>;

/** Stops with a form-level message when Better Auth's rate limit refused the request. */
function rejectIfRateLimited({ status, retryAfter }: AuthResult) {
	if (status !== 429) return;
	invalid(retryAfter ? m.too_many_attempts_wait({ seconds: retryAfter }) : m.too_many_attempts());
}

/** The signed-in user. Set on every request in hooks.server.ts. */
export const getUser = query(
	authed((actor) => ({
		name: actor.name,
		email: actor.email,
		isStaff: !!asStaff(actor),
		workspace: { name: actor.workspace.name },
		/** The sections of src/routes/(app)/ they may open, such as '/(app)/activity'. */
		sections: openableSections(actor)
	}))
);

export const signIn = form(
	signInSchema,
	anonymous(async ({ email, _password, redirectTo }) => {
		const result = await callAuth('/sign-in/email', { email, password: _password });

		if (!result.ok) {
			rejectIfRateLimited(result);
			if (result.status >= 500) error(500, m.sign_in_failed());
			// These two are only reached with the right password, so they reveal nothing to a
			// stranger.
			if (result.code === 'EMAIL_NOT_VERIFIED') {
				invalid(m.sign_in_email_not_verified());
			}
			// Staff banned them (src/lib/server/users/).
			if (result.code === 'BANNED_USER') invalid(m.sign_in_banned());
			// Better Auth rejects unknown emails and wrong passwords the same way, on purpose.
			invalid(m.sign_in_incorrect());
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
			if (result.status >= 500) error(500, m.sign_up_failed());
			// Better Auth's own message, such as a password that is too long, is in English.
			invalid(result.message ?? m.sign_up_failed());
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
			error(500, m.forgot_password_failed());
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
			if (result.status >= 500) error(500, m.reset_password_failed());
			invalid(m.reset_password_link_expired());
		}

		redirect(303, '/sign-in?notice=password-changed');
	})
);

// Public on purpose: signing out twice, or with an expired session, should still end signed out
// instead of with a 401. Better Auth clears the cookie whether or not a session exists.
//
// A command, not a form, so the page can then load the sign-in page afresh (`leaveApp`): a
// form's redirect moves within the app, which keeps in memory everything typed and not sent,
// passwords included, for whoever signs in on the same tab next.
export const signOut = command(
	anonymous(async () => {
		await auth.api.signOut({ headers: getRequestEvent().request.headers });
	})
);
