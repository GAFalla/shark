import * as v from 'valibot';

// Shared by the server handlers in auth.remote.ts and the forms' client-side checks.
// Password fields start with an underscore so SvelteKit never sends them back to the browser.

const email = v.pipe(
	v.string(),
	v.trim(),
	v.nonEmpty('Enter your email address.'),
	v.email('Enter a valid email address.')
);

const newPassword = v.pipe(v.string(), v.minLength(8, 'Use at least 8 characters.'));

export const signInSchema = v.object({
	email,
	// The page to go back to afterwards, from the sign-in address. Checked on the server.
	redirectTo: v.optional(v.string()),
	_password: v.pipe(v.string(), v.nonEmpty('Enter your password.'))
});

export const signUpSchema = v.object({
	name: v.pipe(v.string(), v.trim(), v.nonEmpty('Enter your name.')),
	email,
	_password: newPassword
});

export const forgotPasswordSchema = v.object({ email });

export const resetPasswordSchema = v.object({
	// From the link in the email.
	token: v.pipe(v.string(), v.nonEmpty()),
	_password: newPassword
});
