import { ORIGIN } from '$app/env/private';
import { deliverEmail, emails } from '#lib/server/email.ts';
import { baseLocale, isLocale } from '#lib/paraglide/runtime.js';
import { regionalLocale } from '#lib/format.ts';
import type { AccountMailer } from '../application/ports/account-mailer.ts';

/**
 * The account emails (src/lib/server/emails/templates.ts), in the language each event carries,
 * sent as plain text and HTML.
 */
export function makeSmtpAccountMailer(): AccountMailer {
	return {
		sendPasswordChanged: (event) => {
			// The time with its zone, since the server's clock may not be the reader's. (Spelt out:
			// the dateStyle and timeStyle shorthands cannot be combined with a zone name.)
			const locale = isLocale(event.locale) ? event.locale : baseLocale;
			// The reader's region is unknown here, so it is the one the app's text is written for.
			const time = new Intl.DateTimeFormat(regionalLocale(locale, []), {
				year: 'numeric',
				month: 'long',
				day: 'numeric',
				hour: 'numeric',
				minute: '2-digit',
				timeZone: 'UTC',
				timeZoneName: 'short'
			}).format(new Date(event.changedAt));

			return deliverEmail(
				event.email,
				emails.passwordChanged(
					event.actor,
					time,
					new URL('/forgot-password', ORIGIN).href,
					event.locale
				)
			);
		}
	};
}
