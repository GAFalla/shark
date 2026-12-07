import { invalid, redirect } from '@sveltejs/kit';
import { form, query } from '$app/server';
import { m } from '#lib/paraglide/messages.js';
import { getLocale } from '#lib/paraglide/runtime.js';
import { authed } from '#lib/server/access.ts';
import { accounts, SameEmailError, WrongPasswordError } from '#lib/server/accounts/index.ts';
import {
	changeEmailSchema,
	changePasswordSchema,
	deleteAccountSchema,
	renameSchema
} from './account.schema.ts';

// Entry points for the account page. What may change, and what deleting an account does, is
// decided in src/lib/server/accounts/.

export const getAccount = query(authed((actor) => accounts.getAccount(actor)));

// The name shows across the app, so this refreshes nothing and every query reloads.
export const renameAccount = form(
	renameSchema,
	authed(async (actor, { name }) => {
		await accounts.renameAccount(actor, { name });
	})
);

export const changeEmail = form(
	changeEmailSchema,
	authed(async (actor, { email }, issue) => {
		try {
			await accounts.requestEmailChange(actor, { email });
		} catch (caught) {
			if (caught instanceof SameEmailError) invalid(issue.email(m.account_email_same()));
			throw caught;
		}
	})
);

export const changePassword = form(
	changePasswordSchema,
	authed(async (actor, { _currentPassword, _newPassword }, issue) => {
		try {
			await accounts.changePassword(actor, {
				currentPassword: _currentPassword,
				newPassword: _newPassword,
				// The email telling them is written in their language.
				locale: getLocale()
			});
		} catch (caught) {
			if (caught instanceof WrongPasswordError) {
				invalid(issue._currentPassword(m.account_password_wrong()));
			}
			throw caught;
		}
	})
);

export const deleteAccount = form(
	deleteAccountSchema,
	authed(async (actor, { _password }, issue) => {
		try {
			await accounts.deleteAccount(actor, { password: _password });
		} catch (caught) {
			if (caught instanceof WrongPasswordError)
				invalid(issue._password(m.account_password_wrong()));
			throw caught;
		}
		redirect(303, '/sign-in?notice=account-deleted');
	})
);
