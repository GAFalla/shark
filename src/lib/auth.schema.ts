import * as v from 'valibot';
import { m } from '#lib/paraglide/messages.js';

// Shared by the server handlers in auth.remote.ts and the forms' client-side checks.
// Password fields start with an underscore so SvelteKit never sends them back to the browser.
//
// Each field repeats a rule the server holds, to explain it in the visitor's language before the
// form is sent. src/validation-rules.db.spec.ts names the rule behind every field and fails if
// they disagree.

/** The addresses the domain accepts (src/lib/server/shared/email-address.ts). */
const EMAIL_PATTERN =
	/^(?:[A-Za-z0-9_'+-]+\.)*[A-Za-z0-9_'+-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9-]*\.)+[A-Za-z]{2,}$/;
const EMAIL_MAX_LENGTH = 254;

/** The longest a person's name may be (`personName` in src/lib/server/accounts/). */
const PERSON_NAME_MAX_LENGTH = 100;

/** The shortest and longest a password may be (set in src/lib/server/auth.ts). */
export const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 128;

/**
 * An email address field, with what to ask for when it is empty. It stops at the first mistake,
 * so an empty address is not also called invalid, and a long one is not called invalid twice.
 */
function emailField(required: () => string) {
	return v.config(
		v.pipe(
			v.string(),
			v.trim(),
			v.nonEmpty(required),
			v.maxLength(EMAIL_MAX_LENGTH, () => m.email_invalid()),
			v.regex(EMAIL_PATTERN, () => m.email_invalid())
		),
		{ abortPipeEarly: true }
	);
}

/** The visitor's own email address. */
export const email = emailField(() => m.email_required());

/** Someone else's email address, such as a person being invited. */
export const inviteeEmail = emailField(() => m.invite_email_required());

/** The address the visitor is changing theirs to. */
export const newEmail = emailField(() => m.account_email_required());

/** A person's name field. */
export const personName = v.pipe(
	v.string(),
	v.trim(),
	v.nonEmpty(() => m.name_required()),
	v.maxLength(PERSON_NAME_MAX_LENGTH, () =>
		m.account_name_too_long({ max: PERSON_NAME_MAX_LENGTH })
	)
);

/** A field for a new password, with the rule for one. */
export const newPassword = v.pipe(
	v.string(),
	v.minLength(PASSWORD_MIN_LENGTH, () => m.password_too_short({ min: PASSWORD_MIN_LENGTH })),
	v.maxLength(PASSWORD_MAX_LENGTH, () => m.password_too_long({ max: PASSWORD_MAX_LENGTH }))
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
	name: personName,
	email,
	_password: newPassword
});

export const forgotPasswordSchema = v.object({ email });

export const resetPasswordSchema = v.object({
	// From the link in the email.
	token: v.pipe(v.string(), v.nonEmpty()),
	_password: newPassword
});
