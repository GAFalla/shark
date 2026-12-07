import { m } from '#lib/paraglide/messages.js';
import { baseLocale, isLocale, type Locale } from '#lib/paraglide/runtime.js';
import type { EmailContent } from './content.ts';

// Every email the app sends, as content for `composeEmail`, in the language given. The words
// are in messages/; this decides which go where. A new email gets a function here.

/** The language to write in: the one asked for, or the app's own if it has since been removed. */
const language = (locale: string): Locale => (isLocale(locale) ? locale : baseLocale);

export const emails = {
	/** After signing up: confirm the address to finish. */
	verifyEmail: (to: { name: string }, url: string, requested: string): EmailContent => {
		const locale = language(requested);
		return {
			locale,
			subject: m.email_verify_subject({}, { locale }),
			greeting: m.email_greeting({ name: to.name }, { locale }),
			before: [m.email_verify_lead({}, { locale })],
			action: { label: m.email_verify_action({}, { locale }), url },
			after: [m.email_verify_note({}, { locale })]
		};
	},

	/** "Forgot password?": a link to set a new one. */
	resetPassword: (to: { name: string }, url: string, requested: string): EmailContent => {
		const locale = language(requested);
		return {
			locale,
			subject: m.email_reset_subject({}, { locale }),
			greeting: m.email_greeting({ name: to.name }, { locale }),
			before: [m.email_reset_lead({}, { locale })],
			action: { label: m.email_reset_action({}, { locale }), url },
			after: [m.email_reset_note({}, { locale })]
		};
	},

	/** Someone signed up with an address that already has an account. */
	existingAccount: (to: { name: string }, url: string, requested: string): EmailContent => {
		const locale = language(requested);
		return {
			locale,
			subject: m.email_existing_account_subject({}, { locale }),
			greeting: m.email_greeting({ name: to.name }, { locale }),
			before: [m.email_existing_account_lead({}, { locale })],
			action: { label: m.email_existing_account_action({}, { locale }), url },
			after: [m.email_existing_account_note({}, { locale })]
		};
	},

	/** Changing address, step one: the current address approves. */
	approveEmailChange: (
		to: { name: string },
		newEmail: string,
		url: string,
		requested: string
	): EmailContent => {
		const locale = language(requested);
		return {
			locale,
			subject: m.email_change_confirm_subject({}, { locale }),
			greeting: m.email_greeting({ name: to.name }, { locale }),
			before: [m.email_change_confirm_lead({ newEmail }, { locale })],
			action: { label: m.email_change_confirm_action({}, { locale }), url },
			after: [m.email_change_confirm_note({}, { locale })]
		};
	},

	/** Changing address, step two: the new address confirms. */
	confirmNewEmail: (to: { name: string }, url: string, requested: string): EmailContent => {
		const locale = language(requested);
		return {
			locale,
			subject: m.email_change_verify_subject({}, { locale }),
			greeting: m.email_greeting({ name: to.name }, { locale }),
			before: [m.email_change_verify_lead({}, { locale })],
			action: { label: m.email_change_verify_action({}, { locale }), url },
			after: [m.email_change_verify_note({}, { locale })]
		};
	},

	/** An invitation to a workspace, to someone who may not have an account yet. */
	invitation: (
		invite: {
			inviter: string;
			workspace: string;
			role: string;
			email: string;
			days: number;
		},
		url: string,
		requested: string
	): EmailContent => {
		const locale = language(requested);
		return {
			locale,
			subject: m.email_invitation_subject(invite, { locale }),
			greeting: m.email_greeting_anonymous({}, { locale }),
			before: [m.email_invitation_lead(invite, { locale })],
			action: { label: m.email_invitation_action({}, { locale }), url },
			after: [m.email_invitation_note(invite, { locale })]
		};
	},

	/** The inviter is told their invitation could not be delivered. */
	invitationUndeliverable: (
		to: { name: string },
		invite: { email: string; workspace: string },
		url: string,
		requested: string
	): EmailContent => {
		const locale = language(requested);
		return {
			locale,
			subject: m.email_invitation_undeliverable_subject(invite, { locale }),
			greeting: m.email_greeting({ name: to.name }, { locale }),
			before: [
				m.email_invitation_undeliverable_lead(invite, { locale }),
				m.email_invitation_undeliverable_check({}, { locale })
			],
			action: { label: m.email_invitation_undeliverable_action({}, { locale }), url }
		};
	},

	/** Someone's password was changed. */
	passwordChanged: (
		to: { name: string },
		time: string,
		url: string,
		requested: string
	): EmailContent => {
		const locale = language(requested);
		return {
			locale,
			subject: m.email_password_changed_subject({}, { locale }),
			greeting: m.email_greeting({ name: to.name }, { locale }),
			before: [
				m.email_password_changed_lead({ time }, { locale }),
				m.email_password_changed_check({}, { locale })
			],
			action: { label: m.email_password_changed_action({}, { locale }), url }
		};
	}
};
