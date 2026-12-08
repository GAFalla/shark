import * as v from 'valibot';
import { newEmail, newPassword, personName } from '#lib/auth.schema.ts';
import { m } from '#lib/paraglide/messages.js';

// Shared by the server handlers in account.remote.ts and the forms' client-side checks.
// Password fields start with an underscore so SvelteKit never sends them back to the browser.

export const renameSchema = v.object({ name: personName });

export const changeEmailSchema = v.object({ email: newEmail });

export const changePasswordSchema = v.object({
	_currentPassword: v.pipe(
		v.string(),
		v.nonEmpty(() => m.password_required())
	),
	_newPassword: newPassword
});

export const deleteAccountSchema = v.object({
	_password: v.pipe(
		v.string(),
		v.nonEmpty(() => m.password_required())
	)
});
