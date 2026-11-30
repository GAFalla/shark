import { error, invalid, redirect } from '@sveltejs/kit';
import { form, getRequestEvent, query } from '$app/server';
import { signInSchema, signUpSchema } from '#lib/auth.schema.ts';
import { auth, callAuth } from '#lib/server/auth.ts';
import { anonymous, asAdmin, authed } from '#lib/server/access.ts';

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
	anonymous(async ({ email, _password }) => {
		const result = await callAuth('/sign-in/email', { email, password: _password });

		if (!result.ok) {
			rejectIfRateLimited(result);
			if (result.status >= 500) error(500, 'Could not sign in. Try again.');
			// Better Auth rejects unknown emails and wrong passwords the same way, on purpose.
			invalid('Email or password is incorrect.');
		}

		redirect(303, '/');
	})
);

export const signUp = form(
	signUpSchema,
	anonymous(async ({ name, email, _password }, issue) => {
		const result = await callAuth('/sign-up/email', { name, email, password: _password });

		if (!result.ok) {
			rejectIfRateLimited(result);
			if (result.status >= 500) error(500, 'Could not create the account. Try again.');
			if (result.code === 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL') {
				invalid(issue.email('An account with this email already exists.'));
			}
			invalid(result.message ?? 'Could not create the account. Try again.');
		}

		redirect(303, '/');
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
