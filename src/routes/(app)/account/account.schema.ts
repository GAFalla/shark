import * as v from 'valibot';
import { email, newPassword } from '#lib/auth.schema.ts';
import { m } from '#lib/paraglide/messages.js';

// Shared by the server handlers in account.remote.ts and the forms' client-side checks.
// Password fields start with an underscore so SvelteKit never sends them back to the browser.

export const renameSchema = v.object({
	name: v.pipe(
		v.string(),
		v.trim(),
		v.nonEmpty(() => m.name_required()),
		v.maxLength(100, () => m.account_name_too_long())
	)
});

export const changeEmailSchema = v.object({ email });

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
