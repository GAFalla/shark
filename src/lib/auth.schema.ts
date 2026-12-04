import * as v from 'valibot';
import { m } from '#lib/paraglide/messages.js';

// Shared by the server handlers in auth.remote.ts and the forms' client-side checks.
// Password fields start with an underscore so SvelteKit never sends them back to the browser.

/** An email address field. */
export const email = v.pipe(
	v.string(),
	v.trim(),
	v.nonEmpty(() => m.email_required()),
	v.email(() => m.email_invalid())
);

/** A field for a new password, with the rule for one. */
export const newPassword = v.pipe(
	v.string(),
	v.minLength(8, () => m.password_too_short())
);

export const signInSchema = v.object({
	email,
	// The page to go back to afterwards, from the sign-in address. Checked on the server.
	redirectTo: v.optional(v.string()),
	_password: v.pipe(
		v.string(),
		v.nonEmpty(() => m.password_required())
	)
});

export const signUpSchema = v.object({
	name: v.pipe(
		v.string(),
		v.trim(),
		v.nonEmpty(() => m.name_required())
	),
	email,
	_password: newPassword
});

export const forgotPasswordSchema = v.object({ email });

export const resetPasswordSchema = v.object({
	// From the link in the email.
	token: v.pipe(v.string(), v.nonEmpty()),
	_password: newPassword
});
