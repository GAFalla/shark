import { invalid, redirect } from '@sveltejs/kit';
import { form, getRequestEvent, query } from '$app/server';
import { isAPIError } from 'better-auth/api';
import { signInSchema, signUpSchema } from '#lib/auth.schema.ts';
import { auth } from '#lib/server/auth.ts';

/** The signed-in user, or `null`. Set on every request in hooks.server.ts. */
export const getUser = query(() => {
	const { user } = getRequestEvent().locals;
	return user ? { name: user.name, email: user.email } : null;
});

export const signIn = form(signInSchema, async ({ email, _password }) => {
	try {
		await auth.api.signInEmail({ body: { email, password: _password } });
	} catch (error) {
		// Better Auth rejects unknown emails and wrong passwords the same way, on purpose.
		if (isAPIError(error)) invalid('Email or password is incorrect.');
		throw error;
	}

	redirect(303, '/');
});

export const signUp = form(signUpSchema, async ({ name, email, _password }, issue) => {
	try {
		await auth.api.signUpEmail({ body: { name, email, password: _password } });
	} catch (error) {
		if (isAPIError(error)) {
			if (error.body?.code === 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL') {
				invalid(issue.email('An account with this email already exists.'));
			}
			invalid(error.body?.message ?? 'Could not create the account. Try again.');
		}
		throw error;
	}

	redirect(303, '/');
});

export const signOut = form(async () => {
	await auth.api.signOut({ headers: getRequestEvent().request.headers });
	redirect(303, '/sign-in');
});
